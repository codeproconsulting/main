import {readFile,writeFile} from 'node:fs/promises';
import {inspectGhostMedia} from './ghost-media-check.mjs';

const [planPath,outputPath,...options]=process.argv.slice(2),signature=options.includes('--signature'),hosts=options.filter(option=>option!=='--signature');
if(!planPath||!outputPath||!hosts.length){console.error('Usage: node scripts/check-ghost-media.mjs PRIVATE_PLAN.json PRIVATE_NEW_REPORT.json ALLOWED_HOST [ALLOWED_HOST ...]');process.exitCode=2;}
else try{
 const plan=JSON.parse(await readFile(planPath,'utf8'));
 const result=await inspectGhostMedia(plan,hosts,{mode:signature?'signature':'head'});
 await writeFile(outputPath,JSON.stringify(result,null,2)+'\n',{mode:0o600,flag:'wx'});
 console.log(JSON.stringify({references:result.references,counts:result.counts,checksContent:result.checksContent,checksRights:false,publicProviderUnchanged:true}));
}catch{console.error('Media review could not be completed or the output already exists.');process.exitCode=2;}
