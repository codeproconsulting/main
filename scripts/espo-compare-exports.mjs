import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {parseCsv,readBounded} from './espo-lead-review.mjs';

function records(rows,idColumn){
 const result=new Map();
 for(const row of rows.slice(1)){
  const id=row[idColumn-1];
  if(!id||id!==id.trim()||id.length>200||/[\u0000-\u001f\u007f]/.test(id)||result.has(id))throw new Error('Invalid source identities');
  result.set(id,createHash('sha256').update(JSON.stringify(row)).digest('hex'));
 }
 return result;
}
// Only counts leave this function. Source rows and identities remain in memory.
export function compareExports(before,after,{idColumn,delimiter=','}={}){
 const oldRows=parseCsv(before,delimiter),newRows=parseCsv(after,delimiter);
 if(!Number.isInteger(idColumn)||idColumn<1||idColumn>oldRows[0].length||JSON.stringify(oldRows[0])!==JSON.stringify(newRows[0]))throw new Error('Export headers or identity column differ');
 const old=records(oldRows,idColumn),next=records(newRows,idColumn);
 const report={before:old.size,after:next.size,unchanged:0,changed:0,added:0,removed:0};
 for(const [id,digest] of old){if(!next.has(id))report.removed++;else if(next.get(id)===digest)report.unchanged++;else report.changed++;}
 for(const id of next.keys())if(!old.has(id))report.added++;
 return report;
}
export async function main(args){
 let before='',after='',idColumn=0,delimiter=',';
 for(let i=0;i<args.length;i++){
  if(args[i]==='--before'&&args[i+1]&&!before)before=args[++i];
  else if(args[i]==='--after'&&args[i+1]&&!after)after=args[++i];
  else if(args[i]==='--id-column'&&args[i+1]&&!idColumn){const value=args[++i];if(!/^[1-9]\d*$/.test(value))throw Error('Invalid identity column');idColumn=Number(value);}
  else if(args[i]==='--delimiter'&&args[i+1]){const value=args[++i];delimiter=value==='comma'?',':value==='semicolon'?';':value==='tab'?'\t':'';if(!delimiter)throw Error('Invalid delimiter');}
  else throw Error('Invalid arguments');
 }
 if(!before||!after||!idColumn)throw Error('Invalid arguments');
 const decoder=new TextDecoder('utf-8',{fatal:true}),[oldBytes,newBytes]=await Promise.all([readBounded(before,50*1024*1024),readBounded(after,50*1024*1024)]);
 return compareExports(decoder.decode(oldBytes),decoder.decode(newBytes),{idColumn,delimiter});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main(process.argv.slice(2)).then(report=>console.log(JSON.stringify(report))).catch(()=>{console.error('Export comparison failed. Check the private files, encoding, headers and source identities. No records were changed.');process.exitCode=1;});
