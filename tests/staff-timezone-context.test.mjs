import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import Module from 'node:module';
import React from 'react';
import {renderToString} from 'react-dom/server';
const mod=new Module('timezone-context');mod.filename='/synthetic/timezone-context.js';mod.paths=Module._nodeModulePaths(process.cwd());
const original=mod.require.bind(mod);mod.require=id=>id==='./domain'?{displayDate:(_value,timezone)=>timezone}:original(id);
mod._compile(ts.transpile(fs.readFileSync(new URL('../app/admin/display-timezone.tsx',import.meta.url),'utf8'),{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}),mod.filename);
const {StaffTimezoneProvider,useStaffDate}=mod.exports;
function Screen(){return React.createElement('span',null,useStaffDate()('2030-01-01T00:00:00Z'));}
test('server renders isolate account timezones and legacy sessions default to Karachi',()=>{
 const view=React.createElement('div',null,React.createElement(StaffTimezoneProvider,{timezone:'Europe/London'},React.createElement(Screen)),React.createElement(StaffTimezoneProvider,{timezone:'Asia/Karachi'},React.createElement(Screen)),React.createElement(StaffTimezoneProvider,null,React.createElement(Screen)));
 assert.equal(renderToString(view),'<div><span>Europe/London</span><span>Asia/Karachi</span><span>Asia/Karachi</span></div>');
});
