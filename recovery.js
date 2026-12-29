// Une durée explicite ou une fourchette du programme, sans déduire d'unité
// pour une valeur ambiguë. La consigne du coach reste inchangée.
function parseTime(value,unit=''){
  const clock=value.match(/^(\d+)(?::|min|'|’)([0-5]?\d)s?$/)
  if(clock) return Number(clock[1])*60+Number(clock[2])
  const match=value.match(/^(\d+(?:[.,]\d+)?)(min|s|'|’)?$/)
  if(!match||!(match[2]||unit)) return null
  return Math.round(Number(match[1].replace(',','.'))*((match[2]||unit)==='s'?1:60))
}
const validSeconds=n=>Number.isSafeInteger(n)&&n>0&&n<=Number.MAX_SAFE_INTEGER/2000
export function restOptions(raw){
  const text=String(raw||'').toLowerCase().replace(/\s+/g,'').replace(/minutes?|mins/g,'min').replace(/secondes?|secs?|''/g,'s')
  const parts=text.split(/[à–—-]/)
  const unit=parts[1]?.match(/^\d+(?:[.,]\d+)?(min|s|'|’)$/)?.[1]
  const low=parseTime(parts[0],unit)
  if(!validSeconds(low)) return []
  if(parts.length===1) return [low]
  const high=parseTime(parts[1])
  if(parts.length!==2||!validSeconds(high)||high<low) return []
  return [...new Set([low,Math.round((low+high)/2),high])]
}
const mmss=seconds=>[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
function remaining(timer,now){
  // L'heure de fin permet de revenir sur la page après une suspension du navigateur.
  return Math.max(0,timer.end?timer.end-now:timer.left)
}
function restState(run,now){
  const timer=run?.recovery
  if(!validSeconds(timer?.seconds)||!Number.isFinite(timer.end)||!Number.isFinite(timer.left)) return ''
  return !remaining(timer,now)?'done':timer.end?'running':'paused'
}
export function restLabel(run,now=Date.now()){
  const state=restState(run,now)
  if(!state) return ''
  if(state==='done') return 'Repos terminé'
  const seconds=Math.ceil(remaining(run.recovery,now)/1000)
  return (state==='paused'?'En pause · ':'Repos · ')+mmss(seconds)
}

const icons={
  play:'M7 4v16l13-8Z',pause:'M8 5v14M16 5v14',stop:'M5 5h14v14H5Z',
  sound:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
  muted:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6M16 15l6-6',
}
const glyph=name=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`
const control=(key,label,icon,text='')=>`<button type="button" class="restButton" data-rest="${key}" aria-label="${label}" title="${label}"${key==='sound'?` aria-pressed="${!!audio}"`:''}>${glyph(icon)}${text}</button>`

let audio=null
const alerts=new Map()
function silence(){
  const old=audio
  audio=null
  old?.close().catch(()=>{})
}
export function resetRecovery(){
  alerts.clear()
  silence()
}
function ring(){
  if(!audio||audio.state!=='running'||document.hidden) return
  const at=audio.currentTime
  for(const [offset,hz] of [[0,660],[.23,880]]){
    const note=audio.createOscillator(),gain=audio.createGain()
    const start=at+offset
    note.frequency.value=hz
    gain.gain.setValueAtTime(0,start)
    gain.gain.linearRampToValueAtTime(.12,start+.015)
    gain.gain.exponentialRampToValueAtTime(.0001,start+.2)
    note.connect(gain).connect(audio.destination)
    note.start(start)
    note.stop(start+.21)
  }
}
function soundControl(){
  return control('sound',audio?'Couper le signal sonore':'Activer le signal sonore',audio?'sound':'muted')
}
function renderPanel(el,run,state){
  const active=state==='running'||state==='paused'
  let content
  if(active){
    const paused=state==='paused'
    content=`<div class="restTime" role="timer">
      <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><circle class="restArc" pathLength="100" cx="20" cy="20" r="17"/></svg>
      <time></time></div>
      ${paused?control('resume','Reprendre le repos','play','Reprendre'):control('pause','Mettre le repos en pause','pause','Pause')}
      ${control('stop','Arrêter le repos','stop')}`
  }else{
    const options=restOptions(run.rest)
    content=options.length?options.map(s=>control(s,'Lancer le repos de '+mmss(s),'play',mmss(s))).join(''):
      `<label class="customRest">Durée (s)<input type="number" inputmode="numeric" min="1" step="1" required aria-label="Durée du repos en secondes"></label>${control('custom','Lancer le repos','play','Lancer')}`
  }
  el.dataset.state=state
  el.innerHTML=content+soundControl()
  const status=document.querySelector('#restStatus')
  status.textContent=state==='done'?'Repos terminé':state==='paused'?'Repos en pause':''
}
function draw(run,now){
  const el=document.querySelector('#restPanel')
  if(!run||!el) return
  const state=restState(run,now)
  if(el.dataset.state!==state) renderPanel(el,run,state)
  if(state==='paused'||state==='running'){
    const left=remaining(run.recovery,now)
    const time=mmss(Math.ceil(left/1000))
    const display=el.querySelector('time')
    if(display.textContent!==time){
      display.textContent=time
      const pct=Math.min(100,left/(run.recovery.seconds*10))
      el.querySelector('.restArc').setAttribute('stroke-dasharray',pct+' 100')
    }
  }
}
export function refreshRecovery(runs,run){
  const now=Date.now()
  // Réarmer aussi les repos encore en cours à la réouverture d'un brouillon.
  for(const item of runs) {
    const end=item.recovery?.end
    if(end>now&&alerts.get(item.id)!==end) alerts.set(item.id,end)
  }
  for(const [id,end] of alerts){
    const timer=runs.find(item=>item.id===id)?.recovery
    if(timer?.end!==end) alerts.delete(id)
    else if(now>=end&&!document.hidden){
      alerts.delete(id)
      if(now-end<5000) ring()
    }
  }
  if(run) draw(run,now)
}
export function restAction(button,run,save,notice){
  if(!run) return
  const action=button.dataset.rest
  const now=Date.now()
  const state=restState(run,now)
  if(action==='sound'){
    if(audio) silence()
    else {
      try {
        const context=new AudioContext()
        audio=context
        context.resume().then(()=>{
          if(context===audio&&context.state==='running') ring()
        }).catch(()=>{
          if(context===audio){
            silence()
            const toggle=document.querySelector('#restPanel [data-rest="sound"]')
            if(toggle) toggle.outerHTML=soundControl()
            notice('Signal sonore indisponible.')
          }
        })
      }catch{notice('Signal sonore indisponible sur ce navigateur.')}
    }
    button.outerHTML=soundControl()
    return
  }
  if(action==='stop') delete run.recovery
  else if(action==='pause'&&state==='running'){
    run.recovery.left=remaining(run.recovery,now)
    run.recovery.end=0
  }else if(action==='resume'&&state==='paused'){
    run.recovery.end=now+run.recovery.left
  }else{
    const field=button.parentElement.querySelector('input')
    if(action==='custom'&&!field?.reportValidity()) return
    const seconds=Number(action==='custom'?field.value:action)
    if(!validSeconds(seconds)) return
    run.recovery={seconds,left:seconds*1000,end:now+seconds*1000}
  }
  if(run.recovery?.end){
    if(audio?.state==='suspended') audio.resume().catch(()=>{})
    alerts.set(run.id,run.recovery.end)
  }else alerts.delete(run.id)
  draw(run,now)
  save(run)
}
