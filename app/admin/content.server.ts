import {scheduledInstant} from './publication';
import {mobileArticleBlocks} from './mobile-article-blocks.server';
import { createHash, randomUUID } from "node:crypto";
import { safeArticle, hasArticleContent } from "~/lib/article-html";
export { safeArticle } from "~/lib/article-html";
import { AppwriteError, createDocument, getDocument, listDocuments, query, updateDocument } from "~/lib/appwrite.server";
import { canEditContent, canPublish, type Post, type Staff } from "./domain";
import { allow, audit, definitiveWriteRejection, field, serialized, staffAccessLock, UnconfirmedMutation, queuePage } from "./crm.server";
import {imageTypes,mediaFor} from "./media.server";
import {changeVisualStructure,replaceVisualBlocks,type VisualMark,type VisualStructureOperation} from "./mobile-visual-blocks.server";
export const protectedPublication = (post: Post) => ["published", "scheduled"].includes(post.status);
const libraryFields=['$id','title','slug','section','status','publishedAt','author','version','$updatedAt'] as const;
type LibraryPost=Pick<Post,Exclude<typeof libraryFields[number],'$updatedAt'>>&{$updatedAt?:string};
export async function postsFor(staff: Staff, params = new URLSearchParams()) {
  allow(staff.active && canEditContent(staff));
  const discovery=process.env.CRM_WEB_ARTICLE_DISCOVERY_ENABLED==='true';
  if(!discovery){if(['search','status','section','author','page'].some(key=>params.has(key)))throw new Response('Article discovery is unavailable.',{status:404});return {...await listDocuments<LibraryPost>("posts", [query("select", undefined, [...libraryFields]), query("orderDesc", "$updatedAt"), query("limit", undefined, [100])]),discovery,page:1,hasMore:false,search:'',status:'',section:'',author:''};}
  const search=(params.get('search')||'').trim(),status=params.get('status')||'',section=params.get('section')||'',author=(params.get('author')||'').trim(),page=queuePage(params.get('page')),size=25;
  if(search&&(search.length<3||search.length>100||/[\u0000-\u001f\u007f]/.test(search))||author&&(author.length>200||/[\u0000-\u001f\u007f]/.test(author))||status&&!['draft','review','scheduled','published','archived'].includes(status)||section&&!['education','immigration','general'].includes(section))throw new Response('Invalid article filters.',{status:400});
  const result=await listDocuments<LibraryPost>("posts",[query('select',undefined,[...libraryFields]),...(search?[query('search','title',[search])]:[]),...(status?[query('equal','status',[status])]:[]),...(section?[query('equal','section',[section])]:[]),...(author?[query('equal','author',[author])]:[]),query('orderDesc','$updatedAt'),query('orderAsc','$id'),query('limit',undefined,[size]),query('offset',undefined,[(page-1)*size])]);
  if(result.documents.length>size)throw new Response('Article list could not be paged safely.',{status:503});
  return {...result,discovery,page,hasMore:page<10000&&page*size<result.total,search,status,section,author};
}
export async function postFor(staff: Staff, id: string) {
  allow(staff.active && canEditContent(staff));
  const post = await getDocument<Post>("posts", id);
  const body=safeArticle(post.body);
  return { ...post, body, sourceNeedsReview:body!==post.body };
}
function imageMetadata(raw?:string):Record<string,unknown> | null {
  try {
    const value = JSON.parse(raw || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {return null;}
}
export function featureImageAlt(post:Post | null) {
  const alt = imageMetadata(post?.metadata)?.feature_image_alt;
  return typeof alt === "string" ? alt : "";
}
export function articleCanonical(post:Post):string{const meta=imageMetadata(post.metadata);if(!meta||meta.canonical_url!=null&&(typeof meta.canonical_url!=='string'||meta.canonical_url.length>2000))throw new Response('Canonical metadata needs review.',{status:409});return typeof meta.canonical_url==='string'?meta.canonical_url:'';}
export async function updateArticleCanonical(staff:Staff,id:string,version:number,canonical:string,refresh:()=>Promise<Staff>){
 allow(staff.active&&canEditContent(staff));if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)||!Number.isSafeInteger(version)||version<1||typeof canonical!=='string'||canonical.length>2000)throw new Response('Invalid canonical URL.',{status:400});const value=canonical.trim();if(value)try{const url=new URL(value);if(url.protocol!=='https:'||url.username||url.password||url.hash)throw Error();}catch{throw new Response('Canonical URL must use HTTPS without credentials or a fragment.',{status:400});}
 return serialized(`post:${id}`,()=>serialized(staffAccessLock,async()=>{const actor=await refresh();allow(actor.active&&actor.$id===staff.$id&&canEditContent(actor));const post=await getDocument<Post>('posts',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Article not found.',{status:404});throw error;});if(post.version!==version)throw new Response('The article changed. Reload before editing.',{status:409});allow(!protectedPublication(post)||canPublish(actor));if(articleCanonical(post)===value)return {version:post.version,unchanged:true};const metadata=JSON.stringify({...imageMetadata(post.metadata)!,canonical_url:value});if(metadata.length>65536)throw new Response('Article metadata exceeds the supported size.',{status:400});try{await snapshot(actor,post);}catch(error){if(definitiveWriteRejection(error)||error instanceof Response&&[400,409].includes(error.status))throw error;throw new UnconfirmedMutation('Article revision could not be confirmed. Contact an administrator before retrying.');}let intent:{$id:string}|undefined;try{intent=await audit(actor,id,'post','Canonical URL change requested',{fromVersion:post.version,version:post.version+1,state:'pending'});await updateDocument('posts',id,{metadata,version:post.version+1});await updateDocument('activities',intent.$id,{event:'Canonical URL changed',details:JSON.stringify({version:post.version+1,state:'completed'})});return {version:post.version+1,unchanged:false};}catch(error){if(!intent&&definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Canonical URL could not be confirmed. Contact an administrator before retrying.');}
 }));
}
export const socialFields={og_title:300,og_description:1000,og_image:2000,twitter_title:300,twitter_description:1000,twitter_image:2000} as const;
export type ArticleSocial=Record<keyof typeof socialFields,string>;
export function articleSocial(post:Post):ArticleSocial{const meta=imageMetadata(post.metadata);if(!meta)throw new Response('Social metadata needs review.',{status:409});const result={} as ArticleSocial;for(const [key,max] of Object.entries(socialFields)){const value=meta[key];if(value!=null&&(typeof value!=='string'||value.length>max))throw new Response('Social metadata needs review.',{status:409});result[key as keyof ArticleSocial]=typeof value==='string'?value:'';}return result;}
export async function updateArticleSocial(staff:Staff,id:string,version:number,input:ArticleSocial,refresh:()=>Promise<Staff>){
 allow(staff.active&&canEditContent(staff));if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)||!Number.isSafeInteger(version)||version<1||!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==Object.keys(socialFields).length||Object.entries(socialFields).some(([key,max])=>typeof input[key as keyof ArticleSocial]!=='string'||input[key as keyof ArticleSocial].length>max))throw new Response('Invalid social metadata.',{status:400});
 const values={} as ArticleSocial;for(const key of Object.keys(socialFields) as (keyof ArticleSocial)[]){const value=input[key].trim();if(key.endsWith('_image')&&value){try{const url=new URL(value);if(url.protocol!=='https:'||url.username||url.password)throw Error();}catch{throw new Response('Social images must use a valid HTTPS URL.',{status:400});}}values[key]=value;}
 return serialized(`post:${id}`,()=>serialized(staffAccessLock,async()=>{const actor=await refresh();allow(actor.active&&actor.$id===staff.$id&&canEditContent(actor));const post=await getDocument<Post>('posts',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Article not found.',{status:404});throw error;});if(post.version!==version)throw new Response('The article changed. Reload before editing.',{status:409});allow(!protectedPublication(post)||canPublish(actor));const current=articleSocial(post);if(Object.keys(socialFields).every(key=>current[key as keyof ArticleSocial]===values[key as keyof ArticleSocial]))return {version:post.version,unchanged:true};const metadata=JSON.stringify({...imageMetadata(post.metadata)!,...values});if(metadata.length>65536)throw new Response('Article metadata exceeds the supported size.',{status:400});
 try{await snapshot(actor,post);}catch(error){if(definitiveWriteRejection(error)||error instanceof Response&&[400,409].includes(error.status))throw error;throw new UnconfirmedMutation('Article revision could not be confirmed. Contact an administrator before retrying.');}let intent:{$id:string}|undefined;try{intent=await audit(actor,id,'post','Social metadata change requested',{fromVersion:post.version,version:post.version+1,state:'pending'});await updateDocument('posts',id,{metadata,version:post.version+1});await updateDocument('activities',intent.$id,{event:'Social metadata changed',details:JSON.stringify({version:post.version+1,state:'completed'})});return {version:post.version+1,unchanged:false};}catch(error){if(!intent&&definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Social metadata could not be confirmed. Contact an administrator before retrying.');}
 }));
}
export function articleImageDetails(post:Post){const meta=imageMetadata(post.metadata);if(!meta||meta.feature_image_alt!=null&&typeof meta.feature_image_alt!=='string'||meta.feature_image_caption!=null&&typeof meta.feature_image_caption!=='string')throw new Response('Article image metadata needs review.',{status:409});return {alt:typeof meta.feature_image_alt==='string'?meta.feature_image_alt:'',caption:typeof meta.feature_image_caption==='string'?meta.feature_image_caption:''};}
export async function updateArticleImageDetails(staff:Staff,id:string,version:number,alt:string,caption:string,refresh:()=>Promise<Staff>){
 allow(staff.active&&canEditContent(staff));if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)||!Number.isSafeInteger(version)||version<1||typeof alt!=='string'||alt.length>300||typeof caption!=='string'||caption.length>1000)throw new Response('Invalid image description.',{status:400});
 return serialized(`post:${id}`,()=>serialized(staffAccessLock,async()=>{const actor=await refresh();allow(actor.active&&actor.$id===staff.$id&&canEditContent(actor));const post=await getDocument<Post>('posts',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Article not found.',{status:404});throw error;});if(post.version!==version)throw new Response('The article changed. Reload before editing.',{status:409});allow(!protectedPublication(post)||canPublish(actor));if(!post.image)throw new Response('Choose a feature image first.',{status:400});const current=articleImageDetails(post),next={alt:alt.trim(),caption:caption.trim()};if(current.alt===next.alt&&current.caption===next.caption)return {version:post.version,unchanged:true};const metadata=JSON.stringify({...imageMetadata(post.metadata)!,feature_image_alt:next.alt,feature_image_caption:next.caption});if(metadata.length>65536)throw new Response('Article metadata exceeds the supported size.',{status:400});
 try{await snapshot(actor,post);}catch(error){if(definitiveWriteRejection(error)||error instanceof Response&&[400,409].includes(error.status))throw error;throw new UnconfirmedMutation('Article revision could not be confirmed. Contact an administrator before retrying.');}let intent:{$id:string}|undefined;try{intent=await audit(actor,id,'post','Image description change requested',{fromVersion:post.version,version:post.version+1,state:'pending'});await updateDocument('posts',id,{metadata,version:post.version+1});await updateDocument('activities',intent.$id,{event:'Image description changed',details:JSON.stringify({version:post.version+1,state:'completed'})});return {version:post.version+1,unchanged:false};}catch(error){if(!intent&&definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Image description could not be confirmed. Contact an administrator before retrying.');}
 }));
}
export function articleFeatured(post:Post):boolean|null{const meta=imageMetadata(post.metadata);if(!meta||meta.featured!==undefined&&typeof meta.featured!=='boolean')throw new Response('Article featured setting needs review.',{status:409});return typeof meta.featured==='boolean'?meta.featured:null;}
export async function updateArticleFeatured(staff:Staff,id:string,version:number,featured:boolean,refresh:()=>Promise<Staff>){
 allow(staff.active&&canEditContent(staff));if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)||!Number.isSafeInteger(version)||version<1||typeof featured!=='boolean')throw new Response('Invalid featured setting.',{status:400});
 return serialized(`post:${id}`,()=>serialized(staffAccessLock,async()=>{const actor=await refresh();allow(actor.active&&actor.$id===staff.$id&&canEditContent(actor));const post=await getDocument<Post>('posts',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Article not found.',{status:404});throw error;});if(post.version!==version)throw new Response('The article changed. Reload before editing.',{status:409});allow(!protectedPublication(post)||canPublish(actor));if(articleFeatured(post)===featured)return {version:post.version,unchanged:true};const metadata=JSON.stringify({...imageMetadata(post.metadata)!,featured});if(metadata.length>65536)throw new Response('Article metadata exceeds the supported size.',{status:400});
 try{await snapshot(actor,post);}catch(error){if(definitiveWriteRejection(error)||error instanceof Response&&[400,409].includes(error.status))throw error;throw new UnconfirmedMutation('Article revision could not be confirmed. Contact an administrator before retrying.');}let intent:{$id:string}|undefined;try{intent=await audit(actor,id,'post','Featured setting change requested',{fromVersion:post.version,version:post.version+1,state:'pending'});await updateDocument('posts',id,{metadata,version:post.version+1});await updateDocument('activities',intent.$id,{event:'Featured setting changed',details:JSON.stringify({version:post.version+1,state:'completed'})});return {version:post.version+1,unchanged:false};}catch(error){if(!intent&&definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Featured setting could not be confirmed. Contact an administrator before retrying.');}
 }));
}
export function articleTags(post:Post){
 const meta=imageMetadata(post.metadata);if(!meta||meta.tags!==undefined&&!Array.isArray(meta.tags))throw new Response('Article tags need review.',{status:409});const tags=meta.tags||[];if(!Array.isArray(tags)||tags.length>100)throw new Response('Article tags need review.',{status:409});
 return tags.map((tag,index)=>{if(typeof tag==='string'&&tag.trim()&&tag.length<=200)return {index,name:tag,slug:'',visibility:'legacy'};if(!tag||typeof tag!=='object'||Array.isArray(tag)||typeof tag.name!=='string'||!tag.name.trim()||tag.name.length>200||typeof tag.slug!=='string'||!tag.slug.trim()||tag.slug.length>200||tag.visibility!=null&&(typeof tag.visibility!=='string'||tag.visibility.length>30))throw new Response('Article tags need review.',{status:409});return {index,name:tag.name,slug:tag.slug,visibility:typeof tag.visibility==='string'?tag.visibility:''};});
}
export async function updateArticleTags(staff:Staff,id:string,version:number,operation:{action:'add';name:string;slug:string}|{action:'remove';index:number},refresh:()=>Promise<Staff>){
 allow(staff.active&&canEditContent(staff));if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)||!Number.isSafeInteger(version)||version<1||!operation||typeof operation!=='object'||Array.isArray(operation))throw new Response('Invalid tag operation.',{status:400});
 if(operation.action==='add'){if(Object.keys(operation).length!==3||typeof operation.name!=='string'||!operation.name.trim()||operation.name.length>200||typeof operation.slug!=='string'||operation.slug.length>200||!/^([a-z0-9]+-)*[a-z0-9]+$/.test(operation.slug))throw new Response('Enter a tag name and lowercase slug.',{status:400});}else if(operation.action==='remove'){if(Object.keys(operation).length!==2||!Number.isSafeInteger(operation.index)||operation.index<0)throw new Response('Invalid tag selection.',{status:400});}else throw new Response('Invalid tag operation.',{status:400});
 return serialized(`post:${id}`,()=>serialized(staffAccessLock,async()=>{const actor=await refresh();allow(actor.active&&actor.$id===staff.$id&&canEditContent(actor));const post=await getDocument<Post>('posts',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Article not found.',{status:404});throw error;});if(post.version!==version)throw new Response('The article changed. Reload before editing tags.',{status:409});allow(!protectedPublication(post)||canPublish(actor));const visible=articleTags(post),meta=imageMetadata(post.metadata)!,tags=Array.isArray(meta.tags)?[...meta.tags]:[];
 if(operation.action==='add'){if(tags.length>=100||visible.some(tag=>tag.slug===operation.slug))throw new Response('This tag already exists or the tag limit was reached.',{status:400});tags.push({name:operation.name.trim(),slug:operation.slug,visibility:'public'});}else{if(operation.index>=tags.length)throw new Response('The tag no longer exists.',{status:409});tags.splice(operation.index,1);}const metadata=JSON.stringify({...meta,tags});if(metadata.length>65536)throw new Response('Article metadata exceeds the supported size.',{status:400});
 try{await snapshot(actor,post);}catch(error){if(definitiveWriteRejection(error)||error instanceof Response&&[400,409].includes(error.status))throw error;throw new UnconfirmedMutation('Article revision could not be confirmed. Contact an administrator before retrying.');}let intent:{$id:string}|undefined;try{intent=await audit(actor,id,'post','Post tags change requested',{fromVersion:post.version,version:post.version+1,state:'pending'});await updateDocument('posts',id,{metadata,version:post.version+1});await updateDocument('activities',intent.$id,{event:'Post tags changed',details:JSON.stringify({version:post.version+1,state:'completed'})});return {version:post.version+1};}catch(error){if(!intent&&definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Tag change could not be confirmed. Contact an administrator before retrying.');}
 }));
}
function restoreEditorialMetadata(current:Record<string,unknown>,old:Post){
 const editorial=process.env.CRM_ARTICLE_REVISION_METADATA_ENABLED==='true',social=process.env.CRM_ARTICLE_REVISION_SOCIAL_ENABLED==='true',canonical=process.env.CRM_ARTICLE_REVISION_CANONICAL_ENABLED==='true';if(!editorial&&!social&&!canonical)return current;
 const previous=imageMetadata(old.metadata);if(!previous)throw new Response('Revision metadata needs review before restoring.',{status:409});if(editorial){articleTags(old);articleFeatured(old);}if(social)articleSocial(old);if(canonical)articleCanonical(old);const result={...current},keys=[...(editorial?['tags','featured']:[]),...(social?Object.keys(socialFields):[]),...(canonical?['canonical_url']:[])];for(const key of keys){if(Object.hasOwn(previous,key))result[key]=previous[key];else delete result[key];}return result;
}
async function snapshot(staff: Staff, post: Post) {
  const id = createHash("sha256").update(`revision:${post.$id}:${post.version}`).digest("hex").slice(0, 32);
  const data = { postId: post.$id, actor: staff.$id, payload: JSON.stringify(post), version: post.version };
  if (data.payload.length > 1000000) throw new Response("This article is too large to retain a safe revision.", { status: 400 });
  try { await createDocument("revisions", data, id); }
  catch (error) {
    if (!(error instanceof AppwriteError) || error.status !== 409) throw error;
    const existing = await getDocument<typeof data>("revisions", id);
    if (existing.postId !== post.$id || existing.version !== post.version || existing.payload !== data.payload) throw new Response("Revision history needs review before this article can change.", { status: 409 });
  }
}
export type MobileMetadataInput={version:number;title:string;excerpt:string;metaTitle:string;metaDescription:string;author:string};
export type MobilePublicationInput={version:number;status:string;publishedAt:string};
export type MobileBodyInput={version:number;body:string;acceptSanitization:boolean};
type VisualChanges=Parameters<typeof replaceVisualBlocks>[1];
function validateVisual(staff:Staff,id:string,version:number,changes:VisualChanges,operation?:VisualStructureOperation){
 allow(staff.active&&canEditContent(staff));
 if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)||!Number.isSafeInteger(version)||version<1||!Array.isArray(changes)||(!operation&&changes.length<1)||(operation&&changes.length>0)||changes.length>100||changes.some(change=>!change||typeof change!=='object'||(Object.keys(change).length!==2&&!(Object.keys(change).length===3&&Object.hasOwn(change,'marks')&&Object.hasOwn(change,'text')))||!Object.hasOwn(change,'index')||!(Object.hasOwn(change,'text')||Object.hasOwn(change,'runs'))))throw new Response('Invalid article blocks.',{status:400});
 if((operation?.type==='image'||operation?.type==='image-replace')&&(typeof operation.mediaId!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(operation.mediaId)))throw new Response('Invalid image block.',{status:400});
}
async function visualCandidate(post:Post,changes:VisualChanges,operation?:VisualStructureOperation){
  let image:{src:string;alt:string;caption:string}|undefined;
  if(operation?.type==='image'||operation?.type==='image-replace'){
   const media=await mediaFor(operation.mediaId);if(!media.published||!imageTypes.includes(media.mime)||typeof media.alt!=='string'||!media.alt.trim()||media.alt.length>300||media.caption!=null&&(typeof media.caption!=='string'||media.caption.length>1000))throw new Response('This image is no longer available for public use.',{status:409});
   let origin:string;try{const url=new URL(process.env.VITE_APP_URL||'https://proconsulting.uk');if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error();origin=url.origin;}catch{throw new Response('Public website address needs review.',{status:503});}image={src:`${origin}/media/${operation.mediaId}`,alt:media.alt,caption:media.caption};
  }
  const body=operation?changeVisualStructure(post.body,operation,image):replaceVisualBlocks(post.body,changes);
  return body;
}

// A preview performs reads only. No revision, lock, activity or post write is made.
export async function previewMobileVisual(staff:Staff,id:string,version:number,changes:{index:number;text?:string;marks?:VisualMark[];runs?:{index:number;text:string;marks?:VisualMark[];removeFormat?:boolean;linkUrl?:string}[]}[],refresh:()=>Promise<Staff>,operation?:VisualStructureOperation){
 validateVisual(staff,id,version,changes,operation);
 const post=await getDocument<Post>('posts',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Article not found.',{status:404});throw error;});
 if(post.version!==version)throw new Response('This article changed. Reload before previewing.',{status:409});
 allow(!protectedPublication(post)||canPublish(staff));
 if(typeof post.body!=='string'||post.body.length>500000)throw new Response('Article content needs review on the web.',{status:409});
 const proposed=await visualCandidate(post,changes,operation);
 const clean=safeArticle(proposed);
 const latest=await getDocument<Post>('posts',id);
 const current=await refresh();
 allow(current.$id===staff.$id&&current.active&&canEditContent(current)&&(!protectedPublication(latest)||canPublish(current)));
 if(latest.version!==post.version||latest.status!==post.status)throw new Response('This article changed. Reload before previewing.',{status:409});
 return {version,bodyVersion:1,body:mobileArticleBlocks(clean,{src:post.image||'',alt:featureImageAlt(post)}),sanitizedChanged:clean!==proposed,canSave:!protectedPublication(post)||hasArticleContent(clean)};
}

export async function updateMobileVisualBlocks(staff:Staff,id:string,version:number,changes:{index:number;text?:string;marks?:VisualMark[];runs?:{index:number;text:string;marks?:VisualMark[];removeFormat?:boolean;linkUrl?:string}[]}[],refresh:()=>Promise<Staff>,operation?:VisualStructureOperation){
 validateVisual(staff,id,version,changes,operation);
 const save=()=>serialized(staffAccessLock,async()=>{
  const actor=await refresh();allow(actor.active&&actor.$id===staff.$id&&canEditContent(actor));
  const post=await getDocument<Post>('posts',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Article not found.',{status:404});throw error;});
  if(post.version!==version)throw new Response('This article changed. Reload before saving.',{status:409});allow(!protectedPublication(post)||canPublish(actor));
  if(typeof post.body!=='string'||post.body.length>500000)throw new Response('Article content needs review on the web.',{status:409});
  const body=await visualCandidate(post,changes,operation);if(body===post.body)return {version:post.version,unchanged:true};if(protectedPublication(post)&&!hasArticleContent(safeArticle(body)))throw new Response('A published or scheduled article needs content.',{status:400});
  try{await snapshot(actor,post);}catch(error){if(definitiveWriteRejection(error)||error instanceof Response&&[400,409].includes(error.status))throw error;throw new UnconfirmedMutation('Article revision could not be confirmed. Contact an administrator before retrying.');}
  let intent:{$id:string}|undefined;
  try{intent=await audit(actor,id,'post','Post blocks change requested',{fromVersion:version,version:version+1,state:'pending'});await updateDocument('posts',id,{body,version:version+1});await updateDocument('activities',intent.$id,{event:'Post blocks changed',details:JSON.stringify({version:version+1,state:'completed'})});return {version:version+1,unchanged:false};}
  catch(error){if(!intent&&definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Article blocks could not be confirmed. Contact an administrator before retrying.');}
 });
 return serialized(`post:${id}`,()=>(operation?.type==='image'||operation?.type==='image-replace')?serialized(`media:${operation.mediaId}`,save):save());
}
export async function updateMobileBody(staff:Staff,id:string,input:MobileBodyInput,refresh:()=>Promise<Staff>){
 allow(staff.active&&canEditContent(staff));
 if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)||!Number.isSafeInteger(input.version)||input.version<1||typeof input.body!=='string'||input.body.length>500000||typeof input.acceptSanitization!=='boolean')throw new Response('Invalid article content.',{status:400});
 const body=safeArticle(input.body);if(body.length>500000)throw new Response('Article content is too large.',{status:400});
 return serialized(`post:${id}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await refresh();allow(actor.active&&actor.$id===staff.$id&&canEditContent(actor));
  const post=await getDocument<Post>('posts',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Article not found.',{status:404});throw error;});
  if(post.version!==input.version)throw new Response('This article changed. Reload before saving.',{status:409});allow(!protectedPublication(post)||canPublish(actor));
  if(typeof post.body!=='string')throw new Response('Article content needs review.',{status:409});
  const original=safeArticle(post.body);if(body===original)return {version:post.version,unchanged:true};
  if((post.body!==original||input.body!==body)&&!input.acceptSanitization)throw new Response('Review and accept content sanitization before saving.',{status:422});
  if(protectedPublication(post)&&!hasArticleContent(body))throw new Response('A published or scheduled article needs content.',{status:400});
  try{await snapshot(actor,post);}catch(error){if(definitiveWriteRejection(error)||error instanceof Response&&[400,409].includes(error.status))throw error;throw new UnconfirmedMutation('Article revision could not be confirmed. Contact an administrator before retrying.');}
  let intent:{$id:string}|undefined;
  try{intent=await audit(actor,id,'post','Post body change requested',{fromVersion:post.version,version:post.version+1,state:'pending'});await updateDocument('posts',id,{body,version:post.version+1});await updateDocument('activities',intent.$id,{event:'Post body changed',details:JSON.stringify({version:post.version+1,state:'completed'})});return {version:post.version+1,unchanged:false};}
  catch(error){if(!intent&&definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Article body could not be confirmed. Contact an administrator before retrying.');}
 }));
}
export async function setMobileCover(staff:Staff,id:string,mediaId:string,version:number,refresh:()=>Promise<Staff>){
 allow(staff.active&&canEditContent(staff));
 if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)||!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(mediaId)||!Number.isSafeInteger(version)||version<1)throw new Response('Invalid cover request.',{status:400});
 let origin:string;try{const url=new URL(process.env.VITE_APP_URL||'https://proconsulting.uk');if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error();origin=url.origin;}catch{throw new Response('Public website address needs review.',{status:503});}
 return serialized(`post:${id}`,()=>serialized(`media:${mediaId}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await refresh();allow(actor.active&&actor.$id===staff.$id&&canEditContent(actor));
  const post=await getDocument<Post>('posts',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Article not found.',{status:404});throw error;});
  if(post.version!==version)throw new Response('This article changed. Reload before saving.',{status:409});allow(!protectedPublication(post)||canPublish(actor));
  const media=await mediaFor(mediaId);if(!media.published||!imageTypes.includes(media.mime)||!media.alt.trim()||media.alt.length>300||media.caption!=null&&(typeof media.caption!=='string'||media.caption.length>1000))throw new Response('This image is no longer available for public use.',{status:409});
  const existing=imageMetadata(post.metadata);if(!existing)throw new Response('Article image metadata needs review.',{status:409});
  const caption=media.caption||'';const metadata=JSON.stringify({...existing,feature_image_alt:media.alt,...(caption||Object.hasOwn(existing,'feature_image_caption')?{feature_image_caption:caption}:{})});if(metadata.length>65536)throw new Response('Article metadata exceeds the supported size.',{status:400});
  const image=`${origin}/media/${mediaId}`;if(post.image===image&&articleImageDetails(post).alt===media.alt&&articleImageDetails(post).caption===caption)return {version:post.version,unchanged:true};
  try{await snapshot(actor,post);}catch(error){if(definitiveWriteRejection(error)||error instanceof Response&&[400,409].includes(error.status))throw error;throw new UnconfirmedMutation('Article revision could not be confirmed. Contact an administrator before retrying.');}
  let intent:{$id:string}|undefined;
  try{intent=await audit(actor,id,'post','Post cover change requested',{mediaId,fromVersion:post.version,version:post.version+1,state:'pending'});await updateDocument('posts',id,{image,metadata,version:post.version+1});await updateDocument('activities',intent.$id,{event:'Post cover changed',details:JSON.stringify({mediaId,version:post.version+1,state:'completed'})});return {version:post.version+1,unchanged:false};}
  catch(error){if(!intent&&definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Article cover could not be confirmed. Contact an administrator before retrying.');}
 })));
}
export type ArticleSnapshot = {postId:string; payload:string; version:number};

function articleUrlValid(value:string, canonical=false) {
  if (!value) return true;
  if (!/^https:\/\//i.test(value) || /[\u0000-\u001f\u007f\\]/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !(canonical && url.hash);
  } catch { return false; }
}
function checkImageUrl(value:string, canonical=false) {
  if (!articleUrlValid(value,canonical)) throw new Response('A revision URL needs review before restoring.',{status:409});
}

// Previews and both write paths must agree about the exact fields being restored.
export function articleRestorePlan(post:Post, revision:ArticleSnapshot) {
  allow(revision.postId===post.$id);
  const invalid = () => new Response('Revision needs review before restoring.',{status:409});
  let old:Post;
  try {old=JSON.parse(revision.payload);} catch {throw invalid();}
  const limits={title:300,body:500000,excerpt:2000,image:2000,metaTitle:300,metaDescription:1000,author:200} as const;
  if (!Number.isSafeInteger(revision.version) || revision.version<1 || revision.version>=post.version ||
      !old || typeof old!=='object' || old.$id!==post.$id || old.version!==revision.version ||
      Object.entries(limits).some(([key,max])=>typeof old[key as keyof typeof limits]!=='string'||old[key as keyof typeof limits].length>max) ||
      !old.title.trim() || (old.metadata!=null && typeof old.metadata!=='string')) throw invalid();
  checkImageUrl(old.image);
  const body=safeArticle(old.body);
  if ((protectedPublication(post)||post.status==='review') && !hasArticleContent(body))
    throw new Response('The current publication state requires article content.',{status:400});
  if (body.length>500000) throw invalid();
  const current=imageMetadata(post.metadata), previous=imageMetadata(old.metadata);
  if (!current || !previous) throw invalid();
  const image=articleImageDetails(old);
  if (image.alt.length>300 || image.caption.length>1000) throw invalid();
  const restored=restoreEditorialMetadata(current,old);
  if (process.env.CRM_ARTICLE_REVISION_SOCIAL_ENABLED==='true') {
    const social=articleSocial(old);
    checkImageUrl(social.og_image);
    checkImageUrl(social.twitter_image);
  }
  if (process.env.CRM_ARTICLE_REVISION_CANONICAL_ENABLED==='true') checkImageUrl(articleCanonical(old),true);
  for (const key of ['feature_image_alt','feature_image_caption']) {
    if (Object.hasOwn(previous,key)) restored[key]=previous[key];
    else delete restored[key];
  }
  const metadata=JSON.stringify(restored);
  if (metadata.length>65536) throw new Response('Article metadata exceeds the supported size.',{status:400});
  const changes={title:old.title,body,excerpt:old.excerpt,image:old.image,metaTitle:old.metaTitle,
    metaDescription:old.metaDescription,author:old.author,metadata};
  return {changes,sanitized:body!==old.body};
}

async function applyRevision(staff:Staff,id:string,revisionId:string,version:number,refresh:()=>Promise<Staff>,restoreEditorial:boolean,restoreSocial:boolean,restoreCanonical:boolean){
 allow(staff.active&&canEditContent(staff));if((process.env.CRM_ARTICLE_REVISION_CANONICAL_ENABLED==='true')!==restoreCanonical||(process.env.CRM_ARTICLE_REVISION_SOCIAL_ENABLED==='true')!==restoreSocial||(process.env.CRM_ARTICLE_REVISION_METADATA_ENABLED==='true')!==restoreEditorial)throw new Response('Revision options changed. Reload before restoring.',{status:409});
 if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)||!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(revisionId)||!Number.isSafeInteger(version)||version<1)throw new Response('Invalid revision request.',{status:400});
 return serialized(`post:${id}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await refresh();allow(actor.active&&actor.$id===staff.$id&&canEditContent(actor));
  const post=await getDocument<Post>('posts',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Article not found.',{status:404});throw error;});
  if(post.version!==version)throw new Response('This article changed. Reload before restoring.',{status:409});
  allow(!protectedPublication(post)||canPublish(actor));
  const revision=await getDocument<ArticleSnapshot>('revisions',revisionId).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Revision not found.',{status:404});throw error;});
  const {changes}=articleRestorePlan(post,revision);
  try{await snapshot(actor,post);}catch(error){if(definitiveWriteRejection(error)||error instanceof Response&&[400,409].includes(error.status))throw error;throw new UnconfirmedMutation('Article revision could not be confirmed. Contact an administrator before retrying.');}
  let intent:{$id:string}|undefined;
  try{
   intent=await audit(actor,id,'post','Post restore requested',{revisionId,fromVersion:post.version,version:post.version+1,state:'pending'});
   const saved=await updateDocument<Post>('posts',id,{...changes,version:post.version+1});
   await updateDocument('activities',intent.$id,{event:'Post revision restored',details:JSON.stringify({revisionId,version:post.version+1,state:'completed'})});
   return saved;
  }catch(error){if(!intent&&definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Article restore could not be confirmed. Contact an administrator before retrying.');}
 }));
}
export async function restoreMobilePost(staff:Staff,id:string,revisionId:string,version:number,refresh:()=>Promise<Staff>,restoreEditorial=false,restoreSocial=false,restoreCanonical=false){
  const saved=await applyRevision(staff,id,revisionId,version,refresh,restoreEditorial,restoreSocial,restoreCanonical);
  return {version:saved.version};
}
export type MobileCreateInput={submissionId:string;title:string;slug:string;section:string;text:string};
function mobileTextMarkup(heading:string,text:string){
 const escape=(value:string)=>value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
 return (heading.trim()?`<h2>${escape(heading.trim())}</h2>`:'')+text.trim().split(/\r?\n\s*\r?\n/).map(paragraph=>`<p>${escape(paragraph.trim()).replace(/\r?\n/g,'<br>')}</p>`).join('');
}
export async function createMobilePost(staff:Staff,input:MobileCreateInput,refresh:()=>Promise<Staff>){
 allow(staff.active&&canEditContent(staff));
 if(typeof input.submissionId!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(input.submissionId)||typeof input.title!=='string'||!input.title.trim()||input.title.length>300||typeof input.slug!=='string'||input.slug.length>200||!/^([a-z0-9]+-)*[a-z0-9]+$/.test(input.slug)||typeof input.section!=='string'||!['education','immigration','general'].includes(input.section)||typeof input.text!=='string'||input.text.length>10000)throw new Response('Check the article title, URL and content.',{status:400});
 const id=createHash('sha256').update(`mobile-post:${staff.$id}:${input.submissionId}`).digest('hex').slice(0,32);
 return serialized('post:new',()=>serialized(staffAccessLock,async()=>{
  const actor=await refresh();allow(actor.active&&actor.$id===staff.$id&&canEditContent(actor));
  const existing=await listDocuments<Post>('posts',[query('equal','slug',[input.slug]),query('equal','section',[input.section]),query('limit',undefined,[2])]);
  if(existing.documents.length)throw new Response('That URL is already in use.',{status:422});
  const payload={title:input.title.trim(),slug:input.slug,section:input.section,status:'draft',body:input.text.trim()?mobileTextMarkup('',input.text):'',excerpt:'',image:'',publishedAt:'',metaTitle:'',metaDescription:'',author:actor.name,legacyId:'',metadata:'{}',version:1};
  let intent:{$id:string}|undefined;
  try{
   intent=await audit(actor,id,'post','Post creation requested',{status:'draft',version:1,state:'pending'});
   await createDocument('posts',payload,id);
   await updateDocument('activities',intent.$id,{event:'Post created',details:JSON.stringify({status:'draft',version:1,state:'completed'})});
   return {id};
  }catch(error){if(!intent&&definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Article creation could not be confirmed. Contact an administrator before retrying.');}
 }));
}
export type DuplicatePostInput={submissionId:string;version:number;title:string;slug:string};
export async function duplicatePost(staff:Staff,id:string,input:DuplicatePostInput,refresh:()=>Promise<Staff>){
 allow(staff.active&&canEditContent(staff));
 if(id==='new'||!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)||typeof input.submissionId!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(input.submissionId)||!Number.isSafeInteger(input.version)||input.version<1||typeof input.title!=='string'||!input.title.trim()||input.title.length>300||typeof input.slug!=='string'||input.slug.length>200||!/^([a-z0-9]+-)*[a-z0-9]+$/.test(input.slug))throw new Response('Check the title and new URL slug.',{status:400});
 const target=createHash('sha256').update(`duplicate-post:${staff.$id}:${input.submissionId}`).digest('hex').slice(0,32);
 return serialized('post:new',()=>serialized(`post:${id}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await refresh();allow(actor.active&&actor.$id===staff.$id&&canEditContent(actor));const source=await getDocument<Post>('posts',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Article not found.',{status:404});throw error;});
  if(source.version!==input.version)throw new Response('The article changed. Reload before duplicating.',{status:409});allow(!protectedPublication(source)||canPublish(actor));
  if(typeof source.body!=='string'||source.body.length>500000||safeArticle(source.body)!==source.body)throw new Response('This article needs source review before it can be duplicated.',{status:409});
  if(!['education','immigration','general'].includes(source.section))throw new Response('Article section needs review.',{status:409});
  const meta=imageMetadata(source.metadata);if(!meta||meta.feature_image_alt!=null&&(typeof meta.feature_image_alt!=='string'||meta.feature_image_alt.length>300)||meta.feature_image_caption!=null&&(typeof meta.feature_image_caption!=='string'||meta.feature_image_caption.length>1000)||[['excerpt',2000],['image',2000],['metaTitle',300],['metaDescription',1000],['author',200]].some(([key,max])=>typeof source[key as keyof Post]!=='string'||(source[key as keyof Post] as string).length>(max as number)))throw new Response('Article metadata needs review before duplication.',{status:409});
  if(meta.tags!==undefined&&(!Array.isArray(meta.tags)||meta.tags.length>100||meta.tags.some(tag=>typeof tag==='string'?!tag.trim()||tag.length>200:!tag||typeof tag!=='object'||Array.isArray(tag)||Object.keys(tag).some(key=>!['name','slug','visibility'].includes(key))||typeof tag.name!=='string'||!tag.name.trim()||tag.name.length>200||typeof tag.slug!=='string'||!tag.slug.trim()||tag.slug.length>200||tag.visibility!=null&&(typeof tag.visibility!=='string'||tag.visibility.length>30))))throw new Response('Article tags need review before duplication.',{status:409});
  const existing=await listDocuments<Post>('posts',[query('equal','slug',[input.slug]),query('equal','section',[source.section]),query('limit',undefined,[2])]);if(existing.documents.length)throw new Response('That URL is already in use.',{status:422});
  articleSocial(source);const copiedSocial=Object.fromEntries(Object.keys(socialFields).filter(key=>Object.hasOwn(meta,key)).map(key=>[key,meta[key]]));const metadata=JSON.stringify({feature_image_alt:featureImageAlt(source),...(typeof meta.feature_image_caption==='string'?{feature_image_caption:meta.feature_image_caption}:{}),...(meta.tags!==undefined?{tags:meta.tags}:{}),...copiedSocial});if(metadata.length>65536)throw new Response('Article metadata exceeds the supported size.',{status:400});const payload={title:input.title.trim(),slug:input.slug,section:source.section,status:'draft',body:source.body,excerpt:source.excerpt||'',image:source.image||'',publishedAt:'',metaTitle:source.metaTitle||'',metaDescription:source.metaDescription||'',author:source.author||actor.name,legacyId:'',metadata,version:1};let intent:{$id:string}|undefined;
  try{intent=await audit(actor,target,'post','Post duplication requested',{sourceId:id,sourceVersion:source.version,state:'pending'});await createDocument('posts',payload,target);await updateDocument('activities',intent.$id,{event:'Post duplicated',details:JSON.stringify({sourceId:id,sourceVersion:source.version,state:'completed'})});return {id:target};}
  catch(error){if(!intent&&definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Article duplication could not be confirmed. Contact an administrator before retrying.');}
 })));
}
export type MobileAppendInput={version:number;heading:string;text:string};
export async function appendMobileContent(staff:Staff,id:string,input:MobileAppendInput,refresh:()=>Promise<Staff>){
 allow(staff.active&&canEditContent(staff));
 if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)||!Number.isSafeInteger(input.version)||input.version<1||typeof input.heading!=='string'||input.heading.length>300||typeof input.text!=='string'||input.text.length>10000||!input.text.trim())throw new Response('Enter text to add to the article.',{status:400});
 const added=mobileTextMarkup(input.heading,input.text);
 return serialized(`post:${id}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await refresh();allow(actor.active&&actor.$id===staff.$id&&canEditContent(actor));
  const post=await getDocument<Post>('posts',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Article not found.',{status:404});throw error;});
  if(post.version!==input.version)throw new Response('This article changed. Reload before saving.',{status:409});
  allow(!protectedPublication(post)||canPublish(actor));
  if(typeof post.body!=='string'||post.body.length+added.length>500000)throw new Response('This article is too large to add text safely.',{status:400});
  try{await snapshot(actor,post);}catch(error){if(definitiveWriteRejection(error)||error instanceof Response&&[400,409].includes(error.status))throw error;throw new UnconfirmedMutation('Article revision could not be confirmed. Contact an administrator before retrying.');}
  let intent:{$id:string}|undefined;
  try{
   intent=await audit(actor,id,'post','Post content addition requested',{fromVersion:post.version,version:post.version+1,state:'pending'});
   await updateDocument('posts',id,{body:post.body+added,version:post.version+1});
   await updateDocument('activities',intent.$id,{event:'Post content added',details:JSON.stringify({version:post.version+1,state:'completed'})});
   return {version:post.version+1};
  }catch(error){if(!intent&&definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Article content could not be confirmed. Contact an administrator before retrying.');}
 }));
}
export async function updateMobilePublication(staff:Staff,id:string,input:MobilePublicationInput,refresh:()=>Promise<Staff>){
 return publicationChange(staff,id,input,refresh,false);
}
export async function requestEditorialReview(staff:Staff,id:string,input:{version:number},refresh:()=>Promise<Staff>){
 return publicationChange(staff,id,{version:input.version,status:'review',publishedAt:''},refresh,true);
}
async function publicationChange(staff:Staff,id:string,input:MobilePublicationInput,refresh:()=>Promise<Staff>,reviewOnly:boolean){
 allow(staff.active&&canEditContent(staff));
 if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)||!Number.isSafeInteger(input.version)||input.version<1||typeof input.status!=='string'||!['draft','review','scheduled','published','archived'].includes(input.status)||typeof input.publishedAt!=='string'||input.publishedAt.length>40)throw new Response('Invalid publication settings.',{status:400});
 return serialized(`post:${id}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await refresh();allow(actor.active&&actor.$id===staff.$id&&canEditContent(actor));
  const post=await getDocument<Post>('posts',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Article not found.',{status:404});throw error;});
  if(post.version!==input.version)throw new Response('This article changed. Reload before saving.',{status:409});
  if(reviewOnly){
   allow(!protectedPublication(post));
   if(post.status!=='draft')throw new Response('Only a draft can be submitted for review.',{status:409});
  }else allow(canPublish(actor));
  if(input.status==='review'&&!hasArticleContent(safeArticle(post.body)))throw new Response('Add article content before requesting review.',{status:400});
  if(['published','scheduled'].includes(input.status)&&!hasArticleContent(safeArticle(post.body)))throw new Response('Add article content before publishing or scheduling.',{status:400});
  let publishedAt=post.publishedAt||'';
  if(input.status==='scheduled'){publishedAt=scheduledInstant(input.publishedAt)||'';if(!publishedAt||Date.parse(publishedAt)<=Date.now())throw new Response('Choose a future publishing date with a timezone.',{status:400});}
  else if(input.status==='published'&&(!publishedAt||post.status==='scheduled'||!Number.isFinite(Date.parse(publishedAt))||Date.parse(publishedAt)>Date.now()))publishedAt=new Date().toISOString();
  if(post.status===input.status&&post.publishedAt===publishedAt)return {version:post.version,unchanged:true};
  try{await snapshot(actor,post);}catch(error){if(definitiveWriteRejection(error)||error instanceof Response&&[400,409].includes(error.status))throw error;throw new UnconfirmedMutation('Article revision could not be confirmed. Contact an administrator before retrying.');}
  let intent:{$id:string}|undefined;
  try{
   intent=await audit(actor,id,'post','Post publication change requested',{fromStatus:post.status,status:input.status,fromVersion:post.version,version:post.version+1,state:'pending'});
   await updateDocument('posts',id,{status:input.status,publishedAt,version:post.version+1});
   await updateDocument('activities',intent.$id,{event:'Post publication changed',details:JSON.stringify({fromStatus:post.status,status:input.status,version:post.version+1,state:'completed'})});
   return {version:post.version+1,unchanged:false};
  }catch(error){if(!intent&&definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Article publication could not be confirmed. Contact an administrator before retrying.');}
 }));
}
export async function updateMobileMetadata(staff:Staff,id:string,input:MobileMetadataInput,refresh:()=>Promise<Staff>){
 allow(staff.active&&canEditContent(staff));
 if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)||!Number.isSafeInteger(input.version)||input.version<1)throw new Response('Invalid article version.',{status:400});
 const limits={title:300,excerpt:2000,metaTitle:300,metaDescription:1000,author:200} as const;
 for(const [key,limit] of Object.entries(limits))if(typeof input[key as keyof typeof limits]!=='string'||input[key as keyof typeof limits].length>limit)throw new Response('Invalid article fields.',{status:400});
 const title=input.title.trim();if(!title)throw new Response('Enter an article title.',{status:400});
 return serialized(`post:${id}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await refresh();allow(actor.active&&actor.$id===staff.$id&&canEditContent(actor));
  const post=await getDocument<Post>('posts',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Article not found.',{status:404});throw error;});
  if(post.version!==input.version)throw new Response('This article changed. Reload before saving.',{status:409});
  allow(!protectedPublication(post)||canPublish(actor));
  const changes={title,excerpt:input.excerpt.trim(),metaTitle:input.metaTitle.trim(),metaDescription:input.metaDescription.trim(),author:input.author.trim()||actor.name};
  if(Object.entries(changes).every(([key,value])=>post[key as keyof typeof changes]===value))return {version:post.version,unchanged:true};
  try{await snapshot(actor,post);}catch(error){if(definitiveWriteRejection(error)||error instanceof Response&&[400,409].includes(error.status))throw error;throw new UnconfirmedMutation('Article revision could not be confirmed. Contact an administrator before retrying.');}
  let intent:{ $id:string }|undefined;
  try{
   intent=await audit(actor,id,'post','Post save requested',{title,status:post.status,fromVersion:post.version,version:post.version+1,state:'pending'});
   await updateDocument('posts',id,{...changes,version:post.version+1});
   await updateDocument('activities',intent.$id,{event:'Post updated',details:JSON.stringify({title,status:post.status,version:post.version+1,state:'completed'})});
   return {version:post.version+1,unchanged:false};
  }catch(error){if(!intent&&definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Article save could not be confirmed. Contact an administrator before retrying.');}
 }));
}
export async function savePost(staff: Staff, id: string, form: FormData, refresh:()=>Promise<Staff>=async()=>staff) {
  allow(staff.active && canEditContent(staff));
  return serialized(`post:${id}`, () => serialized(staffAccessLock,async () => {
    const actor=await refresh();
    allow(actor.active && actor.$id===staff.$id && canEditContent(actor));
    const rawExisting = id === "new" ? null : await getDocument<Post>("posts",id);
    const existing = rawExisting ? {...rawExisting,body:safeArticle(rawExisting.body)} : null;
    if (existing && existing.version !== Number(field(form, "version"))) throw new Response("This post has changed. Refresh before saving.", { status: 409 });
    const title = field(form, "title", 300), slug = field(form, "slug", 200), section = field(form, "section", 30), status = field(form, "status", 30);
    if (!title || !slug || !/^([a-z0-9]+-)*[a-z0-9]+$/.test(slug)) throw new Response("Enter a title and a lowercase URL slug with hyphens.", { status: 400 });
    if (!["education", "immigration", "general"].includes(section) || !["draft", "review", "scheduled", "published", "archived"].includes(status)) throw new Response("Invalid content settings", { status: 400 });
    allow(canPublish(actor) || !["published", "scheduled"].includes(status));
    allow(!existing || !protectedPublication(existing) || canPublish(actor));
    if(rawExisting&&existing&&rawExisting.body!==existing.body&&field(form,"acceptSourceSanitization",5)!=="true")throw new Response("Review and confirm source sanitization before saving this article.",{status:409});
    if (existing && (existing.slug !== slug || existing.section !== section)) throw new Response("URL changes require a redirect migration. Keep the existing section and slug for now.", { status: 400 });
    const duplicates = await listDocuments<Post>("posts", [query("equal", "slug", [slug]), query("equal", "section", [section]), query("limit", undefined, [2])]);
    if (duplicates.documents.some(p => p.$id !== existing?.$id)) throw new Response("That URL is already in use.", { status: 409 });
    const image = field(form, "image", 2000);
    if (!articleUrlValid(image)) throw new Response("Enter a valid HTTPS image address without a username or password.", { status: 400 });
    const body = safeArticle(field(form, "body", 500000));
    if (body.length > 500000) throw new Response("The formatted article exceeds the supported size.", { status: 400 });
    if (status==="review"&&!hasArticleContent(body))throw new Response('Add article content before requesting review.',{status:400});
    if (["published", "scheduled"].includes(status) && !hasArticleContent(body)) throw new Response("Add article content before publishing or scheduling.", { status: 400 });
    const requestedDate = status === "scheduled" ? scheduledInstant(field(form,"publishedAt",40))||"" : "";
    if (status === "scheduled" && (!requestedDate || Date.parse(requestedDate) <= Date.now())) throw new Response("Choose a future publishing date with a timezone.", { status: 400 });
    let publishedAt = existing?.publishedAt || "";
    if (status === "scheduled") publishedAt = requestedDate;
    else if (status === "published" && (!publishedAt || existing?.status === "scheduled" || !Number.isFinite(Date.parse(publishedAt)) || Date.parse(publishedAt)>Date.now())) publishedAt = new Date().toISOString();
    let imageChange: {metadata?:string} = {};
    if (form.has("imageAlt") && form.get("imageAlt") !== featureImageAlt(existing)) {
      const alt = field(form,"imageAlt",300);
      const metadata = imageMetadata(existing?.metadata);
      if (!metadata) throw new Response("Existing image metadata needs review before changing alternative text.",{status:409});
      const updated = JSON.stringify({...metadata,feature_image_alt:alt});
      if (updated.length > 65536) throw new Response("Article metadata exceeds the supported size.",{status:400});
      imageChange = {metadata:updated};
    }
    if(form.has("imageCaption")){const caption=field(form,"imageCaption",1000),metadata=imageMetadata(imageChange.metadata??existing?.metadata);if(!metadata)throw new Response("Existing image metadata needs review before changing caption.",{status:409});const updated=JSON.stringify({...metadata,feature_image_caption:caption});if(updated.length>65536)throw new Response("Article metadata exceeds the supported size.",{status:400});imageChange={metadata:updated};}
    const payload = { ...imageChange, title, slug, section, status, body, excerpt: field(form, "excerpt", 2000), image, publishedAt, metaTitle: field(form, "metaTitle", 300), metaDescription: field(form, "metaDescription", 1000), author: field(form, "author", 200) || actor.name, legacyId: existing?.legacyId ?? "", version: (existing?.version ?? 0) + 1 };
    const targetId = existing?.$id ?? randomUUID();
    let intent: { $id: string } | undefined;
    try {
      if (rawExisting) await snapshot(actor, rawExisting);
      intent = await audit(actor, targetId, "post", "Post save requested", { title, status, fromVersion: existing?.version ?? 0, version: payload.version, state: "pending" });
      const post = existing ? await updateDocument<Post>("posts", id, payload) : await createDocument("posts", payload, targetId);
      await updateDocument("activities", intent.$id, { event: existing ? "Post updated" : "Post created", details: JSON.stringify({ title, status, version: payload.version, state: "completed" }) });
      return post;
    } catch (error) {
      if (!intent && (definitiveWriteRejection(error) || error instanceof Response && [400,409].includes(error.status))) throw error;
      throw new UnconfirmedMutation("Save could not be confirmed. Do not submit again. Ask an administrator to check the article and activity history.");
    }
  }));
}
export async function restorePost(staff: Staff, id: string, revisionId: string, version: string, restoreEditorial=false, restoreSocial=false, restoreCanonical=false, refresh:()=>Promise<Staff>=async()=>staff) {
  if (!/^[1-9][0-9]*$/.test(version)) throw new Response('Invalid revision request.',{status:400});
  return applyRevision(staff,id,revisionId,Number(version),refresh,restoreEditorial,restoreSocial,restoreCanonical);
}
