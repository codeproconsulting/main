import {readFile,writeFile} from 'node:fs/promises';
import {identifyGhostLinkIssues} from './ghost-link-issues.mjs';

const [planPath,reviewPath,outputPath,...extra]=process.argv.slice(2);
if(!planPath||!reviewPath||!outputPath||extra.length){console.error('Usage: node scripts/review-ghost-link-issues.mjs PRIVATE_PLAN.json PRIVATE_CHECK.json PRIVATE_NEW_REPORT.json');process.exitCode=2;}
else try{
 const plan=JSON.parse(await readFile(planPath,'utf8')),review=JSON.parse(await readFile(reviewPath,'utf8')),result=identifyGhostLinkIssues(plan,review);
 await writeFile(outputPath,JSON.stringify(result,null,2)+'\n',{mode:0o600,flag:'wx'});
 console.log(JSON.stringify({contentCount:result.contentCount,checkedTargets:result.checkedTargets,checkedReferences:result.checkedReferences,skippedReferences:result.skippedReferences,issueTargets:result.issues.length,requiresHumanVerification:true,publicProviderUnchanged:true}));
}catch{console.error('Link review could not be correlated or the output already exists.');process.exitCode=2;}
