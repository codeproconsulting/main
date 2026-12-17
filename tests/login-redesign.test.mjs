import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import Module from 'node:module';
import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
let ready=true,error,signoutUnconfirmed=false,staffApp=false;
const mod=new Module('login-redesign');mod.filename='/synthetic/login-redesign.js';mod.paths=Module._nodeModulePaths(process.cwd());const original=mod.require.bind(mod);
mod.require=id=>id==='react-router'?{useLoaderData:()=>({ready,signoutUnconfirmed,staffApp}),useActionData:()=>error?{error}:undefined,Form:({children,...props})=>React.createElement('form',props,children)}:id==='./ui'?{WorkspaceBrand:()=>React.createElement('span',null,'ProConsulting'),ActionError:({error})=>error?React.createElement('p',{role:'alert'},error):null,Submit:({children})=>React.createElement('button',null,children)}:id.startsWith('./')||id.startsWith('~/')?{}:original(id);
mod._compile(ts.transpile(fs.readFileSync(new URL('../app/admin/login.tsx',import.meta.url),'utf8'),{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}),mod.filename);const Login=mod.exports.default;
test('sign-in retains labelled password manager fields and announces server errors',async()=>{ready=true;error='Synthetic sign-in error';let v;await act(async()=>{v=TestRenderer.create(React.createElement(Login));});const inputs=v.root.findAllByType('input');assert.deepEqual(inputs.map(x=>[x.props.name,x.props.autoComplete,x.props.required]),[['email','username',true],['password','current-password',true]]);assert.equal(v.root.findByProps({role:'alert'}).children.join(''),error);assert.equal(v.root.findByType('form').props.method,'post');await act(async()=>v.unmount());});
test('unconfigured login explains unavailability and disables submission',async()=>{ready=false;error=undefined;let v;await act(async()=>{v=TestRenderer.create(React.createElement(Login));});assert.match(v.root.findByProps({role:'status'}).children.join(''),/unavailable/);assert.equal(v.root.findByType('button').props.disabled,true);await act(async()=>v.unmount());});

test('a server sign-in error receives focus without clearing the form',async()=>{ready=true;error='Synthetic error';let focused=0,v;await act(async()=>{v=TestRenderer.create(React.createElement(Login),{createNodeMock:element=>element.type==='p'&&element.props.role==='alert'?{focus(){focused++;}}:null});});assert.equal(focused,1);assert.equal(v.root.findAllByType('input').length,2);assert.equal(v.root.findByProps({role:'alert'}).props.tabIndex,-1);await act(async()=>v.unmount());});
test('an unconfirmed sign-out shows an actionable warning without exposing session data',async()=>{ready=true;error=undefined;signoutUnconfirmed=true;let v;await act(async()=>{v=TestRenderer.create(React.createElement(Login));});const warning=v.root.findByProps({role:'alert'}).children.join('');assert.match(warning,/could not confirm/);assert.match(warning,/administrator/);assert.equal(v.root.findAllByType('input').length,2);await act(async()=>v.unmount());signoutUnconfirmed=false;});

test('Android return stays fixed and revealing a password is temporary', async () => {
  ready = true;
  staffApp = true;
  error = undefined;
  signoutUnconfirmed = false;
  let view;
  const doc = globalThis.document;
  globalThis.document = new EventTarget();
  try {
    await act(async () => { view = TestRenderer.create(React.createElement(Login)); });
    const root = view.root;
    const password = () => root.findByProps({ id: 'staff-password' });
    const toggle = () => root.findByProps({ 'aria-controls': 'staff-password' });
    assert.equal(root.findByType('h1').children.join(''), 'Staff for Android');
    assert.equal(root.findByProps({ type: 'hidden' }).props.value, '1');
    assert.equal(root.findByProps({ type: 'hidden' }).props.name, 'staffApp');
    assert.equal(root.findByType('summary').children.join(''), 'Need help signing in?');
    assert.equal(toggle().props.type, 'button');
    assert.equal(password().props.type, 'password');
    await act(async () => toggle().props.onClick());
    assert.equal(password().props.type, 'text');
    assert.equal(toggle().props['aria-label'], 'Hide password');
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
    assert.equal(password().props.type, 'password');
    await act(async () => toggle().props.onClick());
    await act(async () => root.findByType('form').props.onSubmit());
    assert.equal(password().props.type, 'password');
    assert.equal(password().props.autoComplete, 'current-password');
  } finally {
    if (view) await act(async () => view.unmount());
    staffApp = false;
    if (doc === undefined) delete globalThis.document;
    else globalThis.document = doc;
  }
});
