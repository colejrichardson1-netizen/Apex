import {env} from 'cloudflare:workers';
import {connectionState,isOwner,setupAvailable} from '../../hf-server';
export async function GET(request:Request){const c=env as unknown as Record<string,string>;let configured=false;try{configured=await connectionState()}catch{}return Response.json({configured:configured&&!!c.HF_MODEL,model:c.HF_MODEL||null,canConfigure:isOwner(request)&&setupAvailable()},{headers:{'Cache-Control':'no-store'}});}
