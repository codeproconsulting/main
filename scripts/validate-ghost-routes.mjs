import {readFile} from 'node:fs/promises';
import {validateGhostRoutes} from './ghost-route-manifest.mjs';

const [planPath,manifestPath,...extra]=process.argv.slice(2);
if(!planPath||!manifestPath||extra.length){console.error('Usage: node scripts/validate-ghost-routes.mjs IMPORT_PLAN.json REVIEWED_ROUTES.json');process.exitCode=2;}
else {
 try{
  const plan=JSON.parse(await readFile(planPath,'utf8')),manifest=JSON.parse(await readFile(manifestPath,'utf8'));
  const result=validateGhostRoutes(plan,manifest);
  console.log(JSON.stringify(result,null,2));
  if(!result.valid)process.exitCode=1;
 }catch{console.error('Could not read or parse the plan or manifest.');process.exitCode=2;}
}
