(function(root){
'use strict';
const empty=()=>({version:4,entries:[],active:null,trash:[]});
const total=spans=>spans.reduce((n,[a,b])=>n+Math.max(0,b-a),0);
const elapsed=(session,now)=>session?total(session.spans)+(session.runningSince===null?0:Math.max(0,now-session.runningSince)):0;
function start(s,now,id){if(s.active)return s;return {...s,active:{id,startedAt:now,spans:[],runningSince:now}}}
function pause(s,now){if(!s.active||s.active.runningSince===null)return s;return {...s,active:{...s.active,spans:[...s.active.spans,[s.active.runningSince,Math.max(now,s.active.runningSince)]],runningSince:null}}}
function resume(s,now){if(!s.active||s.active.runningSince!==null)return s;return {...s,active:{...s.active,runningSince:now}}}
function stop(s,now){if(!s.active)return s;const p=pause(s,now);const entry={...p.active,endedAt:now,name:'Unknown activity',category:'Other',notes:''};return {...p,active:null,entries:p.entries.some(e=>e.id===entry.id)?p.entries:[...p.entries,entry]}}
function normalize(s){const entries=[...s.entries],trash=[...(s.trash||[])];const seen=new Set([...entries,...trash].map(e=>e.id));for(const draft of [...(s.drafts||[]),...(s.pending?[s.pending]:[])]){if(!seen.has(draft.id)){entries.push({...draft,name:draft.name?.trim()||'Unknown activity',category:draft.name?.trim()?(draft.category||'Other'):'Other',notes:draft.notes||''});seen.add(draft.id)}}const {pending,drafts,...rest}=s;return {...rest,version:4,entries,trash}}
function updateEntry(s,id,patch){return {...s,entries:s.entries.map(e=>e.id===id?{...e,name:patch.name?.trim()||'Unknown activity',category:patch.category||'Other',notes:patch.notes||''}:e)}}
function deleteEntry(s,id){const entry=s.entries.find(e=>e.id===id);if(!entry)return s;return {...s,entries:s.entries.filter(e=>e.id!==id),trash:[...s.trash,entry]}}
function restoreLast(s){if(!s.trash.length)return s;const entry=s.trash[s.trash.length-1];return {...s,entries:s.entries.some(e=>e.id===entry.id)?s.entries:[...s.entries,entry],trash:s.trash.slice(0,-1)}}
function localDay(value){const d=new Date(value);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function startOfDay(date){return new Date(date+'T00:00:00').getTime()}
function addDays(date,n){const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+n);return localDay(d)}
function weekDays(date){const d=new Date(date+'T12:00:00');const offset=(d.getDay()+6)%7;const monday=addDays(date,-offset);return Array.from({length:7},(_,i)=>addDays(monday,i))}
function between(entry,from,to){return entry.spans.reduce((n,[a,b])=>n+Math.max(0,Math.min(b,to)-Math.max(a,from)),0)}
function dayTotal(entries,date){return entries.reduce((n,e)=>n+between(e,startOfDay(date),startOfDay(addDays(date,1))),0)}
function bins(entries,date,mode){if(mode==='week')return weekDays(date).map(day=>({label:new Date(day+'T12:00:00').toLocaleDateString('en-US',{weekday:'short'}),from:startOfDay(day),to:startOfDay(addDays(day,1))}));const begin=startOfDay(date),end=startOfDay(addDays(date,1));let result=[];for(let from=begin;from<end;from+=3600000)result.push({label:new Date(from).getHours().toString().padStart(2,'0'),from,to:Math.min(from+3600000,end)});return result}
const api={empty,total,elapsed,start,pause,resume,stop,normalize,updateEntry,deleteEntry,restoreLast,localDay,startOfDay,addDays,weekDays,between,dayTotal,bins};if(typeof module!=='undefined')module.exports=api;else root.TempoCore=api;
})(typeof window==='undefined'?this:window);
