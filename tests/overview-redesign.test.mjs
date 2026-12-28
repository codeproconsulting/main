import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import Module from 'node:module';
import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';

globalThis.IS_REACT_ACT_ENVIRONMENT=true;
let fixture;
const mod=new Module('overview-redesign');
mod.filename='/synthetic/overview-redesign.js';
mod.paths=Module._nodeModulePaths(process.cwd());
const original=mod.require.bind(mod);
const stub=tag=>({children,...props})=>React.createElement(tag,props,children);
mod.require=id=>id==='react-router'?{useLoaderData:()=>fixture,Link:({children,to,...props})=>React.createElement('a',{...props,href:to},children)}:id==='./display-timezone'?{useStaffDate:()=>value=>value}:id==='./domain'?{canUseCRM:s=>s.role==='counselor',canEditContent:s=>s.role==='editor'}:id==='./ui'?{PageHeading:({title})=>React.createElement('h1',null,title),Badge:stub('span'),Empty:({title,children})=>React.createElement('div',null,React.createElement('h3',null,title),children)}:id.startsWith('./')||id.startsWith('~/')?{}:original(id);
mod._compile(ts.transpile(fs.readFileSync(new URL('../app/admin/overview.tsx',import.meta.url),'utf8'),{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}),mod.filename);
const Overview=mod.exports.default;
async function render(data){fixture=data;let view;await act(async()=>{view=TestRenderer.create(React.createElement(Overview));});return view;}
const base={leads:[],total:0,tasks:[],tasksHaveMore:false,postCount:0,reminders:undefined,documentExpiryAvailable:false};
test('counsellor overview places follow-ups before recent enquiries and retains partial count scope',async()=>{
 const view=await render({...base,staff:{name:'Synthetic staff',role:'counselor'},tasksHaveMore:true,tasks:[{$id:'task1',leadId:'lead1',title:'Synthetic follow-up',dueAt:'2020-01-01T10:00:00Z'}],reminders:{unread:2,partial:true}});
 const output=JSON.stringify(view.toJSON());
 assert.ok(output.indexOf('Next follow-ups')<output.indexOf('Recent enquiries'));
 assert.ok(output.indexOf('Next follow-ups')<output.indexOf('Workspace summary'), 'work precedes secondary metrics in reading order');
 assert.match(output,/At least /);assert.match(output,/first 100 stored notices/);assert.match(output,/\/admin\/leads\/lead1/);assert.match(output,/\/admin\/tasks/);
 await act(async()=>view.unmount());
});
test('editor overview offers publishing without counsellor or reminder sections',async()=>{
 const view=await render({...base,staff:{name:'Synthetic editor',role:'editor'},postCount:3});
 const output=JSON.stringify(view.toJSON());
 assert.match(output,/Open blog studio/);assert.match(output,/\/admin\/blogs/);assert.doesNotMatch(output,/Next follow-ups|Recent enquiries|Unread reminders/);
 await act(async()=>view.unmount());
});
test('overview reclaims the reminder column only when that feature is absent',async()=>{
 for(const [reminders,expected] of [[undefined,true],[null,false],[{unread:0,partial:false},false]]){
  const view=await render({...base,staff:{name:'Synthetic staff',role:'counselor'},reminders});
  const grid=view.root.find(x=>typeof x.props.className==='string'&&x.props.className.includes('crm-overview-grid'));
  assert.equal(grid.props.className.includes('crm-overview-no-reminders'),expected);
  if(reminders!==undefined)assert.match(JSON.stringify(view.toJSON()),/Unread reminders/);
  await act(async()=>view.unmount());
 }
});

test('one unread reminder uses a singular label when follow-ups are empty',async()=>{
 const view=await render({...base,staff:{name:'Synthetic staff',role:'counselor'},reminders:{unread:1,partial:false}});
 const output=JSON.stringify(view.toJSON());
 assert.match(output,/No open follow-ups/);
 const section=view.root.find(x=>x.props['aria-labelledby']==='overview-reminders');
 assert.equal(section.findByType('p').children.join(''),'1 current unread reminder.');
 await act(async()=>view.unmount());
});

test('overview totals use the scoped queue and a frozen cutoff, including an empty visible page',async()=>{
 const asOf='2030-01-01T00:00:00.000Z';
 for(const partial of [true,false]){
   const view=await render({...base,staff:{role:'counselor'},tasksHaveMore:true,
     counts:{scope:'mine',open:178,overdue:47,nextDay:15,partial,asOf}});
   const nav=view.root.findByProps({'aria-label':'Follow-up totals'});
   assert.equal(nav.findAllByType('a').length,3);
   assert.equal(new URL(nav.findAllByType('a')[1].props.href,'https://unit.invalid').searchParams.get('asOf'),asOf);
   assert.equal(nav.findAllByType('strong')[0].children.join(''),partial?'178+':'178');
   assert.match(JSON.stringify(view.toJSON()),/Check the next page/);
   assert.equal(JSON.stringify(view.toJSON()).includes('Minimum counts'),partial);
   await act(async()=>view.unmount());
 }
});
