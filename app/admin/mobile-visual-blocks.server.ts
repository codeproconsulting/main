import {parseDocument} from 'htmlparser2';
import {safeArticle} from '~/lib/article-html';
import {mobileArticleBlocks} from './mobile-article-blocks.server';

type Run={index:number;text:string;bold:boolean;italic:boolean;link:boolean};
type OffsetRun=Run&{start:number;end:number};
export type VisualBlock={index:number;kind:'paragraph'|'heading'|'subheading'|'quote'|'formatted'|'protected';text:string;runs?:Run[]};
const tags={p:'paragraph',h2:'heading',h3:'subheading',blockquote:'quote'} as const;
const escape=(text:string)=>text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
export function visualArticleParts(body:string){
 const doc=parseDocument(body,{withStartIndices:true,withEndIndices:true}),parts:{raw:string;block:VisualBlock;offsets?:OffsetRun[]}[]= [];let position=0;
 function add(raw:string,kind:VisualBlock['kind'],text:string,offsets?:OffsetRun[]){if(!raw)return;parts.push({raw,block:{index:parts.length,kind,text,...(offsets?{runs:offsets.map(({start,end,...run})=>run)}:{})},...(offsets?{offsets}:{})});}
 for(const node of doc.children){
  const start=node.startIndex,end=node.endIndex;if(start==null||end==null||start<position||end<start||end>=body.length)throw new Response('This article requires the source editor.',{status:409});
  if(start>position)add(body.slice(position,start),'protected','');const raw=body.slice(start,end+1);let editable=false;
  if(node.type==='tag'&&Object.hasOwn(tags,node.name)&&Object.keys(node.attribs).length===0&&safeArticle(raw)===raw){
   const offsets:OffsetRun[]=[];let valid=true;const blockStart:number=start,blockEnd:number=end;
   function walk(children:typeof doc.children,bold=false,italic=false,link=false){for(const child of children){if(child.type==='text'){const first=child.startIndex,last=child.endIndex;if(first==null||last==null||first<blockStart||last>blockEnd||child.data.length>10000||body.slice(first,last+1)!==escape(child.data)){valid=false;return;}offsets.push({index:offsets.length,text:child.data,bold,italic,link,start:first-blockStart,end:last-blockStart+1});}else if(child.type==='tag'&&['strong','b','em','i','a'].includes(child.name)&&(!link||child.name!=='a')){walk(child.children,bold||['strong','b'].includes(child.name),italic||['em','i'].includes(child.name),link||child.name==='a');}else{valid=false;return;}if(offsets.length>100){valid=false;return;}}}
   walk(node.children);
   if(valid&&node.children.length<=1&&(!node.children.length||node.children[0].type==='text')){const text=offsets[0]?.text||'';if(raw===`<${node.name}>${escape(text)}</${node.name}>`){add(raw,tags[node.name as keyof typeof tags],text);editable=true;}}
   else if(valid&&offsets.length){add(raw,'formatted',offsets.map(run=>run.text).join(''),offsets);editable=true;}
  }
  if(!editable){const preview=mobileArticleBlocks(safeArticle(raw));const text=preview.blocks.flatMap(block=>block.runs?.map(run=>run.text)||[]).join(' ').slice(0,180);add(raw,'protected',text);}
  position=end+1;if(parts.length>500)throw new Response('This article has too many blocks for mobile editing.',{status:409});
 }
 if(position<body.length)add(body.slice(position),'protected','');if(parts.length>500)throw new Response('This article has too many blocks for mobile editing.',{status:409});return parts;
}
type Change={index:number;text?:string;runs?:{index:number;text:string}[]};
export function replaceVisualBlocks(body:string,changes:Change[]){
 const parts=visualArticleParts(body),seen=new Set<number>();
 for(const change of changes){
  if(!Number.isSafeInteger(change.index)||seen.has(change.index)||!parts[change.index]||parts[change.index].block.kind==='protected')throw new Response('Invalid or protected article block.',{status:400});seen.add(change.index);const part=parts[change.index];
  if(part.block.kind==='formatted'){
   if(Object.keys(change).length!==2||!Array.isArray(change.runs)||!change.runs.length||change.runs.length>100||!part.offsets)throw new Response('Invalid formatted article block.',{status:400});
   const ids=new Set<number>(),replacements:{start:number;end:number;text:string}[]=[];
   for(const run of change.runs){if(!run||typeof run!=='object'||Object.keys(run).length!==2||!Number.isSafeInteger(run.index)||typeof run.text!=='string'||run.text.length>10000||ids.has(run.index)||!part.offsets[run.index])throw new Response('Invalid formatted text.',{status:400});ids.add(run.index);const original=part.offsets[run.index];replacements.push({start:original.start,end:original.end,text:escape(run.text)});}
   for(const replacement of replacements.sort((a,b)=>b.start-a.start))part.raw=part.raw.slice(0,replacement.start)+replacement.text+part.raw.slice(replacement.end);
  }else{
   if(Object.keys(change).length!==2||typeof change.text!=='string'||change.text.length>10000)throw new Response('Invalid article text.',{status:400});const tag={paragraph:'p',heading:'h2',subheading:'h3',quote:'blockquote'}[part.block.kind as 'paragraph'|'heading'|'subheading'|'quote'];part.raw=`<${tag}>${escape(change.text)}</${tag}>`;
  }
 }
 const result=parts.map(part=>part.raw).join('');if(result.length>500000)throw new Response('Article content is too large.',{status:400});return result;
}
