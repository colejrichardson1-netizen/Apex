import assert from 'node:assert';
import * as c from './core.mjs';
const s = c.makeSeed(); const clk = c.CLOCK_DEFAULT; const by = (n) => s.hires.find((h) => h.name.startsWith(n));
// date helpers
assert.equal(new Date(Date.UTC(2026, 9, 15)).getUTCDay(), 4); // Oct 15 2026 is Thursday
assert.equal(new Date(Date.UTC(2026, 10, 2)).getUTCDay(), 1); // Nov 2 2026 is Monday
assert.equal(c.businessDaysLate('2026-10-09', clk), 4);
assert.equal(c.businessDaysLate('2026-10-14', clk), 1);
assert.equal(c.businessDaysLate('2026-10-16', clk), 0);
assert.equal(c.weekdayHoursBetween('2026-10-09T17:00', '2026-10-13T17:00'), 48); // Fri 5pm to Tue 5pm skips the weekend
assert.equal(c.addBusinessDays('2026-10-15', 2), '2026-10-19');
// progress
const pct = Object.fromEntries(s.hires.map((h) => [h.name, c.progress(h).pct])); console.log(pct, c.teamProgress(s.hires));
assert.deepEqual(pct, { 'Maya Thompson': 60, 'Ethan Walker': 40, 'Ava Patel': 7, 'Lucas Reed': 20, 'Nina Alvarez': 73 });
assert.equal(c.teamProgress(s.hires).pct, 40);
// flags
for (const h of s.hires) console.log(h.name, c.flagReasons(h, clk).map((r) => r.type + ': ' + r.text));
const types = (n) => c.flagReasons(by(n), clk).map((r) => r.type).sort();
assert.deepEqual(types('Maya'), ['blocked']);
assert.deepEqual(types('Ethan'), ['blocked', 'overdue']);
assert.deepEqual(types('Ava'), ['inactive']);
assert.deepEqual(types('Lucas'), ['quiz']);
assert.deepEqual(types('Nina'), []);
assert.equal(s.hires.filter((h) => c.isFlagged(h, clk)).length, 4);
assert.equal(s.hires.flatMap((h) => c.overdueTrainings(h, clk)).length, 3);
// discussions
const dv = s.discussions.map((t) => c.discussionView(t, clk)); console.log(dv.map((d) => [d.id, d.status, d.due, d.late]));
assert.equal(dv.filter((d) => d.status === 'To schedule').length, 3);
assert.deepEqual(dv.filter((d) => d.escalated), []);
// stuck
const st = c.stuckPoints(s.hires, clk); console.log(JSON.stringify(st.map((x) => [x.title, x.step, x.rows.map((r) => r.name + ' / ' + r.reason)])));
assert.equal(st[0].rows.length, 2);
// later clock: auto nudges
let later = c.makeSeed(); later.clock = c.CLOCK_LATER; c.applyAutoNudges(later); console.log(later.autoNudges);
assert.equal(later.autoNudges.length, 3);
c.applyAutoNudges(later); assert.equal(later.autoNudges.length, 3); // idempotent
// scheduling Maya first prevents hers
let sch = c.makeSeed(); sch.discussions.find((d) => d.id === 'DT-2').status = 'Scheduled'; sch.clock = c.CLOCK_LATER; c.applyAutoNudges(sch);
assert.deepEqual(sch.autoNudges.map((n) => n.discussionId).sort(), ['DT-4', 'DT-5']);
// discussion completion does not change pct
const before = c.progress(by('Maya')).pct; s.discussions.find((d) => d.id === 'DT-2').status = 'Complete'; assert.equal(c.progress(by('Maya')).pct, before);
// recs
const r = c.recommendations(clk); console.log(r.map((x) => [x.id, x.title, x.why]));
assert.ok(!r.some((x) => ['TRN-07', 'TRN-08'].includes(x.id)));
assert.equal(r[0].id, 'TRN-01');
assert.equal(c.questionCount('team', 1), 'Fewer than 2');
console.log('ALL PASS');
