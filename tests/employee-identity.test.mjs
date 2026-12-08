import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseDirectory,resolveEmployee} from '../lib/employee-identity.ts';

const DIRECTORY=JSON.stringify({'Maya@Example.com':'H1','ava@example.com':'H7'});

test('demo mode accepts a well-formed persona and labels it', ()=>{
assert.deepEqual(resolveEmployee(null,'H1',undefined),{identity:{hireId:'H1',source:'demo-persona'}});
assert.equal(resolveEmployee(null,'../H1',undefined).status,400);
assert.equal(resolveEmployee(null,undefined,'').status,400);
});

test('with a directory, the signed-in email decides the hire', ()=>{
assert.deepEqual(resolveEmployee('maya@example.com',null,DIRECTORY).identity,{hireId:'H1',source:'directory'});
assert.deepEqual(resolveEmployee('MAYA@example.com','H1',DIRECTORY).identity,{hireId:'H1',source:'directory'});
});

test('with a directory, a browser cannot pick another hire', ()=>{
const r=resolveEmployee('maya@example.com','H7',DIRECTORY);
assert.equal(r.status,403);assert.match(r.error,/only access your own/);
});

test('with a directory, unknown or anonymous users are refused', ()=>{
assert.equal(resolveEmployee('daniel@example.com','H1',DIRECTORY).status,403);
assert.equal(resolveEmployee(null,'H1',DIRECTORY).status,401);
});

test('a malformed directory fails closed', ()=>{
assert.equal(parseDirectory('{not json'),'invalid');
assert.equal(parseDirectory('{"a@b.c":"admin"}'),'invalid');
assert.equal(parseDirectory('["H1"]'),'invalid');
assert.equal(resolveEmployee('maya@example.com','H1','{not json').status,500);
assert.equal(parseDirectory('  '),null);
});
