import { randomUUID } from "node:crypto";
import { useState } from "react";
import { Form,Link,data,redirect,useActionData,useLoaderData,useSearchParams } from "react-router";
import type { ActionFunctionArgs,LoaderFunctionArgs } from "react-router";
import { ArticleMediaPicker } from "./article-media-picker";
import { RichEditor } from "./rich-editor";
import { requireStaff,sameOrigin } from "./auth.server";
import { articleFeatured,articleImageDetails,articleTags,duplicatePost,featureImageAlt,postFor,savePost,updateArticleFeatured,updateArticleImageDetails,updateArticleTags } from "./content.server";
import { canEditContent,canPublish } from "./domain";
import { allow,field,UnconfirmedMutation } from "./crm.server";
import { ActionError,Back,PageHeading,Submit } from "./ui";
export async function loader({request,params}:LoaderFunctionArgs){const staff=await requireStaff(request);allow(canEditContent(staff));const post=params.id?await postFor(staff,params.id):null;const tagAvailable=!!post&&process.env.CRM_ARTICLE_TAGS_ENABLED==="true"&&(!["published","scheduled"].includes(post.status)||canPublish(staff));const imageDetailsAvailable=!!post&&!!post.image&&process.env.CRM_ARTICLE_IMAGE_DETAILS_ENABLED==="true"&&(!["published","scheduled"].includes(post.status)||canPublish(staff));let imageDetails={alt:"",caption:""},imageDetailsError="";if(post&&imageDetailsAvailable)try{imageDetails=articleImageDetails(post);}catch{imageDetailsError="Image description needs review.";}const featuredAvailable=!!post&&process.env.CRM_ARTICLE_FEATURED_ENABLED==="true"&&(!["published","scheduled"].includes(post.status)||canPublish(staff));let featured:boolean|null=null,featuredError="";if(post&&featuredAvailable)try{featured=articleFeatured(post);}catch{featuredError="Featured setting needs review.";}let tags:ReturnType<typeof articleTags>=[],tagError="";if(post&&tagAvailable)try{tags=articleTags(post);}catch{tagError="Article tags need review before they can be edited.";}return {imageDetails,imageDetailsError,imageDetailsAvailable,tags,tagError,tagAvailable,featured,featuredError,featuredAvailable,name:staff.name,publisher:canPublish(staff),post:post?{...post,metadata:undefined}:null,imageAlt:featureImageAlt(post),duplicateAvailable:!!post&&process.env.CRM_ARTICLE_DUPLICATE_ENABLED==="true"&&(!["published","scheduled"].includes(post.status)||canPublish(staff)),duplicateSubmissionId:randomUUID()};}
export async function action({request,params}:ActionFunctionArgs){const staff=await requireStaff(request);sameOrigin(request);try{const form=await request.formData();if(form.get("intent")==="image-details"){if(process.env.CRM_ARTICLE_IMAGE_DETAILS_ENABLED!=="true"||!params.id)throw new Response("Image description is unavailable.",{status:404});await updateArticleImageDetails(staff,params.id,Number(field(form,"version",20)),field(form,"detailsAlt",300),field(form,"detailsCaption",1000),()=>requireStaff(request));return redirect(`/admin/blogs/${params.id}/edit?saved=1`);}if(form.get("intent")==="featured"){if(process.env.CRM_ARTICLE_FEATURED_ENABLED!=="true"||!params.id)throw new Response("Featured setting is unavailable.",{status:404});const value=field(form,"featured",5);if(value!=="true"&&value!=="false")throw new Response("Invalid featured setting.",{status:400});await updateArticleFeatured(staff,params.id,Number(field(form,"version",20)),value==="true",()=>requireStaff(request));return redirect(`/admin/blogs/${params.id}/edit?saved=1`);}if(form.get("intent")==="tag-add"||form.get("intent")==="tag-remove"){if(process.env.CRM_ARTICLE_TAGS_ENABLED!=="true"||!params.id)throw new Response("Article tags are unavailable.",{status:404});const rawIndex=field(form,"tagIndex",10);if(form.get("intent")==="tag-remove"&&!/^(0|[1-9][0-9]*)$/.test(rawIndex))throw new Response("Invalid tag selection.",{status:400});const operation=form.get("intent")==="tag-add"?{action:"add" as const,name:field(form,"tagName",200),slug:field(form,"tagSlug",200)}:{action:"remove" as const,index:Number(rawIndex)};await updateArticleTags(staff,params.id,Number(field(form,"version",20)),operation,()=>requireStaff(request));return redirect(`/admin/blogs/${params.id}/edit?saved=1`);}if(form.get("intent")==="duplicate"){if(process.env.CRM_ARTICLE_DUPLICATE_ENABLED!=="true"||!params.id)throw new Response("Article duplication is unavailable.",{status:404});const copy=await duplicatePost(staff,params.id,{submissionId:field(form,"submissionId",36),version:Number(field(form,"version",20)),title:field(form,"duplicateTitle",300),slug:field(form,"duplicateSlug",200)},()=>requireStaff(request));return redirect(`/admin/blogs/${copy.id}/edit?saved=1`);}const p=await savePost(staff,params.id??"new",form);return redirect(`/admin/blogs/${p.$id}/edit?saved=1`);}catch(e){if(e instanceof UnconfirmedMutation)return data({error:await e.text(),uncertain:true},{status:503});if(e instanceof Response){if([400,409,422].includes(e.status))return data({error:await e.text(),uncertain:false},{status:e.status});throw e;}return data({error:"The article could not be saved. Check its latest state before retrying.",uncertain:true},{status:503});}}
export default function BlogEditor() {
  const article = useLoaderData<typeof loader>();
  return <EditorForm key={`${article.post?.$id??"new"}:${article.post?.version??0}`} {...article}/>;
}

function EditorForm({name,publisher,post,imageAlt:initialAlt,duplicateAvailable,duplicateSubmissionId,tags,tagAvailable,tagError,featured,featuredError,featuredAvailable,imageDetails,imageDetailsError,imageDetailsAvailable}:Awaited<ReturnType<typeof loader>>) {
  const result=useActionData<typeof action>(), [query]=useSearchParams();
  const [dirty,setDirty]=useState(false);
  const [title,setTitle]=useState(post?.title??""), [slug,setSlug]=useState(post?.slug??"");
  const [customSlug,setCustomSlug]=useState(Boolean(post));
  const [section,setSection]=useState(post?.section??"education"), [status,setStatus]=useState(post?.status??"draft");
  const [author,setAuthor]=useState(post?.author??name), [excerpt,setExcerpt]=useState(post?.excerpt??"");
  const [image,setImage]=useState(post?.image??""), [imageAlt,setImageAlt]=useState(initialAlt);
  const [metaTitle,setMetaTitle]=useState(post?.metaTitle??""), [metaDescription,setMetaDescription]=useState(post?.metaDescription??"");
  const readOnly=Boolean(post && ["published","scheduled"].includes(post.status) && !publisher);
  const markEdited=()=>setDirty(true);
  const snippetTitle=metaTitle.trim()||title.trim(), snippetDescription=metaDescription.trim()||excerpt.trim();
  return <>
    <Back to="/admin/blogs">Content library</Back>
    <PageHeading eyebrow="BLOG STUDIO" title={post?"Edit article":"New article"} description={post?`Version ${post.version} · ${post.status}`:"Draft an article for the ProConsulting blog."}/>
    <ActionError error={result?.error}/>
    {dirty?<p className="crm-muted" role="status">Unsaved changes</p>:query.has("saved")?<p className="crm-success" role="status">Article saved.</p>:null}
    {readOnly&&<p className="crm-alert">A publisher must edit this live or scheduled article.</p>}
    <Form method="post" className="crm-editor-grid" onSubmit={e=>{if(readOnly)e.preventDefault();}}>
      <input type="hidden" name="version" value={post?.version??0}/>
      <section className="crm-panel crm-padded crm-form crm-writing">
        <label>Article title<input name="title" required maxLength={300} value={title} readOnly={readOnly} onChange={e=>{
          const next=e.target.value;setTitle(next);markEdited();
          if(!customSlug)setSlug(next.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").slice(0,200).replace(/^-|-$/g,""));
        }}/></label>
        <label>Excerpt<textarea name="excerpt" rows={3} maxLength={2000} value={excerpt} readOnly={readOnly} onChange={e=>{setExcerpt(e.target.value);markEdited();}}/></label>
        <RichEditor initial={post?.body??""} {...{readOnly,title,author,excerpt,image,imageAlt}} onEdit={markEdited}/>
      </section>
      <aside className="crm-blog-settings">
        <fieldset disabled={readOnly} className="crm-panel crm-padded crm-form" onChange={markEdited}>
          <h2>Publication</h2>
          <label>Section<select name="section" value={section} onChange={e=>setSection(e.target.value)}>{["education","immigration","general"].filter(s=>!post||s===post.section).map(s=><option key={s}>{s}</option>)}</select></label>
          <label>URL slug<input required name="slug" value={slug} readOnly={Boolean(post)} pattern="([a-z0-9]+-)*[a-z0-9]+" maxLength={200} onChange={e=>{setCustomSlug(true);setSlug(e.target.value);}}/></label>
          <label>Author<input name="author" value={author} maxLength={200} onChange={e=>setAuthor(e.target.value)}/></label>
          <label>Status<select name="status" value={status} onChange={e=>setStatus(e.target.value)}>{["draft","review",...(publisher||readOnly?["published","scheduled"]:[]),"archived"].map(s=><option key={s}>{s}</option>)}</select></label>
          <label hidden={status!=="scheduled"}>Scheduled publish date (with timezone)<input disabled={status!=="scheduled"} required={status==="scheduled"} name="publishedAt" defaultValue={post?.publishedAt} placeholder="2030-11-02T09:00:00+05:00"/></label>
          {!readOnly&&<Submit>Save article</Submit>}
        </fieldset>
        {post&&<Link to={`/admin/blogs/${post.$id}/history`}>Revision history →</Link>}
        <fieldset disabled={readOnly} className="crm-panel crm-padded crm-form" onChange={markEdited}>
          <h2>Feature image</h2>
          {!readOnly&&<ArticleMediaPicker onPick={(src,item)=>{setImage(src);setImageAlt(item.alt);markEdited();}}/>}
          <label>Feature image URL<input type="url" name="image" value={image} placeholder="https://…" maxLength={2000} onChange={e=>setImage(e.target.value)}/></label>
          <label>Feature image alternative text<input name="imageAlt" value={imageAlt} maxLength={300} onChange={e=>setImageAlt(e.target.value)}/></label>
        </fieldset>
        <fieldset disabled={readOnly} className="crm-panel crm-padded crm-form" onChange={markEdited}>
          <h2>Search &amp; sharing</h2>
          <label>SEO title<input name="metaTitle" value={metaTitle} maxLength={300} onChange={e=>setMetaTitle(e.target.value)}/></label>
          <label>SEO description<textarea name="metaDescription" rows={3} value={metaDescription} maxLength={1000} onChange={e=>setMetaDescription(e.target.value)}/></label>
          <section className="crm-snippet" aria-label="Search result preview">
            <small>Search result preview</small>
            {section!=="general"&&<span>proconsulting.uk/{section}/blog/{slug||"…"}</span>}
            <strong>{snippetTitle||"Article title"} | ProConsulting{section==="immigration"?" Immigration":""}</strong>
            <p>{snippetDescription||"Add an excerpt or SEO description."}</p>
          </section>
        </fieldset>
      </aside>
    </Form>
    {imageDetailsAvailable&&post&&!result?.uncertain&&<section className="crm-panel crm-padded"><h2>Image description</h2>{imageDetailsError?<p className="crm-alert">{imageDetailsError}</p>:<>{dirty&&<p className="crm-alert">Save or discard your changes before editing the image description.</p>}<Form method="post" className="crm-form" onSubmit={event=>{if(dirty)event.preventDefault();}}><fieldset disabled={dirty} className="crm-form"><input type="hidden" name="intent" value="image-details"/><input type="hidden" name="version" value={post.version}/><label>Alternative text<input name="detailsAlt" maxLength={300} defaultValue={imageDetails.alt}/></label><label>Caption<textarea name="detailsCaption" maxLength={1000} defaultValue={imageDetails.caption}/></label><Submit>Save image description</Submit></fieldset></Form></>}</section>}
    {featuredAvailable&&post&&!result?.uncertain&&<section className="crm-panel crm-padded"><h2>Featured article</h2>{featuredError?<p className="crm-alert">{featuredError}</p>:<><p>Current setting: {featured===null?'Not set':featured?'Featured':'Not featured'}. This setting does not change the current public Ghost site.</p>{dirty&&<p className="crm-alert">Save or discard your changes before changing this setting.</p>}<Form method="post" onSubmit={event=>{if(dirty)event.preventDefault();}}><input type="hidden" name="intent" value="featured"/><input type="hidden" name="version" value={post.version}/><input type="hidden" name="featured" value={featured===true?'false':'true'}/><button className="crm-button secondary" disabled={dirty}>{featured===true?'Remove featured setting':'Mark featured'}</button></Form></>}</section>}
    {tagAvailable&&post&&!result?.uncertain&&<section className="crm-panel crm-padded"><h2>Article tags</h2>{tagError?<p className="crm-alert">{tagError}</p>:<>{dirty&&<p className="crm-alert">Save or discard your changes before editing tags.</p>}<ul>{tags.map(tag=><li key={tag.index}>{tag.name}{tag.slug?` · ${tag.slug}`:''} {tag.visibility&&`(${tag.visibility})`}<Form method="post" onSubmit={event=>{if(dirty||!window.confirm(`Remove tag ${tag.name}?`))event.preventDefault();}}><input type="hidden" name="intent" value="tag-remove"/><input type="hidden" name="version" value={post.version}/><input type="hidden" name="tagIndex" value={tag.index}/><button className="crm-button secondary" disabled={dirty}>Remove tag</button></Form></li>)}</ul><Form method="post" className="crm-form" onSubmit={event=>{if(dirty)event.preventDefault();}}><fieldset disabled={dirty} className="crm-form"><input type="hidden" name="intent" value="tag-add"/><input type="hidden" name="version" value={post.version}/><label>Tag name<input name="tagName" required maxLength={200}/></label><label>Tag slug<input name="tagSlug" required maxLength={200} pattern="([a-z0-9]+-)*[a-z0-9]+"/></label><Submit>Add public tag</Submit></fieldset></Form></>}</section>}
    {duplicateAvailable&&post&&!result?.uncertain&&<section className="crm-panel crm-padded"><h2>Duplicate article</h2><p>Creates a separate draft using the saved article. Review the new URL and content; tags and image alternative text and caption are copied; other extra metadata is not.</p>{dirty&&<p className="crm-alert">Save or discard your changes before duplicating.</p>}<Form method="post" className="crm-form" onSubmit={event=>{if(dirty)event.preventDefault();}}><fieldset disabled={dirty} className="crm-form"><input type="hidden" name="intent" value="duplicate"/><input type="hidden" name="submissionId" value={duplicateSubmissionId}/><input type="hidden" name="version" value={post.version}/><label>New article title<input name="duplicateTitle" required maxLength={300} defaultValue={`${post.title} copy`}/></label><label>New URL slug<input name="duplicateSlug" required maxLength={200} pattern="([a-z0-9]+-)*[a-z0-9]+" placeholder="new-article-slug"/></label><Submit>Create draft copy</Submit></fieldset></Form></section>}
  </>;
}
