import {AppwriteError,listDocuments,query} from '~/lib/appwrite.server';
import {allow,queuePage} from './crm.server';
import {featureImageAlt,postFor} from './content.server';
import {canEditContent,canPublish,type Post,type Staff} from './domain';
import {mobileArticleBlocks} from './mobile-article-blocks.server';

function requireContent(staff:Staff){allow(staff.active&&canEditContent(staff));}
async function recheck(staff:Staff,refresh:()=>Promise<Staff>){const current=await refresh();requireContent(current);allow(current.$id===staff.$id);return current;}
export async function mobileArticles(staff:Staff,refresh:()=>Promise<Staff>,pageValue:string|null){
 requireContent(staff);const page=queuePage(pageValue),size=25;
 const {documents,total}=await listDocuments<Pick<Post,'$id'|'title'|'slug'|'section'|'status'|'excerpt'|'author'|'version'>>('posts',[query('select',undefined,['$id','title','slug','section','status','excerpt','author','version']),query('orderDesc','$updatedAt'),query('orderAsc','$id'),query('limit',undefined,[size]),query('offset',undefined,[(page-1)*size])]);
 if(documents.length>size)throw new Response('Article list could not be paged safely.',{status:503});
 await recheck(staff,refresh);
 return {page,total,hasMore:page<10000&&page*size<total,createAvailable:process.env.CRM_MOBILE_ARTICLE_CREATE_ENABLED==='true',articles:documents.map(({ $id,title,slug,section,status,excerpt,author,version })=>({id:$id,title,slug,section,status,excerpt,author,version}))};
}
export async function mobileArticle(staff:Staff,refresh:()=>Promise<Staff>,id:string,includeBody=false){
 requireContent(staff);if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id))throw new Response('Invalid article ID.',{status:400});
 const post=await postFor(staff,id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Article not found.',{status:404});throw error;});const current=await recheck(staff,refresh);
 const canChange=!['published','scheduled'].includes(post.status)||canPublish(current);
 return {id:post.$id,title:post.title,slug:post.slug,section:post.section,status:post.status,excerpt:post.excerpt,author:post.author,version:post.version,metaTitle:post.metaTitle,metaDescription:post.metaDescription,publishedAt:post.publishedAt,metadataEditAvailable:process.env.CRM_MOBILE_ARTICLE_METADATA_ENABLED==='true'&&canChange,appendAvailable:process.env.CRM_MOBILE_ARTICLE_APPEND_ENABLED==='true'&&canChange,publicationAvailable:process.env.CRM_MOBILE_ARTICLE_PUBLICATION_ENABLED==='true'&&canPublish(current),...(includeBody?{bodyVersion:1,body:mobileArticleBlocks(post.body,{src:post.image||'',alt:featureImageAlt(post)})}:{})};
}
