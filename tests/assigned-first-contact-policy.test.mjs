import test from 'node:test';
import assert from 'node:assert/strict';
import {assignedFirstContactEligible,assignedFirstContactStart} from '../app/admin/reminder-policy.ts';
const lead={$id:'enquiry',$createdAt:'2030-01-01T00:00:00.000Z',owner:'counselor',stage:'New',version:1};
const manager={$id:'manager',active:true,role:'manager'};
const counselor={$id:'counselor',active:true,role:'counselor'};
const notice={recipient:'manager',entityId:'enquiry',sourceId:'enquiry',sourceVersion:1,dueAt:lead.$createdAt,assignedOwner:'counselor'};
test('assigned first-contact eligibility follows current owner, stage, evidence and recipient',()=>{
 assert.equal(assignedFirstContactEligible(lead,manager,counselor,notice),true);
 assert.equal(assignedFirstContactEligible({...lead,stage:'Attempting contact'},manager,counselor,notice),true);
 for(const change of [{owner:''},{owner:'other'},{stage:'Contacted'},{duplicateOf:'another'},{version:2},{firstConnectedAt:'2030-01-01T01:00:00Z',firstConnectedEvent:'event'},{firstConnectedAt:'invalid'}])assert.equal(assignedFirstContactEligible({...lead,...change},manager,counselor,notice),false);
 for(const change of [{active:false},{revocationPending:'yes'},{role:'counselor'},{managerScope:'team'}])assert.equal(assignedFirstContactEligible(lead,{...manager,...change},counselor,notice),false);
 for(const change of [{active:false},{revocationPending:'yes'},{$id:'other'}])assert.equal(assignedFirstContactEligible(lead,manager,{...counselor,...change},notice),false);
 for(const change of [{recipient:'other'},{entityId:'other'},{sourceId:'other'},{sourceVersion:2},{assignedOwner:'other'},{dueAt:'invalid'}])assert.equal(assignedFirstContactEligible(lead,manager,counselor,{...notice,...change}),false);
});

test('assignment timing uses known valid assignments and retains legacy receipt fallback',()=>{const now='2030-01-01T12:00:00.000Z',assigned={...lead,assignedAt:'2030-01-01T10:00:00.000Z'};assert.deepEqual(assignedFirstContactStart(assigned,true,now),{at:assigned.assignedAt,assignmentBased:true});assert.deepEqual(assignedFirstContactStart(assigned,false,now),{at:lead.$createdAt,assignmentBased:false});assert.deepEqual(assignedFirstContactStart(lead,true,now),{at:lead.$createdAt,assignmentBased:false});for(const date of ['invalid','2029-12-31T00:00:00Z','2030-01-02T00:00:00Z'])assert.equal(assignedFirstContactStart({...lead,assignedAt:date},true,now),null);});
