import {hfCompletion} from '../../hf-inference';
import {env} from 'cloudflare:workers';
import {isOwner,saveHFToken,setupAvailable} from '../../hf-server';
export async function POST(request:Request){
 const headers={'Cache-Control':'no-store'};
 const fail=(error:string,status:number)=>Response.json({error},{status,headers});
 if(!isOwner(request))return fail('Only the site owner can configure the shared model connection.',403);
 if(request.headers.get('origin')!==new URL(request.url).origin)return fail('Same-origin requests only.',403);
 if(!setupAvailable())return fail('Secure token storage is not configured.',503);
 let token:string;try{const raw=await request.text();if(raw.length>4096)return fail('Request too large.',413);token=JSON.parse(raw).token?.trim();if(typeof token!=='string'||!/^hf_[A-Za-z0-9]{10,250}$/.test(token))return fail('Enter a valid Hugging Face access token.',400);}catch{return fail('Invalid request.',400);}
 const config=env as unknown as Record<string,string>;
 try{
 const data=await hfCompletion(token,{model:config.HF_MODEL,messages:[{role:'system',content:'Reply only OK. /no_think'},{role:'user',content:'Connection test. Reply OK.'}],max_tokens:128,temperature:0.1,stream:false});
 if(!data.choices?.[0]?.message?.content?.trim())return fail('The provider returned no answer. The token was not saved.',502);
 await saveHFToken(token);return Response.json({connected:true,model:config.HF_MODEL,message:'Connected. A live model request succeeded; the token is stored encrypted on the server.'},{headers});
 }catch(e:any){const messages:Record<number,string>={401:'The token was rejected.',402:'Hugging Face reports insufficient inference credits.',403:'Token permission or provider access is restricted.',410:'This model/provider route is no longer available.',429:'Provider rate limit reached.'};return fail((messages[e?.status]||'Could not finish the connection test. Retry shortly.')+' The token was not replaced.',502);}
}
