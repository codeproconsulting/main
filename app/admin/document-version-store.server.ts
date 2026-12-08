import {listDocuments,query} from '~/lib/appwrite.server';
export type DocumentLink={previous:string;next:string};
const id=/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/;
export async function documentVersionLinks(leadId:string){
 if(!id.test(leadId))throw new Response('Invalid enquiry.',{status:400});
 const result=await listDocuments<{leadId:string;links:string;version:number}>('document_version_chains',[query('equal','$id',[leadId]),query('limit',undefined,[1])]);if(result.documents.length>1)throw new Response('Document version history needs review.',{status:503});const row=result.documents[0];if(!row)return {version:0,links:[] as DocumentLink[]};
 if(row.$id!==leadId||row.leadId!==leadId||!Number.isSafeInteger(row.version)||row.version<1||typeof row.links!=='string'||row.links.length>30000)throw new Response('Document version history needs review.',{status:503});let links:unknown;try{links=JSON.parse(row.links);}catch{throw new Response('Document version history needs review.',{status:503});}if(!Array.isArray(links)||links.length>100)throw new Response('Document version history needs review.',{status:503});
 const from=new Map<string,string>(),to=new Set<string>();for(const value of links){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).sort().join(',')!=='next,previous'||typeof value.previous!=='string'||typeof value.next!=='string'||!id.test(value.previous)||!id.test(value.next)||value.previous===value.next||from.has(value.previous)||to.has(value.next))throw new Response('Document version history needs review.',{status:503});from.set(value.previous,value.next);to.add(value.next);}
 for(const start of from.keys()){const seen=new Set<string>();let current:string|undefined=start;while(current&&from.has(current)){if(seen.has(current))throw new Response('Document version history needs review.',{status:503});seen.add(current);current=from.get(current);}}
 return {version:row.version,links:links as DocumentLink[]};
}
export async function documentHasVersionLink(leadId:string,documentId:string){return (await documentVersionLinks(leadId)).links.some(link=>link.previous===documentId||link.next===documentId);}
