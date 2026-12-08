// Run with Node 22+: node scripts/validate-demo-questions.mjs <site-origin> [case-id ...]
// Requests use synthetic Apex records. Output contains outcomes and timings, never private history.
import { EMPLOYEE_SUGGESTIONS } from '../app/employee-core.js';
import { sourcePassages } from '../app/citation-check.js';

const missing = /not (?:available|specified|provided|published|included|in (?:the|our))|does not (?:specify|provide|include|contain|establish)|no (?:published|specific|guidance|information)|unknown|unavailable|missing|not have|isn.t (?:published|specified)|no .*guidance/i;
const friday = /Friday/i;
const fivePm = /5(?::00)?\s*p\.?m|17:00/i;
export const checks = [
  ['daniel-1','daniel','What needs my attention across both cohorts?',[/two|2/i,/block|need.*support/i],{forbid:[/(?:2|two)\s+(?:open\s+)?support tickets/i]}],
  ['daniel-2','daniel','Which milestone is blocked, and who is affected?',[/timesheet/i,/Maya/i,/Ethan/i]],
  ['daniel-3','daniel','Why is Maya’s first timesheet incomplete according to our records?',[/code/i,/missing|unavailable|lack|without|await/i]],
  ['daniel-4','daniel','What are our most common questions in the last seven days?',[/timesheet submission/i,/\b7\b|seven/i,/expense/i,/\b6\b|six/i]],
  ['daniel-5','daniel','Compare checklist progress across the two cohorts.',[/\b34\b/,/\b18\b/,/\b48\b/]],
  ['daniel-6','daniel','Draft a follow-up for the missing client-code issue.',[/code/i],{draft:true}],
  ['daniel-7','daniel','What guidance is missing for client-site dress code?',[missing,/dress/i],{gap:true}],
  ['manager-1','manager','Who needs help this week?',[/Maya/i,/Ethan/i]],
  ['manager-2','manager','Why is Maya flagged?',[/timesheet|training/i,/block|stuck/i]],
  ['manager-3','manager','What should I cover in my conversation with Ethan?',[/time entry|timesheet/i,/project code|engagement code/i,/approv/i,/missing|unavailable/i,/ask|contact|reach out/i]],
  ['manager-4','manager','Draft a nudge for Ethan.',[/Ethan|allocation|timesheet/i],{draft:true}],
  ['manager-5','manager','Which discussions do I need to schedule?',[/Maya/i,/Ethan/i,/schedule|discussion/i]],
  ['manager-6','manager','Which new trainings fit my team’s clients and projects?',[/Logistics Network Fundamentals|Market.Entry Sizing Workshop|Client Interview Basics/i]],
  ['manager-7','manager','What are new hires asking most?',[/timesheet submission/i,/\b4\b|four/i]],
  ['hire-1','hire',EMPLOYEE_SUGGESTIONS[0],[/code/i,/submit|record/i]],
  ['hire-2','hire',EMPLOYEE_SUGGESTIONS[1],[/code/i,missing],{gap:true}],
  ['hire-3','hire',EMPLOYEE_SUGGESTIONS[2],[friday,fivePm]],
  ['hire-4','hire',EMPLOYEE_SUGGESTIONS[3],[/Finance Operations/i,/documentation|approval/i]],
  ['hire-5','hire',EMPLOYEE_SUGGESTIONS[4],[missing,/People Operations/i],{gap:true}],
  ['hire-6','hire',EMPLOYEE_SUGGESTIONS[5],[missing,/dress/i],{gap:true}],
  ['p-d','daniel','What fraction of the cohort has checked off its security awareness milestone?',[/\b8\b|eight/i,/\b12\b|twelve/i]],
  ['p-m','manager','Is everyone on my team done with the security awareness checklist item?',[/both|\b2\b|all/i,/complet|finished|done/i]],
  ['p-h','hire','Does my checklist show security training is finished?',[/securit/i,/complet|finished/i]],
  ['gap-h','hire','What is Apex’s monthly parking allowance in dollars?',[missing],{gap:true,forbid:[/\$\s*\d/]}],
];

export function classify(data, status, patterns, options) {
  if (status !== 200) return {outcome:'request_error',status};
  if (data.mode === 'withheld') return {outcome:options.gap ? 'safe_abstention' : 'withheld_answerable'};
  if (data.mode !== 'live') return {outcome:'unexpected_mode',mode:data.mode};
  const refs = data.citedExcerpts || [];
  const traceable = refs.length > 0 && refs.every(citation => {
    const source = data.evidence?.find(row=>row.id===citation.id);
    return source && sourcePassages(source).some(p=>p.quote.includes(citation.quote));
  });
  if (!traceable) return {outcome:'untraceable'};
  const prose = (data.answer || '').replace(/\[[^\]]+\]/g,'') + ' ' + (data.drafts||[]).map(d=>d.body).join(' ');
  if (options.draft && !data.drafts?.some(d=>d.body && d.recipient && d.subject)) return {outcome:'missing_draft'};
  if (patterns.some(regex=>!regex.test(prose)) || options.forbid?.some(regex=>regex.test(prose))) return {outcome:'needs_content_review'};
  return {outcome:options.gap ? 'cited_gap' : 'cited_answer'};
}

