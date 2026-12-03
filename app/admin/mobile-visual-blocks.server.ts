import {parseDocument} from 'htmlparser2';
import {safeArticle} from '~/lib/article-html';
import {mobileArticleBlocks} from './mobile-article-blocks.server';

export type VisualBlock={index:number;kind:'paragraph'|'heading'|'subheading'|'quote'|'protected';text:string};
const tags={p:'paragraph',h2:'heading',h3:'subheading',blockquote:'quote'} as const;
const escape=(text:string)=>text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
export function visualArticleParts(body:string){
 const doc=parseDocument(body,{withStartIndices:true,withEndIndices:true}),parts:{raw:string;block:VisualBlock}[]= [];let position=0;
 function add(raw:string,kind:VisualBlock['kind'],text:string){if(!raw)return;parts.push({raw,block:{index:parts.length,kind,text}});}
 for(const node of doc.children){
  const start=node.startIndex,end=node.endIndex;if(start==null||end==null||start<position||end<start||end>=body.length)throw new Response('This article requires the source editor.',{status:409});
  if(start>position)add(body.slice(position,start),'protected','');const raw=body.slice(start,end+1);let editable=false;
  if(node.type==='tag'&&Object.hasOwn(tags,node.name)&&Object.keys(node.attribs).length===0&&node.children.length<=1&&(!node.children.length||node.children[0].type==='text')){
   const text=node.children.length&&node.children[0].type==='text'?node.children[0].data:'';
   if(text.length<=10000&&raw===`<${node.name}>${escape(text)}</${node.name}>`&&safeArticle(raw)===raw){add(raw,tags[node.name as keyof typeof tags],text);editable=true;}
  }
  if(!editable){const preview=mobileArticleBlocks(safeArticle(raw));const text=preview.blocks.flatMap(block=>block.runs?.map(run=>run.text)||[]).join(' ').slice(0,180);add(raw,'protected',text);}
  position=end+1;if(parts.length>500)throw new Response('This article has too many blocks for mobile editing.',{status:409});
 }
 if(position<body.length)add(body.slice(position),'protected','');if(parts.length>500)throw new Response('This article has too many blocks for mobile editing.',{status:409});
 return parts;
}
export function replaceVisualBlocks(body:string,changes:{index:number;text:string}[]){
 const parts=visualArticleParts(body),seen=new Set<number>();
 for(const change of changes){if(!Number.isSafeInteger(change.index)||typeof change.text!=='string'||change.text.length>10000||seen.has(change.index)||!parts[change.index]||parts[change.index].block.kind==='protected')throw new Response('Invalid or protected article block.',{status:400});seen.add(change.index);const part=parts[change.index],tag={paragraph:'p',heading:'h2',subheading:'h3',quote:'blockquote'}[part.block.kind as 'paragraph'|'heading'|'subheading'|'quote'];part.raw=`<${tag}>${escape(change.text)}</${tag}>`;}
 const result=parts.map(part=>part.raw).join('');if(result.length>500000)throw new Response('Article content is too large.',{status:400});return result;
}
