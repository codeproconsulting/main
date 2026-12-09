export function retireCompletedCsvJob(root:string,id:string,actor:string,target:unknown,revalidate:()=>Promise<boolean>):Promise<{id:string;phase:string;rows:number}>;
export function inspectRetention(root:string,id:string):Promise<{actor:string;id:string;rows:number;source:string;mapping:string;workerLockOwned:boolean;operationLockOwned:boolean;journalMatches:boolean}>;
export function recoverRetention(root:string,id:string,actor:string,confirmed:boolean,revalidate:()=>Promise<boolean>):Promise<{id:string;phase:string;rows:number}>;
