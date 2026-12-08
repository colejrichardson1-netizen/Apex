// Evidence for Ask Apex. Runs on the server. Every number comes from lib/core.mjs; nothing here recalculates a rule.
// Routing follows the keyword pattern of Daniel's evidenceFor(). Question data exists only as totals, never per hire.
import { TRAININGS, MANAGER, QUESTION_STATS, questionCount, progress, teamProgress, trainingProgress, flagReasons, isFlagged, overdueTrainings, discussionView, stepState, recommendations } from './core.mjs';
import { DOCS, GAP_DRESS } from './docs.mjs';

// Other Apex employees from Daniel's program roster. None of them reports to Sarah.
const OTHER_PEOPLE = ['Jordan Lee', 'Noah Brooks', 'Priya Nair', 'Sofia Marin', 'Emma Wilson', 'Isabella Cruz', 'Liam Chen', 'Oliver Davis'];
// Capitalized phrases that look like "First Last" but are not people.
const NOT_PEOPLE = ['Ask Apex', 'Sarah Chen', 'Talent Development', 'Hugging Face', 'People Operations', 'Finance Operations', 'IT Support', 'Daniel Rodriguez', 'Apex Advisory', 'Advisory Group', ...MANAGER.clients, ...MANAGER.projects, ...TRAININGS.map((t) => t.title), ...DOCS.map((d) => d.title)];
const POLICY_TERMS = { 'DOC-TS': /timesheet|client.?code|engagement|project.?code/, 'DOC-EX': /expense|reimburse/, 'DOC-IT': /it access|access|login|password|laptop/, 'DOC-BE': /benefit|enrol/, 'DOC-ON': /milestone|onboarding plan|first month|30.day/, 'DOC-CO': /culture|who is apex|about apex|the firm|ways of working/, 'DOC-PY': /payroll|pay date|paycheck|salary|paid/, 'DOC-SC': /security|compliance|incident|client information|confidential/ };

const rec = (id, kind, title, data) => ({ id, kind, title, text: typeof data === 'string' ? data : JSON.stringify(data) });

function hireRecord(h, state) {
  const clock = state.clock; const p = progress(h);
  return rec(h.id, 'hire', `${h.name} · hire record`, {
    name: h.name, role: h.role, cohort: h.cohort, stage: h.stage, start: h.start, client: h.client, buddy: h.buddy, manager: MANAGER.name, lastActive: h.lastActive,
    progressPct: p.pct, stepsComplete: `${p.done}/${p.total}`, progressNote: 'Discuss steps and team modules never count toward progress.',
    flagged: isFlagged(h, clock), flagReasons: flagReasons(h, clock).map((r) => r.text),
    overdueTrainings: overdueTrainings(h, clock).map(({ tr, late }) => ({ training: tr.id, businessDaysLate: late, flagged: late >= 3 })),
    trainings: TRAININGS.map((tr) => ({ training: tr.id, pct: trainingProgress(h, tr).pct, steps: Object.fromEntries(tr.steps.filter((s) => s !== 'Discuss').map((s) => { const st = stepState(h, tr.id, s); return [s, st.quiz != null ? `${st.status} (quiz ${st.quiz}%)` : st.status]; })) })),
    teamModules: state.assignments.filter((a) => a.hireId === h.id).map((a) => ({ module: state.teamModules.find((m) => m.id === a.moduleId)?.title, due: a.due, status: a.status })),
  });
}
function discussionRecord(t, state) {
  const v = discussionView(t, state.clock); const tr = TRAININGS.find((x) => x.id === t.trainingId); const h = state.hires.find((x) => x.id === t.hireId);
  return rec(t.id, 'discussion', `${h?.name} · ${tr?.title} discussion`, {
    hire: h?.name, hireId: t.hireId, training: t.trainingId, status: v.status, reached: v.reached, due: v.due, businessDaysLate: v.late, scheduledFor: v.when || null,
    autoNudged: state.autoNudges.some((n) => n.discussionId === t.id), note: 'A Discuss task never flags the hire; the hire can always move on without it.', talkingPoints: tr?.talkingPoints || [],
  });
}
const trainingRecord = (tr) => rec(tr.id, 'training', tr.title, { title: tr.title, steps: tr.steps, dueByCohort: tr.due, sourceDoc: tr.doc });
const questionRecords = () => [['all', 'Q-ALL', 'All new hires'], ['similar', 'Q-SIMILAR', 'Similar teams'], ['team', 'Q-TEAM', 'My team']].map(([scope, id, label]) => rec(id, 'questions', `Common questions · ${label} (totals only)`, {
  privacy: 'Totals only. No question is linked to a person, so who asked cannot be known.',
  topics: QUESTION_STATS[scope].map(([topic, n, noSource]) => ({ topic, count: questionCount(scope, n), publishedSource: !noSource })),
}));

// A capitalized "First Last" that is not one of Sarah's hires, or a known employee from another team.
function outsider(question, hires) {
  const lower = question.toLowerCase(); const mine = (s) => hires.some((h) => h.name.toLowerCase() === s.toLowerCase() || h.name.split(' ')[0].toLowerCase() === s.split(' ')[0].toLowerCase());
  const known = OTHER_PEOPLE.find((n) => lower.includes(n.toLowerCase()) || new RegExp(`\\b${n.split(' ')[0].toLowerCase()}\\b`).test(lower));
  if (known) return known;
  const skip = NOT_PEOPLE.map((s) => s.toLowerCase());
  return [...question.matchAll(/\b([A-Z][a-z]+) ([A-Z][a-z]+)\b/g)].map((m) => m[0]).find((n) => !mine(n) && !skip.some((s) => s.includes(n.toLowerCase()))) || null;
}

export function evidenceFor(question, state, hireId = null) {
  const q = question.toLowerCase(); const clock = state.clock; const hires = state.hires;
  const named = hires.filter((h) => q.includes(h.name.toLowerCase()) || new RegExp(`\\b${h.name.split(' ')[0].toLowerCase()}\\b`).test(q));
  const other = outsider(question, hires);
  if (other && !named.length) return [rec('SCOPE', 'scope', 'Scope result', `That person is not on your team. Ask Apex only covers ${MANAGER.name}'s ${hires.length} direct reports.`)];
  const focus = named.length ? named : hires.filter((h) => h.id === hireId);
  const refs = []; const add = (r) => { if (!refs.some((x) => x.id === r.id)) refs.push(r); };
  const flagged = hires.filter((h) => isFlagged(h, clock)); const team = teamProgress(hires);
  add(rec('TEAM', 'summary', 'Calculated team totals', {
    manager: MANAGER.name, practice: MANAGER.practice, demoDate: clock, directReports: hires.length, teamProgressPct: team.pct, stepsComplete: `${team.done}/${team.total}`,
    flaggedHires: flagged.length, overdueTrainings: hires.flatMap((h) => overdueTrainings(h, clock)).length,
    discussionsToSchedule: state.discussions.filter((t) => t.status === 'To schedule').length, discussionsScheduled: state.discussions.filter((t) => t.status === 'Scheduled').length,
    teamModulesAssigned: state.assignments.length, autoNudges: state.autoNudges.length,
    rules: 'Progress excludes Discuss steps and team modules. Flags: any blocked step; incomplete training 3+ business days late; quiz 60% or lower; 72+ weekday hours inactive.',
  }));
  const openTalks = (hs) => state.discussions.filter((t) => t.status !== 'Complete' && hs.some((h) => h.id === t.hireId));
  const addHire = (h) => { add(hireRecord(h, state)); for (const r of flagReasons(h, clock)) if (r.trainingId) add(trainingRecord(TRAININGS.find((t) => t.id === r.trainingId))); };
  let routed = false;
  if (/help|attention|flag|struggl|behind|stuck|at risk|this week|needs? (support|attention)/.test(q) && !focus.length) { routed = true; flagged.forEach(addHire); openTalks(hires).forEach((t) => add(discussionRecord(t, state))); }
  if (focus.length) {
    routed = true; focus.forEach(addHire);
    for (const t of state.discussions.filter((t) => focus.some((h) => h.id === t.hireId))) { add(discussionRecord(t, state)); if (t.status !== 'Complete') add(trainingRecord(TRAININGS.find((x) => x.id === t.trainingId))); }
  }
  if (/discuss|conversation|meeting|talking point|coach|one.on.one/.test(q) && !focus.length) { routed = true; openTalks(hires).forEach((t) => add(discussionRecord(t, state))); }
  if (/train|recommend|course|client|project|new (module|program)/.test(q)) {
    routed = true; add(rec('CTX', 'context', `${MANAGER.name}'s practice, projects, and clients`, { practice: MANAGER.practice, projects: MANAGER.projects, clients: MANAGER.clients }));
    for (const t of recommendations(clock)) add(rec(t.id, 'catalog', `${t.title} (recommended)`, { title: t.title, practice: t.practice, added: t.added, reason: t.why, managedBy: 'Talent Development' }));
  }
  if (/question|asking|asked|ask about/.test(q)) { routed = true; questionRecords().forEach(add); }
  for (const d of DOCS) if (POLICY_TERMS[d.id].test(q) || focus.some((h) => flagReasons(h, clock).some((r) => r.type === 'blocked' && TRAININGS.find((t) => t.id === r.trainingId)?.doc === d.id))) { routed = true; for (const s of d.sections) add(rec(s.id, 'policy', `${d.title} · ${s.title}`, { doc: d.id, owner: d.owner, reviewed: d.review, text: s.text })); }
  if (/dress/.test(q)) { routed = true; add(rec(GAP_DRESS.id, 'gap', GAP_DRESS.title, GAP_DRESS.text)); }
  if (!routed) hires.forEach((h) => add(hireRecord(h, state)));
  return refs.map((r) => (r.kind === 'policy' ? { ...r, doc: JSON.parse(r.text).doc } : r));
}
export function evidencePreview(refs) { return 'Evidence preview — no language model has run.\n\n' + refs.map((r) => '[' + r.id + '] ' + r.title + '\n' + r.text).join('\n\n'); }
// Validates the demo state a browser sends before evidence is built from it.
export function validState(s) {
  const arr = (x, n) => Array.isArray(x) && x.length <= n;
  return !!s && typeof s.clock === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s.clock) && arr(s.hires, 10) && s.hires.length > 0 && s.hires.every((h) => h && typeof h.id === 'string' && typeof h.name === 'string' && typeof h.cohort === 'string' && typeof h.lastActive === 'string' && h.steps && typeof h.steps === 'object')
    && arr(s.discussions, 60) && arr(s.assignments, 200) && arr(s.teamModules, 100) && arr(s.autoNudges, 60);
}
