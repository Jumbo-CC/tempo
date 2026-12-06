(function(root){
'use strict';
const MAX_BYTES=20*1024*1024;
const categories=new Set(['Work','Personal','Learning','Exercise','Break','Food','Other']);
const fail=message=>{throw new Error(message||'This backup contains invalid activity data. Nothing was changed.')};
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const time=value=>Number.isSafeInteger(value)&&value>=0&&value<8640000000000000;
function entry(value,active){
  if(!object(value)||typeof value.id!=='string'||!value.id.length||value.id.length>200||!time(value.startedAt)||!Array.isArray(value.spans))fail();
  let end=value.startedAt;
  const spans=value.spans.map(span=>{
    if(!Array.isArray(span)||span.length!==2||!span.every(time)||span[0]<end||span[1]<span[0])fail();
    end=span[1];return [...span];
  });
  if(active){
    if(value.runningSince!==null&&(!time(value.runningSince)||value.runningSince<end))fail();
    return {id:value.id,startedAt:value.startedAt,spans,runningSince:value.runningSince};
  }
  if(!time(value.endedAt)||value.endedAt<end||value.runningSince!==null||typeof value.name!=='string'||!value.name.trim()||!categories.has(value.category)||typeof value.notes!=='string')fail();
  return {id:value.id,startedAt:value.startedAt,spans,runningSince:null,endedAt:value.endedAt,name:value.name,category:value.category,notes:value.notes};
}
function validateState(value){
  if(!object(value)||value.version!==4||!Array.isArray(value.entries)||!Array.isArray(value.trash)||(value.active!==null&&!object(value.active)))fail();
  const result={version:4,entries:value.entries.map(e=>entry(e,false)),trash:value.trash.map(e=>entry(e,false)),active:value.active===null?null:entry(value.active,true)};
  const ids=new Set();
  for(const e of [...result.entries,...result.trash,...(result.active?[result.active]:[])]){if(ids.has(e.id))fail('This backup has duplicate activity identifiers. Nothing was changed.');ids.add(e.id)}
  return result;
}
function create(state,now=Date.now()){
  if(!time(now))fail();
  return {format:'timefelt-backup',backupVersion:1,createdAt:new Date(now).toISOString(),state:validateState(state)};
}
function parse(text){
  if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_BYTES)fail('Choose a timefelt backup smaller than 20 MB.');
  let data;try{data=JSON.parse(text.replace(/^\uFEFF/,''))}catch{fail('This is not a readable timefelt backup. Choose the .json file from Save backup, not a CSV export.')}
  if(!object(data)||data.format!=='timefelt-backup')fail('Choose the .json file created by timefelt’s Save backup button. CSV exports cannot be restored.');
  if(data.backupVersion!==1)fail('This backup uses a different version. Update timefelt before restoring it.');
  if(typeof data.createdAt!=='string'||!Number.isFinite(Date.parse(data.createdAt)))fail();
  return {format:data.format,backupVersion:1,createdAt:data.createdAt,state:validateState(data.state)};
}
function merge(current,incoming){
  const result=validateState(current),backup=validateState(incoming);
  const ids=new Set([...result.entries,...result.trash,...(result.active?[result.active]:[])].map(e=>e.id));
  const counts={activities:0,deleted:0,skipped:0,timer:false};
  for(const [key,label] of [['entries','activities'],['trash','deleted']])for(const e of backup[key]){
    if(ids.has(e.id)){counts.skipped++;continue}result[key].push(e);ids.add(e.id);counts[label]++;
  }
  if(backup.active){
    if(ids.has(backup.active.id))counts.skipped++;
    else if(result.active)fail('There are unfinished timers in both this app and the backup. Stop the timer in this app, then choose the backup again.');
    else{result.active=backup.active;counts.timer=true}
  }
  return {state:result,counts};
}
// Commit only after a single successful storage write; a quota failure leaves the old value intact.
function commit(storage,key,next){const clean=validateState(next);storage.setItem(key,JSON.stringify(clean));return clean}
const api={MAX_BYTES,create,parse,validateState,merge,commit};
if(typeof module!=='undefined')module.exports=api;else root.TimefeltBackup=api;
})(typeof window==='undefined'?this:window);
