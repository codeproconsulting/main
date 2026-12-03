import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {Readable} from 'node:stream';
import {inspectGhostMedia,publicIPv4,verifyImageStream} from '../scripts/ghost-media-check.mjs';

test('media review blocks private, reserved and malformed network addresses',()=>{
 for(const address of ['127.0.0.1','10.1.2.3','169.254.169.254','100.64.0.1','192.168.1.1','198.51.100.1','::1','invalid'])assert.equal(publicIPv4(address),false);
 assert.equal(publicIPv4('8.8.8.8'),true);
});
test('media review pins public IPv4 and classifies responses without exposing URLs',async()=>{
 const images=['image','redirect','denied','type','missing'].map(path=>({url:`https://media.example.invalid/${path}?token=synthetic-secret`}));let calls=0;
 const result=await inspectGhostMedia({images},['media.example.invalid'],{dns:async()=>['127.0.0.1','8.8.8.8'],request:async(url,address)=>{assert.equal(address,'8.8.8.8');calls++;return ({'/image':{status:200,type:'image/png'},'/redirect':{status:302,type:''},'/denied':{status:403,type:''},'/type':{status:200,type:'text/html'},'/missing':{status:404,type:''}})[url.pathname];}});
 assert.deepEqual(result.counts,{image:1,redirect:1,denied:1,unexpected_type:1,http_error:1});assert.equal(calls,5);assert.equal(result.checksRights,false);assert.equal(result.checksContent,false);assert.doesNotMatch(JSON.stringify(result),/synthetic-secret|example\.invalid/);
});
test('media review does not request disallowed hosts, credentials, redirects or private DNS',async()=>{
 let calls=0;const images=[{url:'https://elsewhere.invalid/a'},{url:'http://media.example.invalid/a'},{url:'https://user:synthetic-secret@media.example.invalid/a'},{url:'https://media.example.invalid/a'}];
 const result=await inspectGhostMedia({images},['media.example.invalid'],{dns:async()=>['10.0.0.1'],request:async()=>{calls++;return {status:200,type:'image/png'};}});
 assert.equal(calls,0);assert.equal(result.counts.blocked,4);await assert.rejects(()=>inspectGhostMedia({images},['*.example.invalid']),/allowlist/);
});
test('CLI saves a new private report without emitting URLs or overwriting existing files',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'ghost-media-check-'));
 try{const input=join(directory,'input.json'),output=join(directory,'report.json');await writeFile(input,JSON.stringify({images:[{url:'https://other.invalid/a?token=synthetic-secret'}]}));const args=['scripts/check-ghost-media.mjs',input,output,'allowed.invalid'];const first=spawnSync(process.execPath,args,{encoding:'utf8'});assert.equal(first.status,0);assert.doesNotMatch(first.stdout+first.stderr,/synthetic-secret|other\.invalid/);assert.equal(JSON.parse(await readFile(output,'utf8')).counts.blocked,1);const second=spawnSync(process.execPath,args,{encoding:'utf8'});assert.equal(second.status,2);}
 finally{await rm(directory,{recursive:true,force:true});}
});
test('bounded byte review checks declared type and signature without retaining image bytes',async()=>{
 const png=Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,1,2]);
 const valid=await verifyImageStream(Readable.from([png.subarray(0,4),png.subarray(4)]),'image/png',png.length);assert.equal(valid.category,'signature_match');assert.equal(valid.bytes,png.length);assert.match(valid.sha256,/^[a-f0-9]{64}$/);assert.equal('data' in valid,false);
 assert.equal((await verifyImageStream(Readable.from([png]),'image/jpeg',png.length)).category,'signature_mismatch');
 assert.equal((await verifyImageStream(Readable.from([png]),'image/svg+xml',png.length)).category,'unsupported_type');
 assert.equal((await verifyImageStream(Readable.from([png]),'image/png',100,8)).category,'oversize');
 assert.equal((await verifyImageStream(Readable.from([png]),'image/png',NaN,8)).category,'oversize');
 for(const [type,bytes] of [['image/jpeg',Buffer.from([0xff,0xd8,0xff])],['image/gif',Buffer.from('GIF89a')],['image/webp',Buffer.from('RIFF0000WEBP')],['image/avif',Buffer.from('0000ftypavif')]])assert.equal((await verifyImageStream(Readable.from([bytes]),type,bytes.length)).category,'signature_match');
});
test('signature mode preserves only bounded metadata and never claims reuse rights',async()=>{
 const result=await inspectGhostMedia({images:[{url:'https://media.example.invalid/image?token=synthetic-secret'}]},['media.example.invalid'],{mode:'signature',dns:async()=>['8.8.8.8'],request:async()=>({status:200,type:'image/png',category:'signature_match',bytes:10,sha256:'a'.repeat(64)})});
 assert.equal(result.checksContent,true);assert.equal(result.checksRights,false);assert.equal(result.results[0].bytes,10);assert.doesNotMatch(JSON.stringify(result),/synthetic-secret|example\.invalid/);
});
