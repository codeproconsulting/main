export function stageCsvJob(root:string,input:{csv:Buffer;mapping:unknown;delimiter:string;actor:string;stageId?:string}):Promise<{id:string;rows:number;sourceHash:string}>;
export function csvJobProgress(root:string,id:string):Promise<{id:string;phase:string;total:number;processed?:number;created?:number;existing?:number;conflicts?:number;uncertain?:number;busy?:number}>;
export function loadCsvJob(root:string,id:string):Promise<{manifest:{id:string;actor:string;rows:number;sourceHash:string;mappingHash:string};plan:unknown}>;
export function requestCsvJob(root:string,id:string,actor:string):Promise<{id:string;phase:string}>;
export function deleteStagedCsvJob(root:string,id:string,actor:string):Promise<{id:string;deleted:boolean}>;

export function csvJobOwner(root:string,id:string):Promise<string>;

export function discoverCsvJobs(root:string,actor:string,after?:string):Promise<{references:{id:string;state:'available'|'staging-uncertain'|'deletion-uncertain'|'deleted'}[];next:string;unavailable:boolean}>;

export function inspectCsvDeletion(root:string,id:string,actor:string):Promise<{id:string;location:'original'|'tomb'|'absent';source:'matching'|'absent';mapping:'matching'|'absent';unattributed:boolean}>;
export function recoverCsvDeletion(root:string,id:string,actor:string,confirmed:boolean,revalidate:()=>Promise<boolean>):Promise<{id:string;phase:string}>;
export function inspectCsvStageRecovery(root:string,id:string,actor:string):Promise<{id:string;rows:number}>;
export function recoverCsvStage(root:string,id:string,actor:string,confirmed:boolean,revalidate:()=>Promise<boolean>):Promise<{id:string;phase:string;rows:number}>;
