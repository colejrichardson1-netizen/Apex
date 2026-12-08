// Only user-visible issue fields travel with a role-scoped demo question.
// History, confirmations and actions can contain unscoped free text.
const fieldLimits = {title:300, topic:150, status:80, owner:200, note:4000,
  category:100, decisionOwner:200, dependency:4000, nextUpdateAt:80, closureRequirement:4000};

export function scopedIssueContext(issues, hireIds) {
  return issues.filter(issue => issue.hires.length && issue.hires.every(id => hireIds.includes(id)))
    .map(issue => ({
      id:issue.id, hires:issue.hires,
      ...Object.fromEntries(Object.keys(fieldLimits).filter(field => typeof issue[field] === 'string')
        .map(field => [field, issue[field]]))
    }));
}

export function applyIssueContext(state, issues, allowedIds) {
  if (issues === undefined) return;
  if (!Array.isArray(issues) || issues.length > 60) throw Error('Invalid issue context');
  const seen = new Set();
  const current = issues.map(issue => {
    if (!issue || !/^I(?:[12]|-[\w-]{1,12})$/.test(issue.id) || seen.has(issue.id) ||
        !Array.isArray(issue.hires) || !issue.hires.length || issue.hires.length > allowedIds.length ||
        issue.hires.some(id => !allowedIds.includes(id)) || !['Open','In progress','Resolved'].includes(issue.status))
      throw Error('Invalid or out-of-scope issue');
    seen.add(issue.id);
    const original = state.issues.find(row => row.id === issue.id);
    if (original && (original.hires.length !== issue.hires.length || !original.hires.every(id => issue.hires.includes(id))))
      throw Error('Issue membership cannot be changed');
    for (const [field,limit] of Object.entries(fieldLimits))
      if (issue[field] !== undefined && (typeof issue[field] !== 'string' || issue[field].length > limit))
        throw Error('Invalid issue field');
    if (!issue.title || !issue.topic) throw Error('Missing issue title or topic');
    return {...scopedIssueContext([issue], allowedIds)[0], doc:original?.doc ?? null};
  });
  state.issues = current;
}
