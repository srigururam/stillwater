export function setupProgress({$,m,records,openPractice,escape,index,icon,guided,getIndex}){
// A completed session has a unique ID. Routine slots are merged by last edit.
const storageKey='stillwater.progress.v1'
let historyData={sessions:{},slots:{}},token='',busy=false,lastSync=''
try{historyData=JSON.parse(localStorage.getItem(storageKey))||historyData}catch{}
const slots=['Morning','Afternoon','Evening']
const moods=['Very low','Low','Okay','Good','Great']
function moodMenu(id,title){
 return '<p><select id="'+id+'" aria-label="'+title+'"><option value="">'+title+' (optional)</option>'+moods.map((v,i)=>'<option value="'+(i+1)+'">'+(i+1)+' · '+v+'</option>').join('')+'</select></p>'
}
function persist(){
 try{localStorage.setItem(storageKey,JSON.stringify(historyData))}
 catch{alert('Device storage unavailable. Changes are in memory only.')}
}
function changed(){
 persist()
 if(token)sync()
}
function complete(seconds,beforeMood){
 const id=crypto.randomUUID()
 historyData.sessions[id]={practice:records[getIndex()].id,at:Date.now(),seconds,before:beforeMood,after:'',edited:Date.now()}
 changed()
 $('afterMood').onchange=e=>{
  Object.assign(historyData.sessions[id],{after:e.target.value,edited:Date.now()})
  changed()
 }
}
function dashboard(){
 const sessions=Object.values(historyData.sessions).sort((a,b)=>b.at-a.at)
 const days=Array.from({length:7},(_,i)=>{
  const date=new Date()
  date.setDate(date.getDate()-6+i)
  const entries=sessions.filter(s=>new Date(s.at).toDateString()===date.toDateString())
  return {label:date.toLocaleDateString('en',{weekday:'short'}),entries,minutes:entries.reduce((n,s)=>n+s.seconds,0)/60}
 })
 const peak=Math.max(1,...days.map(d=>d.minutes))
 const rated=sessions.filter(s=>s.before&&s.after)
 const change=rated.length?rated.reduce((n,s)=>n+Number(s.after)-Number(s.before),0)/rated.length:0
 m.innerHTML='<div class=row><h2>My progress</h2><button class=plain aria-label="Close" onclick="m.close()">'+icon('close')+'</button></div>'+
 '<b>Practice minutes · last 7 days</b><div class=chart>'+days.map(d=>'<div>'+Number(d.minutes.toFixed(1))+'<div style="background:#5da398;border-radius:6px;height:'+Math.max(2,d.minutes/peak*80)+'px"></div>'+d.label+'</div>').join('')+'</div>'+
 '<p>'+sessions.length+' completed sessions · '+Math.round(sessions.reduce((n,s)=>n+s.seconds,0)/60)+' minutes overall</p>'+
 (rated.length?'<p>Average mood change on a 1–5 scale &nbsp; <b>'+(change>0?'+':'')+change.toFixed(1)+'</b> across '+rated.length+' paired check-ins.</p>':'<small>Rate your mood before and after a guided session to track changes.</small>')+
 '<h3>Daily routine</h3><small>Choose a practice for each time of day. A check marks a practice completed today.</small>'+
 slots.map((label,i)=>{
  const id=historyData.slots[i]?.practice??['slow-paced-breathing','box-breathing','bedtime-breathing'][i]
  const done=days[6].entries.some(s=>s.practice===id)
  return '<div class=slot><span>'+label+(done?' ✓':'')+'</span><select aria-label="'+label+'" id="slot'+i+'">'+records.map((r,j)=>guided(j)?'<option value="'+escape(r.id)+'" '+(r.id===id?'selected':'')+'>'+escape(r.name)+'</option>':'').join('')+'</select><button aria-label="Start '+label+'" id="go'+i+'">'+icon('play')+'</button></div>'
 }).join('')+
 '<details><summary>Recent sessions</summary>'+ (sessions.slice(0,15).map(s=>'<p>'+new Date(s.at).toLocaleDateString()+' · '+escape(records[index(s.practice)]?.name||'Practice')+' · '+Number((s.seconds/60).toFixed(1))+' min<br>Mood &nbsp; '+(moods[s.before-1]||'–')+' → '+(moods[s.after-1]||'–')+'</p>').join('')||'<p>No completed sessions yet.</p>')+'</details>'+
 '<div class=controls><button id=connect>GitHub sync</button><button id=refresh>Sync now</button></div><small id=status role=status></small>'
 slots.forEach((_,i)=>{
  const menu=$('slot'+i)
  menu.onchange=()=>{historyData.slots[i]={practice:menu.value,edited:Date.now()};changed();dashboard()}
  $('go'+i).onclick=()=>openPractice(index(menu.value))
 })
 $('connect').onclick=connect
 $('refresh').hidden=!token
 $('refresh').onclick=()=>sync(true)
 showStatus()
 if(!m.open)m.showModal()
 m.scrollTop=0
}
function showStatus(){
 if($('status'))$('status').textContent=busy?'Syncing…':lastSync||'Saved on this browser. Connect GitHub to sync across devices.'
}
function connect(){
 m.innerHTML='<h2>Private GitHub sync</h2><p>Connect the same private <b>stillwater-progress</b> repository on each device. Completed sessions, mood ratings and routine choices are stored in progress.json and its Git history. Bookmarks stay local.</p>'+
 '<p>Use a <a target="_blank" rel="noopener noreferrer" href="https://github.com/settings/personal-access-tokens/new?name=Stillwater&contents=write">fine-grained token</a> for only your stillwater-progress repository with Contents read and write. Never use a broad token. This page keeps it in memory until you disconnect or reload.</p>'+
 '<p>Use only on a trusted personal device. Anyone with access to your browser profile may see local history.</p>'+
 (token?'<button id=disconnect>Disconnect</button>':'<p><input type=password id=key autocomplete=off placeholder="Fine-grained token" aria-label="Fine-grained token"></p><button id=link class=primary>Connect and sync</button>')+
 '<small id=status role=status></small><button id=back>Back to progress</button>'
 $('back').onclick=dashboard
 if(token)$('disconnect').onclick=()=>{token="";lastSync="Disconnected. Local history retained.";dashboard()}
 else $('link').onclick=()=>{
  const key=$('key').value.trim()
  $('key').value=''
  if(!key.startsWith('github_pat_')){$('status').textContent='Use a fine-grained GitHub token.';return}
  token=key;sync(true)
 }
 m.scrollTop=0
}
let pending=false
async function sync(redraw=false){
 if(busy){pending=true;return}
 if(!token)return
 busy=true;showStatus()
 const auth=token
 async function api(path,body){
  if(auth!==token)throw Error('Disconnected')
  return fetch('https://api.github.com/'+path,{method:body?'PUT':'GET',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',headers:{Authorization:'Bearer '+auth,Accept:'application/vnd.github+json'},body:body&&JSON.stringify(body)})
 }
 try{
  const user=await api('user')
  if(!user.ok)throw Error('Check token validity.')
  const repo='repos/'+(await user.json()).login+'/stillwater-progress'
  const meta=await api(repo)
  if(!meta.ok||(await meta.json()).private!==true)throw Error('Sync requires your own private stillwater-progress repository.')
  const path=repo+'/contents/progress.json'
  for(let attempt=0;attempt<3;attempt++){
   const res=await api(path)
   if(!res.ok&&res.status!==404)throw Error('Cannot read progress. Check repository access.')
   const file=res.ok?await res.json():null
   const remote=file?JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0)))):{sessions:{},slots:{}}
   if(auth!==token)return
   for(const group of ['sessions','slots']){
    if(!remote[group]||typeof remote[group]!=='object')throw Error('Unexpected progress file format.')
    for(const [id,v] of Object.entries(remote[group])){
     if(!/^[0-9a-f-]+$/.test(id)||!Number.isFinite(v.edited))throw Error('Invalid progress record.')
     if(!historyData[group][id]||v.edited>historyData[group][id].edited)historyData[group][id]=v
    }
   }
   persist()
   if(JSON.stringify(remote)===JSON.stringify(historyData))break
   const content=btoa(JSON.stringify(historyData))
   const put=await api(path,{message:'Sync Stillwater progress',content,sha:file?.sha})
   if(put.ok)break
   if(![409,422].includes(put.status)||attempt===2)throw Error('Write failed. Check Contents write permission and retry.')
  }
  if(auth!==token)return
  lastSync='Synced at '+new Date().toLocaleTimeString()+'. Sync again to fetch recent changes.'
  if(redraw&&m.open&&$('status'))dashboard()
 }catch(e){
  if(auth===token){token='';lastSync='Sync stopped. '+e.message+' Local history retained.';if($('disconnect'))connect()}
 }finally{
  busy=false;showStatus()
  if(pending){pending=false;sync()}
 }
}
$('progress').onclick=dashboard


return {complete,moodMenu}
}
