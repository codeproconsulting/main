import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import path from 'node:path';import {execFile} from 'node:child_process';import {promisify} from 'node:util';
import {compareExports} from '../scripts/espo-compare-exports.mjs';
const before='id,name,notes\nA,Synthetic,unchanged\nB,Synthetic,before\nC,Synthetic,removed\n',after='id,name,notes\nD,Synthetic,added\nB,Synthetic,after\nA,Synthetic,unchanged\n';
test('compares source identity and complete row values without leaking customer data',()=>{
 const result=compareExports(before,after,{idColumn:1});assert.deepEqual(result,{before:3,after:3,unchanged:1,changed:1,added:1,removed:1});assert.ok(!JSON.stringify(result).includes('Synthetic'));
});
test('rejects incompatible headers, missing or duplicate identities and malformed CSV',()=>{
 assert.throws(()=>compareExports(before,'id,other\nA,x\n',{idColumn:1}));assert.throws(()=>compareExports(before,'id,name,notes\nA,x,y\nA,z,q\n',{idColumn:1}));assert.throws(()=>compareExports(before,'id,name,notes\n ,x,y\n',{idColumn:1}));assert.throws(()=>compareExports(before,'id,name,notes\nA,"x,y\n',{idColumn:1}));
});
test('command prints aggregate results only',async()=>{const dir=await mkdtemp(path.join(tmpdir(),'espo-compare-'));try{const a=path.join(dir,'a.csv'),b=path.join(dir,'b.csv');await writeFile(a,before);await writeFile(b,after);const result=await promisify(execFile)(process.execPath,['scripts/espo-compare-exports.mjs','--before',a,'--after',b,'--id-column','1']);assert.equal(JSON.parse(result.stdout).changed,1);assert.ok(!result.stdout.includes('Synthetic'));}finally{await rm(dir,{recursive:true,force:true});}});
