import {BlockList,isIP} from 'node:net';
import {resolve4} from 'node:dns/promises';
import https from 'node:https';
import {createHash} from 'node:crypto';

const blocked=new BlockList();
for(const [address,bits] of [['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],['169.254.0.0',16],['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],['192.88.99.0',24],['192.168.0.0',16],['198.18.0.0',15],['198.51.100.0',24],['203.0.113.0',24],['224.0.0.0',4],['240.0.0.0',4]])blocked.addSubnet(address,bits,'ipv4');
export const publicIPv4=value=>isIP(value)===4&&!blocked.check(value,'ipv4');

function head(url,address){
 return new Promise((resolve,reject)=>{
  const request=https.request(url,{method:'HEAD',family:4,lookup:(_name,_options,callback)=>callback(null,address,4),headers:{'User-Agent':'ProConsulting-Migration-Review/1.0'}},response=>{
   const status=response.statusCode??0,type=response.headers['content-type']??'';response.destroy();resolve({status,type});
  });
  request.setTimeout(8000,()=>request.destroy(new Error('timeout')));request.on('error',reject);request.end();
 });
}
function getStatus(url,address){
 return new Promise((resolve,reject)=>{
  const request=https.request(url,{method:'GET',family:4,lookup:(_name,_options,callback)=>callback(null,address,4),headers:{'User-Agent':'ProConsulting-Migration-Review/1.0','Range':'bytes=0-0'}},response=>{const status=response.statusCode??0,type=response.headers['content-type']??'';response.destroy();resolve({status,type});});
  request.setTimeout(8000,()=>request.destroy(new Error('timeout')));request.on('error',reject);request.end();
 });
}
const maxBytes=10*1024*1024;
function imageSignature(bytes){
 if(bytes.length>=3&&bytes.subarray(0,3).equals(Buffer.from([0xff,0xd8,0xff])))return 'image/jpeg';
 if(bytes.length>=8&&bytes.subarray(0,8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])))return 'image/png';
 if(bytes.length>=6&&['GIF87a','GIF89a'].includes(bytes.subarray(0,6).toString('ascii')))return 'image/gif';
 if(bytes.length>=12&&bytes.subarray(0,4).toString('ascii')==='RIFF'&&bytes.subarray(8,12).toString('ascii')==='WEBP')return 'image/webp';
 if(bytes.length>=12&&bytes.subarray(4,8).toString('ascii')==='ftyp'&&['avif','avis'].includes(bytes.subarray(8,12).toString('ascii')))return 'image/avif';
 return '';
}
export async function verifyImageStream(stream,type,declaredLength,limit=maxBytes){
 const expected=String(type).split(';')[0].trim().toLowerCase();
 if(!['image/jpeg','image/png','image/gif','image/webp','image/avif'].includes(expected)){stream.destroy();return {category:'unsupported_type'};}
 if(Number.isFinite(declaredLength)&&declaredLength>limit){stream.destroy();return {category:'oversize'};}
 const hash=createHash('sha256');let bytes=0,prefix=Buffer.alloc(0);
 try{for await(const chunk of stream){bytes+=chunk.length;if(bytes>limit){stream.destroy();return {category:'oversize'};}hash.update(chunk);if(prefix.length<16)prefix=Buffer.concat([prefix,chunk.subarray(0,16-prefix.length)]);}}
 catch{return {category:'network_error'};}
 if(imageSignature(prefix)!==expected)return {category:'signature_mismatch',bytes};
 return {category:'signature_match',bytes,sha256:hash.digest('hex')};
}
function getSignature(url,address){
 return new Promise((resolve,reject)=>{
  const request=https.request(url,{method:'GET',family:4,lookup:(_name,_options,callback)=>callback(null,address,4),headers:{'User-Agent':'ProConsulting-Migration-Review/1.0','Accept-Encoding':'identity'}},response=>{
   const status=response.statusCode??0,type=response.headers['content-type']??'',encoding=response.headers['content-encoding'];
   if(status<200||status>=300){response.destroy();resolve({status,type});return;}
   if(encoding&&encoding!=='identity'){response.destroy();resolve({status,type,category:'encoded_response'});return;}
   void verifyImageStream(response,type,Number(response.headers['content-length'])).then(result=>resolve({status,type,...result}),reject);
  });
  request.setTimeout(8000,()=>request.destroy(new Error('timeout')));request.on('error',reject);request.end();
 });
}
async function lookup(host,dns){
 let timer;
 try{return await Promise.race([dns(host),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('timeout')),8000);})]);}
 finally{clearTimeout(timer);}
}

export async function inspectGhostMedia(plan,allowedHosts,{dns=resolve4,request,mode='head'}={}) {
 if(!['head','signature','route','route-get'].includes(mode))throw new Error('Invalid media check mode.');
 request??=mode==='signature'?getSignature:mode==='route-get'?getStatus:head;
 if(!Array.isArray(plan?.images)||!Array.isArray(allowedHosts)||!allowedHosts.length||plan.images.length>500)throw new Error('Invalid media inventory or allowlist.');
 const hosts=new Set(allowedHosts.map(value=>String(value).toLowerCase()));
 if([...hosts].some(value=>!/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(value)))throw new Error('Invalid hostname allowlist.');
 const results=Array(plan.images.length);let next=0;
 async function worker(){while(true){const index=next++;if(index>=plan.images.length)return;let category='blocked',status=0;
  try{
   const url=new URL(plan.images[index]?.url);
   if(url.protocol==='https:'&&!url.username&&!url.password&&!url.hash&&(!url.port||url.port==='443')&&hosts.has(url.hostname.toLowerCase())){
    const addresses=await lookup(url.hostname,dns);const address=addresses.find(publicIPv4);
    if(address){const response=await request(url,address);status=response.status;category=status>=200&&status<300?(mode==='signature'?(response.category??'network_error'):mode.startsWith('route')?'reachable':(/^image\//i.test(response.type)?'image':'unexpected_type')):status>=300&&status<400?'redirect':status===401||status===403?'denied':status===405?'method_unsupported':'http_error';if(mode==='signature'&&category==='signature_match')results[index]={index,category,status,bytes:response.bytes,sha256:response.sha256};}
   }
  }catch{category='network_error';}
  results[index]??={index,category,status};
 }}
 await Promise.all(Array.from({length:Math.min(4,plan.images.length)},worker));
 const counts={};for(const item of results)counts[item.category]=(counts[item.category]??0)+1;
 return {checkedAt:new Date().toISOString(),references:results.length,counts,results,checksContent:mode==='signature',checksRights:false,publicProviderUnchanged:true};
}
