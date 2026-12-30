import {articleAddress,libraryContext,editorialHints,publicationEffect,scheduledInstant} from './publication';
import { randomUUID } from "node:crypto";
import { useEffect,useRef,useState } from "react";
import { Form,Link,data,redirect,useActionData,useBlocker,useLoaderData,useNavigation,useSearchParams } from "react-router";
import type { ActionFunctionArgs,LoaderFunctionArgs } from "react-router";
import { ArticleMediaPicker } from "./article-media-picker";
import { ArticleRecovery,type RecoveryContent } from "./article-recovery";
import { useArticleAutosave } from "./article-autosave";
import { RichEditor } from "./rich-editor";
import { requireStaff,sameOrigin } from "./auth.server";
import { articleCanonical,articleFeatured,articleImageDetails,articleSocial,articleTags,duplicatePost,featureImageAlt,postFor,savePost,updateArticleCanonical,updateArticleFeatured,updateArticleImageDetails,updateArticleSocial,updateArticleTags } from "./content.server";
import { canEditContent,canPublish } from "./domain";
import { allow,field,UnconfirmedMutation } from "./crm.server";
import { ActionError,Back,PageHeading,Submit } from "./ui";
export async function loader({request,params}:LoaderFunctionArgs){const staff=await requireStaff(request);allow(staff.active&&canEditContent(staff));const post=params.id?await postFor(staff,params.id):null;
const current=await requireStaff(request);allow(current.$id===staff.$id&&current.active&&canEditContent(current)&&current.role===staff.role);const tagAvailable=!!post&&process.env.CRM_ARTICLE_TAGS_ENABLED==="true"&&(!["published","scheduled"].includes(post.status)||canPublish(staff));const canonicalAvailable=!!post&&process.env.CRM_ARTICLE_CANONICAL_ENABLED==="true"&&(!["published","scheduled"].includes(post.status)||canPublish(staff));let canonical="",canonicalError="";if(post&&canonicalAvailable)try{canonical=articleCanonical(post);}catch{canonicalError="Canonical metadata needs review.";}const socialAvailable=!!post&&process.env.CRM_ARTICLE_SOCIAL_ENABLED==="true"&&(!["published","scheduled"].includes(post.status)||canPublish(staff));let social:ReturnType<typeof articleSocial>|null=null,socialError="";if(post&&socialAvailable)try{social=articleSocial(post);}catch{socialError="Social metadata needs review.";}const imageDetailsAvailable=!!post&&!!post.image&&process.env.CRM_ARTICLE_IMAGE_DETAILS_ENABLED==="true"&&(!["published","scheduled"].includes(post.status)||canPublish(staff));let imageDetails={alt:"",caption:""},imageDetailsError="";if(post&&imageDetailsAvailable)try{imageDetails=articleImageDetails(post);}catch{imageDetailsError="Image description needs review.";}const featuredAvailable=!!post&&process.env.CRM_ARTICLE_FEATURED_ENABLED==="true"&&(!["published","scheduled"].includes(post.status)||canPublish(staff));let featured:boolean|null=null,featuredError="";if(post&&featuredAvailable)try{featured=articleFeatured(post);}catch{featuredError="Featured setting needs review.";}let tags:ReturnType<typeof articleTags>=[],tagError="";if(post&&tagAvailable)try{tags=articleTags(post);}catch{tagError="Article tags need review before they can be edited.";}return {recoveryAvailable:!!post&&process.env.CRM_ARTICLE_RECOVERY_ENABLED==="true"&&(!["published","scheduled"].includes(post.status)||canPublish(staff)),canonical,canonicalError,canonicalAvailable,social,socialError,socialAvailable,imageDetails,imageDetailsError,imageDetailsAvailable,tags,tagError,tagAvailable,featured,featuredError,featuredAvailable,name:staff.name,publisher:canPublish(staff),post:post?{...post,metadata:undefined}:null,imageAlt:featureImageAlt(post),duplicateAvailable:!!post&&process.env.CRM_ARTICLE_DUPLICATE_ENABLED==="true"&&(!["published","scheduled"].includes(post.status)||canPublish(staff)),duplicateSubmissionId:randomUUID()};}
export async function action({request,params}:ActionFunctionArgs){const staff=await requireStaff(request);sameOrigin(request);
const context=libraryContext(new URL(request.url).searchParams);
const saved=(id:string)=>redirect('/admin/blogs/'+id+'/edit?saved=1'+(context.query?'&'+context.query:''));
try{const form=await request.formData();if(form.get("intent")==="canonical"){if(process.env.CRM_ARTICLE_CANONICAL_ENABLED!=="true"||!params.id)throw new Response("Canonical setting is unavailable.",{status:404});await updateArticleCanonical(staff,params.id,Number(field(form,"version",20)),field(form,"canonical",2000),()=>requireStaff(request));return saved(params.id);}if(form.get("intent")==="social"){if(process.env.CRM_ARTICLE_SOCIAL_ENABLED!=="true"||!params.id)throw new Response("Social metadata is unavailable.",{status:404});await updateArticleSocial(staff,params.id,Number(field(form,"version",20)),{og_title:field(form,"og_title",300),og_description:field(form,"og_description",1000),og_image:field(form,"og_image",2000),twitter_title:field(form,"twitter_title",300),twitter_description:field(form,"twitter_description",1000),twitter_image:field(form,"twitter_image",2000)},()=>requireStaff(request));return saved(params.id);}if(form.get("intent")==="image-details"){if(process.env.CRM_ARTICLE_IMAGE_DETAILS_ENABLED!=="true"||!params.id)throw new Response("Image description is unavailable.",{status:404});await updateArticleImageDetails(staff,params.id,Number(field(form,"version",20)),field(form,"detailsAlt",300),field(form,"detailsCaption",1000),()=>requireStaff(request));return saved(params.id);}if(form.get("intent")==="featured"){if(process.env.CRM_ARTICLE_FEATURED_ENABLED!=="true"||!params.id)throw new Response("Featured setting is unavailable.",{status:404});const value=field(form,"featured",5);if(value!=="true"&&value!=="false")throw new Response("Invalid featured setting.",{status:400});await updateArticleFeatured(staff,params.id,Number(field(form,"version",20)),value==="true",()=>requireStaff(request));return saved(params.id);}if(form.get("intent")==="tag-add"||form.get("intent")==="tag-remove"){if(process.env.CRM_ARTICLE_TAGS_ENABLED!=="true"||!params.id)throw new Response("Article tags are unavailable.",{status:404});const rawIndex=field(form,"tagIndex",10);if(form.get("intent")==="tag-remove"&&!/^(0|[1-9][0-9]*)$/.test(rawIndex))throw new Response("Invalid tag selection.",{status:400});const operation=form.get("intent")==="tag-add"?{action:"add" as const,name:field(form,"tagName",200),slug:field(form,"tagSlug",200)}:{action:"remove" as const,index:Number(rawIndex)};await updateArticleTags(staff,params.id,Number(field(form,"version",20)),operation,()=>requireStaff(request));return saved(params.id);}if(form.get("intent")==="duplicate"){if(process.env.CRM_ARTICLE_DUPLICATE_ENABLED!=="true"||!params.id)throw new Response("Article duplication is unavailable.",{status:404});const copy=await duplicatePost(staff,params.id,{submissionId:field(form,"submissionId",36),version:Number(field(form,"version",20)),title:field(form,"duplicateTitle",300),slug:field(form,"duplicateSlug",200)},()=>requireStaff(request));return saved(copy.id);}const p=await savePost(staff,params.id??"new",form,()=>requireStaff(request));return saved(p.$id);}catch(e){if(e instanceof UnconfirmedMutation)return data({error:await e.text(),uncertain:true},{status:503});if(e instanceof Response){if([400,409,422].includes(e.status))return data({error:await e.text(),uncertain:false},{status:e.status});throw e;}return data({error:"The article could not be saved. Check its latest state before retrying.",uncertain:true},{status:503});}}
export default function BlogEditor() {
  const article = useLoaderData<typeof loader>();
  return <EditorForm key={`${article.post?.$id??"new"}:${article.post?.version??0}`} {...article}/>;
}

function EditorForm({recoveryAvailable,name,publisher,post,imageAlt:initialAlt,duplicateAvailable,duplicateSubmissionId,tags,tagAvailable,tagError,featured,featuredError,featuredAvailable,imageDetails,imageDetailsError,imageDetailsAvailable,social,socialError,socialAvailable,canonical,canonicalError,canonicalAvailable}:Awaited<ReturnType<typeof loader>>) {
  const result=useActionData<typeof action>(), [query]=useSearchParams();
  const navigation=useNavigation();
  const saving=navigation.state!=="idle"&&navigation.formMethod?.toLowerCase()==="post";
  const [dirty,setDirty]=useState(false);
  const [auxDraft,setAuxDraft]=useState("");
  const [editorBusy,setEditorBusy]=useState(false);
  const [recoveryBusy,setRecoveryBusy]=useState(false);
  const [recoveredBody,setRecoveredBody]=useState<string>();
  const [editSequence,setEditSequence]=useState(0);
  const editorForm=useRef<HTMLFormElement>(null);
  const unsaved=dirty||Boolean(auxDraft);
  const submitting=useRef(false);
  const blocker=useBlocker(()=>unsaved&&!submitting.current);
  useEffect(()=>{
    if(!unsaved)return;
    const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue="";};
    window.addEventListener("beforeunload",warn);
    return ()=>window.removeEventListener("beforeunload",warn);
  },[unsaved]);
  const [title,setTitle]=useState(post?.title??""), [slug,setSlug]=useState(post?.slug??"");
  const [customSlug,setCustomSlug]=useState(Boolean(post));
  const [section,setSection]=useState(post?.section??"education"), [status,setStatus]=useState(post?.status??"draft");
  const [author,setAuthor]=useState(post?.author??name), [excerpt,setExcerpt]=useState(post?.excerpt??"");
  const [image,setImage]=useState(post?.image??""), [imageAlt,setImageAlt]=useState(initialAlt);
  const [metaTitle,setMetaTitle]=useState(post?.metaTitle??""), [metaDescription,setMetaDescription]=useState(post?.metaDescription??"");
  const [schedule,setSchedule]=useState(post?.status==='scheduled'?post.publishedAt:'');
  const scheduled=status==='scheduled'?scheduledInstant(schedule):undefined;
  const hints=editorialHints({author,title,excerpt,image:!!image,alt:!!imageAlt?.trim(),metaTitle,metaDescription});
  const publisherRequired=Boolean(post && ["published","scheduled"].includes(post.status) && !publisher);
  const readOnly=publisherRequired||saving||editorBusy||recoveryBusy||Boolean(auxDraft)||Boolean(result?.uncertain);
  const submitAux=(name:string,event:React.FormEvent<HTMLFormElement>)=>{
    if(dirty||saving||editorBusy||recoveryBusy||result?.uncertain||(auxDraft&&auxDraft!==name)){event.preventDefault();return;}
    submitting.current=true;queueMicrotask(()=>{submitting.current=false;});
  };
  function submitArticle(event:React.FormEvent<HTMLFormElement>){
    if(readOnly){event.preventDefault();return;}
    if(status==='scheduled'&&(!scheduled||Date.parse(scheduled)<=Date.now())){
      event.preventDefault();
      const input=event.currentTarget.elements.namedItem('publishedAt');
      if(input instanceof HTMLInputElement){
        input.setCustomValidity('Choose a valid future time with a UTC offset.');
        input.reportValidity();
      }
      return;
    }
    submitting.current=true;
    queueMicrotask(()=>{submitting.current=false;});
  }
  const markEdited=()=>{setDirty(true);setEditSequence(value=>value+1);};
  const autosave=useArticleAutosave(recoveryAvailable&&post?post.$id:undefined,post?.version??0,editSequence,readOnly,editorForm);
  async function applyRecovery(content:RecoveryContent){
    const form=new FormData();form.set("body",content.body);
    const response=await fetch("/admin/blog-preview",{method:"POST",body:form});if(!response.ok)throw Error("Preview unavailable");const {html}=await response.json();if(typeof html!=="string")throw Error("Preview unavailable");
    setTitle(content.title);setExcerpt(content.excerpt);setAuthor(content.author);setImage(content.image);setImageAlt(content.imageAlt);setMetaTitle(content.metaTitle);setMetaDescription(content.metaDescription);setRecoveredBody(html);markEdited();
  }
  const context=libraryContext(query);
  const history=post?'/admin/blogs/'+post.$id+'/history'+(context.query?'?'+context.query:''):'';
  const stateLabel=result?.uncertain?'Check save':saving?'Saving…':unsaved?'Unsaved changes':post?'Saved · v'+post.version:'New · not saved';
  const saveLabel=status==='draft'?'Save draft':status==='scheduled'?'Save schedule':status==='review'?'Send for review':status==='archived'?'Archive article':post?.status==='published'?'Update published article':'Publish article';
  const snippetTitle=metaTitle.trim()||title.trim(), snippetDescription=metaDescription.trim()||excerpt.trim();
  return <>
    <Back to={context.back}>Content library</Back>
    <PageHeading eyebrow="BLOG STUDIO" title={post?"Edit article":"New article"} description={post?`Version ${post.version} · ${post.status}`:"Draft an article for the ProConsulting blog."}/>
    <ActionError error={result?.error}/>
    {!unsaved&&!result?.error&&query.has("saved")&&<p className="crm-success" role="status">{query.has('restored')?'Revision restored as a new version.':'Article saved.'}</p>}
    <div className="studio-progress">
      <div><strong title={title}>{title.trim()||'Untitled article'}</strong><span role="status">{stateLabel}</span></div>
      <nav aria-label="Article sections">
        <a href="#writing">Write</a><a href="#publication">Publish settings</a><a href="#cover">Cover</a><a href="#search-preview">Search</a>
        {post&&<Link to={history}>History</Link>}
      </nav>
    </div>
    {blocker.state==="blocked"&&<section className="crm-alert" role="alert"><p>You have unsaved changes. Leave this article and discard them?</p><button type="button" onClick={()=>blocker.reset()}>Keep editing</button> <button type="button" onClick={()=>blocker.proceed()}>Discard and leave</button></section>}
    {auxDraft&&<p className="crm-alert">Save or discard the open metadata form before editing another section.</p>}
    {publisherRequired&&<p className="crm-alert">A publisher must edit this live or scheduled article.</p>}
    {result?.uncertain&&<p className="crm-alert" role="status">The save may have completed. Copy any unsaved text, then check the latest article before retrying; do not submit it again from this screen.</p>}
    {saving&&<p className="crm-muted" role="status">Saving article… Editing will resume if the save fails.</p>}
    {editorBusy&&<p className="crm-muted" role="status">Preparing article preview…</p>}
    {recoveryAvailable&&post&&<ArticleRecovery id={post.$id} disabled={unsaved||readOnly} onApply={applyRecovery} onBusyChange={setRecoveryBusy} onApplied={autosave.resume} onDiscarded={autosave.discarded} onDiscardFailure={autosave.stop}/>}
    {recoveryAvailable&&post&&autosave.message&&<p role="status" className="crm-muted">{autosave.message}</p>}
    <Form ref={editorForm} method="post" className="crm-editor-grid" onSubmit={submitArticle}>
      <input type="hidden" name="version" value={post?.version??0}/>
      <section className="crm-panel crm-padded crm-form crm-writing" id="writing">
        <label>Article title<input name="title" required maxLength={300} value={title} readOnly={readOnly} onChange={e=>{
          const next=e.target.value;setTitle(next);markEdited();
          if(!customSlug)setSlug(next.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").slice(0,200).replace(/^-|-$/g,""));
        }}/></label>
        <p className="studio-url">{section==='general'?'General articles have no public route.':articleAddress(section,slug)}</p>
        {post?.sourceNeedsReview&&<div className="crm-alert"><p>The stored source contains markup that the editor cannot safely keep. Review the article before saving; the original stored source will be retained in its revision.</p><label><input type="checkbox" name="acceptSourceSanitization" value="true" required disabled={readOnly}/> I reviewed the source and accept the sanitized version.</label></div>}
        <RichEditor key={recoveredBody===undefined?"original":"recovered"} initial={recoveredBody??post?.body??""} {...{readOnly,title,author,excerpt,image,imageAlt}} onEdit={markEdited} onBusyChange={setEditorBusy}/>
        <label>Excerpt<textarea name="excerpt" rows={3} maxLength={2000} value={excerpt} readOnly={readOnly} onChange={e=>{setExcerpt(e.target.value);markEdited();}}/></label>
      </section>
      <aside className="crm-blog-settings">
        <fieldset disabled={readOnly} className="crm-panel crm-padded crm-form" onChange={markEdited}>
          <h2 id="publication">Publication</h2>
          <label>Section<select name="section" value={section} onChange={e=>setSection(e.target.value)}>{["education","immigration","general"].filter(s=>!post||s===post.section).map(s=><option key={s}>{s}</option>)}</select></label>
          <label>URL slug<input required name="slug" value={slug} readOnly={Boolean(post)} pattern="([a-z0-9]+-)*[a-z0-9]+" maxLength={200} onChange={e=>{setCustomSlug(true);setSlug(e.target.value);}}/></label>
          <p className="studio-url">{articleAddress(section,slug)}{section==='general'?' · No website route':post?' · URL locked':''}</p>
          <label>Author<input name="author" value={author} maxLength={200} onChange={e=>setAuthor(e.target.value)}/></label>
          <label>Status<select name="status" value={status} onChange={e=>setStatus(e.target.value)}>{["draft","review",...(publisher||publisherRequired?["published","scheduled"]:[]),"archived"].map(s=><option key={s}>{s}</option>)}</select></label>
          <label hidden={status!=="scheduled"}>Scheduled publish date (with timezone)<input disabled={status!=="scheduled"} required={status==="scheduled"} name="publishedAt" value={schedule} onChange={event=>{event.target.setCustomValidity("");setSchedule(event.target.value);}} placeholder="2030-11-02T09:00:00+05:00"/></label>
          <section className="crm-snippet" aria-label="Publication review">
            <strong>{post?.status||'New'} → {status}</strong>
            <p>{publicationEffect(post?.status||'draft',status)}</p>
            {status==='scheduled'&&<p role="status">{scheduled?`Scheduled in UTC · ${scheduled}`:'Enter a future date, time and UTC offset.'}</p>}
            {!!hints.length&&<details><summary>{hints.length} editorial notes</summary><ul>{hints.map(hint=><li key={hint}>{hint}</li>)}</ul></details>}
          </section>
          {!readOnly&&<Submit>{saveLabel}</Submit>}
        </fieldset>
        {post&&<Link to={history}>Revision history →</Link>}
        <fieldset disabled={readOnly} className="crm-panel crm-padded crm-form" onChange={markEdited}>
          <h2 id="cover">Feature image</h2>
          {!readOnly&&<ArticleMediaPicker onPick={(src,item)=>{setImage(src);setImageAlt(item.alt);markEdited();}}/>}
          <label>Feature image URL<input type="url" name="image" value={image} placeholder="https://…" maxLength={2000} onChange={e=>setImage(e.target.value)}/></label>
          <label>Feature image alternative text<input name="imageAlt" value={imageAlt} maxLength={300} onChange={e=>setImageAlt(e.target.value)}/></label>
        </fieldset>
        <fieldset disabled={readOnly} className="crm-panel crm-padded crm-form" onChange={markEdited}>
          <h2 id="search-preview">Search &amp; sharing</h2>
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
    {canonicalAvailable&&post&&(!result?.uncertain||auxDraft==="canonical")&&<section className="crm-panel crm-padded"><h2>Canonical URL</h2>{canonicalError?<p className="crm-alert">{canonicalError}</p>:<><p>Leave blank to use this article’s URL. An override tells search engines which URL represents this article; review it carefully.</p>{dirty&&<p className="crm-alert">Save or discard your changes before editing the canonical URL.</p>}<Form method="post" className="crm-form" onChange={()=>setAuxDraft("canonical")} onReset={()=>setAuxDraft("")} onSubmit={event=>submitAux("canonical",event)}><fieldset disabled={dirty||saving||editorBusy||recoveryBusy||Boolean(result?.uncertain)||(Boolean(auxDraft)&&auxDraft!=="canonical")} className="crm-form"><input type="hidden" name="intent" value="canonical"/><input type="hidden" name="version" value={post.version}/><label>Canonical HTTPS URL<input name="canonical" type="url" maxLength={2000} defaultValue={canonical}/></label><Submit>Save canonical URL</Submit></fieldset>{auxDraft==="canonical"&&<button type="reset" disabled={saving||editorBusy||recoveryBusy}>Discard changes</button>}</Form></>}</section>}
    {socialAvailable&&post&&(!result?.uncertain||auxDraft==="social")&&<section className="crm-panel crm-padded"><h2>Social sharing</h2>{socialError?<p className="crm-alert">{socialError}</p>:social&&<>{dirty&&<p className="crm-alert">Save or discard your changes before editing social metadata.</p>}<Form method="post" className="crm-form" onChange={()=>setAuxDraft("social")} onReset={()=>setAuxDraft("")} onSubmit={event=>submitAux("social",event)}><fieldset disabled={dirty||saving||editorBusy||recoveryBusy||Boolean(result?.uncertain)||(Boolean(auxDraft)&&auxDraft!=="social")} className="crm-form"><input type="hidden" name="intent" value="social"/><input type="hidden" name="version" value={post.version}/>{([['og_title','Open Graph title',300],['og_description','Open Graph description',1000],['og_image','Open Graph image URL',2000],['twitter_title','Twitter title',300],['twitter_description','Twitter description',1000],['twitter_image','Twitter image URL',2000]] as const).map(([key,label,max])=><label key={key}>{label}<input name={key} maxLength={max} defaultValue={social[key]}/></label>)}<p>Images must use HTTPS. Empty fields use the article defaults.</p><Submit>Save social metadata</Submit></fieldset>{auxDraft==="social"&&<button type="reset" disabled={saving||editorBusy||recoveryBusy}>Discard changes</button>}</Form></>}</section>}
    {imageDetailsAvailable&&post&&(!result?.uncertain||auxDraft==="image-details")&&<section className="crm-panel crm-padded"><h2>Image description</h2>{imageDetailsError?<p className="crm-alert">{imageDetailsError}</p>:<>{dirty&&<p className="crm-alert">Save or discard your changes before editing the image description.</p>}<Form method="post" className="crm-form" onChange={()=>setAuxDraft("image-details")} onReset={()=>setAuxDraft("")} onSubmit={event=>submitAux("image-details",event)}><fieldset disabled={dirty||saving||editorBusy||recoveryBusy||Boolean(result?.uncertain)||(Boolean(auxDraft)&&auxDraft!=="image-details")} className="crm-form"><input type="hidden" name="intent" value="image-details"/><input type="hidden" name="version" value={post.version}/><label>Alternative text<input name="detailsAlt" maxLength={300} defaultValue={imageDetails.alt}/></label><label>Caption<textarea name="detailsCaption" maxLength={1000} defaultValue={imageDetails.caption}/></label><Submit>Save image description</Submit></fieldset>{auxDraft==="image-details"&&<button type="reset" disabled={saving||editorBusy||recoveryBusy}>Discard changes</button>}</Form></>}</section>}
    {featuredAvailable&&post&&!result?.uncertain&&<section className="crm-panel crm-padded"><h2>Featured article</h2><p>Article version: {post.version}</p>{featuredError?<p className="crm-alert">{featuredError}</p>:<><p>Current setting: {featured===null?'Not set':featured?'Featured':'Not featured'}. This setting does not change the current public Ghost site.</p>{dirty&&<p className="crm-alert">Save or discard your changes before changing this setting.</p>}<Form method="post" onSubmit={event=>{if(dirty||saving||editorBusy||recoveryBusy||auxDraft)event.preventDefault();}}><input type="hidden" name="intent" value="featured"/><input type="hidden" name="version" value={post.version}/><input type="hidden" name="featured" value={featured===true?'false':'true'}/><button className="crm-button secondary" disabled={dirty||saving||editorBusy||recoveryBusy||Boolean(auxDraft)}>{featured===true?'Remove featured setting':'Mark featured'}</button></Form>{featured===null&&<Form method="post" onSubmit={event=>{if(dirty||saving||editorBusy||recoveryBusy||auxDraft)event.preventDefault();}}><input type="hidden" name="intent" value="featured"/><input type="hidden" name="version" value={post.version}/><input type="hidden" name="featured" value="false"/><button className="crm-button secondary" disabled={dirty||saving||editorBusy||recoveryBusy||Boolean(auxDraft)}>Set not featured</button></Form>}</>}</section>}
    {tagAvailable&&post&&(!result?.uncertain||auxDraft==="tag-add")&&<section className="crm-panel crm-padded"><h2>Article tags</h2>{tagError?<p className="crm-alert">{tagError}</p>:<>{dirty&&<p className="crm-alert">Save or discard your changes before editing tags.</p>}<ul>{tags.map(tag=><li key={tag.index}>{tag.name}{tag.slug?` · ${tag.slug}`:''} {tag.visibility&&`(${tag.visibility})`}<Form method="post" onSubmit={event=>{if(dirty||saving||editorBusy||recoveryBusy||auxDraft||!window.confirm(`Remove tag ${tag.name}?`))event.preventDefault();}}><input type="hidden" name="intent" value="tag-remove"/><input type="hidden" name="version" value={post.version}/><input type="hidden" name="tagIndex" value={tag.index}/><button className="crm-button secondary" disabled={dirty||saving||editorBusy||recoveryBusy||Boolean(auxDraft)}>Remove tag</button></Form></li>)}</ul><Form method="post" className="crm-form" onChange={()=>setAuxDraft("tag-add")} onReset={()=>setAuxDraft("")} onSubmit={event=>submitAux("tag-add",event)}><fieldset disabled={dirty||saving||editorBusy||recoveryBusy||Boolean(result?.uncertain)||(Boolean(auxDraft)&&auxDraft!=="tag-add")} className="crm-form"><input type="hidden" name="intent" value="tag-add"/><input type="hidden" name="version" value={post.version}/><label>Tag name<input name="tagName" required maxLength={200}/></label><label>Tag slug<input name="tagSlug" required maxLength={200} pattern="([a-z0-9]+-)*[a-z0-9]+"/></label><Submit>Add public tag</Submit></fieldset>{auxDraft==="tag-add"&&<button type="reset" disabled={saving||editorBusy||recoveryBusy}>Discard changes</button>}</Form></>}</section>}
    {duplicateAvailable&&post&&(!result?.uncertain||auxDraft==="duplicate")&&<section className="crm-panel crm-padded"><h2>Duplicate article</h2><p>Creates a separate draft using the saved article. Review the new URL and content; tags, image descriptions and social sharing fields are copied; other extra metadata is not.</p>{dirty&&<p className="crm-alert">Save or discard your changes before duplicating.</p>}<Form method="post" className="crm-form" onChange={()=>setAuxDraft("duplicate")} onReset={()=>setAuxDraft("")} onSubmit={event=>submitAux("duplicate",event)}><fieldset disabled={dirty||saving||editorBusy||recoveryBusy||Boolean(result?.uncertain)||(Boolean(auxDraft)&&auxDraft!=="duplicate")} className="crm-form"><input type="hidden" name="intent" value="duplicate"/><input type="hidden" name="submissionId" value={duplicateSubmissionId}/><input type="hidden" name="version" value={post.version}/><label>New article title<input name="duplicateTitle" required maxLength={300} defaultValue={`${post.title} copy`}/></label><label>New URL slug<input name="duplicateSlug" required maxLength={200} pattern="([a-z0-9]+-)*[a-z0-9]+" placeholder="new-article-slug"/></label><Submit>Create draft copy</Submit></fieldset>{auxDraft==="duplicate"&&<button type="reset" disabled={saving||editorBusy||recoveryBusy}>Discard changes</button>}</Form></section>}
  </>;
}
