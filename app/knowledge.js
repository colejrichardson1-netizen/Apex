import documents from '../knowledge/gitlab-documents.json' with {type:'json'};
export const KNOWLEDGE_DOCUMENTS=documents;
export const KNOWLEDGE_BOUNDARY={id:'GAP-KNOWLEDGE',kind:'gap',title:'Reference collection boundary',text:'GitLab excerpts describe GitLab practices only, not approved fictional Apex policy. Actual search-query logs and live user behavior are unavailable; seeded question events are not searches or evidence of training effectiveness. No Apex LevelUp/ProofPoint/Compass deployment, reimbursement amounts, buddy replacement procedure, benefits deadline, or additional training assignments is established by these imports. Apex checklist records and existing fictional policy passages remain authoritative for this demo. If an Apex answer is absent, say that guidance is unavailable and suggest confirmation from the appropriate Apex owner; do not direct Apex employees to GitLab internal systems or contacts.'};
export function permittedDocuments(role='talent_development',filters={}) {
 return documents.filter(d=>d.status==='active'&&d.roles.includes(role)&&(!filters.practice||d.practices.includes(filters.practice))&&(!filters.stage||d.stages.includes(filters.stage))).map(d=>({...d,sections:d.sections.filter(s=>s.roles.includes(role))}));
}
export function knowledgeEvidence(question,role='talent_development',filters={}) {
 const q=String(question).toLowerCase();
 const matched=permittedDocuments(role,filters).map(d=>({d,score:d.keywords.reduce((n,k)=>n+(new RegExp('\\b'+k.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:s|d|ed)?\\b').test(q)?1:0),0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.d.id.localeCompare(b.d.id)).slice(0,3);
 // Small deterministic collection, transparent lexical ranking; no embeddings or generated source text.
 return matched.flatMap(({d,score})=>d.sections.map(s=>({id:s.id,doc:d.id,kind:'external_reference',title:'GitLab reference · '+d.title+' · '+s.title,text:s.text,sourceType:d.sourceType,organization:d.organization,sourceUrl:d.sourceUrl,attribution:d.attribution,license:d.license,modificationNotice:d.modificationNotice,importedAt:d.importedAt,reviewedAt:d.reviewedAt,retrievalReason:'Keyword overlap: '+score,policyStatus:'External reference; not Apex policy'})));
}
