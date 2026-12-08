import {readFile,open,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {allDocuments,loadEnvironment} from './appwrite-client.mjs';
import {compareGhostFeatured} from './ghost-featured.mjs';
loadEnvironment();
const [source,...rest]=process.argv.slice(2);
if(!source||rest.length)throw new Error('Usage: node scripts/compare-ghost-featured.mjs EXPORT.json');
const contents=await readFile(source),exported=JSON.parse(contents),sourcePosts=exported.db?.[0]?.data?.posts;
if(!Array.isArray(sourcePosts))throw new Error('Not a supported Ghost export');
const rows=compareGhostFeatured(sourcePosts,await allDocuments('posts'));
const counts={};for(const row of rows)counts[row.result]=(counts[row.result]||0)+1;
await mkdir('migration-reports',{recursive:true});
const report=await open('migration-reports/ghost-featured-comparison.json','w',0o600);
try{await report.chmod(0o600);await report.writeFile(JSON.stringify({sourceChecksum:createHash('sha256').update(contents).digest('hex'),checkedAt:new Date().toISOString(),counts,rows,readOnly:true},null,2)+'\n');}finally{await report.close();}
console.log(JSON.stringify({counts,report:'migration-reports/ghost-featured-comparison.json',readOnly:true}));
