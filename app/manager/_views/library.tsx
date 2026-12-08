import React,{useState} from 'react';
import {AlertCircle,ArrowLeft,ArrowRight,BookOpen,Search} from 'lucide-react';
import {DOCS,DOC_CATEGORIES,categoryOf,GAP_DRESS} from '@/app/manager/docs.mjs';
import {Badge,Empty} from './shared';
export function Library({openDoc}:{openDoc:(id:string)=>void}){
 const [search,setSearch]=useState('');const [category,setCategory]=useState('');
 const docs=DOCS.filter(d=>(!category||categoryOf(d.id)===category)&&JSON.stringify(d).toLowerCase().includes(search.toLowerCase()));
 return <><div className="tools library-tools"><label className="search standalone"><Search size={16}/><input placeholder="Search resources, owners, or passages…" aria-label="Search resources" value={search} onChange={e=>setSearch(e.target.value)}/></label><select aria-label="Category" value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{Object.keys(DOC_CATEGORIES).map(c=><option key={c}>{c}</option>)}</select></div>
 <div className="doc-list">{docs.map(d=><section className="panel doc-card" key={d.id}><span className="doc-icon"><BookOpen size={20}/></span><div><span className="eyebrow">{d.id} · FICTIONAL DEMO POLICY</span><h2>{d.title}</h2><p>{d.owner} · v{d.version} · Reviewed {d.review}</p><span className="muted small">{categoryOf(d.id)} · Fictional demo policy · Read-only</span></div><button className="button" onClick={()=>openDoc(d.id)}>Open <ArrowRight size={14}/></button></section>)}</div>
 {!docs.length&&<section className="panel"><Empty text="No resources match. Clear the search or choose another category."/></section>}
 <div className="gap-note"><AlertCircle size={18}/><div><strong>{GAP_DRESS.title}</strong><p>No approved source is available. Ask Apex should surface this gap and suggest a human next step.</p></div></div></>
}
export function DocView({id,onBack}:{id:string,onBack?:()=>void}){
 const d=DOCS.find(x=>x.id===id);if(!d)return null;
 return <><span className="eyebrow">{d.id} · FICTIONAL DEMO POLICY</span><h2 className="dialog-title">{d.title}</h2><p className="muted">{d.owner} · v{d.version} · Reviewed {d.review}</p><p className="muted small">{categoryOf(d.id)} · Applies to {d.practices.join(', ')} · {d.stages.join(', ')}</p><Badge>Read-only · Managed by Talent Development</Badge>
 {d.sections.map(s=><section className="policy-section" key={s.id}><h3>{s.id}: {s.title}</h3><p>{s.text}</p></section>)}
 {onBack&&<button className="button" onClick={onBack}><ArrowLeft size={14}/>Back to profile</button>}</>
}
