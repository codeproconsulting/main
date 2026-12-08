import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

test('Ghost dry run inventories feature and inline images without changing the public provider',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'ghost-media-test-'));
 try{
  const source=join(directory,'source.json');
  await writeFile(source,JSON.stringify({db:[{data:{tags:[],users:[],posts:[{id:'synthetic',type:'post',slug:'synthetic',title:'Synthetic',status:'published',visibility:'public',featured:1,html:'<p><img src="https://example.invalid/inline.png" alt="Synthetic"><a href="__GHOST_URL__/old?token=synthetic-secret#section">Old</a><a href="https://example.invalid/another">Same host</a><a href="https://external.invalid/page">External</a><a href="#section">Section</a></p>',feature_image:'__GHOST_URL__/content/images/feature.png'}]}}]}));
  const script=fileURLToPath(new URL('../scripts/import-ghost.mjs',import.meta.url));
  const result=spawnSync(process.execPath,[script,source],{cwd:directory,encoding:'utf8',env:{PATH:process.env.PATH,GHOST_PUBLIC_URL:'https://example.invalid'}});
  assert.equal(result.status,0,result.stderr);assert.equal(JSON.parse(result.stdout).publicProviderUnchanged,true);
  const report=JSON.parse(await readFile(join(directory,'migration-reports/ghost-import.json'),'utf8'));
  assert.deepEqual(report.images.map(({kind,url})=>({kind,url})),[{kind:'inline',url:'https://example.invalid/inline.png'},{kind:'feature',url:'https://example.invalid/content/images/feature.png'}]);
  assert.deepEqual(report.links.map(({target,hasQuery,hasFragment})=>({target,hasQuery,hasFragment})),[{target:'https://example.invalid/old',hasQuery:true,hasFragment:true},{target:'https://example.invalid/another',hasQuery:false,hasFragment:false}]);
  assert.doesNotMatch(JSON.stringify(report),/synthetic-secret/);
  assert.equal(report.mode,'dry-run');
  assert.equal(report.posts[0].featured,true);
 }finally{await rm(directory,{recursive:true,force:true});}
});
