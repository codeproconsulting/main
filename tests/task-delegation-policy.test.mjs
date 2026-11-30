import test from 'node:test';
import assert from 'node:assert/strict';
import {activeTaskAssignee,currentTaskAssignment,delegatedTaskGrant} from '../app/admin/reminder-policy.ts';
import {canAccessLead} from '../app/admin/domain.ts';
const lead={$id:'lead',owner:'lead-owner',teamId:'team',stage:'New'};
const task={$id:'task',leadId:'lead',owner:'delegate',status:'Open',version:2,dueAt:'2030-01-01T10:00Z',delegatedFrom:'lead-owner',delegatedTeam:'team',delegatedBy:'manager',delegatedAt:'2030-01-01T09:00Z'};
const staff={$id:'delegate',role:'counselor',active:true};
test('delegation is explicit, default-off and limited to current open-task assignment',()=>{
 assert.equal(currentTaskAssignment({...task,owner:'lead-owner',delegatedFrom:''},lead),true);
 assert.equal(currentTaskAssignment({...task,delegatedFrom:''},lead,true),false);
 assert.equal(delegatedTaskGrant(staff,task,lead),false);assert.equal(delegatedTaskGrant(staff,task,lead,true),true);assert.equal(canAccessLead(staff,lead),false);
 for(const changes of [{status:'Completed'},{status:'Cancelled'},{status:'Pending recurrence'},{owner:'other'},{leadId:'other'},{delegatedFrom:'previous-owner'},{delegatedTeam:'other-team'},{delegatedTeam:undefined},{delegatedBy:''},{delegatedAt:'invalid'},{delegatedFrom:''}])assert.equal(delegatedTaskGrant(staff,{...task,...changes},lead,true),false);
 for(const changes of [{owner:'new-owner'},{owner:''},{teamId:'other-team'},{stage:'Lost'},{stage:'Archived'}])assert.equal(delegatedTaskGrant(staff,task,{...lead,...changes},true),false);
});
test('grant requires current active eligible identity and never grants another staff member',()=>{
 for(const changes of [{$id:'other'},{active:false},{role:'editor'},{role:'publisher'},{role:'manager',managerScope:'team'},{revocationPending:'pending'}])assert.equal(delegatedTaskGrant({...staff,...changes},task,lead,true),false);
 assert.equal(activeTaskAssignee({...staff,role:'manager',managerScope:'global'}),true);
});
test('pending assignment can be validated for activation without granting task/contact access',()=>{
 const pending={...task,status:'Pending recurrence'};assert.equal(currentTaskAssignment(pending,lead,true),true);assert.equal(delegatedTaskGrant(staff,pending,lead,true),false);
 const unclassified={...lead,teamId:undefined};assert.equal(currentTaskAssignment({...task,delegatedTeam:''},unclassified,true),true);
});
