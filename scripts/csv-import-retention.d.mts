export function retireCompletedCsvJob(root:string,id:string,actor:string,target:unknown,revalidate:()=>Promise<boolean>):Promise<{id:string;phase:string;rows:number}>;
