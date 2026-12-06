const test=require('node:test'),assert=require('node:assert/strict');
const C=require('./core-v4.js'),B=require('./backup-v1.js');
const t=C.startOfDay('2026-12-05');
function sample(){
  let s=C.start(C.empty(),t+23*3600000,'focus');s=C.pause(s,t+23.5*3600000);s=C.resume(s,t+24*3600000);s=C.stop(s,t+24.5*3600000);
  s=C.updateEntry(s,'focus',{name:'Focus 🕰️',category:'Work',notes:'Line one\nLine two, "quoted" <script>not executable</script>'});
  s=C.stop(C.start(s,t+25*3600000,'food'),t+25.5*3600000);s=C.updateEntry(s,'food',{name:'Breakfast',category:'Food',notes:'Eggs'});
  s=C.stop(C.start(s,t+26*3600000,'deleted'),t+26.25*3600000);s=C.deleteEntry(s,'deleted');
  return s;
}
const pack=s=>B.parse(JSON.stringify(B.create(s,t+27*3600000)));
test('full backup restores into a fresh app with identical notes, spans, totals and undo history',()=>{
  const original=sample(),restored=B.merge(C.empty(),pack(original).state).state;
  assert.deepEqual(restored,original);
  for(const day of ['2026-12-05','2026-12-06'])assert.equal(C.dayTotal(restored.entries,day),C.dayTotal(original.entries,day));
  assert.equal(C.restoreLast(restored).entries.length,3);
});
test('restore merges missing records without overwriting newer local edits or resurrecting local deletions',()=>{
  const backup=sample();let current=C.updateEntry(backup,'focus',{name:'Newer name',category:'Personal',notes:'Keep local'});
  current=C.deleteEntry(current,'food');current=C.stop(C.start(current,t,'local'),t+60000);
  const result=B.merge(current,backup);assert.deepEqual(result.state,current);assert.equal(result.counts.skipped,3);
});
test('restoring the same backup twice never duplicates records',()=>{
  const first=B.merge(C.empty(),sample());const second=B.merge(first.state,sample());
  assert.deepEqual(first.state,second.state);assert.deepEqual(second.counts,{activities:0,deleted:0,skipped:3,timer:false});
});
test('running and paused timers round-trip without changing their elapsed-time behavior',()=>{
  for(const pause of [false,true]){let s=C.start(sample(),t+28*3600000,'active');if(pause)s=C.pause(s,t+28.5*3600000);
    const restored=B.merge(C.empty(),pack(s).state).state;assert.deepEqual(restored.active,s.active);assert.equal(C.elapsed(restored.active,t+30*3600000),C.elapsed(s.active,t+30*3600000));}
});
test('a conflicting unfinished timer blocks restoration without modifying either state',()=>{
  const local=C.start(C.empty(),t,'local'),incoming=C.start(sample(),t,'incoming');const before=JSON.stringify([local,incoming]);
  assert.throws(()=>B.merge(local,incoming),/unfinished timers/);assert.equal(JSON.stringify([local,incoming]),before);
});
test('a backup timer already finished locally does not reappear',()=>{
  const running=C.start(C.empty(),t,'timer'),done=C.stop(running,t+1000);const restored=B.merge(done,running);
  assert.deepEqual(restored.state,done);assert.equal(restored.counts.skipped,1);
});
test('rejects CSV, damaged JSON, unknown format and unsupported versions',()=>{
  for(const value of ['Activity,Category','{broken','{}'])assert.throws(()=>B.parse(value));
  const backup=B.create(sample());backup.backupVersion=999;assert.throws(()=>B.parse(JSON.stringify(backup)),/different version/);
});
test('rejects invalid timestamps, overlapping spans, categories and duplicate identifiers',()=>{
  for(const change of [s=>s.entries[0].startedAt='yesterday',s=>s.entries[0].spans=[[t+2,t+1]],s=>s.entries[0].spans=[[t,t+10],[t+5,t+20]],s=>s.entries[0].endedAt=t,s=>s.entries[0].category='Invalid',s=>s.trash.push(s.entries[0]),s=>s.entries[0].notes=null]){
    const backup=B.create(sample());change(backup.state);assert.throws(()=>B.parse(JSON.stringify(backup)));
  }
});
test('rejects oversized files and accepts UTF-8 BOM from supported backups',()=>{
  assert.throws(()=>B.parse(' '.repeat(B.MAX_BYTES+1)),/20 MB/);assert.deepEqual(B.parse('\ufeff'+JSON.stringify(B.create(sample()))).state,sample());
});
test('a failed storage write leaves existing saved data unchanged',()=>{
  const before=JSON.stringify(sample()),storage={value:before,setItem(){throw new Error('quota')}};
  assert.throws(()=>B.commit(storage,'tempo-mobile-v2',C.empty()),/quota/);assert.equal(storage.value,before);
});
test('successful restore uses one complete write and survives reload',()=>{
  const values=new Map(),calls=[];const storage={setItem(k,v){calls.push(k);values.set(k,v)}};
  const saved=B.commit(storage,'tempo-mobile-v2',sample());assert.deepEqual(calls,['tempo-mobile-v2']);assert.deepEqual(JSON.parse(values.get('tempo-mobile-v2')),saved);
});
