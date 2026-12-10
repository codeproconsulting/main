import { listDocuments, query } from "./appwrite.server";
import { safeArticle } from "./article-html";
import type { Post } from "~/admin/domain";
export type PublicPost = {id:string;title:string;slug:string;section:string;excerpt:string;html:string;body:string;featureImage:string;featureImageAlt:string;publishedAt:string;updatedAt:string;author:string;metaTitle:string;metaDescription:string;featured?:boolean;featureImageCaption?:string;canonicalUrl?:string;social?:Partial<Record<"og_title"|"og_description"|"og_image"|"twitter_title"|"twitter_description"|"twitter_image",string>>};
function fromRecord(post:Post & {$updatedAt?:string}):PublicPost {
 let metadata:Record<string,string>={};try{const parsed=JSON.parse(post.metadata??"{}");if(parsed&&typeof parsed==="object"&&!Array.isArray(parsed))metadata=parsed;}catch{}
 let canonicalUrl:string|undefined;if(process.env.BLOG_CANONICAL_OVERRIDE_ENABLED==='true'&&typeof metadata.canonical_url==='string'&&metadata.canonical_url.length<=2000)try{const url=new URL(metadata.canonical_url);if(url.protocol==='https:'&&!url.username&&!url.password&&!url.hash)canonicalUrl=url.href;}catch{}
 const html=safeArticle(post.body);const social:NonNullable<PublicPost['social']>={};if(process.env.BLOG_SOCIAL_DISPLAY_ENABLED==='true'){for(const [key,max] of Object.entries({og_title:300,og_description:1000,og_image:2000,twitter_title:300,twitter_description:1000,twitter_image:2000})){const value=metadata[key];if(typeof value!=='string'||!value.trim()||value.length>max)continue;if(key.endsWith('_image'))try{const url=new URL(value);if(url.protocol!=='https:'||url.username||url.password)continue;}catch{continue;}social[key as keyof typeof social]=value;}}
 return {...(canonicalUrl?{canonicalUrl}:{}),...(Object.keys(social).length?{social}:{}),...(process.env.BLOG_IMAGE_CAPTION_DISPLAY_ENABLED==='true'&&!!post.image&&typeof metadata.feature_image_caption==='string'&&metadata.feature_image_caption.length<=1000&&metadata.feature_image_caption.trim()?{featureImageCaption:metadata.feature_image_caption}:{}),...(process.env.BLOG_FEATURED_DISPLAY_ENABLED==='true'&&(metadata as Record<string,unknown>).featured===true?{featured:true}:{}),id:post.$id,title:post.title,slug:post.slug,section:post.section,excerpt:post.excerpt,html,body:html,featureImage:post.image,featureImageAlt:metadata.feature_image_alt||post.title,publishedAt:post.publishedAt,updatedAt:metadata.updated_at||post.$updatedAt||post.publishedAt,author:post.author,metaTitle:post.metaTitle,metaDescription:post.metaDescription};
}
export async function readPublicContent(section:string,slug:string,page:number,limit:number,featuredOrder=false){
 if(process.env.BLOG_PROVIDER==="appwrite") {
  const filters=[query("equal","status",["published"]),query("lessThanEqual","publishedAt",[new Date().toISOString()]),query("notEqual","publishedAt",[""]),query("orderDesc","publishedAt"),query("limit",undefined,[limit]),query("offset",undefined,[(page-1)*limit])];
  if(section)filters.push(query("equal","section",[section]));
  if(slug)filters.push(query("equal","slug",[slug]));
  if(featuredOrder&&!slug&&section&&process.env.BLOG_FEATURED_ORDER_ENABLED==='true'&&process.env.BLOG_FEATURED_DISPLAY_ENABLED==='true'){
   const base=filters.filter(value=>{const method=JSON.parse(value).method;return !['limit','offset','orderDesc'].includes(method);});
   const rows:{id:string;featured:boolean;publishedAt:string}[]=[];let total:number|undefined;
   // shortcut: full metadata scan is limited to 10,000 posts; use a verified indexed projection before raising the limit.
   for(let offset=0;;offset+=100){
    const batch=await listDocuments<Post>('posts',[...base,query('select',undefined,['$id','metadata','publishedAt']),query('orderDesc','publishedAt'),query('orderAsc','$id'),query('limit',undefined,[100]),query('offset',undefined,[offset])]);
    if(!Number.isSafeInteger(batch.total)||batch.total>10000||total!==undefined&&batch.total!==total)throw new Response('Blog listing changed or exceeds the supported size.',{status:503});
    total=batch.total;
    for(const post of batch.documents){let metadata:unknown;try{metadata=JSON.parse(post.metadata||'{}');}catch{metadata=null;}rows.push({id:post.$id,publishedAt:post.publishedAt,featured:!!metadata&&typeof metadata==='object'&&!Array.isArray(metadata)&&(metadata as Record<string,unknown>).featured===true});}
    if(rows.length>=total)break;if(!batch.documents.length)throw new Response('Blog listing changed. Retry.',{status:503});
   }
   if(rows.length!==total||new Set(rows.map(row=>row.id)).size!==rows.length)throw new Response('Blog listing changed. Retry.',{status:503});
   const ordered=[...rows.filter(row=>row.featured),...rows.filter(row=>!row.featured)],selected=ordered.slice((page-1)*limit,page*limit);if(!selected.length)return {docs:[],totalDocs:total};
   const result=await listDocuments<Post>('posts',[...base,query('equal','$id',selected.map(row=>row.id)),query('limit',undefined,[limit])]);const byId=new Map(result.documents.map(post=>[post.$id,post]));
   if(byId.size!==selected.length)throw new Response('Blog listing changed. Retry.',{status:503});
   const docs=selected.map(row=>{const post=fromRecord(byId.get(row.id)!);if(Boolean(post.featured)!==row.featured||post.publishedAt!==row.publishedAt)throw new Response('Blog listing changed. Retry.',{status:503});return post;});return {docs,totalDocs:total};
  }
  const result=await listDocuments<Post>("posts",filters);return {docs:result.documents.map(fromRecord),totalDocs:result.total};
 }
 const origin=(process.env.VITE_GHOST_API_URL||process.env.VITE_GHOST_URL||"").replace(/\/$/,"").replace(/\/ghost$/,"");
 if(!origin||!process.env.VITE_GHOST_CONTENT_API_KEY)throw new Response("Blog service unavailable",{status:503});
 const url=new URL(origin+"/ghost/api/content/posts/");
 url.searchParams.set("key",process.env.VITE_GHOST_CONTENT_API_KEY);url.searchParams.set("include","authors,tags");url.searchParams.set("formats","html");url.searchParams.set("page",String(page));url.searchParams.set("limit",String(limit));url.searchParams.set("order","published_at DESC");
 const filters=[];if(section&&!slug)filters.push(`tag:${section}`);if(slug)filters.push(`slug:${slug}`);if(filters.length)url.searchParams.set("filter",filters.join("+"));
 const response=await fetch(url,{headers:{"Accept-Version":"v5.0"},signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw new Response("Blog service unavailable",{status:503});
 const data=await response.json();
 const docs:PublicPost[]=(data.posts??[]).map((p:any)=>{const html=safeArticle(p.html??"",false);return {id:p.id,title:p.title,slug:p.slug,section:p.tags?.some((t:any)=>t.slug==="immigration")?"immigration":"education",excerpt:p.custom_excerpt||p.excerpt||"",html,body:html,featureImage:p.feature_image?new URL(p.feature_image,origin).href:"",featureImageAlt:p.feature_image_alt||p.title,publishedAt:p.published_at,updatedAt:p.updated_at,author:p.authors?.map((a:any)=>a.name).join(", ")||"ProConsulting",metaTitle:p.meta_title||"",metaDescription:p.meta_description||""};});
 const visible=slug&&section?docs.filter(p=>p.section===section):docs;
 return {docs:visible,totalDocs:slug?visible.length:(data.meta?.pagination?.total??visible.length)};
}
