import test from 'node:test';
import assert from 'node:assert/strict';
import {schema} from '../scripts/appwrite-schema.mjs';
test('next-action scans have source-defined lead and status indexes',()=>{
 for(const name of ['tasks','appointments'])assert.deepEqual(schema[name].indexes.lead_status,['leadId','status']);
});
