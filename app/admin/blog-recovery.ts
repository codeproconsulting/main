import type {ActionFunctionArgs,LoaderFunctionArgs} from 'react-router';
import {requireStaff,sameOrigin} from './auth.server';
import {readArticleRecovery,saveArticleRecovery,discardArticleRecovery} from './article-recovery.server';
import {UnconfirmedMutation} from './crm.server';
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'};
function respond(body:unknown,status=200){return Response.json(body,{status,headers});}
async function input(request:Request){
 if(!request.body)throw new Response('Invalid recovery request.',{status:400});
 const reader=request.body.getReader(),decoder=new TextDecoder(),chunks:string[]=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2000000){await reader.cancel();throw new Response('Recovery request is too large.',{status:413});}chunks.push(decoder.decode(value,{stream:true}));}chunks.push(decoder.decode());}finally{reader.releaseLock();}
 try{return JSON.parse(chunks.join(''));}catch{throw new Response('Invalid recovery request.',{status:400});}
}
async function failure(error:unknown){if(error instanceof Response){const status=error.status;if(status>=300&&status<400)return respond({error:'Sign in again to access recovery.'},401);return respond({error:await error.text(),uncertain:error instanceof UnconfirmedMutation},status);}return respond({error:'Recovery is temporarily unavailable.',uncertain:true},503);}
export async function loader({request,params}:LoaderFunctionArgs){try{const staff=await requireStaff(request);if(!params.id)throw new Response('Article not found.',{status:404});const draft=await readArticleRecovery(staff,params.id,()=>requireStaff(request));return respond({draft:draft?.content===null?null:draft,revision:draft?.revision??0});}catch(error){return failure(error);}}
export async function action({request,params}:ActionFunctionArgs){try{const staff=await requireStaff(request);sameOrigin(request);if(!params.id)throw new Response('Article not found.',{status:404});if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type')||''))throw new Response('Expected JSON.',{status:415});const value=await input(request);if(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).sort().join(',')==='intent,revision'&&value.intent==='discard')return respond(await discardArticleRecovery(staff,params.id,value.revision,()=>requireStaff(request)));if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).sort().join(',')!=='content,postVersion,revision')throw new Response('Invalid recovery request.',{status:400});return respond(await saveArticleRecovery(staff,params.id,value.postVersion,value.revision,value.content,()=>requireStaff(request)));}catch(error){return failure(error);}}
