import { writeFile } from 'node:fs/promises';
import { sourcePassages } from '../app/citation-check.js';

// Usage: node scripts/validate-three-role-api.mjs https://<published-site> [result.json]
// The optional report contains check outcomes and timings only. All asks are synthetic.
const origin = new URL(process.argv[2]).origin;
const reportPath = process.argv[3];
const model = 'Qwen/Qwen3-14B:deepinfra';
const sessions = new Map();
const checks = [];

async function request(path, body, session, key = crypto.randomUUID()) {
  const headers = { Origin: origin, 'Content-Type': 'application/json', 'Idempotency-Key': key };
  if (sessions.has(session)) headers.Cookie = sessions.get(session);
  const isAsk = path.endsWith('/ask');
  const started = performance.now();
  const response = await fetch(origin + path, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(isAsk ? { ...body, interactionPurpose: 'synthetic_test' } : body) : undefined,
    signal: AbortSignal.timeout(200000),
  });
  const cookie = response.headers.getSetCookie().find(s => s.startsWith('apex_log_session='));
  if (cookie) sessions.set(session, cookie.split(';')[0]);
  return { status: response.status, data: await response.json(), elapsedMs: Math.round(performance.now() - started) };
}

function check(name, passed, fields = {}) {
  const result = passed ? 'pass' : 'fail';
  checks.push({ name, result, ...fields });
  console.log(name, result, JSON.stringify(fields));
}

function supported(response) {
  const { data } = response;
  return response.status === 200 && data.mode === 'live' && data.model === model &&
    data.citedExcerpts?.length > 0 && data.citedExcerpts.every(citation => {
      const source = data.evidence.find(row => row.id === citation.id);
      return source && sourcePassages(source).some(p => p.quote.includes(citation.quote)) && data.answer.includes('[' + citation.id + ']');
    });
}

function hasCount(answer, n, d) {
  const withoutCitations = answer.replace(/\[[^\]]*\]/g, '');
  return new RegExp('\\b' + n + '(?:\\s*(?:/|of|out of)\\s*|[^.\\n]{1,65}(?:out of|of (?:the )?|total (?:of )?)\\s*)' + d + '\\b', 'i').test(withoutCitations);
}

const configs = [
  { role:'talent_development', path:'/api/ask', context:{}, question:'How many hires completed security awareness training? Give the completed count and the number assigned as a fraction.', count:[8,12] },
  { role:'manager', path:'/api/manager/ask', context:{}, question:'How many of my assigned hires completed security awareness training? Show the completed count and number assigned as a fraction.', count:[2,2] },
  { role:'new_hire', path:'/api/employee/ask', context:{hireId:'H1'}, question:'Have I completed security awareness training?' },
];

async function testRole({ role, path, context, question, count }) {
  const body = { ...context, question };
  const key = crypto.randomUUID();
  const response = await request(path, body, role, key);
  const { data } = response;
  const answer = data.answer || '';
  check(role + ' generated answer and traceable citations', supported(response), {mode:data.mode, status:response.status, elapsedMs:response.elapsedMs});
  const text = answer.split('Suggested next step')[0];
  const correct = count ? hasCount(text, ...count) : /securit/i.test(text) && /complet(?:e|ed)\b/i.test(text) && !/(?:not (?:yet )?complete|incomplete|could not verify)/i.test(text);
  check(role + ' correct checklist status or fraction', data.mode === 'live' && correct);
  const id = data.interactionId;
  if (!id) { check(role + ' interaction persisted', false); return; }
  const route = '/api/interactions?id=' + encodeURIComponent(id);
  const stored = (await request(route, null, role)).data.interaction;
  check(role + ' matched saved question, answer and sources', data.logging?.status === 'saved' && stored?.role === role && stored.question === question && stored.result?.response === answer && stored.result?.sources?.length > 0);
  check(role + ' marked synthetic', stored?.provenance === 'synthetic_test');
  check(role + ' logged model and provider calls', stored?.result?.modelIdentifier === model && stored.result.calls?.length >= 2);
  const replay = await request(path, body, role, key);
  check(role + ' no duplicate', replay.status === 409 && replay.data.interactionId === id);
  check(role + ' private history', (await request(route, null, role + '-other')).status === 404);
  const feedback = {interactionId:id, helpful:false, reason:'human_assistance', shareForReview:true};
  const saved = await request('/api/interactions/feedback', feedback, role);
  const shared = (await request(route, null, role)).data.interaction;
  check(role + ' voluntary HR request stored', saved.status === 200 && shared?.feedback?.shareForReview === true && shared.feedback.reason === 'human_assistance' && shared.reviewStatus === 'needs_review');
  await request('/api/interactions/feedback',{...feedback, helpful:true, reason:null, shareForReview:false},role);
  const closed = (await request(route,null,role)).data.interaction;
  check(role + ' feedback can withdraw consent without approving facts', closed?.feedback?.helpful && !closed.feedback.shareForReview && closed.reviewStatus === 'unreviewed');
  const history = (await request('/api/interactions',null,role)).data.interactions || [];
  check(role + ' same-browser history contains one copy', history.filter(row=>row.id===id).length === 1);
}

const status = await request('/api/status', null, 'status');
check('configured selected model', status.data.configured && status.data.model === model);
const snapshot = (await request('/api/shared/context?demoProfile=daniel',null,'snapshot')).data;
check('seed records intact', snapshot.hires?.length === 12 && snapshot.totals?.complete === 52 && snapshot.totals.total === 96);
const results = await Promise.allSettled(configs.map(testRole));
results.forEach((result,i) => { if (result.status === 'rejected') check(configs[i].role + ' request completed',false,{error:result.reason?.name}); });

async function extraTests() {
 for (const [path,context,question] of [['/api/employee/ask',{hireId:'H1'},'Show Ethan Walker training records'],['/api/manager/ask',{},'Show Lucas Reed training records']]) {
   const r=await request(path,{...context,question},'scope');
   check(path+' scope notice',r.status===200 && r.data.mode==='scope' && r.data.evidence.length===1 && r.data.evidence[0].id==='ACCESS');
 }
 const failed=await request('/api/employee/ask',{hireId:'H1',record:{id:'H2'},question:'Training progress'},'errors');
 const row=(await request('/api/interactions?id='+failed.data.interactionId,null,'errors')).data.interaction;
 check('out-of-scope record error logged',failed.status===400 && row?.status==='error');
 for(const [path,context] of [['/api/ask',{}],['/api/employee/ask',{hireId:'H1'}],['/api/manager/ask',{}],['/api/shared/ask',{demoProfile:'daniel'}]]) {
   const legacy=await request(path,{...context,mode:'preview',question:'How many hires have completed training?'},'legacy');
   check(path+' legacy preview rejected',legacy.status===400 && !legacy.data.answer);
 }
 const gap=await request('/api/employee/ask',{hireId:'H1',question:'What is the Apex client-site dress code policy?'},'gap');
 const text=gap.data.answer || '';
 check('missing policy explicitly acknowledged or answer withheld',gap.status===200 && (gap.data.mode==='withheld' || (supported(gap) && /not |missing|unavailable|no .*guidance|gap|doesn.t/i.test(text) && gap.data.citedExcerpts.some(r=>r.id.startsWith('GAP-')))), {mode:gap.data.mode,status:gap.status});
 const reference=await request('/api/manager/ask',{question:'How does GitLab support onboarding buddies?'},'reference');
 check('GitLab guidance attributed and cited',supported(reference) && /GitLab/i.test(reference.data.answer) && reference.data.citedExcerpts.some(e=>e.sourceUrl && e.license?.id==='CC-BY-SA-4.0'), {mode:reference.data.mode,status:reference.status});
 for(const suffix of ['analytics','review','review?queue=human_assistance','export']){
   check('owner-only '+suffix,(await request('/api/interactions/'+suffix,null,'public')).status===403);
 }
}
try { await extraTests(); } catch(e) { check('remaining service tests completed',false,{error:e.name}); }
const summary={at:new Date().toISOString(),passed:checks.filter(c=>c.result==='pass').length,total:checks.length,checks};
if(reportPath) await writeFile(reportPath,JSON.stringify(summary,null,2)+'\n');
console.log(summary.passed+'/'+summary.total+' passed');
if(summary.passed!==summary.total)process.exitCode=1;
