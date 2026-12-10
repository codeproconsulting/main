import {parseDocument} from 'htmlparser2';
import {safeArticle} from '~/lib/article-html';
import {articleVideoUrl} from '~/lib/article-video.mjs';
import {mobileArticleBlocks} from './mobile-article-blocks.server';

type Run={index:number;text:string;bold:boolean;italic:boolean;link:boolean;item?:number;path?:number[];cell?:{row:number;column:number;header:boolean};removable?:'bold'|'italic'|'link';href?:string};
type OffsetRun=Run&{start:number;end:number;wrapper?:{openStart:number;openEnd:number;closeStart:number;closeEnd:number}};
export type VisualBlock={index:number;kind:'paragraph'|'heading'|'subheading'|'quote'|'formatted'|'formatted-list'|'formatted-table'|'image'|'list'|'table'|'protected';text:string;runs?:Run[];image?:{src:string;alt:string;caption:string};list?:{ordered:boolean;items:string[]};table?:{headers:string[];rows:string[][]};ordered?:boolean;rowCount?:number;columnCount?:number;video?:{src:string;title:string}};
const tags={p:'paragraph',h2:'heading',h3:'subheading',blockquote:'quote'} as const;
const escape=(text:string)=>text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const imageMarkup=(image:{src:string;alt:string;caption:string})=>{const attr=(value:string)=>escape(value).replace(/"/g,'&quot;');return `<figure><img src="${attr(image.src)}" alt="${attr(image.alt)}">${image.caption?`<figcaption>${escape(image.caption)}</figcaption>`:''}</figure>`;};
const listMarkup=(ordered:boolean,items:string[])=>`<${ordered?'ol':'ul'}>${items.map(item=>`<li>${escape(item)}</li>`).join('')}</${ordered?'ol':'ul'}>`;
const tableMarkup=(headers:string[],rows:string[][])=>`<table><thead><tr>${headers.map(cell=>`<th>${escape(cell)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
export function visualArticleParts(body:string){
 const doc=parseDocument(body,{withStartIndices:true,withEndIndices:true}),parts:{raw:string;block:VisualBlock;offsets?:OffsetRun[]}[]= [];let position=0;
 function add(raw:string,kind:VisualBlock['kind'],text:string,offsets?:OffsetRun[],image?:VisualBlock['image'],list?:VisualBlock['list'],table?:VisualBlock['table']){if(!raw)return;parts.push({raw,block:{index:parts.length,kind,text,...(offsets?{runs:offsets.map(({start,end,wrapper,...run})=>run)}:{}),...(image?{image}:{}),...(list?{list}:{}),...(table?{table}:{})},...(offsets?{offsets}:{})});}
 for(const node of doc.children){
  const start=node.startIndex,end=node.endIndex;if(start==null||end==null||start<position||end<start||end>=body.length)throw new Response('This article requires the source editor.',{status:409});
  if(start>position)add(body.slice(position,start),'protected','');const raw=body.slice(start,end+1);let editable=false;
   const offsets:OffsetRun[]=[];let valid=true;const blockStart:number=start,blockEnd:number=end;
   function walk(children:typeof doc.children,bold=false,italic=false,link=false,edit?:{kind:'bold'|'italic'|'link';href?:string;wrapper:NonNullable<OffsetRun['wrapper']>},item?:number,path?:number[],cell?:Run['cell']){for(const child of children){if(child.type==='text'){const first=child.startIndex,last=child.endIndex;if(first==null||last==null||first<blockStart||last>blockEnd||child.data.length>10000||body.slice(first,last+1)!==escape(child.data)){valid=false;return;}offsets.push({index:offsets.length,text:child.data,bold,italic,link,...(item!==undefined?{item}:{}),...(path?{path}:{}),...(cell?{cell}:{}),start:first-blockStart,end:last-blockStart+1,...(edit?{removable:edit.kind,...(edit.href?{href:edit.href}:{}),wrapper:edit.wrapper}:{})});}else if(child.type==='tag'&&['strong','b','em','i','a'].includes(child.name)&&(!link||child.name!=='a')){
    let editable:typeof edit;const only=child.children.length===1?child.children[0]:undefined;
    if(only?.type==='text'&&child.startIndex!=null&&child.endIndex!=null&&only.startIndex!=null&&only.endIndex!=null){const opening=body.slice(child.startIndex,only.startIndex),closing=body.slice(only.endIndex+1,child.endIndex+1),kind=child.name==='a'?'link':['strong','b'].includes(child.name)?'bold':'italic';const simple=kind==='link'?/^<a href="[^"]*" rel="noopener noreferrer">$/.test(opening):opening===`<${child.name}>`;if(simple&&closing===`</${child.name}>`)editable={kind,...(kind==='link'?{href:child.attribs.href}:{}),wrapper:{openStart:child.startIndex-blockStart,openEnd:only.startIndex-blockStart,closeStart:only.endIndex+1-blockStart,closeEnd:child.endIndex+1-blockStart}};}
    if(!child.children.length){const first=child.startIndex,last=child.endIndex,closing=`</${child.name}>`;if(first==null||last==null||first<blockStart||last>blockEnd||!body.slice(first,last+1).endsWith(closing)){valid=false;return;}const position=last+1-closing.length,opening=body.slice(first,position),kind=child.name==='a'?'link':['strong','b'].includes(child.name)?'bold':'italic',simple=kind==='link'?/^<a href="[^"]*" rel="noopener noreferrer">$/.test(opening):opening===`<${child.name}>`;const wrapper=simple?{openStart:first-blockStart,openEnd:position-blockStart,closeStart:position-blockStart,closeEnd:last-blockStart+1}:undefined;offsets.push({index:offsets.length,text:'',bold:bold||['strong','b'].includes(child.name),italic:italic||['em','i'].includes(child.name),link:link||child.name==='a',...(item!==undefined?{item}:{}),...(path?{path}:{}),...(cell?{cell}:{}),start:position-blockStart,end:position-blockStart,...(wrapper?{removable:kind,...(kind==='link'&&child.attribs.href?{href:child.attribs.href}:{}),wrapper}:{})});}
    else walk(child.children,bold||['strong','b'].includes(child.name),italic||['em','i'].includes(child.name),link||child.name==='a',editable,item,path,cell);
   }else{valid=false;return;}if(offsets.length>100){valid=false;return;}}}
  if(node.type==='tag'&&Object.hasOwn(tags,node.name)&&Object.keys(node.attribs).length===0&&safeArticle(raw)===raw){

   walk(node.children);
   if(valid&&node.children.length<=1&&(!node.children.length||node.children[0].type==='text')){const text=offsets[0]?.text||'';if(raw===`<${node.name}>${escape(text)}</${node.name}>`){add(raw,tags[node.name as keyof typeof tags],text);editable=true;}}
   else if(valid&&offsets.length){add(raw,'formatted',offsets.map(run=>run.text).join(''),offsets);editable=true;}
  }
  if(!editable&&node.type==='tag'&&node.name==='table'&&Object.keys(node.attribs).length===0&&node.children.length===2){
   const head=node.children[0],tbody=node.children[1];if(head.type==='tag'&&head.name==='thead'&&Object.keys(head.attribs).length===0&&head.children.length===1&&head.children[0].type==='tag'&&head.children[0].name==='tr'&&Object.keys(head.children[0].attribs).length===0&&tbody.type==='tag'&&tbody.name==='tbody'&&Object.keys(tbody.attribs).length===0){
    function cells(nodes:typeof doc.children,tag:'th'|'td'){const result:string[]=[];for(const cell of nodes){if(cell.type!=='tag'||cell.name!==tag||Object.keys(cell.attribs).length!==0||cell.children.length>1||cell.children.length===1&&cell.children[0].type!=='text')return;const text=cell.children.length&&cell.children[0].type==='text'?cell.children[0].data:'';if(text.length>500||/[\t\r\n]/.test(text))return;result.push(text);}return result;}
    const headers=cells(head.children[0].children,'th'),rows:string[][]=[];let valid=!!headers&&headers.length>0&&headers.length<=10&&tbody.children.length>0&&tbody.children.length<=30;
    for(const row of tbody.children){if(row.type!=='tag'||row.name!=='tr'||Object.keys(row.attribs).length!==0){valid=false;break;}const values=cells(row.children,'td');if(!values||values.length!==headers?.length){valid=false;break;}rows.push(values);}
    if(valid&&headers&&tableMarkup(headers,rows)===raw&&safeArticle(raw)===raw){add(raw,'table',`${headers.length} columns · ${rows.length} rows`,undefined,undefined,undefined,{headers,rows});editable=true;}
   }
  }
  if(!editable&&node.type==='tag'&&node.name==='table'&&Object.keys(node.attribs).length===0&&node.children.length===2&&safeArticle(raw)===raw){
   const head=node.children[0],tbody=node.children[1];if(head.type==='tag'&&head.name==='thead'&&Object.keys(head.attribs).length===0&&head.children.length===1&&head.children[0].type==='tag'&&head.children[0].name==='tr'&&Object.keys(head.children[0].attribs).length===0&&tbody.type==='tag'&&tbody.name==='tbody'&&Object.keys(tbody.attribs).length===0&&tbody.children.length>0&&tbody.children.length<=30){
    valid=true;offsets.length=0;const headings=head.children[0].children,width=headings.length;if(width<1||width>10)valid=false;
    function tableCells(cells:typeof doc.children,tag:'th'|'td',row:number,header:boolean){if(cells.length!==width){valid=false;return;}for(let column=0;column<cells.length;column++){const cell=cells[column];if(cell.type!=='tag'||cell.name!==tag||Object.keys(cell.attribs).length!==0){valid=false;return;}if(!cell.children.length){const first=cell.startIndex,last=cell.endIndex;if(first==null||last==null||body.slice(first,last+1)!==`<${tag}></${tag}>`||offsets.length>=100){valid=false;return;}const position=first-blockStart+tag.length+2;offsets.push({index:offsets.length,text:'',bold:false,italic:false,link:false,cell:{row,column,header},start:position,end:position});}else walk(cell.children,false,false,false,undefined,undefined,undefined,{row,column,header});if(!valid)return;}}
    if(valid)tableCells(headings,'th',0,true);for(let row=0;valid&&row<tbody.children.length;row++){const tr=tbody.children[row];if(tr.type!=='tag'||tr.name!=='tr'||Object.keys(tr.attribs).length!==0){valid=false;break;}tableCells(tr.children,'td',row,false);}
    if(valid&&offsets.length){add(raw,'formatted-table',`${width} columns · ${tbody.children.length} rows`,offsets);parts[parts.length-1].block.rowCount=tbody.children.length;parts[parts.length-1].block.columnCount=width;editable=true;}
   }
  }
  if(!editable&&node.type==='tag'&&['ul','ol'].includes(node.name)&&Object.keys(node.attribs).length===0&&node.children.length>0&&node.children.length<=100){
   const items:string[]=[];let valid=true;for(const child of node.children){if(child.type!=='tag'||child.name!=='li'||Object.keys(child.attribs).length!==0||child.children.length!==1||child.children[0].type!=='text'||child.children[0].data.length>1000||/[\r\n]/.test(child.children[0].data)||!child.children[0].data.trim()){valid=false;break;}items.push(child.children[0].data);}
   const list={ordered:node.name==='ol',items};if(valid&&listMarkup(list.ordered,items)===raw&&safeArticle(raw)===raw){add(raw,'list',items.join(' • ').slice(0,180),undefined,undefined,list);editable=true;}
  }
  if(!editable&&node.type==='tag'&&['ul','ol'].includes(node.name)&&Object.keys(node.attribs).length===0&&node.children.length>0&&node.children.length<=100&&safeArticle(raw)===raw){
   valid=true;offsets.length=0;let itemCount=0;
   function walkList(children:typeof doc.children,path:number[]){if(path.length>=5){valid=false;return;}for(let item=0;item<children.length;item++){const child=children[item];if(child.type!=='tag'||child.name!=='li'||Object.keys(child.attribs).length!==0||!child.children.length||++itemCount>100){valid=false;return;}const next=[...path,item];for(const piece of child.children){if(piece.type==='tag'&&['ul','ol'].includes(piece.name)){if(Object.keys(piece.attribs).length!==0||!piece.children.length){valid=false;return;}walkList(piece.children,next);}else walk([piece],false,false,false,undefined,next[0],next);if(!valid)return;}}}
   walkList(node.children,[]);
   if(valid&&offsets.length){add(raw,'formatted-list',offsets.map(run=>run.text).join(' '),offsets);parts[parts.length-1].block.ordered=node.name==='ol';editable=true;}
  }
  if(!editable&&node.type==='tag'&&node.name==='figure'&&Object.keys(node.attribs).length===0&&(node.children.length===1||node.children.length===2)){
   const photo=node.children[0],captionNode=node.children[1];if(photo.type==='tag'&&photo.name==='img'&&Object.keys(photo.attribs).length===2&&typeof photo.attribs.src==='string'&&typeof photo.attribs.alt==='string'&&(!captionNode||captionNode.type==='tag'&&captionNode.name==='figcaption'&&Object.keys(captionNode.attribs).length===0&&captionNode.children.length===1&&captionNode.children[0].type==='text')){
    const caption=captionNode&&captionNode.type==='tag'&&captionNode.children[0].type==='text'?captionNode.children[0].data:'',image={src:photo.attribs.src,alt:photo.attribs.alt,caption};let valid=false;
    try{const url=new URL(image.src),origin=new URL(process.env.VITE_APP_URL||'https://proconsulting.uk');valid=origin.protocol==='https:'&&!origin.username&&!origin.password&&origin.pathname==='/'&&!origin.search&&!origin.hash&&url.origin===origin.origin&&/^\/media\/[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(url.pathname)&&!url.search&&!url.hash&&!!image.alt.trim()&&image.alt.length<=300&&caption.length<=1000;}catch{}
    if(valid&&imageMarkup(image)===raw){add(raw,'image',image.alt,undefined,image);editable=true;}
   }
  }
  if(!editable&&node.type==='tag'&&node.name==='iframe'&&safeArticle(raw)===raw&&articleVideoUrl(node.attribs.src||'')===node.attribs.src&&typeof node.attribs.title==='string'){add(raw,'protected',node.attribs.title);parts[parts.length-1].block.video={src:node.attribs.src,title:node.attribs.title};editable=true;}
  if(!editable){const preview=mobileArticleBlocks(safeArticle(raw));const text=preview.blocks.flatMap(block=>block.runs?.map(run=>run.text)||[]).join(' ').slice(0,180);add(raw,'protected',text);}
  position=end+1;if(parts.length>500)throw new Response('This article has too many blocks for mobile editing.',{status:409});
 }
 if(position<body.length)add(body.slice(position),'protected','');if(parts.length>500)throw new Response('This article has too many blocks for mobile editing.',{status:409});return parts;
}
export type VisualMark={start:number;end:number;kind:'bold'|'italic'|'link';url?:string};
type Change={index:number;text?:string;marks?:VisualMark[];runs?:{index:number;text:string;marks?:VisualMark[];removeFormat?:boolean;linkUrl?:string}[]};
function markedText(text:string,marks:VisualMark[]|undefined,alreadyLinked:boolean){
 if(marks===undefined)return escape(text);if(!Array.isArray(marks)||marks.length>20||marks.some(mark=>!mark||typeof mark!=='object'||!Number.isSafeInteger(mark.start)||!Number.isSafeInteger(mark.end)))throw new Response('Invalid text formatting.',{status:400});
 const ordered=[...marks].sort((a,b)=>a.start-b.start);let position=0,html='';
 const split=(index:number)=>index>0&&index<text.length&&/[\uD800-\uDBFF]/.test(text[index-1])&&/[\uDC00-\uDFFF]/.test(text[index]);
 for(const mark of ordered){if(!mark||typeof mark!=='object'||!Number.isSafeInteger(mark.start)||!Number.isSafeInteger(mark.end)||mark.start<position||mark.end<=mark.start||mark.end>text.length||split(mark.start)||split(mark.end)||!['bold','italic','link'].includes(mark.kind))throw new Response('Invalid text formatting.',{status:400});
  const keys=Object.keys(mark);if(mark.kind==='link'?keys.length!==4||!Object.hasOwn(mark,'url'):keys.length!==3)throw new Response('Invalid text formatting.',{status:400});
  let open=mark.kind==='bold'?'<strong>':'<em>',close=mark.kind==='bold'?'</strong>':'</em>';
  if(mark.kind==='link'){let url:URL;try{if(alreadyLinked||typeof mark.url!=='string'||mark.url.length>2000)throw Error();url=new URL(mark.url);if(url.protocol!=='https:'||url.username||url.password)throw Error();}catch{throw new Response('Use a valid HTTPS link.',{status:400});}open=`<a href="${escape(url.href).replace(/"/g,'&quot;')}" rel="noopener noreferrer">`;close='</a>';}
  html+=escape(text.slice(position,mark.start))+open+escape(text.slice(mark.start,mark.end))+close;position=mark.end;
 }
 return html+escape(text.slice(position));
}
export function replaceVisualBlocks(body:string,changes:Change[]){
 const parts=visualArticleParts(body),seen=new Set<number>();
 for(const change of changes){
  if(!change||typeof change!=='object'||Array.isArray(change)||!Number.isSafeInteger(change.index)||seen.has(change.index)||!parts[change.index]||(parts[change.index].block.kind==='protected'||parts[change.index].block.kind==='image'||parts[change.index].block.kind==='list'||parts[change.index].block.kind==='table'))throw new Response('Invalid or protected article block.',{status:400});seen.add(change.index);const part=parts[change.index];
  if(part.block.kind==='formatted'||part.block.kind==='formatted-list'||part.block.kind==='formatted-table'){
   if(Object.keys(change).length!==2||!Array.isArray(change.runs)||!change.runs.length||change.runs.length>100||!part.offsets)throw new Response('Invalid formatted article block.',{status:400});
   const ids=new Set<number>(),replacements:{start:number;end:number;text:string}[]=[];
   for(const run of change.runs){if(!run||typeof run!=='object'||Object.keys(run).some(key=>!['index','text','marks','removeFormat','linkUrl'].includes(key))||!Number.isSafeInteger(run.index)||typeof run.text!=='string'||run.text.length>10000||ids.has(run.index)||!part.offsets[run.index]||(run.removeFormat!==undefined&&run.removeFormat!==true)||(run.linkUrl!==undefined&&typeof run.linkUrl!=='string')||(run.removeFormat&&run.linkUrl!==undefined))throw new Response('Invalid formatted text.',{status:400});ids.add(run.index);const original=part.offsets[run.index];
    if(run.removeFormat||run.linkUrl!==undefined){if(!original.wrapper||!original.removable||run.linkUrl!==undefined&&original.removable!=='link')throw new Response('This formatting cannot be changed safely.',{status:400});const wrapper=original.wrapper;
     if(run.removeFormat){replacements.push({start:wrapper.openStart,end:wrapper.openEnd,text:''},{start:wrapper.closeStart,end:wrapper.closeEnd,text:''});}
     else{let url:URL;try{if(!run.linkUrl||run.linkUrl.length>2000)throw Error();url=new URL(run.linkUrl);if(url.protocol!=='https:'||url.username||url.password)throw Error();}catch{throw new Response('Use a valid HTTPS link.',{status:400});}replacements.push({start:wrapper.openStart,end:wrapper.openEnd,text:`<a href="${escape(url.href).replace(/"/g,'&quot;')}" rel="noopener noreferrer">`});}
    }
    replacements.push({start:original.start,end:original.end,text:markedText(run.text,run.marks,original.link&&!(run.removeFormat&&original.removable==='link'))});}
   for(const replacement of replacements.sort((a,b)=>b.start-a.start))part.raw=part.raw.slice(0,replacement.start)+replacement.text+part.raw.slice(replacement.end);
  }else{
   if((Object.keys(change).length!==2&&!(Object.keys(change).length===3&&Object.hasOwn(change,'marks')))||typeof change.text!=='string'||change.text.length>10000)throw new Response('Invalid article text.',{status:400});const tag={paragraph:'p',heading:'h2',subheading:'h3',quote:'blockquote'}[part.block.kind as 'paragraph'|'heading'|'subheading'|'quote'];part.raw=`<${tag}>${markedText(change.text,change.marks,false)}</${tag}>`;
  }
 }
 const result=parts.map(part=>part.raw).join('');if(result.length>500000)throw new Response('Article content is too large.',{status:400});return result;
}

export type VisualStructureOperation={type:'video';after:number;url:string;title:string}|{type:'video-edit';index:number;url:string;title:string}|{type:'video-delete';index:number}|{type:'table-row-insert';index:number;after:number;cells:string[]}|{type:'table-row-change';index:number;row:number;action:'delete'|'up'|'down'}|{type:'list-item-change';index:number;path:number[];action:'delete'|'up'|'down'}|{type:'list-item';index:number;path:number[];position:'after'|'child';ordered:boolean;text:string}|{type:'table';after:number;headers:string[];rows:string[][]}|{type:'table-edit';index:number;headers:string[];rows:string[][]}|{type:'list';after:number;ordered:boolean;items:string[]}|{type:'list-edit';index:number;ordered:boolean;items:string[]}|{type:'image-edit';index:number;alt:string;caption:string}|{type:'image-replace';index:number;mediaId:string}|{type:'image';after:number;mediaId:string}|{type:'insert';after:number;kind:'paragraph'|'heading'|'subheading'|'quote';text:string}|{type:'delete';index:number}|{type:'move';index:number;direction:'up'|'down'};
export function changeVisualStructure(body:string,operation:VisualStructureOperation,image?:{src:string;alt:string;caption:string}){
 const parts=visualArticleParts(body);
 if(!operation||typeof operation!=='object'||Array.isArray(operation)||typeof operation.type!=='string')throw new Response('Invalid block operation.',{status:400});
 if(operation.type==='table-row-insert'){
  if(Object.keys(operation).length!==4||!Number.isSafeInteger(operation.index)||!parts[operation.index]||parts[operation.index].block.kind!=='formatted-table'||!Number.isSafeInteger(operation.after)||operation.after<0||!Array.isArray(operation.cells)||operation.cells.length!==parts[operation.index].block.columnCount||operation.cells.some(cell=>typeof cell!=='string'||cell.length>500||/[\t\r\n]/.test(cell)))throw new Response('Invalid table row.',{status:400});
  const part=parts[operation.index],doc=parseDocument(part.raw,{withStartIndices:true,withEndIndices:true}),root=doc.children[0],tbody=root?.type==='tag'?root.children[1]:undefined;if(!tbody||tbody.type!=='tag'||tbody.name!=='tbody'||tbody.children.length>=30)throw new Response('This table cannot accept another row.',{status:400});const target=tbody.children[operation.after];if(!target||target.type!=='tag'||target.name!=='tr'||target.endIndex==null)throw new Response('Table row no longer exists.',{status:409});
  const position=target.endIndex+1,updated=part.raw.slice(0,position)+`<tr>${operation.cells.map(cell=>`<td>${escape(cell)}</td>`).join('')}</tr>`+part.raw.slice(position),checked=visualArticleParts(updated);if(checked.length!==1||checked[0].block.kind!=='formatted-table')throw new Response('This table contains protected markup.',{status:400});part.raw=updated;
 }else if(operation.type==='table-row-change'){
  if(Object.keys(operation).length!==4||!Number.isSafeInteger(operation.index)||!parts[operation.index]||parts[operation.index].block.kind!=='formatted-table'||!Number.isSafeInteger(operation.row)||operation.row<0||!['delete','up','down'].includes(operation.action))throw new Response('Invalid table row operation.',{status:400});
  const part=parts[operation.index],doc=parseDocument(part.raw,{withStartIndices:true,withEndIndices:true}),root=doc.children[0],tbody=root?.type==='tag'?root.children[1]:undefined;if(!tbody||tbody.type!=='tag'||tbody.name!=='tbody')throw new Response('This table cannot be changed.',{status:400});
  const target=tbody.children[operation.row];if(!target||target.type!=='tag'||target.name!=='tr'||target.startIndex==null||target.endIndex==null)throw new Response('Table row no longer exists.',{status:409});let updated:string;
  if(operation.action==='delete'){if(tbody.children.length<=1)throw new Response('A table must retain at least one row.',{status:400});updated=part.raw.slice(0,target.startIndex)+part.raw.slice(target.endIndex+1);}
  else{const other=tbody.children[operation.row+(operation.action==='up'?-1:1)];if(!other||other.type!=='tag'||other.name!=='tr'||other.startIndex==null||other.endIndex==null)throw new Response('The row cannot move further.',{status:400});const first=target.startIndex<other.startIndex?target:other,second=first===target?other:target;if(first.startIndex==null||first.endIndex==null||second.startIndex==null||second.endIndex==null||first.endIndex>=second.startIndex)throw new Response('This table cannot be changed safely.',{status:400});updated=part.raw.slice(0,first.startIndex)+part.raw.slice(second.startIndex,second.endIndex+1)+part.raw.slice(first.endIndex+1,second.startIndex)+part.raw.slice(first.startIndex,first.endIndex+1)+part.raw.slice(second.endIndex+1);}
  const checked=visualArticleParts(updated);if(checked.length!==1||!['table','formatted-table'].includes(checked[0].block.kind))throw new Response('This table contains protected markup.',{status:400});part.raw=updated;
 }else if(operation.type==='list-item-change'){
  if(Object.keys(operation).length!==4||!Number.isSafeInteger(operation.index)||!parts[operation.index]||!['list','formatted-list'].includes(parts[operation.index].block.kind)||!Array.isArray(operation.path)||!operation.path.length||operation.path.length>5||operation.path.some(value=>!Number.isSafeInteger(value)||value<0||value>=100)||!['delete','up','down'].includes(operation.action))throw new Response('Invalid list item operation.',{status:400});
  const part=parts[operation.index],doc=parseDocument(part.raw,{withStartIndices:true,withEndIndices:true}),root=doc.children[0];if(!root||root.type!=='tag'||!['ul','ol'].includes(root.name))throw new Response('This list cannot be changed.',{status:400});
  let list=root,target:typeof root|undefined;
  for(let depth=0;depth<operation.path.length;depth++){const candidate=list.children[operation.path[depth]];if(!candidate||candidate.type!=='tag'||candidate.name!=='li'||candidate.startIndex==null||candidate.endIndex==null)throw new Response('List item no longer exists.',{status:409});target=candidate;if(depth<operation.path.length-1){const nested=candidate.children.filter(child=>child.type==='tag'&&['ul','ol'].includes(child.name));if(nested.length!==1||nested[0].type!=='tag')throw new Response('This nested list cannot be changed.',{status:400});list=nested[0];}}
  if(!target||target.startIndex==null||target.endIndex==null)throw new Response('This list cannot be changed.',{status:400});let updated:string;
  if(operation.action==='delete'){if(list.children.length<=1)throw new Response('A list must retain at least one item. Delete the whole list instead.',{status:400});updated=part.raw.slice(0,target.startIndex)+part.raw.slice(target.endIndex+1);}
  else{const index=operation.path[operation.path.length-1],other=list.children[index+(operation.action==='up'?-1:1)];if(!other||other.type!=='tag'||other.name!=='li'||other.startIndex==null||other.endIndex==null)throw new Response('The item cannot move further.',{status:400});const first=target.startIndex<other.startIndex?target:other,second=first===target?other:target;if(first.startIndex==null||first.endIndex==null||second.startIndex==null||second.endIndex==null||first.endIndex>=second.startIndex)throw new Response('This list cannot be changed safely.',{status:400});updated=part.raw.slice(0,first.startIndex)+part.raw.slice(second.startIndex,second.endIndex+1)+part.raw.slice(first.endIndex+1,second.startIndex)+part.raw.slice(first.startIndex,first.endIndex+1)+part.raw.slice(second.endIndex+1);}
  const checked=visualArticleParts(updated);if(checked.length!==1||!['list','formatted-list'].includes(checked[0].block.kind))throw new Response('This list contains protected markup.',{status:400});part.raw=updated;
 }else if(operation.type==='list-item'){
  if(Object.keys(operation).length!==6||!Number.isSafeInteger(operation.index)||!parts[operation.index]||!['list','formatted-list'].includes(parts[operation.index].block.kind)||!Array.isArray(operation.path)||!operation.path.length||operation.path.length>5||operation.path.some(value=>!Number.isSafeInteger(value)||value<0||value>=100)||!['after','child'].includes(operation.position)||typeof operation.ordered!=='boolean'||typeof operation.text!=='string'||!operation.text.trim()||operation.text.length>1000||/[\r\n]/.test(operation.text))throw new Response('Invalid list item.',{status:400});
  const part=parts[operation.index],doc=parseDocument(part.raw,{withStartIndices:true,withEndIndices:true}),root=doc.children[0];if(!root||root.type!=='tag'||!['ul','ol'].includes(root.name))throw new Response('This list cannot be changed.',{status:400});
  let list=root,target:typeof root|undefined;
  for(let depth=0;depth<operation.path.length;depth++){const candidate=list.children[operation.path[depth]];if(!candidate||candidate.type!=='tag'||candidate.name!=='li'||candidate.endIndex==null)throw new Response('List item no longer exists.',{status:409});target=candidate;if(depth<operation.path.length-1){const nested=candidate.children.filter(child=>child.type==='tag'&&['ul','ol'].includes(child.name));if(nested.length!==1||nested[0].type!=='tag')throw new Response('This nested list cannot be changed.',{status:400});list=nested[0];}}
  if(!target||target.endIndex==null||part.raw.slice(target.endIndex-4,target.endIndex+1)!=='</li>')throw new Response('This list cannot be changed.',{status:400});
  const item=`<li>${escape(operation.text)}</li>`;let position:number,insertion:string;
  if(operation.position==='after'){position=target.endIndex+1;insertion=item;}
  else{if(operation.path.length>=5)throw new Response('Nested lists support at most five levels.',{status:400});const nested=target.children.filter(child=>child.type==='tag'&&['ul','ol'].includes(child.name));if(nested.length>1)throw new Response('This nested list cannot be changed.',{status:400});if(nested.length){const child=nested[0];if(child.type!=='tag'||child.name!==(operation.ordered?'ol':'ul')||child.endIndex==null||part.raw.slice(child.endIndex-4,child.endIndex+1)!==`</${child.name}>`)throw new Response('Choose the existing nested list type.',{status:400});position=child.endIndex-4;insertion=item;}else{position=target.endIndex-4;const tag=operation.ordered?'ol':'ul';insertion=`<${tag}>${item}</${tag}>`;}}
  const updated=part.raw.slice(0,position)+insertion+part.raw.slice(position),checked=visualArticleParts(updated);if(checked.length!==1||!['list','formatted-list'].includes(checked[0].block.kind))throw new Response('This list exceeds supported limits or contains protected markup.',{status:400});part.raw=updated;
 }else if(operation.type==='table'||operation.type==='table-edit'){
  const validCell=(cell:unknown)=>typeof cell==='string'&&cell.length<=500&&!/[\t\r\n]/.test(cell);
  if(Object.keys(operation).length!==4||!Array.isArray(operation.headers)||!operation.headers.length||operation.headers.length>10||!operation.headers.every(validCell)||!Array.isArray(operation.rows)||!operation.rows.length||operation.rows.length>30||operation.rows.some(row=>!Array.isArray(row)||row.length!==operation.headers.length||!row.every(validCell)))throw new Response('Invalid table cells.',{status:400});
  const raw=tableMarkup(operation.headers,operation.rows);
  if(operation.type==='table'){if(!Number.isSafeInteger(operation.after)||operation.after < -1||operation.after>=parts.length)throw new Response('Invalid table position.',{status:400});parts.splice(operation.after+1,0,{raw,block:{index:-1,kind:'table',text:''}});}
  else{if(!Number.isSafeInteger(operation.index)||!parts[operation.index]||parts[operation.index].block.kind!=='table')throw new Response('This table cannot be changed.',{status:400});parts[operation.index].raw=raw;}
 }else if(operation.type==='list'||operation.type==='list-edit'){
  if(Object.keys(operation).length!==4||typeof operation.ordered!=='boolean'||!Array.isArray(operation.items)||!operation.items.length||operation.items.length>100||operation.items.some(item=>typeof item!=='string'||!item.trim()||item.length>1000||/[\r\n]/.test(item)))throw new Response('Invalid list items.',{status:400});
  const raw=listMarkup(operation.ordered,operation.items);
  if(operation.type==='list'){if(!Number.isSafeInteger(operation.after)||operation.after < -1||operation.after>=parts.length)throw new Response('Invalid list position.',{status:400});parts.splice(operation.after+1,0,{raw,block:{index:-1,kind:'list',text:''}});}
  else{if(!Number.isSafeInteger(operation.index)||!parts[operation.index]||parts[operation.index].block.kind!=='list')throw new Response('This list cannot be changed.',{status:400});parts[operation.index].raw=raw;}
 }else if(operation.type==='video'||operation.type==='video-edit'||operation.type==='video-delete'){
  if(operation.type==='video-delete'){
   if(Object.keys(operation).length!==2||!Number.isSafeInteger(operation.index)||!parts[operation.index]?.block.video)throw new Response('This video cannot be removed.',{status:400});
   parts.splice(operation.index,1);
  }else{
   const index=operation.type==='video'?operation.after:operation.index;
   if(Object.keys(operation).length!==4||!Number.isSafeInteger(index)||(operation.type==='video'?(index < -1||index>=parts.length):!parts[index]?.block.video)||typeof operation.url!=='string'||typeof operation.title!=='string'||!operation.title.trim()||operation.title.length>200)throw new Response('Invalid video block.',{status:400});
   const src=articleVideoUrl(operation.url);if(!src)throw new Response('Use a valid YouTube or Vimeo video address.',{status:400});
   const attr=(value:string)=>escape(value).replace(/"/g,'&quot;'),raw=safeArticle(`<iframe src="${attr(src)}" title="${attr(operation.title.trim())}"></iframe>`);
   if(!raw.startsWith('<iframe '))throw new Response('Video could not be prepared.',{status:400});
   if(operation.type==='video')parts.splice(index+1,0,{raw,block:{index:-1,kind:'protected',text:operation.title.trim()}});else parts[index].raw=raw;
  }
 }else if(operation.type==='image'){
  if(Object.keys(operation).length!==3||!Number.isSafeInteger(operation.after)||operation.after < -1||operation.after>=parts.length||typeof operation.mediaId!=='string'||!image)throw new Response('Invalid image block.',{status:400});
  const raw=imageMarkup(image);
  parts.splice(operation.after+1,0,{raw,block:{index:-1,kind:'protected',text:image.alt}});
 }else if(operation.type==='image-edit'||operation.type==='image-replace'){
  if(!Number.isSafeInteger(operation.index)||!parts[operation.index]||parts[operation.index].block.kind!=='image'||!parts[operation.index].block.image)throw new Response('This image block cannot be changed.',{status:400});
  let next:{src:string;alt:string;caption:string};if(operation.type==='image-edit'){if(Object.keys(operation).length!==4||typeof operation.alt!=='string'||!operation.alt.trim()||operation.alt.length>300||typeof operation.caption!=='string'||operation.caption.length>1000)throw new Response('Invalid image description.',{status:400});next={...parts[operation.index].block.image!,alt:operation.alt.trim(),caption:operation.caption.trim()};}else{if(Object.keys(operation).length!==3||typeof operation.mediaId!=='string'||!image)throw new Response('Invalid replacement image.',{status:400});next=image;}
  parts[operation.index].raw=imageMarkup(next);
 }else if(operation.type==='insert'){
  if(Object.keys(operation).length!==4||!Number.isSafeInteger(operation.after)||operation.after < -1||operation.after>=parts.length||!['paragraph','heading','subheading','quote'].includes(operation.kind)||typeof operation.text!=='string'||operation.text.length>10000)throw new Response('Invalid new block.',{status:400});
  const tag={paragraph:'p',heading:'h2',subheading:'h3',quote:'blockquote'}[operation.kind];parts.splice(operation.after+1,0,{raw:`<${tag}>${escape(operation.text)}</${tag}>`,block:{index:-1,kind:operation.kind,text:operation.text}});
 }else if(operation.type==='delete'||operation.type==='move'){
  if(Object.keys(operation).length!==(operation.type==='delete'?2:3)||!Number.isSafeInteger(operation.index)||!parts[operation.index]||parts[operation.index].block.kind==='protected')throw new Response('This block cannot be changed.',{status:400});
  if(operation.type==='delete')parts.splice(operation.index,1);
  else{if(!['up','down'].includes(operation.direction))throw new Response('Invalid block direction.',{status:400});const step=operation.direction==='up'?-1:1;let target=operation.index+step;while(target>=0&&target<parts.length&&parts[target].block.kind==='protected')target+=step;if(target<0||target>=parts.length)throw new Response('The block cannot move further.',{status:400});[parts[operation.index],parts[target]]=[parts[target],parts[operation.index]];}
 }else throw new Response('Invalid block operation.',{status:400});
 const result=parts.map(part=>part.raw).join('');if(result.length>500000||parts.length>500)throw new Response('Article content exceeds the supported size.',{status:400});return result;
}
