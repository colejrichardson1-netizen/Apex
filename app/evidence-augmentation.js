import {CASE_PACK} from './case-data.js';

const TOPIC_MATCHERS = {
  timesheet: /time[ -]?sheet|time[ -]?entry|engagement|project[ -]?code|client[ -]?code|allocation|billable/i,
  it: /mfa|multi[ -]?factor|login|log[ -]?in|sign[ -]?in|access|device|security/i,
  expense: /expense|reimburs|receipt|rideshare|travel|transport/i,
  benefits: /benefit|enroll|eligib|coverage/i,
  dress: /dress|attire|wear|clothes|clothing|client[ -]?site/i,
};
const CASE_TOPICS = {
  'CASE-TS-001':'timesheet', 'CASE-TS-002':'timesheet',
  'CASE-IT-001':'it', 'CASE-EX-001':'expense',
  'CASE-BE-001':'benefits', 'CASE-DRESS-001':'dress',
};

export function referencedHires(question, hires) {
  const q = String(question || '').normalize('NFKC').toLocaleLowerCase();
  const isWhole = s => {
    const term = String(s).normalize('NFKC').toLocaleLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^\\p{L}\\p{N}])${term}(?=[^\\p{L}\\p{N}]|$)`, 'iu').test(q);
  };
  return hires.filter(h => {
    if (isWhole(h.name)) return true;
    const first = h.name.split(/\s+/)[0];
    return hires.filter(x => x.name.split(/\s+/)[0].toLocaleLowerCase() === first.toLocaleLowerCase()).length === 1 && isWhole(first);
  });
}

function makeCaseRecord(caseFile) {
  return {
    id: caseFile.id,
    kind: 'case',
    title: `${caseFile.employee} · ${caseFile.issue} (${caseFile.status})`,
    text: JSON.stringify({
      simulated: true,
      simulationAsOf: CASE_PACK.asOf,
      hireId:caseFile.hireId,
      status:caseFile.status,
      openedAt:caseFile.openedAt,
      responsibleTeam:caseFile.owner,
      supportedFindings:caseFile.allowedConclusions,
      outreachContext:caseFile.employee+' — '+caseFile.allowedConclusions.join(' ')+' Suggested next step: '+caseFile.suggestedNextStep,
      unknowns:caseFile.unknowns,
      suggestedHumanNextStep:caseFile.suggestedNextStep,
      supportingEvidenceIds:caseFile.facts.map(e=>e.id),
      proposedWorkflow:caseFile.workflow,
      metricScope: 'Supplemental synthetic case file; not a new question-count event',
    }),
  };
}
function makeEventRecord(caseFile, fact) {
  return {
    id:fact.id,
    kind:'case_evidence',
    title:`${caseFile.employee} · ${fact.type.replace(/_/g,' ')} · ${fact.at.slice(0,10)}`,
    text: JSON.stringify({
      simulated:true, caseId:caseFile.id, hireId:caseFile.hireId,
      attributedReport:caseFile.employee+' · '+fact.source+' ('+fact.at.slice(0,10)+'): '+fact.text,
      eventAt:fact.at, sourceType:fact.type, source:fact.source, reportedContent:fact.text,
      evidentiaryLimit:'Fictional scenario record. Questions are reports; milestones are progress logs, not proof of submitted timesheets or employee performance.',
    }),
  };
}

export function caseEvidenceFor(question, selectedHires, allHires, explicitHireId=null) {
  const allowed = new Set(selectedHires.map(h=>h.id));
  if (!allowed.size) return [];
  const mentioned = referencedHires(question, allHires);
  const matchedNames = new Set(mentioned.map(h=>h.id));
  const named = mentioned.length || explicitHireId;
  const q = String(question || '');
  const hasSpecificTopic = Object.values(TOPIC_MATCHERS).some(pattern=>pattern.test(q));
  const chosen = CASE_PACK.cases
    .filter(c=>allowed.has(c.hireId))
    .map(c=>{
      const topicHit = TOPIC_MATCHERS[CASE_TOPICS[c.id]]?.test(q) ?? false;
      const ownerHit = mentioned.length ? matchedNames.has(c.hireId) : explicitHireId === c.hireId;
      const overviewHit = /need(s)? (my |our )?attention|open (issues|cases)|blocker|follow[ -]?up|risk|pending|urgent|problem|concern|support|outstanding|status/i.test(q) && c.status !== 'Resolved as of simulation snapshot';
      const score = (ownerHit?100:0)+(topicHit?30:0)+(overviewHit?10:0);
      return {c, score: hasSpecificTopic && !topicHit ? 0 : score};
    })
    .filter(({c,score})=>score>0 && (!named || matchedNames.has(c.hireId) || (!mentioned.length && explicitHireId===c.hireId)))
    .sort((a,b)=>b.score-a.score || a.c.id.localeCompare(b.c.id))
    ;
  return chosen.flatMap(({c})=>[makeCaseRecord(c), ...c.facts.map(e=>makeEventRecord(c,e))]);
}

export function questionEventEvidence(events, question, limit=12) {
  if (!/common|question|frequen|repeat|unsupported|asking|asked|askers?|history|topics?/i.test(String(question))) return [];
  return [...events]
    .sort((a,b)=>b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
    .slice(0,limit)
    .map(q=>({
      id:q.id, kind:'question_event', title:`Question event · ${q.topic} · ${q.date.slice(0,10)}`,
      text:JSON.stringify({simulated:true,hireId:q.hireId,at:q.date,topic:q.topic,question:q.text,
        supportedByDocument:q.doc ?? null, unsupported:q.unsupported===true,
        note:'A seeded question event is not proof that the AI generated a successful answer.'}),
    }));
}

export function addSupplementalEvidence(base, question, selectedHires, allHires, events, hireId=null) {
  if (base.some(e=>e.kind==='scope')) return base;
  const extra=[...caseEvidenceFor(question,selectedHires,allHires,hireId),...questionEventEvidence(events,question)];
  const used=new Set(base.map(e=>e.id));
  return base.concat(extra.filter(e=>!used.has(e.id) && used.add(e.id)));
}
