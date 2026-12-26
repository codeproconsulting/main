import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import Module from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as domain from '../app/admin/domain.ts';
import TestRenderer,{act} from 'react-test-renderer';

globalThis.IS_REACT_ACT_ENVIRONMENT=true;
let fixture, narrow=false;
const media={get matches(){return narrow;},addEventListener(){},removeEventListener(){}};
let mainFocused=0;globalThis.document={getElementById:id=>id==='crm-main-content'?{focus(){mainFocused++;}}:null};globalThis.window={matchMedia:()=>media,location:{origin:'https://crm.example.invalid'}};
const mod=new Module('workspace-shell');mod.filename='/synthetic/workspace-shell.js';mod.paths=Module._nodeModulePaths(process.cwd());
const original=mod.require.bind(mod), passthrough=({children})=>React.createElement(React.Fragment,null,children);
mod.require=id=>id==='react-router'?{useLoaderData:()=>fixture,useLocation:()=>({pathname:fixture.pathname||'/admin'}),NavLink:({children,to,...props})=>React.createElement('a',{...props,href:to},children),Form:({children,...props})=>React.createElement('form',props,children),Outlet:()=>React.createElement('div',null,'Workspace content')}:id==='./display-timezone'?{StaffTimezoneProvider:passthrough}:id==='./ui'?{WorkspaceBrand:()=>React.createElement('span',null,'ProConsulting')}:id==='./domain'?domain:id.startsWith('./')||id.startsWith('~/')?{}:original(id);
mod._compile(ts.transpile(fs.readFileSync(new URL('../app/admin/layout.tsx',import.meta.url),'utf8'),{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}),mod.filename);
const Layout=mod.exports.default;
async function create(role,isNarrow){narrow=isNarrow;fixture={staff:{name:'Synthetic staff',role,active:true,managerScope:role==='manager'?'team':undefined,teamId:role==='manager'?'synthetic-team':undefined,displayTimezone:'UTC'},csvReviewAvailable:true,personalConsultationsAvailable:true,timezoneAvailable:true,availabilityAvailable:true,teamCaseReviewAvailable:true};let v;await act(async()=>{v=TestRenderer.create(React.createElement(Layout));});return v;}
test('the workspace reports readiness only after hydration and initializes the narrow menu', async () => {
  const v = await create('owner', true);
  try {
    assert.doesNotMatch(renderToStaticMarkup(React.createElement(Layout)), /data-workspace-ready/);
    assert.equal(v.root.findByProps({className:'crm-shell'}).props['data-workspace-ready'], true);
    assert.equal(v.root.findByProps({className:'crm-navigation'}).props.open, false);
  } finally {
    await act(async () => v.unmount());
  }
});
test('restricted manager menu excludes owner destinations and offers skip link',async()=>{const v=await create('manager',false),text=JSON.stringify(v.toJSON());assert.match(text,/Skip to content/);assert.match(text,/\/admin\/leads/);assert.doesNotMatch(text,/\/admin\/finance|\/admin\/team|\/admin\/blogs/);await act(async()=>v.unmount());});
test('narrow navigation closes after a link and Escape restores summary focus',async()=>{const v=await create('owner',true);let details=v.root.findByType('details');assert.equal(details.props.open,false);await act(async()=>details.props.onToggle({currentTarget:{open:true}}));details=v.root.findByType('details');assert.equal(details.props.open,true);let focused=false;const nav=v.root.findByType('nav');await act(async()=>details.props.onKeyDown({key:'Escape',preventDefault(){},currentTarget:{open:true,querySelector(){return{focus(){focused=true;}}}}}));assert.equal(v.root.findByType('details').props.open,false);assert.equal(focused,true);await act(async()=>details.props.onToggle({currentTarget:{open:true}}));await act(async()=>v.root.findByType('nav').props.onClick({button:0,defaultPrevented:true,target:{closest:()=>({getAttribute:()=>'/admin/leads'})},currentTarget:{parentElement:{querySelector:()=>({focus(){}})}}}));assert.equal(v.root.findByType('details').props.open,false);await act(async()=>v.unmount());});

test('modified clicks keep the narrow menu open for the current page',async()=>{const v=await create('owner',true);await act(async()=>v.root.findByType('details').props.onToggle({currentTarget:{open:true}}));await act(async()=>v.root.findByType('nav').props.onClick({button:0,metaKey:true,target:{closest:()=>({getAttribute:()=>'/admin/leads'})}}));assert.equal(v.root.findByType('details').props.open,true);await act(async()=>v.unmount());});
test('role navigation exposes only its intended CRM and publishing links',async()=>{for(const [role,leads,blogs,finance,team] of [['owner',true,true,true,true],['admin',true,true,false,true],['counselor',true,false,false,false],['editor',false,true,false,false],['publisher',false,true,false,false],['manager',true,false,false,false]]){const v=await create(role,false);const urls=v.root.findAllByType('a').map(a=>a.props.href);assert.equal(urls.includes('/admin/staff-app'),true,role);assert.equal(urls.includes('/admin/leads'),leads,role);assert.equal(urls.includes('/admin/blogs'),blogs,role);assert.equal(urls.includes('/admin/finance'),finance,role);assert.equal(urls.includes('/admin/team'),team,role);await act(async()=>v.unmount());}});
test('navigation groups expose only groups with accessible destinations',async()=>{
 for(const [role,expected,absent] of [['owner',['Work','Operations','Content','Settings'],[]],['editor',['Work','Content','Settings'],['Operations']],['manager',['Work','Operations','Settings'],['Content']]]){
  const v=await create(role,false);const headings=v.root.findAllByType('h2').map(x=>x.children.join(''));
  for(const name of expected)assert.ok(headings.includes(name),`${role} should see ${name}`);
  for(const name of absent)assert.ok(!headings.includes(name),`${role} should not see ${name}`);
  await act(async()=>v.unmount());
 }
});
test('restricted manager sees the staff installer without team metadata or privileged settings',async()=>{
 narrow=false;fixture={staff:{name:'Synthetic manager',role:'manager',managerScope:'team',active:true},csvReviewAvailable:false,personalConsultationsAvailable:false,timezoneAvailable:false,availabilityAvailable:false,teamCaseReviewAvailable:false};let v;await act(async()=>{v=TestRenderer.create(React.createElement(Layout));});
 const urls=v.root.findAllByType('a').map(x=>x.props.href),headings=v.root.findAllByType('h2').map(x=>x.children.join(''));
 for(const path of ['/admin/leads','/admin/tasks','/admin/applications','/admin/appointments','/admin/reports'])assert.ok(urls.includes(path),path);
 assert.ok(headings.includes('Settings'));
 const group=v.root.findByProps({'aria-labelledby':'crm-nav-settings'});
 assert.deepEqual(group.findAllByType('a').map(a=>a.props.href),['/admin/staff-app']);
 for (const path of ['/admin/finance','/admin/settings','/admin/team','/admin/csv-review','/admin/availability','/admin/timezone'])
   assert.ok(!urls.includes(path),path);
 await act(async()=>v.unmount());
});

test('context bar labels the current area without exposing record identifiers',async()=>{narrow=false;fixture={staff:{name:'Synthetic',role:'owner',active:true},pathname:'/admin/leads/private-record',timezoneAvailable:false};let v;await act(async()=>{v=TestRenderer.create(React.createElement(Layout));});const header=v.root.findByType('header');const text=JSON.stringify(header.findAllByType('span').map(x=>x.children.filter(y=>typeof y==='string')));assert.match(text,/Enquiries/);assert.doesNotMatch(text,/private-record/);await act(async()=>v.unmount());});

test('compact menu focuses destination content only after the matching route changes',async()=>{const v=await create('owner',true);mainFocused=0;await act(async()=>v.root.findByType('details').props.onToggle({currentTarget:{open:true}}));await act(async()=>v.root.findByType('nav').props.onClick({button:0,defaultPrevented:true,target:{closest:()=>({getAttribute:()=>'/admin/leads'})},currentTarget:{parentElement:{querySelector:()=>({focus(){}})}}}));assert.equal(mainFocused,0);fixture={...fixture,pathname:'/admin/leads'};await act(async()=>v.update(React.createElement(Layout)));assert.equal(mainFocused,1);fixture={...fixture,pathname:'/admin/tasks'};await act(async()=>v.update(React.createElement(Layout)));assert.equal(mainFocused,1);await act(async()=>v.unmount());});

test('an abandoned compact-menu selection cannot focus a later unrelated visit',async()=>{const v=await create('owner',true);mainFocused=0;await act(async()=>v.root.findByType('nav').props.onClick({button:0,target:{closest:()=>({getAttribute:()=>'/admin/leads'})},currentTarget:{parentElement:{querySelector:()=>({focus(){}})}}}));fixture={...fixture,pathname:'/admin/tasks'};await act(async()=>v.update(React.createElement(Layout)));fixture={...fixture,pathname:'/admin/leads'};await act(async()=>v.update(React.createElement(Layout)));assert.equal(mainFocused,0);await act(async()=>v.unmount());});

test('every staff navigation destination keeps one equally sized leading icon',async()=>{
  narrow=false;
  for(const role of ['owner','counselor','manager','editor']){
    fixture={staff:{name:'Preview',role,active:true},csvReviewAvailable:true,personalConsultationsAvailable:true,
      timezoneAvailable:true,availabilityAvailable:true,teamCaseReviewAvailable:true};
    let v;
    await act(async()=>{v=TestRenderer.create(React.createElement(Layout));});
    try{
      const links=v.root.findByType('nav').findAllByType('a');
      assert.ok(links.length>=2);
      for(const link of links){
        const icons=link.findAllByType('svg');
        assert.equal(icons.length,1,link.props.href);
        assert.equal(Number(icons[0].props.width),18);
        assert.equal(Number(icons[0].props.height),18);
      }
      assert.equal(v.root.findByType('summary').props['aria-label'],'Workspace navigation');
    }finally{await act(async()=>v.unmount());}
  }
});
