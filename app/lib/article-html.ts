import sanitizeHtml from "sanitize-html";
import {articleVideoUrl} from "./article-video.mjs";
export function safeArticle(html: string, allowVideos = true) {
 return sanitizeHtml(html, {
  allowedTags:[...sanitizeHtml.defaults.allowedTags,"img","figure","figcaption","h1","h2","span",...(allowVideos?["iframe"]:[])],
  allowedAttributes:{a:["href","title","target","rel"],img:["src","srcset","sizes","alt","title","width","height","loading"],iframe:["src","title","loading","sandbox","referrerpolicy","class"],"*":["id"],td:["colspan","rowspan"],th:["colspan","rowspan"]},
  allowedSchemes:["https","http","mailto","tel"],allowedIframeHostnames:["www.youtube-nocookie.com","player.vimeo.com"],allowIframeRelativeUrls:false,
  transformTags:{a:(_tag,attribs)=>({tagName:"a",attribs:{...attribs,rel:"noopener noreferrer"}}),...(allowVideos?{iframe:(_tag:string,attribs:Record<string,string>)=>{const src=articleVideoUrl(attribs.src||"");return src?{tagName:"iframe",attribs:{src,title:(attribs.title||"Embedded video").slice(0,200),loading:"lazy",class:"article-video-embed",sandbox:"allow-scripts allow-same-origin allow-presentation",referrerpolicy:"strict-origin-when-cross-origin"}}:{tagName:"span",attribs:{} as Record<string,string>};}}:{})},
 });
}
export function hasArticleContent(html: string) {
  return /<(?:img|iframe)\b[^>]*\bsrc=/i.test(html) || Boolean(html.replace(/<[^>]*>/g, "").replace(/&(?:nbsp|#160|#x0*a0);/gi, "").trim());
}
