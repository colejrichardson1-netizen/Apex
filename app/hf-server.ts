import {env} from 'cloudflare:workers';
import {openToken,sealToken} from './secret-crypto.js';
const config=()=>env as unknown as Record<string,any>;
export async function connectionState(){const c=config();if(c.HF_TOKEN)return true;if(!c.DB||!c.HF_SECRET_KEY)return false;return !!(await c.DB.prepare('SELECT id FROM integration_secrets WHERE id = ?').bind('huggingface').first());}
export async function getHFToken(){const c=config();if(c.HF_TOKEN)return c.HF_TOKEN;if(!c.DB||!c.HF_SECRET_KEY)return null;const row=await c.DB.prepare('SELECT ciphertext FROM integration_secrets WHERE id = ?').bind('huggingface').first();return row?openToken(row.ciphertext,c.HF_SECRET_KEY):null;}
export async function saveHFToken(token:string){const c=config();const encrypted=await sealToken(token,c.HF_SECRET_KEY);await c.DB.prepare('INSERT INTO integration_secrets (id,ciphertext,updated_at) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET ciphertext=excluded.ciphertext, updated_at=excluded.updated_at').bind('huggingface',encrypted,new Date().toISOString()).run();}
export function isOwner(request:Request){const c=config();return !!c.SITE_OWNER_EMAIL&&request.headers.get('oai-authenticated-user-email')?.toLowerCase()===c.SITE_OWNER_EMAIL.toLowerCase()&&!!request.headers.get('oai-authenticated-user-id');}
export function setupAvailable(){const c=config();return !!(c.DB&&c.HF_SECRET_KEY&&c.SITE_OWNER_EMAIL);}
