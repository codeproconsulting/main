import {createHash} from 'node:crypto';
import {AppwriteError,createDocument,getDocument,updateDocument} from '~/lib/appwrite.server';
import {canEditContent,canPublish,type Post,type Staff} from './domain';
import {allow,definitiveWriteRejection,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {protectedPublication} from './content.server';
import {replaceVisualBlocks} from './mobile-visual-blocks.server';

const fields={title:300,body:500000,excerpt:2000,image:2000,imageAlt:300,metaTitle:300,metaDescription:1000,author:200} as const;
type Recovery={postId:string;actor:string;postVersion:number;revision:number;payload:string};
const validId=(value:string)=>/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(value);
function draftId(actor:string,postId:string){return createHash('sha256').update(`article-recovery:${actor}:${postId}`).digest('hex').slice(0,32);}
function enabled(){if(process.env.CRM_ARTICLE_RECOVERY_ENABLED!=='true')throw new Response('Article recovery is unavailable.',{status:404});}
function validate(input:unknown){
 if(!input||typeof input!=='object'||Array.isArray(input))throw new Response('Invalid recovery draft.',{status:400});
 const obj=input as Record<string,unknown>,keys=Object.keys(fields);if(Object.keys(obj).some(key=>!keys.includes(key)&&key!=='visual')||keys.some(key=>typeof obj[key]!=='string'||(obj[key] as string).length>fields[key as keyof typeof fields]))throw new Response('Invalid recovery draft.',{status:400});
 if(obj.visual!==undefined&&(typeof obj.visual!=='string'||obj.visual.length>500000))throw new Response('Invalid visual recovery.',{status:400});
 const payload=JSON.stringify(obj);if(payload.length>600000)throw new Response('Recovery draft is too large.',{status:400});return payload;
}
async function current(staff:Staff,id:string,refresh:()=>Promise<Staff>){
 const actor=await refresh();allow(actor.active&&actor.$id===staff.$id&&canEditContent(actor));
 const post=await getDocument<Post>('posts',id);allow(!protectedPublication(post)||canPublish(actor));return {actor,post};
}
async function read(actor:string,id:string){
 try{const draft=await getDocument<Recovery>('article_recovery',draftId(actor,id));if(draft.actor!==actor||draft.postId!==id||!Number.isSafeInteger(draft.revision)||draft.revision<1||!Number.isSafeInteger(draft.postVersion)||draft.postVersion<1)throw new Response('Recovery draft needs review.',{status:409});return draft;}
 catch(error){if(error instanceof AppwriteError&&error.status===404)return null;throw error;}
}
export async function readArticleRecovery(staff:Staff,id:string,refresh:()=>Promise<Staff>){
 enabled();if(!validId(id)||!validId(staff.$id))throw new Response('Invalid article.',{status:400});
 return serialized(staffAccessLock,async()=>{const {actor,post}=await current(staff,id,refresh);const draft=await read(actor.$id,id);if(!draft)return null;if(draft.payload==='')return {revision:draft.revision,postVersion:draft.postVersion,stale:false,content:null};let parsed:unknown;try{parsed=JSON.parse(draft.payload);}catch{throw new Response('Recovery draft needs review.',{status:409});}validate(parsed);return {revision:draft.revision,postVersion:draft.postVersion,stale:draft.postVersion!==post.version,updatedAt:typeof draft.$updatedAt==='string'&&Number.isFinite(Date.parse(draft.$updatedAt))?draft.$updatedAt:'',content:parsed};});
}
export async function saveArticleRecovery(staff:Staff,id:string,postVersion:number,revision:number,input:unknown,refresh:()=>Promise<Staff>){
 enabled();if(!validId(id)||!validId(staff.$id)||!Number.isSafeInteger(postVersion)||postVersion<1||!Number.isSafeInteger(revision)||revision<0)throw new Response('Invalid recovery version.',{status:400});const payload=validate(input);
 return serialized(`post:${id}`,()=>serialized(staffAccessLock,async()=>{const {actor,post}=await current(staff,id,refresh);if(post.version!==postVersion)throw new Response('The article changed. Review before saving recovery.',{status:409});const previous=await read(actor.$id,id);if((previous?.revision??0)!==revision)throw new Response('The recovery draft changed in another session.',{status:409});if(previous?.payload){let existing:Record<string,unknown>;try{existing=JSON.parse(previous.payload);validate(existing);}catch{throw new Response('Recovery draft needs review.',{status:409});}if(existing.visual!==undefined&&(input as Record<string,unknown>).visual===undefined)throw new Response('Review the visual recovery before replacing it.',{status:409});}const data={postId:id,actor:actor.$id,postVersion,revision:revision+1,payload};try{if(previous)await updateDocument('article_recovery',draftId(actor.$id,id),data);else await createDocument('article_recovery',data,draftId(actor.$id,id));}catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Recovery save could not be confirmed. Review it before retrying.');}return {revision:data.revision};}));
}

export async function discardArticleRecovery(staff:Staff,id:string,revision:number,refresh:()=>Promise<Staff>){
 enabled();if(!validId(id)||!validId(staff.$id)||!Number.isSafeInteger(revision)||revision<1)throw new Response('Invalid recovery version.',{status:400});
 return serialized(`post:${id}`,()=>serialized(staffAccessLock,async()=>{const {actor,post}=await current(staff,id,refresh);const previous=await read(actor.$id,id);if(!previous||previous.payload===''||previous.revision!==revision)throw new Response('The recovery draft changed. Review it again.',{status:409});const next=revision+1;if(!Number.isSafeInteger(next))throw new Response('Recovery revision limit reached.',{status:409});try{await updateDocument('article_recovery',draftId(actor.$id,id),{payload:'',postVersion:post.version,revision:next});}catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Recovery discard could not be confirmed. Contact an administrator before retrying.');}return {revision:next};}));
}

export async function saveArticleRecoveryBody(staff:Staff,id:string,postVersion:number,revision:number,body:string,refresh:()=>Promise<Staff>){
 if(typeof body!=='string'||body.length>500000)throw new Response('Invalid recovery content.',{status:400});
 const previous=await readArticleRecovery(staff,id,refresh);
 if((previous?.revision??0)!==revision||previous?.stale)throw new Response('The recovery draft changed. Review it again.',{status:409});
 if(previous?.content){const saved=previous.content as Record<string,unknown>;let visual:unknown;try{visual=JSON.parse(String(saved.visual));}catch{}if(visual&&typeof visual==='object'&&!Array.isArray(visual)&&(visual as Record<string,unknown>).form!=null&&saved.body!==body)throw new Response('Review the recovered form before replacing its article content.',{status:409});}
 let content:Record<string,unknown>;
 if(previous?.content){content={...(previous.content as Record<string,unknown>),body};}
 else{const actor=await refresh();allow(actor.active&&actor.$id===staff.$id&&canEditContent(actor));const post=await getDocument<Post>('posts',id);allow(!protectedPublication(post)||canPublish(actor));if(post.version!==postVersion)throw new Response('The article changed. Reload before saving recovery.',{status:409});const {featureImageAlt}=await import('./content.server');content={title:post.title??'',body,excerpt:post.excerpt??'',image:post.image??'',imageAlt:featureImageAlt(post),metaTitle:post.metaTitle??'',metaDescription:post.metaDescription??'',author:post.author??''};}
 return saveArticleRecovery(staff,id,postVersion,revision,content,refresh);
}

export async function saveArticleRecoveryMetadata(staff:Staff,id:string,postVersion:number,revision:number,input:unknown,refresh:()=>Promise<Staff>){
 const keys=['title','excerpt','author','metaTitle','metaDescription'] as const;
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).sort().join(',')!==[...keys].sort().join(',')||keys.some(key=>typeof (input as Record<string,unknown>)[key]!=='string'||((input as Record<string,string>)[key]).length>fields[key]))throw new Response('Invalid recovery details.',{status:400});
 const previous=await readArticleRecovery(staff,id,refresh);
 if((previous?.revision??0)!==revision||previous?.stale)throw new Response('The recovery draft changed. Review it again.',{status:409});
 let content:Record<string,unknown>;
 if(previous?.content)content={...(previous.content as Record<string,unknown>)};
 else{const actor=await refresh();allow(actor.active&&actor.$id===staff.$id&&canEditContent(actor));const post=await getDocument<Post>('posts',id);allow(!protectedPublication(post)||canPublish(actor));if(post.version!==postVersion)throw new Response('The article changed. Reload before saving recovery.',{status:409});const {featureImageAlt}=await import('./content.server');content={title:post.title??'',body:post.body??'',excerpt:post.excerpt??'',image:post.image??'',imageAlt:featureImageAlt(post),metaTitle:post.metaTitle??'',metaDescription:post.metaDescription??'',author:post.author??''};}
 for(const key of keys)content[key]=(input as Record<string,string>)[key];
 return saveArticleRecovery(staff,id,postVersion,revision,content,refresh);
}

export async function saveVisualArticleRecovery(staff:Staff,id:string,postVersion:number,revision:number,changes:unknown,previousChanges:unknown,refresh:()=>Promise<Staff>,form?:unknown){
 if(!Array.isArray(changes)||changes.length>100||!Array.isArray(previousChanges)||previousChanges.length>100)throw new Response('Invalid visual recovery changes.',{status:400});
 if(form!==undefined&&form!==null&&(!form||typeof form!=='object'||Array.isArray(form)||JSON.stringify(form).length>30000))throw new Response('Invalid visual form recovery.',{status:400});
 const previous=await readArticleRecovery(staff,id,refresh);
 if((previous?.revision??0)!==revision||previous?.stale)throw new Response('The recovery draft changed. Review it again.',{status:409});
 if(form===undefined&&previous?.content){let visual:unknown;try{visual=JSON.parse(String((previous.content as Record<string,unknown>).visual));}catch{}if(visual&&typeof visual==='object'&&!Array.isArray(visual)&&(visual as Record<string,unknown>).form!=null)throw new Response('Review the recovered form before replacing it.',{status:409});}
 const {actor,post}=await current(staff,id,refresh);
 if(post.version!==postVersion)throw new Response('The article changed. Reload before saving recovery.',{status:409});
 const original=post.body??'';
 const expected=replaceVisualBlocks(original,previousChanges);
 if(previous?.content&&(previous.content as Record<string,unknown>).body!==expected||!previous?.content&&previousChanges.length)throw new Response('The recovery body contains other edits. Review it before continuing.',{status:409});
 const body=replaceVisualBlocks(original,changes);
 const {featureImageAlt}=await import('./content.server');
 const content:Record<string,unknown>=previous?.content?{...(previous.content as Record<string,unknown>)}:{title:post.title??'',body:original,excerpt:post.excerpt??'',image:post.image??'',imageAlt:featureImageAlt(post),metaTitle:post.metaTitle??'',metaDescription:post.metaDescription??'',author:post.author??''};
 content.body=body;content.visual=JSON.stringify(form===undefined?changes:{changes,form});
 return saveArticleRecovery(actor,id,postVersion,revision,content,refresh);
}

export async function readVisualArticleRecovery(staff:Staff,id:string,postVersion:number,revision:number,refresh:()=>Promise<Staff>){
 const draft=await readArticleRecovery(staff,id,refresh);
 if(!draft?.content||draft.stale||draft.revision!==revision||draft.postVersion!==postVersion)throw new Response('The recovery draft changed. Review it again.',{status:409});
 const content=draft.content as Record<string,unknown>;let changes:unknown;try{changes=JSON.parse(String(content.visual));}catch{throw new Response('Visual recovery is unavailable. Review the HTML draft.',{status:409});}
 let form:unknown=null;if(changes&&typeof changes==='object'&&!Array.isArray(changes)){const visual=changes as Record<string,unknown>;if(Object.keys(visual).sort().join(',')!=='changes,form'||visual.form!==null&&(!visual.form||typeof visual.form!=='object'||Array.isArray(visual.form)||JSON.stringify(visual.form).length>30000))throw new Response('Visual recovery needs review.',{status:409});form=visual.form;changes=visual.changes;}
 if(!Array.isArray(changes)||changes.length>100)throw new Response('Visual recovery needs review.',{status:409});
 const {post}=await current(staff,id,refresh);if(post.version!==postVersion||replaceVisualBlocks(post.body??'',changes)!==content.body)throw new Response('Visual recovery no longer matches the article. Review the HTML draft.',{status:409});
 return {changes,form};
}
