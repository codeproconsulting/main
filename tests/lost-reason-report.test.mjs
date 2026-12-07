import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import ts from 'typescript';import Module from 'node:module';import {lostReasons} from '../app/admin/lead-qualification.ts';
const mod=new Module('lost-reason-report');mod.filename='/synthetic/lost-reason-report.js';mod.require=id=>id==='./lead-qualification'?{lostReasons}:Module.prototype.require.call(mod,id);mod._compile(ts.transpile(fs.readFileSync(new URL('../app/admin/lost-reason-report.ts',import.meta.url),'utf8'),{module:ts.ModuleKind.CommonJS}),mod.filename);const {lostReasonCategory,lostReasonReportLimit}=mod.exports;
test('lost reason report groups only valid structured reasons and never needs free text',()=>{
 assert.equal(lostReasonReportLimit,500);
 assert.equal(lostReasonCategory({leadId:'lead',version:2,lostReason:'cost',details:'private'},'lead'),'cost');
 assert.equal(lostReasonCategory(null,'lead'),'missing');
 for(const bad of [{leadId:'other',version:1,lostReason:'cost'},{leadId:'lead',version:0,lostReason:'cost'},{leadId:'lead',version:1,lostReason:'unexpected'},{}])assert.equal(lostReasonCategory(bad,'lead'),'invalid');
});
