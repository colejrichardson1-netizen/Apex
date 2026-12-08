import {logOwner,logConfig,jsonLog} from '../../../interaction-server';
import {aggregateInteractions} from '../../../interaction-store.js';
export async function GET(request:Request){if(!logOwner(request))return jsonLog({error:'Site-owner sign-in required for program aggregates. Demo role selection is insufficient.'},403);try{return jsonLog(await aggregateInteractions(logConfig().DB));}catch{return jsonLog({error:'Analytics unavailable.'},503);}}
