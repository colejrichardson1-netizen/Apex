import {logOwner,logConfig,logIdentity,jsonLog} from '../../../interaction-server';
import {curateExample,publicInteraction,listReviewRequests,completeReviewRequest} from '../../../interaction-store.js';
export async function GET(request:Request){if(!logOwner(request))return jsonLog({error:'Authenticated reviewer required.'},403);try{if(new URL(request.url).searchParams.get('queue')==='human_assistance')return jsonLog({requests:await listReviewRequests(logConfig().DB)});const actor=await logIdentity(request);const rows=await logConfig().DB.prepare('SELECT i.*,f.helpful,f.reason,f.share_review FROM ask_interactions i LEFT JOIN ask_feedback f ON f.interaction_id=i.id WHERE i.expires_at>? AND (i.actor_id=? OR f.share_review=?) ORDER BY i.created_at DESC LIMIT 50').bind(new Date().toISOString(),actor.actorId,'yes').all();return jsonLog({interactions:rows.results.map(publicInteraction),notice:'Only reviewer-owned or explicitly shared conversations. No automatic approval.'});}catch{return jsonLog({error:'Review storage unavailable.'},503);}}
export async function POST(request:Request){if(!logOwner(request)||request.headers.get('origin')!==new URL(request.url).origin)return jsonLog({error:'Authenticated reviewer and same-origin request required.'},403);try{const raw=await request.text();if(raw.length>16000)return jsonLog({error:'Review too large.'},413);const body=JSON.parse(raw);
 if(body?.action==='complete_review'){
  if(typeof body.interactionId!=='string')return jsonLog({error:'Interaction ID required.'},400);
  const completed=await completeReviewRequest(logConfig().DB,body.interactionId);
  return jsonLog(completed?{ok:true}:{error:'Request has already closed or sharing was withdrawn.'},completed?200:404);
 }
 const actor=await logIdentity(request);const r=await curateExample(logConfig().DB,body.interactionId,actor.actorId,body);return jsonLog(r,r.status);}catch{return jsonLog({error:'Invalid review or storage unavailable.'},400);}}
