import {writeFileSync} from 'node:fs';
import {checks} from './demo-evaluation-cases.mjs';
import {makeSeed} from '../app/core.js';
import {sharedEvidence,demoPrincipal} from '../app/shared-services.js';
import {roleRecords,roleEvidence,validateExtension} from '../app/role-records.js';
import {managerState,extensionOnly} from '../app/manager/integration.js';
const seed=makeSeed(), team=managerState(seed);
const fixtures=checks.map(([id,role,question])=>{
  let principal=null, evidence, filters={},draftRequested=false;
  if(role==='daniel'){
    filters={days:'7'};
    evidence=sharedEvidence({question,state:seed,filters,principal:demoPrincipal('daniel')});
    draftRequested=/draft|write|compose|prepare|follow[ -]?up|email|message/i.test(question);
  }else{
    const manager=role==='manager',scope=manager?'manager':'new_hire',hireId=manager?undefined:'H1';
    const state=roleRecords(scope,hireId,manager?team.hires:[seed.hires.find(h=>h.id===hireId)]);
    ({evidence,principal}=roleEvidence({question,role:scope,hireId,state,extension:manager?validateExtension(extensionOnly(team)):undefined}));
    draftRequested=/draft|write|compose|follow[ -]?up|nudge/i.test(question);
  }
  return {id,role,question,filters,principal,evidence,draftRequested};
});
writeFileSync('evaluation/demo-fixtures.json',JSON.stringify(fixtures,null,2)+'\n');
