import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
test('membership identifiers and changes are stable, exact and case insensitive',async()=>{
 const vite=await createServer({root,configFile:false,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});
 try {
  const {tagMembershipId,tagMembershipChanges}=await vite.ssrLoadModule('/app/admin/lead-tag-membership.ts');
  assert.equal(tagMembershipId('lead-one','Germany'),tagMembershipId('lead-one','germany'));
  const unicode='İ'.repeat(40);assert.equal(tagMembershipId('lead-one',unicode),tagMembershipId('lead-one',unicode.toLowerCase()));
  assert.notEqual(tagMembershipId('lead-one','Germany'),tagMembershipId('lead-two','Germany'));
  const result=tagMembershipChanges('lead-one',['Germany','Italy'],['germany','France']);
  assert.deepEqual(result.add.map(row=>row.tag),['france']);assert.deepEqual(result.remove.map(row=>row.tag),['italy']);
  assert.throws(()=>tagMembershipChanges('lead-one',[],['Italy','italy']));
  assert.throws(()=>tagMembershipId('../invalid','Germany'));
  assert.throws(()=>tagMembershipId('lead-one',' padded '));
 } finally {await vite.close();}
});
