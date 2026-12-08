import {demoPrincipal,sharedSnapshot,validSharedFilters} from '../../../shared-services.js';
export async function GET(request:Request){
 const params=new URL(request.url).searchParams,filters=Object.fromEntries(['cohort','practice','stage','days'].filter(k=>params.has(k)).map(k=>[k,params.get(k)]));
 if(!validSharedFilters(filters))return Response.json({error:'Invalid filters.'},{status:400});
 try{return Response.json(sharedSnapshot(demoPrincipal(params.get('demoProfile')||''),filters),{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({error:'Choose a known demo profile: daniel, maya, or sarah. These are not authenticated identities.'},{status:400});}
}
