import {BlockList,isIP} from 'node:net';
import {resolve4} from 'node:dns/promises';
import https from 'node:https';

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
async function lookup(host,dns){
 let timer;
 try{return await Promise.race([dns(host),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('timeout')),8000);})]);}
 finally{clearTimeout(timer);}
}

export async function inspectGhostMedia(plan,allowedHosts,{dns=resolve4,request=head}={}) {
 if(!Array.isArray(plan?.images)||!Array.isArray(allowedHosts)||!allowedHosts.length||plan.images.length>500)throw new Error('Invalid media inventory or allowlist.');
 const hosts=new Set(allowedHosts.map(value=>String(value).toLowerCase()));
 if([...hosts].some(value=>!/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(value)))throw new Error('Invalid hostname allowlist.');
 const results=Array(plan.images.length);let next=0;
 async function worker(){while(true){const index=next++;if(index>=plan.images.length)return;let category='blocked',status=0;
  try{
   const url=new URL(plan.images[index]?.url);
   if(url.protocol==='https:'&&!url.username&&!url.password&&!url.hash&&(!url.port||url.port==='443')&&hosts.has(url.hostname.toLowerCase())){
    const addresses=await lookup(url.hostname,dns);const address=addresses.find(publicIPv4);
    if(address){const response=await request(url,address);status=response.status;category=status>=200&&status<300?(/^image\//i.test(response.type)?'image':'unexpected_type'):status>=300&&status<400?'redirect':status===401||status===403?'denied':status===405?'head_unsupported':'http_error';}
   }
  }catch{category='network_error';}
  results[index]={index,category,status};
 }}
 await Promise.all(Array.from({length:Math.min(4,plan.images.length)},worker));
 const counts={};for(const item of results)counts[item.category]=(counts[item.category]??0)+1;
 return {checkedAt:new Date().toISOString(),references:results.length,counts,results,checksContent:false,checksRights:false,publicProviderUnchanged:true};
}
