import {logConfig,logIdentity,jsonLog,teamViewer} from '../../../interaction-server';
import {managerQuestions,setManagerSharing} from '../../../interaction-store.js';

export async function GET(request:Request){
 try{
  const identity=await logIdentity(request);
  const test=new URL(request.url).searchParams.get('interactionTest')==='1';
  const viewer=await teamViewer(request);
  if(viewer.kind==='unavailable')return jsonLog({error:'Team identity configuration unavailable.'},503);
  if(viewer.kind==='employee')return jsonLog({error:'Manager account required to view shared questions.'},403);
  return jsonLog(await managerQuestions(logConfig().DB,identity.actorId,test,viewer),200,identity.cookie);
 }catch{return jsonLog({error:'Shared questions could not be loaded.'},503);}
}

export async function POST(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return jsonLog({error:'Same-origin request required.'},403);
 let body;
 try{
  const raw=await request.text();
  if(raw.length>2048)return jsonLog({error:'Request too large.'},413);
  body=JSON.parse(raw);
 }catch{return jsonLog({error:'Invalid JSON.'},400);}
 if(typeof body?.interactionId!=='string'||body.interactionId.length>100||typeof body.shared!=='boolean'){
  return jsonLog({error:'An interaction ID and sharing choice are required.'},400);
 }
 try{
  const identity=await logIdentity(request);
  if(body.shared && body.content!=='question_answer_citations'){
   return jsonLog({error:'Confirm sharing the question, displayed answer and citation IDs.'},400);
  }
  const ok=await setManagerSharing(logConfig().DB,body.interactionId,identity.actorId,body.shared,await teamViewer(request),body.scope);
  return jsonLog(ok?{ok:true,shared:body.shared}:{error:'Question unavailable for manager sharing.'},ok?200:404,identity.cookie);
 }catch{return jsonLog({error:'Sharing preference could not be saved.'},503);}
}
