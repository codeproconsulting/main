export function preferredIntakeLanguage(details:string|undefined):string{
 try{const value=JSON.parse(details||'{}');const language=value&&typeof value==='object'&&!Array.isArray(value)?value.preferredLanguage:undefined;return typeof language==='string'&&language.length<=100&&!/[\u0000-\u001f\u007f]/.test(language)?language.trim():'';}catch{return '';}
}
