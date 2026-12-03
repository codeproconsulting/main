import {readFile,writeFile} from 'node:fs/promises';
import {inspectGhostLinks} from './ghost-link-check.mjs';

const [planPath,outputPath,...options]=process.argv.slice(2),get=options.includes('--get'),hosts=options.filter(option=>option!=='--get');
if(!planPath||!outputPath||!hosts.length){console.error('Usage: node scripts/check-ghost-links.mjs PRIVATE_PLAN.json PRIVATE_NEW_REPORT.json ALLOWED_HOST [ALLOWED_HOST ...]');process.exitCode=2;}
else try{
 const plan=JSON.parse(await readFile(planPath,'utf8')),result=await inspectGhostLinks(plan,hosts,{method:get?'GET':'HEAD'});
 await writeFile(outputPath,JSON.stringify(result,null,2)+'\n',{mode:0o600,flag:'wx'});
 console.log(JSON.stringify({method:result.method,references:result.references,uniqueChecked:result.uniqueChecked,skipped:result.skipped,counts:result.counts,checksHistorical:false,checksDestination:false,publicProviderUnchanged:true}));
}catch{console.error('Link review could not be completed or the output already exists.');process.exitCode=2;}
