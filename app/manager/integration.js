import {makeSeed as canonicalSeed,totals,COHORTS,groupedQuestions} from '../core.js';
import {makeSeed as pathwaySeed,applyAutoNudges} from './core.mjs';
// Canonical employment assignment wins; handoff's extra people remain in fixture tests only.
export const managerIds=()=>canonicalSeed().hires.filter(h=>h.lead==='Sarah Chen').map(h=>h.id);
export function managerState(canonical,extension=canonical.managerExtension){
 const raw=extension||pathwaySeed(),base=pathwaySeed(),ids=new Set(managerIds());
 const out={...base,...raw,hires:canonical.hires.filter(h=>ids.has(h.id)).map(h=>{
  const supplemental=base.hires.find(x=>x.id===h.id);
  const steps=structuredClone(supplemental.steps);for(const [tr,step,index] of [['TR-TS','Use',4],['TR-IT','Apply',3],['TR-IT','Use',0],['TR-EX','Apply',5],['TR-STR','Use',6]]){steps[tr]??={};steps[tr][step]={status:h.milestones[index].status,note:h.milestones[index].note||h.milestones[index].employeeNote||''};}return {...supplemental,...h,steps,learningProvenance:'Separate illustrative pathway fixture; not checklist completion or employee performance'};
 })};
 for(const k of ['discussions','assignments','nudges','autoNudges'])out[k]=(Array.isArray(raw[k])?raw[k]:base[k]).filter(r=>ids.has(r.hireId));
 out.questionStats=groupedQuestions(canonical.questions.filter(q=>ids.has(q.hireId))).map(g=>[g.topic,g.count,g.unsupported>0]);out.benchmarks=Object.fromEntries(COHORTS.map(c=>{const t=totals(canonical.hires.filter(h=>h.cohort===c));return [c,Math.round(100*t.complete/t.total)]}));out.activity=raw.activity||[];out.teamModules=raw.teamModules||base.teamModules;out.submissions=raw.submissions||[];
 return applyAutoNudges(out);
}
export function extensionOnly(state){const {hires,...extension}=state;return extension;}
