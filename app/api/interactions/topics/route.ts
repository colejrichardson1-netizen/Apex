import {logConfig,logIdentity,jsonLog} from '../../../interaction-server';
import {sessionQuestionTopics} from '../../../interaction-store.js';

export async function GET(request:Request){
 try{
  const identity=await logIdentity(request);
  const test=new URL(request.url).searchParams.get('interactionTest')==='1';
  return jsonLog(await sessionQuestionTopics(logConfig().DB,identity.actorId,test),200,identity.cookie);
 }catch{return jsonLog({error:'Question topics could not be loaded.'},503);}
}
