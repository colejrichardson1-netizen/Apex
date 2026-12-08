// Discuss never holds a hire back: an unscheduled (or overdue, or auto-nudged) manager meeting
// must not stop a hire from finishing later steps, completing a training, or clearing a flag.
// Kept separate from core.test.mjs, which is the spec's Appendix B verbatim.
import assert from 'node:assert';
import * as c from './core.mjs';
const TS = c.TRAININGS.find((t) => t.id === 'TR-TS'); const STR = c.TRAININGS.find((t) => t.id === 'TR-STR');

// Maya: her Timesheets discussion (DT-2) stays "To schedule" while she finishes the Use step after it.
const s = c.makeSeed(); const maya = s.hires.find((h) => h.id === 'H1');
maya.steps['TR-TS'].Use = 'Complete';
assert.equal(s.discussions.find((d) => d.id === 'DT-2').status, 'To schedule');
assert.deepEqual(c.trainingProgress(maya, TS), { done: 4, total: 4, pct: 100, complete: true });
assert.equal(c.progress(maya).pct, 67); // 10 of 15 counted steps; Discuss is not one of them
assert.deepEqual(c.flagReasons(maya, s.clock), []); // the block was her only flag; the open meeting adds none
assert.ok(!c.overdueTrainings(maya, s.clock).some(({ tr }) => tr.id === 'TR-TS'));
assert.ok(!c.stuckPoints(s.hires, s.clock).some((p) => p.rows.some((r) => r.hireId === 'H1') && p.trainingId === 'TR-TS'));

// A hire can complete a whole Learn → See → Apply → Discuss → Use training with no meeting record at all.
const nina = s.hires.find((h) => h.id === 'H13');
nina.steps['TR-STR'] = { Learn: 'Complete', See: 'Complete', Apply: { status: 'Complete', quiz: 90 }, Use: 'Complete' };
assert.ok(!s.discussions.some((d) => d.hireId === 'H13' && d.trainingId === 'TR-STR'));
assert.equal(c.trainingProgress(nina, STR).complete, true);
assert.equal(c.progress(nina).pct, 100);

// 12 business days later the meeting is escalated to the manager, but the hire is still not flagged for it.
s.clock = c.CLOCK_LATER; c.applyAutoNudges(s);
assert.ok(s.autoNudges.some((n) => n.discussionId === 'DT-2'));
assert.ok(!c.flagReasons(maya, s.clock).some((r) => /discuss/i.test(r.text)));
assert.equal(c.trainingProgress(maya, TS).complete, true);
console.log('DISCUSS NEVER BLOCKS: ALL PASS');
