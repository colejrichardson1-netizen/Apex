// Shared request path for inference and owner connection checks. Never log tokens or prompts.
export async function hfCompletion(token:string,payload:Record<string,unknown>){
 const result=await fetch('https://router.huggingface.co/v1/chat/completions',{
  method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},
  body:JSON.stringify(String(payload.model).endsWith(':deepinfra')?{...payload,reasoning_effort:'none'}:payload),signal:AbortSignal.timeout(45000),
 });
 if(!result.ok){
  const retryHeader=result.headers.get('Retry-After');
  const retryAfterMs=retryHeader===null?null:/^\d+$/.test(retryHeader)?Number(retryHeader)*1000:Math.max(0,Date.parse(retryHeader)-Date.now());
  let detail='';try{const data:any=await result.json();const e=data?.error;detail=typeof e==='string'?e:e?.message||data?.message||'';}catch{}
  detail=String(detail).split(token).join('[redacted]').replace(/hf_[A-Za-z0-9]+/g,'[redacted]').slice(0,350);
  console.error(JSON.stringify({event:'hf_upstream_error',status:result.status,model:payload.model,detail}));
  const err=Object.assign(new Error('Hugging Face request failed.'),{status:result.status,retryAfterMs});throw err;
 }
 return await result.json() as any;
}
