import {useEffect,useRef,useState} from 'react';
type Person={id:string;name:string;active:boolean};
export default function FollowUpOwnerSelect({initial,next:initialNext,value}:{initial:Person[];next:string;value:string}){
 const [people,setPeople]=useState(initial),[next,setNext]=useState(initialNext),[selected,setSelected]=useState(value),[loading,setLoading]=useState(false),[error,setError]=useState(''),[denied,setDenied]=useState(false);const request=useRef<AbortController|null>(null);
 useEffect(()=>()=>request.current?.abort(),[]);
 async function more(){if(!next||loading||request.current)return;const controller=new AbortController();request.current=controller;setLoading(true);setError('');try{
  const response=await fetch(`/admin/follow-up-owners?after=${encodeURIComponent(next)}`,{credentials:'same-origin',redirect:'error',signal:controller.signal});
  if([401,403,404].includes(response.status)){setPeople([]);setNext('');setDenied(true);throw Error('Access changed. Reload the page.');}if(!response.ok)throw Error('Could not load more staff.');
  const page=await response.json() as {people:Person[];next:string};if(!Array.isArray(page.people)||typeof page.next!=='string'||page.next===next||page.people.some(person=>!person||typeof person.id!=='string'||typeof person.name!=='string'||typeof person.active!=='boolean'))throw Error('Could not verify the staff page.');
  setPeople(previous=>[...previous,...page.people.filter(person=>!previous.some(item=>item.id===person.id))]);setNext(page.next);
 }catch(cause){if(!controller.signal.aborted)setError(cause instanceof Error?cause.message:'Could not load more staff.');}finally{if(!controller.signal.aborted){request.current=null;setLoading(false);}}}
 return <div><label>Follow-up owner<select name="owner" value={selected} disabled={denied} onChange={event=>setSelected(event.target.value)}><option value="">All staff</option><option value="-">Unassigned</option>{selected&&selected!=='-'&&!people.some(person=>person.id===selected)&&<option value={selected}>Selected staff member (not on loaded pages)</option>}{people.map(person=><option key={person.id} value={person.id}>{person.name}{person.active?'':' · inactive'}</option>)}</select></label>{next&&<button type="button" disabled={loading||denied} onClick={()=>void more()}>{loading?'Loading staff…':'Load more staff'}</button>}{error&&<p role="alert">{error}</p>}<p>Staff are loaded in pages; inactive staff are labelled.</p></div>;
}
