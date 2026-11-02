const AAD=new TextEncoder().encode('apex-hf-token-v1');
export async function sealToken(token,keyText){
 const key=await importKey(keyText);const iv=crypto.getRandomValues(new Uint8Array(12));
 const bytes=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:AAD},key,new TextEncoder().encode(token)));
 return JSON.stringify({v:1,iv:Array.from(iv),data:Array.from(bytes)});
}
export async function openToken(sealed,keyText){
 const data=JSON.parse(sealed);if(data.v!==1||data.iv?.length!==12)throw Error('Invalid secret envelope');
 return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(data.iv),additionalData:AAD},await importKey(keyText),new Uint8Array(data.data)));
}
async function importKey(text){const bytes=Uint8Array.from(atob(text),c=>c.charCodeAt(0));if(bytes.length!==32)throw Error('Invalid encryption configuration');return crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt']);}
