export function stageCsvJob(root:string,input:{csv:Buffer;mapping:unknown;delimiter:string;actor:string}):Promise<{id:string;rows:number;sourceHash:string}>;
export function csvJobProgress(root:string,id:string):Promise<{id:string;phase:string;total:number;processed?:number;created?:number;existing?:number;conflicts?:number;uncertain?:number;busy?:number}>;
