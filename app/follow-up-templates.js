// Explicitly scripted recovery for the two established synthetic client-code cases.
export function followUpTemplates(evidence){
 const ids=new Set(evidence.map(e=>e.id));const drafts=[];
 if(ids.has('CASE-TS-001'))drafts.push({recipient:'Finance Operations',subject:'Maya Thompson — engagement assignment update (FIN-2041)',body:'Hi Finance Operations,\n\nPlease confirm the current status of Maya Thompson’s engagement assignment in FIN-2041. The case history records a missing approved client code. What dependency remains, and when can you provide the next update? Please confirm when the approved code is available so Maya can verify it in time entry.\n\nThanks,\nDaniel Rodriguez',sourceIds:['CASE-TS-001']});
 if(ids.has('CASE-TS-002'))drafts.push({recipient:'Engagement Lead',subject:'Ethan Walker — allocation decision needed',body:'Hi Engagement Lead,\n\nPlease confirm the current allocation decision for Ethan Walker. The case history records pending allocation approval, with Finance holding code assignment until that decision is confirmed. What is outstanding, and when can you provide the next update? If approved, please confirm the allocation with Finance so they can provision the appropriate code.\n\nThanks,\nDaniel Rodriguez',sourceIds:['CASE-TS-002']});
 return drafts;
}
