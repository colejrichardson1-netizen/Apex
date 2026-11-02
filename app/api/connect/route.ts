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
 const r=await fetch('https://router.huggingface.co/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({model:config.HF_MODEL,messages:[{role:'system',content:'Reply only OK. /no_think'},{role:'user',content:'Connection test. Reply OK.'}],max_tokens:128,temperature:0.2,stream:false}),signal:AbortSignal.timeout(45000)});
 if(!r.ok){const errors:Record<number,string>={401:'The token was rejected. Check that you copied it correctly.',403:'The token needs Make calls to Inference Providers permission, or access to this provider is restricted.',402:'Hugging Face reports insufficient inference credits.',429:'Provider rate limit reached. Wait briefly and retry.'};return fail(errors[r.status]||'The model request failed. Check provider availability; the token was not saved.',502);}
 const data=await r.json() as any;if(!data.choices?.[0]?.message?.content?.trim())return fail('The provider returned no answer. The token was not saved.',502);
 await saveHFToken(token);return Response.json({connected:true,model:config.HF_MODEL,message:'Connected. A live model request succeeded; the token is stored encrypted on the server.'},{headers});
 }catch{return fail('Could not finish the connection test. The provider may have timed out, or secure storage failed. Retry shortly.',502);}
}
