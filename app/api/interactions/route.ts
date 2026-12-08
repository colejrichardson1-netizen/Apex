import {logConfig,logIdentity,jsonLog,teamViewer} from '../../interaction-server';
import {ownInteraction,publicInteraction} from '../../interaction-store.js';
import {makeSeed} from '../../core.js';

export async function GET(request:Request){
 try{
  const {DB}=logConfig(),identity=await logIdentity(request),viewer=await teamViewer(request);
  const params=new URL(request.url).searchParams;
  const id=params.get('id'),role=params.get('role'),hireId=params.get('hireId');
  if(role&&!['new_hire','manager','talent_development'].includes(role))return jsonLog({error:'Invalid role filter.'},400);
  if((role==='new_hire'&&!hireId)||(hireId&&(role!=='new_hire'||!makeSeed().hires.some(h=>h.id===hireId))))return jsonLog({error:'Select a valid employee.'},400);
  if(id){
   const row=await ownInteraction(DB,id,identity.actorId);
   const matches=row&&(!role||row.role===role)&&(!hireId||JSON.parse(row.context_json).hireId===hireId);
   return jsonLog(matches?{interaction:publicInteraction(row,viewer)}:{error:'Interaction not found.'},matches?200:404,identity.cookie);
  }
  const args=[identity.actorId,new Date().toISOString()];
  let filter='';
  if(role){filter+=' AND i.role=?';args.push(role);}
  if(hireId){filter+=" AND json_extract(i.context_json,'$.hireId')=?";args.push(hireId);}
  const rows=await DB.prepare('SELECT i.*,f.helpful,f.reason,f.share_review FROM ask_interactions i LEFT JOIN ask_feedback f ON f.interaction_id=i.id WHERE i.actor_id=? AND i.expires_at>?'+filter+' ORDER BY i.created_at DESC LIMIT 50').bind(...args).all();
  return jsonLog({interactions:rows.results.map((r:any)=>publicInteraction(r,viewer)),limit:50},200,identity.cookie);
 }catch{return jsonLog({error:'Interaction storage is unavailable.'},503);}
}
