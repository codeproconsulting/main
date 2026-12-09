export function stageCsvJob(root:string,input:{csv:Buffer;mapping:unknown;delimiter:string;actor:string}):Promise<{id:string;rows:number;sourceHash:string}>;
