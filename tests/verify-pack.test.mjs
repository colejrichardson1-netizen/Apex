import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {CASE_PACK} from '../app/case-data.js';
test('portable case data exactly matches the editable JSON record',()=>{
 const p=JSON.parse(fs.readFileSync(new URL('../app/realistic-evidence.json',import.meta.url),'utf8'));
 assert.deepEqual(CASE_PACK,p);
});
