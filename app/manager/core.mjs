// lib/core.js — source of truth for the demo data and every rule. UI code must call these, never re-implement them.
// All times are naive US Eastern wall-clock strings ("2026-10-15T12:00"). Never convert time zones. Holidays are ignored.
export const CLOCK_DEFAULT = '2026-10-15T12:00'; // Thursday
export const CLOCK_LATER = '2026-11-02T12:00';   // Monday, 12 business days later

const ms = (s) => { const [d, t = '00:00'] = s.split('T'); const [y, m, D] = d.split('-').map(Number); const [h, n] = t.split(':').map(Number); return Date.UTC(y, m - 1, D, h, n); };
const iso = (u) => new Date(u).toISOString().slice(0, 10);
const isWeekend = (u) => [0, 6].includes(new Date(u).getUTCDay());
const DAY = 86400000;

// Whole weekdays after `due` up to and including the clock's date. 0 if not past due.
export function businessDaysLate(due, clock) {
  let n = 0;
  for (let u = ms(due.slice(0, 10)) + DAY; u <= ms(clock.slice(0, 10)); u += DAY) if (!isWeekend(u)) n++;
  return n;
}
export function addBusinessDays(date, n) {
  let u = ms(date.slice(0, 10));
  while (n > 0) { u += DAY; if (!isWeekend(u)) n--; }
  return iso(u);
}
// Elapsed hours between two times, skipping all of Saturday and Sunday.
export function weekdayHoursBetween(from, to) {
  let t = 0, u = ms(from); const end = ms(to);
  while (u < end) {
    const next = Math.min(end, (Math.floor(u / DAY) + 1) * DAY);
    if (!isWeekend(u)) t += next - u;
    u = next;
  }
  return t / 3600000;
}

export const STAGES = ['Learn', 'See', 'Apply', 'Discuss', 'Use'];
export const COHORTS = ['October Consulting Intake', 'October Analyst Intake'];

// Every training is different: each has its own steps. Discuss steps never count toward a hire's percentage.
export const TRAININGS = [
  { id: 'TR-IT', title: 'IT Access & Security Awareness', steps: ['Learn', 'Apply', 'Use'], quizStep: 'Apply', due: { [COHORTS[0]]: '2026-10-09', [COHORTS[1]]: '2026-10-16' }, doc: 'DOC-IT', talkingPoints: [] },
  { id: 'TR-WEL', title: 'Welcome to Apex & Firm Culture', steps: ['Learn', 'See', 'Discuss'], due: { [COHORTS[0]]: '2026-10-09', [COHORTS[1]]: '2026-10-16' }, doc: 'DOC-CO', talkingPoints: ['What has stood out about how the team works so far?', 'Which firm norms are still unclear?', 'Who else should they meet in their first month?'] },
  { id: 'TR-TS', title: 'Timesheets & Project Codes', steps: ['Learn', 'See', 'Apply', 'Discuss', 'Use'], quizStep: 'Apply', due: { [COHORTS[0]]: '2026-10-14', [COHORTS[1]]: '2026-10-21' }, doc: 'DOC-TS', talkingPoints: ['Walk through one week of time entry together.', 'Confirm which project code applies and who approves it.', 'What to do when a code is missing: ask, never substitute another code.'] },
  { id: 'TR-EX', title: 'Expense Basics', steps: ['Learn', 'Apply'], quizStep: 'Apply', due: { [COHORTS[0]]: '2026-10-16', [COHORTS[1]]: '2026-10-23' }, doc: 'DOC-EX', talkingPoints: [] },
  { id: 'TR-STR', title: 'Strategy Deliverable Review', steps: ['Learn', 'See', 'Apply', 'Discuss', 'Use'], quizStep: 'Apply', due: { [COHORTS[0]]: '2026-10-23', [COHORTS[1]]: '2026-10-30' }, doc: 'DOC-ON', talkingPoints: ['Review one real deliverable section together.', 'What does good look like for this client?', 'Agree on where they can apply this next.'] },
];

export const MANAGER = { name: 'Sarah Chen', title: 'Manager, Strategy', initials: 'SC', practice: 'Strategy', projects: ['Northbridge network strategy', 'Halden market entry'], clients: ['Northbridge Logistics', 'Halden Foods'] };

const done = 'Complete';
export function makeSeed() {
  return {
    clock: CLOCK_DEFAULT,
    hires: [
      { id: 'H1', name: 'Maya Thompson', role: 'Consultant, Entry Level', cohort: COHORTS[0], stage: 'First 30 Days', start: '2026-10-05', buddy: 'Alex Kumar', client: 'Northbridge Logistics', lastActive: '2026-10-14T16:30',
        steps: { 'TR-IT': { Learn: done, Apply: { status: done, quiz: 90 }, Use: done }, 'TR-WEL': { Learn: done, See: done }, 'TR-TS': { Learn: done, See: done, Apply: { status: done, quiz: 85 }, Use: { status: 'Blocked', note: 'Missing client engagement code — cannot submit timesheet without the correct project code.' } }, 'TR-EX': { Learn: done, Apply: { status: 'In progress' } } } },
      { id: 'H2', name: 'Ethan Walker', role: 'Consultant, Entry Level', cohort: COHORTS[0], stage: 'First 30 Days', start: '2026-10-05', buddy: 'Buddy (demo)', client: 'Northbridge Logistics', lastActive: '2026-10-14T11:00',
        steps: { 'TR-IT': { Learn: done, Apply: { status: 'Not started' } }, 'TR-WEL': { Learn: done, See: done }, 'TR-TS': { Learn: done, See: done, Apply: { status: done, quiz: 80 }, Use: { status: 'Blocked', note: 'Missing client engagement code — cannot submit timesheet without the correct project code.' } } } },
      { id: 'H7', name: 'Ava Patel', role: 'Analyst, Entry Level', cohort: COHORTS[1], stage: 'Week 1', start: '2026-10-12', buddy: 'Buddy (demo)', client: 'Halden Foods', lastActive: '2026-10-12T09:30',
        steps: { 'TR-IT': { Learn: done, Apply: { status: 'In progress' } } } },
      { id: 'H11', name: 'Lucas Reed', role: 'Analyst, Entry Level', cohort: COHORTS[1], stage: 'Week 1', start: '2026-10-12', buddy: 'Buddy (demo)', client: 'Halden Foods', lastActive: '2026-10-14T15:20',
        steps: { 'TR-IT': { Learn: done, Apply: { status: 'Retake needed', quiz: 58 } }, 'TR-WEL': { Learn: done, See: done } } },
      { id: 'H13', name: 'Nina Alvarez', role: 'Consultant, Entry Level', cohort: COHORTS[0], stage: 'First 30 Days', start: '2026-10-05', buddy: 'Buddy (demo)', client: 'Halden Foods', lastActive: '2026-10-15T10:00',
        steps: { 'TR-IT': { Learn: done, Apply: { status: done, quiz: 95 }, Use: done }, 'TR-WEL': { Learn: done, See: done }, 'TR-TS': { Learn: done, See: done, Apply: { status: done, quiz: 92 }, Use: done }, 'TR-EX': { Learn: done, Apply: { status: done, quiz: 88 } } } },
    ],
    discussions: [
      { id: 'DT-1', hireId: 'H1', trainingId: 'TR-WEL', reached: '2026-10-07', status: 'Complete', when: '2026-10-08T14:00', note: '' },
      { id: 'DT-2', hireId: 'H1', trainingId: 'TR-TS', reached: '2026-10-13', status: 'To schedule' },
      { id: 'DT-3', hireId: 'H2', trainingId: 'TR-WEL', reached: '2026-10-07', status: 'Complete', when: '2026-10-08T15:00', note: '' },
      { id: 'DT-4', hireId: 'H2', trainingId: 'TR-TS', reached: '2026-10-12', status: 'To schedule' },
      { id: 'DT-5', hireId: 'H11', trainingId: 'TR-WEL', reached: '2026-10-14', status: 'To schedule' },
      { id: 'DT-6', hireId: 'H13', trainingId: 'TR-WEL', reached: '2026-10-07', status: 'Complete', when: '2026-10-08T16:00', note: '' },
      { id: 'DT-7', hireId: 'H13', trainingId: 'TR-TS', reached: '2026-10-13', status: 'Scheduled', when: '2026-10-19T10:00' },
    ],
    teamModules: [
      { id: 'TM-1', title: 'Northbridge Project Primer', owner: 'Sarah Chen', description: 'Client background, team norms, and what a first week on Northbridge looks like.' },
      { id: 'TM-2', title: 'Strategy Slide Standards', owner: 'Sarah Chen', description: 'How the Strategy team structures client-ready slides, with before-and-after examples.' },
    ],
    assignments: [{ id: 'A-1', moduleId: 'TM-2', hireId: 'H13', due: '2026-10-22', status: 'In progress' }],
    submissions: [],
    nudges: [],
    autoNudges: [],
    activity: [],
  };
}

// Discuss steps never count, so a hire moving past Discuss is never penalized.
function countable(tr) { return tr.steps.filter((s) => s !== 'Discuss'); }
const stepOf = (h, trId, s) => { const v = h.steps[trId]?.[s]; if (!v) return { status: 'Not started' }; return typeof v === 'string' ? { status: v } : v; };
export const stepState = stepOf;

export function progress(h) {
  let d = 0, t = 0;
  for (const tr of TRAININGS) for (const s of countable(tr)) { t++; if (stepOf(h, tr.id, s).status === done) d++; }
  return { done: d, total: t, pct: Math.round((100 * d) / t) };
}
export function trainingProgress(h, tr) {
  const c = countable(tr); const d = c.filter((s) => stepOf(h, tr.id, s).status === done).length;
  return { done: d, total: c.length, pct: Math.round((100 * d) / c.length), complete: d === c.length };
}
export function teamProgress(hires) {
  const p = hires.map(progress); const d = p.reduce((a, x) => a + x.done, 0), t = p.reduce((a, x) => a + x.total, 0);
  return { done: d, total: t, pct: t ? Math.round((100 * d) / t) : 0 };
}
// Any incomplete training past its due date (shows a chip). Only 3+ business days raises a flag.
export function overdueTrainings(h, clock) {
  return TRAININGS.map((tr) => ({ tr, late: businessDaysLate(tr.due[h.cohort], clock) })).filter(({ tr, late }) => late > 0 && !trainingProgress(h, tr).complete);
}
export function flagReasons(h, clock) {
  const r = [];
  for (const tr of TRAININGS) for (const s of tr.steps) {
    const st = stepOf(h, tr.id, s);
    if (st.status === 'Blocked') r.push({ type: 'blocked', text: `Blocked at ${tr.title} → ${s}: ${st.note}`, trainingId: tr.id, step: s });
    if (st.quiz != null && st.quiz <= 60 && st.status !== done) r.push({ type: 'quiz', text: `Scored ${st.quiz}% on the ${tr.title} quiz (60% or lower)`, trainingId: tr.id, step: s });
  }
  for (const { tr, late } of overdueTrainings(h, clock)) if (late >= 3) r.push({ type: 'overdue', text: `${tr.title} is ${late} business days overdue`, trainingId: tr.id });
  const hrs = weekdayHoursBetween(h.lastActive, clock);
  if (hrs >= 72) r.push({ type: 'inactive', text: `Inactive for ${Math.floor(hrs)} hours, not counting weekends` });
  return r;
}
export const isFlagged = (h, clock) => flagReasons(h, clock).length > 0;

// Discuss task: due 2 business days after the hire reaches it. Never flags the hire and never blocks them.
export function discussionView(t, clock) {
  const due = addBusinessDays(t.reached, 2);
  const late = t.status === 'To schedule' ? businessDaysLate(due, clock) : 0;
  return { ...t, due, late, escalated: late > 10 };
}
// Idempotent. Creates one simulated auto-nudge per discussion that is over 10 business days late and still unscheduled.
export function applyAutoNudges(state) {
  const have = new Set(state.autoNudges.map((n) => n.discussionId));
  for (const t of state.discussions) {
    const v = discussionView(t, state.clock);
    if (v.escalated && !have.has(t.id)) state.autoNudges.push({ id: 'AN-' + t.id, discussionId: t.id, hireId: t.hireId, to: MANAGER.name, date: state.clock, late: v.late });
  }
  return state;
}
// Where the team is stuck: the blocked, retake-needed, or first unfinished step of a training overdue 3+ business days.
export function stuckPoints(hires, clock) {
  const out = new Map();
  const add = (tr, s, h, reason) => { const k = tr.id + '|' + s; if (!out.has(k)) out.set(k, { trainingId: tr.id, title: tr.title, step: s, rows: [] }); out.get(k).rows.push({ hireId: h.id, name: h.name, reason }); };
  for (const h of hires) for (const tr of TRAININGS) {
    const steps = countable(tr);
    for (const s of steps) { const st = stepOf(h, tr.id, s); if (st.status === 'Blocked') add(tr, s, h, 'Blocked'); if (st.status === 'Retake needed') add(tr, s, h, `Quiz ${st.quiz}%`); }
    const late = businessDaysLate(tr.due[h.cohort], clock);
    if (late >= 3 && !trainingProgress(h, tr).complete) { const s = steps.find((x) => stepOf(h, tr.id, x).status !== done); const st = stepOf(h, tr.id, s); if (st.status !== 'Blocked' && st.status !== 'Retake needed') add(tr, s, h, `${late} business days overdue`); }
  }
  return [...out.values()].sort((a, b) => b.rows.length - a.rows.length);
}

// Training catalog for the Training Hub and AI recommendations. Fictional.
export const CATALOG = [
  { id: 'TRN-01', title: 'Logistics Network Fundamentals', practice: 'Strategy', tags: ['logistics', 'network'], clients: ['Northbridge Logistics'], projects: ['Northbridge network strategy'], added: '2026-10-13' },
  { id: 'TRN-02', title: 'Market-Entry Sizing Workshop', practice: 'Strategy', tags: ['market entry', 'sizing'], clients: ['Halden Foods'], projects: ['Halden market entry'], added: '2026-10-08' },
  { id: 'TRN-03', title: 'Food & Beverage Sector Primer', practice: 'Strategy', tags: ['consumer'], clients: ['Halden Foods'], projects: [], added: '2026-09-02' },
  { id: 'TRN-04', title: 'Client Interview Basics', practice: 'All', tags: ['client skills'], clients: [], projects: [], added: '2026-10-12' },
  { id: 'TRN-05', title: 'Hypothesis-Driven Problem Solving', practice: 'Strategy', tags: ['problem solving'], clients: [], projects: [], added: '2026-08-18' },
  { id: 'TRN-06', title: 'Excel for Consultants', practice: 'All', tags: ['tools'], clients: [], projects: [], added: '2026-06-30' },
  { id: 'TRN-07', title: 'Cloud Migration Essentials', practice: 'Technology', tags: ['cloud'], clients: [], projects: [], added: '2026-10-14' },
  { id: 'TRN-08', title: 'Process Mapping Foundations', practice: 'Operations', tags: ['process'], clients: [], projects: [], added: '2026-10-09' },
];
// New = added in the 14 calendar days before the clock. Recommended = new AND (Strategy-specific or firm-wide). Client/project match ranks first.
export function recommendations(clock, mgr = MANAGER) {
  const now = ms(clock.slice(0, 10));
  return CATALOG.map((t) => {
    const age = (now - ms(t.added)) / DAY; const isNew = age >= 0 && age <= 14;
    const clients = t.clients.filter((c) => mgr.clients.includes(c)); const projects = t.projects.filter((p) => mgr.projects.includes(p));
    const score = clients.length + projects.length;
    const fits = t.practice === mgr.practice || t.practice === 'All';
    const why = score ? `Matches ${[...clients, ...projects].join(' and ')}` : t.practice === 'All' ? 'New firm-wide training' : `New for ${mgr.practice}`;
    return { ...t, isNew, fits, score, why };
  }).filter((t) => t.isNew && t.fits).sort((a, b) => b.score - a.score || (a.added < b.added ? 1 : -1));
}

// Question activity is stored only as totals. No hire is attached to any question, so nothing can reveal who asked.
export const QUESTION_STATS = {
  all: [['Timesheet submission', 7, false], ['Expense', 6, false], ['Benefits deadline', 4, false], ['Dress code', 4, true], ['Missing client code', 2, true], ['Timesheet deadline', 2, false]],
  similar: [['Timesheet submission', 5, false], ['Dress code', 3, true], ['Missing client code', 2, true], ['Expense', 2, false]],
  team: [['Timesheet submission', 4, false], ['Missing client code', 2, true], ['Expense', 2, false], ['Dress code', 1, true]],
};
// In "My team", a topic with fewer than 2 questions shows "Fewer than 2", because one count could identify a person.
export const questionCount = (scope, n) => (scope === 'team' && n < 2 ? 'Fewer than 2' : String(n));
// Fictional benchmark for comparison, labeled as a fixture in the UI. No hire names are ever shown with it.
export const BENCHMARK = { [COHORTS[0]]: 64, [COHORTS[1]]: 31 };
