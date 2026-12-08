import {makeSeed} from './core.js';
import {normalizeWorkflowState} from './issue-workflow.js';
export const DEMO_STORAGE='apex-daniel-replica-v1';
export function loadDemoState(){try{const s=JSON.parse(window.localStorage.getItem(DEMO_STORAGE)||'null');if(s?.hires?.length&&s.issues&&s.questions)return normalizeWorkflowState(s)}catch{}return normalizeWorkflowState(makeSeed())}
export function saveDemoState(s){const next=normalizeWorkflowState(s);window.localStorage.setItem(DEMO_STORAGE,JSON.stringify(next));window.dispatchEvent(new Event('apex-demo-state'));return next}
export function observeDemoState(fn){const sync=()=>fn(loadDemoState());const onStorage=e=>{if(e.key===DEMO_STORAGE)sync()};window.addEventListener('storage',onStorage);window.addEventListener('apex-demo-state',sync);window.addEventListener('focus',sync);return()=>{window.removeEventListener('storage',onStorage);window.removeEventListener('apex-demo-state',sync);window.removeEventListener('focus',sync)}}
