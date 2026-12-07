import test from 'node:test';
import assert from 'node:assert/strict';
import {loginIdentity} from '../app/admin/login-identity.ts';
test('username sign-in is gated and email identities remain unchanged',()=>{
 assert.equal(loginIdentity(' staff@example.invalid ',true),'staff@example.invalid');
 assert.equal(loginIdentity('Staff.One',true),'pc.staff.one@username.invalid');
 assert.equal(loginIdentity('Staff.One',false),'Staff.One');
 assert.throws(()=>loginIdentity('bad name',true));
});
