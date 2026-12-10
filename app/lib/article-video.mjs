// Only canonical public video identifiers are retained; playback parameters are discarded.
export function articleVideoUrl(value) {
 if(typeof value!=='string'||value.length>2000)return null;
 try {
  const url=new URL(value.trim());if(url.protocol!=='https:'||url.username||url.password||url.port)return null;
  let id='';
  if(url.hostname==='youtu.be')id=url.pathname.slice(1);
  else if(['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname)&&url.pathname==='/watch')id=url.searchParams.get('v')||'';
  else if(['www.youtube.com','www.youtube-nocookie.com'].includes(url.hostname)&&url.pathname.startsWith('/embed/'))id=url.pathname.slice(7);
  if(/^[A-Za-z0-9_-]{11}$/.test(id))return `https://www.youtube-nocookie.com/embed/${id}`;
  if(url.hostname==='vimeo.com')id=url.pathname.slice(1);
  else if(url.hostname==='player.vimeo.com'&&url.pathname.startsWith('/video/'))id=url.pathname.slice(7);
  else return null;
  return /^[0-9]{1,15}$/.test(id)?`https://player.vimeo.com/video/${id}`:null;
 }catch{return null;}
}
