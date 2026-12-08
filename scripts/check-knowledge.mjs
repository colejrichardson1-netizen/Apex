import fs from 'node:fs';import crypto from 'node:crypto';
import {sharedEvidence,demoPrincipal} from '../app/shared-services.js';
import {sourcePassages} from '../app/citation-check.js';
const cases=JSON.parse(fs.readFileSync('evaluation/knowledge/questions.json'));const expected=JSON.parse(fs.readFileSync('evaluation/knowledge/expected.json'));
const checks=cases.map(c=>{const evidence=sharedEvidence({question:c.question,principal:demoPrincipal(c.demoProfile),filters:c.filters});const missing=expected[c.id].requiredEvidenceIds.filter(id=>!evidence.some(r=>r.id===id));return {id:c.id,role:c.role,question:c.question,result:missing.length?'fail':'pass',missingIds:missing,retrievedIds:evidence.map(r=>r.id),evidenceHash:crypto.createHash('sha256').update(JSON.stringify(evidence)).digest('hex'),allHaveCitablePassages:evidence.every(r=>sourcePassages(r).length>0)};});
fs.writeFileSync('evaluation/knowledge/retrieval-results.json',JSON.stringify({at:new Date().toISOString(),method:'Deterministic retrieval/required-source coverage. NOT a generated-answer quality score.',checks},null,2));
console.log(JSON.stringify({passed:checks.filter(c=>c.result==='pass').length,total:checks.length}));if(checks.some(c=>c.result==='fail'))process.exitCode=1;
