import {hasArticleContent} from '~/lib/article-html';
import {editorialHints} from './publication';
import {AppwriteError,getDocument,listDocuments,query} from '~/lib/appwrite.server';
import {allow,queuePage} from './crm.server';
import {articleCanonical,articleFeatured,articleImageDetails,articleSocial,articleTags,featureImageAlt,postFor,protectedPublication,safeArticle} from './content.server';
import {canEditContent,canPublish,type Post,type Staff} from './domain';
import {mobileArticleBlocks} from './mobile-article-blocks.server';
import {imageTypes,mediaFor} from './media.server';
import {downloadFile,mediaBucket} from './storage.server';
import {visualArticleParts} from './mobile-visual-blocks.server';

function requireContent(staff:Staff){allow(staff.active&&canEditContent(staff));}
async function recheck(staff:Staff,refresh:()=>Promise<Staff>){const current=await refresh();requireContent(current);allow(current.$id===staff.$id);return current;}
export async function mobileArticleCanonical(staff:Staff,refresh:()=>Promise<Staff>,id:string){requireContent(staff);if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id))throw new Response('Invalid article ID.',{status:400});const post=await getDocument<Post>('posts',id),current=await recheck(staff,refresh);allow(!protectedPublication(post)||canPublish(current));return {version:post.version,canonical:articleCanonical(post)};}
export async function mobileArticleSocial(staff:Staff,refresh:()=>Promise<Staff>,id:string){requireContent(staff);if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id))throw new Response('Invalid article ID.',{status:400});const post=await getDocument<Post>('posts',id),current=await recheck(staff,refresh);allow(!protectedPublication(post)||canPublish(current));return {version:post.version,values:articleSocial(post)};}
export async function mobileArticleImageDetails(staff:Staff,refresh:()=>Promise<Staff>,id:string){requireContent(staff);if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id))throw new Response('Invalid article ID.',{status:400});const post=await getDocument<Post>('posts',id),current=await recheck(staff,refresh);allow(!protectedPublication(post)||canPublish(current));if(!post.image)throw new Response('Choose a feature image first.',{status:400});return {version:post.version,...articleImageDetails(post)};}
export async function mobileArticleFeatured(staff:Staff,refresh:()=>Promise<Staff>,id:string){
 requireContent(staff);if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id))throw new Response('Invalid article ID.',{status:400});const post=await getDocument<Post>('posts',id),current=await recheck(staff,refresh);allow(!protectedPublication(post)||canPublish(current));return {version:post.version,featured:articleFeatured(post)};
}
export async function mobileArticleTags(staff:Staff,refresh:()=>Promise<Staff>,id:string){
 requireContent(staff);if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id))throw new Response('Invalid article ID.',{status:400});const post=await getDocument<Post>('posts',id),current=await recheck(staff,refresh);allow(!protectedPublication(post)||canPublish(current));return {version:post.version,tags:articleTags(post)};
}
export async function mobileVisualBlocks(staff:Staff,refresh:()=>Promise<Staff>,id:string){
 requireContent(staff);if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id))throw new Response('Invalid article ID.',{status:400});
 const post=await getDocument<Post>('posts',id),current=await recheck(staff,refresh);allow(!protectedPublication(post)||canPublish(current));
 if(typeof post.body!=='string'||post.body.length>500000)throw new Response('Article content needs review on the web.',{status:409});
 return {version:post.version,previewAvailable:true,blocks:visualArticleParts(post.body).map(part=>part.block)};
}
export async function mobileBodySource(staff:Staff,refresh:()=>Promise<Staff>,id:string){
 requireContent(staff);if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id))throw new Response('Invalid article ID.',{status:400});
 const post=await getDocument<Post>('posts',id),current=await recheck(staff,refresh);allow(!protectedPublication(post)||canPublish(current));
 if(typeof post.body!=='string'||post.body.length>500000)throw new Response('Article content needs review on the web.',{status:409});
 const body=safeArticle(post.body);if(body.length>500000)throw new Response('Article content needs review on the web.',{status:409});
 return {version:post.version,body,sourceNeedsReview:post.body!==body};
}
export async function mobileMediaLibrary(staff:Staff,refresh:()=>Promise<Staff>,pageValue:string|null){
 requireContent(staff);const page=queuePage(pageValue),size=25;
 const rows=await listDocuments<{$id:string;name:string;alt:string;caption:string;mime:string;published:boolean}>('media',[query('select',undefined,['$id','name','alt','caption','mime','published']),query('orderDesc','$createdAt'),query('orderDesc','$id'),query('limit',undefined,[size]),query('offset',undefined,[(page-1)*size])]);
 if(rows.documents.length>size)throw new Response('Image library could not be paged safely.',{status:503});const current=await recheck(staff,refresh);
 return {page,total:rows.total,hasMore:page<10000&&page*size<rows.total,canPublish:canPublish(current),images:rows.documents.filter(row=>/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(row.$id)&&imageTypes.includes(row.mime)&&typeof row.published==='boolean').map(row=>({id:row.$id,name:row.name,alt:row.alt,caption:row.caption,mime:row.mime,published:row.published}))};
}
export async function mobileMediaPreview(staff:Staff,refresh:()=>Promise<Staff>,id:string){
 requireContent(staff);const media=await mediaFor(id);if(!imageTypes.includes(media.mime))throw new Response('Unsupported image.',{status:400});
 const response=await downloadFile(mediaBucket(),media.fileId,media.name);try{await recheck(staff,refresh);}catch(error){await response.body?.cancel();throw error;}response.headers.set('X-Robots-Tag','noindex, nofollow');return response;
}
export async function mobilePublicMedia(staff:Staff,refresh:()=>Promise<Staff>,pageValue:string|null){
 requireContent(staff);const page=queuePage(pageValue),size=25;
 let origin:string;try{const url=new URL(process.env.VITE_APP_URL||'https://proconsulting.uk');if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error();origin=url.origin;}catch{throw new Response('Public website address needs review.',{status:503});}
 const rows=await listDocuments<{$id:string;alt:string;caption:string;mime:string;published:boolean}>('media',[query('select',undefined,['$id','alt','caption','mime','published']),query('equal','published',[true]),query('orderDesc','$createdAt'),query('orderDesc','$id'),query('limit',undefined,[size]),query('offset',undefined,[(page-1)*size])]);
 if(rows.documents.length>size||rows.documents.some(row=>!row.published))throw new Response('Image library could not be paged safely.',{status:503});await recheck(staff,refresh);
 return {page,total:rows.total,hasMore:page<10000&&page*size<rows.total,images:rows.documents.filter(row=>/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(row.$id)&&['image/jpeg','image/png','image/webp'].includes(row.mime)&&typeof row.alt==='string'&&row.alt.trim()).map(row=>({id:row.$id,alt:row.alt,caption:row.caption||'',url:`${origin}/media/${row.$id}`}))};
}
export async function mobileRevisions(staff:Staff,refresh:()=>Promise<Staff>,id:string,pageValue:string|null){
 requireContent(staff);if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id))throw new Response('Invalid article ID.',{status:400});
 const post=await postFor(staff,id),page=queuePage(pageValue),size=25;
 const rows=await listDocuments<{$id:string;$createdAt:string;version:number}>('revisions',[query('select',undefined,['$id','$createdAt','version']),query('equal','postId',[id]),query('orderDesc','$createdAt'),query('orderDesc','$id'),query('limit',undefined,[size]),query('offset',undefined,[(page-1)*size])]);
 if(rows.documents.length>size)throw new Response('Revisions could not be paged safely.',{status:503});await recheck(staff,refresh);
 return {version:post.version,page,total:rows.total,hasMore:page<10000&&page*size<rows.total,revisions:rows.documents.map(row=>({id:row.$id,createdAt:row.$createdAt,version:row.version}))};
}
export async function mobileRevision(staff:Staff,refresh:()=>Promise<Staff>,id:string,revisionId:string){
 requireContent(staff);if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)||!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(revisionId))throw new Response('Invalid revision ID.',{status:400});
 const post=await postFor(staff,id),revision=await getDocument<{postId:string;payload:string;version:number}>('revisions',revisionId);allow(revision.postId===id);
 let old:Post;try{old=JSON.parse(revision.payload);}catch{throw new Response('Revision needs review.',{status:409});}if(!old||typeof old.body!=='string'||typeof old.title!=='string')throw new Response('Revision needs review.',{status:409});
 await recheck(staff,refresh);let editorial:{tags:ReturnType<typeof articleTags>;featured:boolean|null}|undefined,editorialError=false;if(process.env.CRM_ARTICLE_REVISION_METADATA_ENABLED==='true')try{editorial={tags:articleTags(old),featured:articleFeatured(old)};}catch{editorialError=true;}return {currentVersion:post.version,version:revision.version,title:old.title,bodyVersion:1,body:mobileArticleBlocks(safeArticle(old.body)),...(editorial?{editorial}:{}),...(editorialError?{editorialError:true}:{}),...(()=>{if(process.env.CRM_ARTICLE_REVISION_CANONICAL_ENABLED!=='true')return {};try{return {canonical:articleCanonical(old)};}catch{return {canonicalError:true};}})(),...(()=>{if(process.env.CRM_ARTICLE_REVISION_SOCIAL_ENABLED!=='true')return {};try{return {social:articleSocial(old)};}catch{return {socialError:true};}})()};
}
export async function mobileArticles(staff:Staff,refresh:()=>Promise<Staff>,pageValue:string|null,status:string|null=null,section:string|null=null,search:string|null=null,author:string|null=null){
 requireContent(staff);const page=queuePage(pageValue),size=25,filterAvailable=process.env.CRM_MOBILE_ARTICLE_FILTER_ENABLED==='true',searchAvailable=process.env.CRM_MOBILE_ARTICLE_SEARCH_ENABLED==='true',term=search?.trim()||'',authorTerm=author?.trim()||'';
 if((status||section||authorTerm)&&!filterAvailable)throw new Response('Article filters unavailable.',{status:404});
 if(term&&!searchAvailable)throw new Response('Article search unavailable.',{status:404});
 if(term&&(term.length<3||term.length>100||/[\u0000-\u001f\u007f]/.test(term)))throw new Response('Enter 3 to 100 characters to search article titles.',{status:400});
 if(authorTerm&&(authorTerm.length>200||/[\u0000-\u001f\u007f]/.test(authorTerm)))throw new Response('Invalid article author.',{status:400});
 if(status&&!['draft','review','scheduled','published','archived'].includes(status)||section&&!['education','immigration','general'].includes(section))throw new Response('Invalid article filter.',{status:400});
 const {documents,total}=await listDocuments<Pick<Post,'$id'|'title'|'slug'|'section'|'status'|'excerpt'|'author'|'version'>>('posts',[query('select',undefined,['$id','title','slug','section','status','excerpt','author','version']),...(status?[query('equal','status',[status])]:[]),...(section?[query('equal','section',[section])]:[]),...(term?[query('search','title',[term])]:[]),...(authorTerm?[query('equal','author',[authorTerm])]:[]),query('orderDesc','$updatedAt'),query('orderAsc','$id'),query('limit',undefined,[size]),query('offset',undefined,[(page-1)*size])]);
 if(documents.length>size)throw new Response('Article list could not be paged safely.',{status:503});
 const current=await recheck(staff,refresh);
 return {bulkArchiveAvailable:process.env.CRM_ARTICLE_BULK_ARCHIVE_ENABLED==='true'&&process.env.CRM_MOBILE_ARTICLE_BULK_ARCHIVE_ENABLED==='true'&&canPublish(current),page,total,hasMore:page<10000&&page*size<total,filterAvailable,searchAvailable,createAvailable:process.env.CRM_MOBILE_ARTICLE_CREATE_ENABLED==='true',mediaUploadAvailable:process.env.CRM_MOBILE_ARTICLE_MEDIA_UPLOAD_ENABLED==='true',mediaLibraryAvailable:process.env.CRM_MOBILE_ARTICLE_MEDIA_LIBRARY_ENABLED==='true',articles:documents.map(({ $id,title,slug,section,status,excerpt,author,version })=>({id:$id,title,slug,section,status,excerpt,author,version}))};
}
export async function mobileArticle(staff:Staff,refresh:()=>Promise<Staff>,id:string,includeBody=false){
 requireContent(staff);if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id))throw new Response('Invalid article ID.',{status:400});
 const post=await postFor(staff,id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Article not found.',{status:404});throw error;});const current=await recheck(staff,refresh);
 const canChange=!['published','scheduled'].includes(post.status)||canPublish(current);
 const reviewAvailable=process.env.CRM_MOBILE_ARTICLE_PUBLICATION_ENABLED==='true'&&post.status==='draft'&&canChange;
 const guidance=editorialHints({...post,image:!!post.image,alt:!!featureImageAlt(post).trim()});
 return {reviewAvailable,updatedAt:(post as Post&{$updatedAt?:string}).$updatedAt,editorial:{hasContent:hasArticleContent(post.body),sourceNeedsReview:post.sourceNeedsReview,hints:guidance},id:post.$id,title:post.title,slug:post.slug,section:post.section,status:post.status,excerpt:post.excerpt,author:post.author,version:post.version,metaTitle:post.metaTitle,metaDescription:post.metaDescription,publishedAt:post.publishedAt,duplicateAvailable:process.env.CRM_ARTICLE_DUPLICATE_ENABLED==='true'&&canChange,tagsAvailable:process.env.CRM_ARTICLE_TAGS_ENABLED==='true'&&canChange,featuredAvailable:process.env.CRM_ARTICLE_FEATURED_ENABLED==='true'&&canChange,imageDetailsAvailable:process.env.CRM_ARTICLE_IMAGE_DETAILS_ENABLED==='true'&&canChange&&!!post.image,socialAvailable:process.env.CRM_ARTICLE_SOCIAL_ENABLED==='true'&&canChange,recoveryAvailable:process.env.CRM_ARTICLE_RECOVERY_ENABLED==='true'&&process.env.CRM_MOBILE_ARTICLE_RECOVERY_ENABLED==='true'&&canChange,visualRecoveryAvailable:process.env.CRM_ARTICLE_RECOVERY_ENABLED==='true'&&process.env.CRM_MOBILE_ARTICLE_RECOVERY_ENABLED==='true'&&process.env.CRM_MOBILE_ARTICLE_VISUAL_ENABLED==='true'&&process.env.CRM_MOBILE_ARTICLE_VISUAL_RECOVERY_ENABLED==='true'&&canChange,metadataRecoveryAvailable:process.env.CRM_ARTICLE_RECOVERY_ENABLED==='true'&&process.env.CRM_MOBILE_ARTICLE_RECOVERY_ENABLED==='true'&&process.env.CRM_MOBILE_ARTICLE_METADATA_ENABLED==='true'&&process.env.CRM_MOBILE_ARTICLE_METADATA_RECOVERY_ENABLED==='true'&&canChange,canonicalAvailable:process.env.CRM_ARTICLE_CANONICAL_ENABLED==='true'&&canChange,metadataEditAvailable:process.env.CRM_MOBILE_ARTICLE_METADATA_ENABLED==='true'&&canChange,bodyEditAvailable:process.env.CRM_MOBILE_ARTICLE_BODY_ENABLED==='true'&&canChange,visualEditAvailable:process.env.CRM_MOBILE_ARTICLE_VISUAL_ENABLED==='true'&&canChange,appendAvailable:process.env.CRM_MOBILE_ARTICLE_APPEND_ENABLED==='true'&&canChange,coverAvailable:process.env.CRM_MOBILE_ARTICLE_COVER_ENABLED==='true'&&canChange,publicationAvailable:process.env.CRM_MOBILE_ARTICLE_PUBLICATION_ENABLED==='true'&&canPublish(current),revisionAvailable:process.env.CRM_MOBILE_ARTICLE_REVISIONS_ENABLED==='true',revisionRestoreAvailable:process.env.CRM_MOBILE_ARTICLE_REVISIONS_ENABLED==='true'&&canChange,...(includeBody?{bodyVersion:1,body:mobileArticleBlocks(post.body,{src:post.image||'',alt:featureImageAlt(post)})}:{})};
}
