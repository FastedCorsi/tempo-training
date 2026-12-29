import {configuration,unlock,save,revision,seal,restore,compare,unpack} from './vault.js?v=2'
import {download,buildExcel,reportWorkbook} from './excel.js?v=4'
import {mountStats} from './stats.js?v=4'
import {refreshRecovery,resetRecovery,restAction,restLabel} from './recovery.js?v=5'
import {GoogleSession} from './cloud.js?v=6'
import {savedDiet,importDiet,sheetTable} from './diet.js?v=2'
import {calendar,phases,prepareMove,target} from './programme.js?v=6'

const $=(selector,root=document)=>root.querySelector(selector)
const $$=(selector,root=document)=>Array.from(root.querySelectorAll(selector))
const app=$('#app'),modal=$('#modal'),gate=$('#gate')
const paths={
  diet:'M4 3v6a3 3 0 0 0 6 0V3M7 3v18M19 3c-3 2-4 5-4 10h4m0-10v18',
  lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2Zm1 0V7a5 5 0 0 1 10 0v3m-5 5v2',
  arrow:'M3 12h17m-7-7 7 7-7 7',back:'M21 12H4m7-7-7 7 7 7',
  shield:'M12 2 3.5 5v6q0 7 8.5 11 8.5-4 8.5-11V5L12 2ZM8 12l3 3 5-6',
  file:'M14 2H5v20h14V7l-5-5v6h5M9 14l3-3 3 3m-3-3v7',
  home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  plan:'M2 10v4m3-8v12m3-14v16M8 12h8m0-8v16m3-14v12m3-8v4',
  logs:'M2 13h5l3-9 4 16 3-10 2 3h3',
  stats:'M3 3v18h18M6 15l5-6 4 3 6-8M16 4h5v5',
  send:'M21 3 3 10l7 3 3 8 8-18ZM10 13 21 3',
  library:'M3 4v16M7 4v16m4-16v16m4-16 5 16',
  profile:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 7 0 0 1 16 0',
  settings:'M3 6h7m4 0h7m-18 6h12m4 0h2M3 18h2m4 0h12M14 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0m5 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0M9 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  transfer:'M3 7h17l-4-4m4 14H3l4 4',close:'M6 6l12 12M6 18 18 6',next:'M9 5l7 7-7 7',
  date:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2zM3 10h18M8 3v4m8-4v4',
  check:'M4 12l5 5L20 6',plus:'M4 12h16M12 4v16',edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
  down:'M12 3v12l5-5m-5 5-5-5M4 15v5h16v-5',
  search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 6 5 5',
  timer:'M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM9 2h6m-3 4V2m0 12 3-4',
  help:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4 3l-1 1v1m0 3v.2',
  trash:'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7',
  target:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0Zm-5 0v.1'
}
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`
$$('[data-icon]').forEach(n=>n.innerHTML=icon(n.dataset.icon))
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const pretty=value=>esc(value||'—').replaceAll('\n','<br>')
const number=n=>String(n).padStart(2,'0')
const today=()=>new Date().toLocaleDateString('sv-SE')
const date=(v,options={weekday:'long',day:'numeric',month:'long'})=>v?new Date(v+'T12:00:00').toLocaleDateString('fr-FR',options):'Sans date'
const compact=v=>date(v,{day:'numeric',month:'short',year:'numeric'})
const clean=s=>String(s||'').trim().normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase()
const join=(...items)=>items.filter(Boolean).map(esc).join(' · ')
const btn=(a,label,symbol='',cl='secondary',id='')=>`<button type="button" class="${cl}" data-a="${a}" data-id="${esc(id)}">${symbol?icon(symbol):''}${esc(label)}</button>`
const tool=(a,label,symbol,id='')=>`<button type="button" class="icon" title="${esc(label)}" aria-label="${esc(label)}" data-a="${a}" data-id="${esc(id)}">${icon(symbol)}</button>`
const nav=(page,label,short='')=>`<button type="button" class="navlink" aria-label="${label}" data-a="page" data-id="${page}" ${view===page||['session','training'].includes(view)&&page==='plan'?'aria-current="page"':''}>${icon(page)}${short?`<span class="longNav">${label}</span><span class="shortNav">${short}</span>`:label}</button>`
let session,source,db,view='home',current='',returnPage='home',toastTimer,expire=0,epoch=0
let onSubmit=null
let googleSession=null,googleFrame=null,googleMessage='',expiryTimer
let sentLogs=new Map()
function notice(msg) {
  const box=$('#toast')
  if(modal.open) modal.append(box)
  box.textContent=msg
  box.hidden=false
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>box.hidden=true,4500)
}
function model(changes) {
  const records={...source.base}
  for(const [id,entry] of Object.entries(changes)) records[id]=entry.value
  const byKind=kind=>Object.entries(records).filter(([,v])=>v?.kind===kind).map(([id,v])=>({...v,id}))
  const training=byKind('training')
  const logs=byKind('log').concat(training.flatMap(run=>run.previous?[run.previous]:[]))
  const asOf=today()
  return {profile:records.profile.fields,refs:records.refs.lists,library:byKind('exercise'),logs,training,
    asOf,...calendar(source.base,changes,byKind('plan'),asOf)}
}
function refreshCalendar(){
  if(!db||db.asOf===today()) return
  const {plans,activeWeek,asOf}=model(session.changes)
  Object.assign(db,{plans,activeWeek,asOf})
}
const sortDate=(a,b)=>(a.date||'9999').localeCompare(b.date||'9999')
const schedule=()=>db.plans.filter(p=>p.title).sort(sortDate)
const orderedLogs=()=>[...db.logs].sort((a,b)=>b.fields[0].localeCompare(a.fields[0]))
const linked=id=>orderedLogs().find(l=>l.planId===id)
const running=id=>db.training.find(t=>t.planId===id)
const state=p=>running(p.id)?'En cours':linked(p.id)?.fields[1]||'Planifiée'
const label=p=>`<span class="state ${state(p)==='Réalisée'?'done':''}">${esc(state(p))}</span>`
function closeModal(){
  googleFrame=null
  document.body.append($('#toast'))
  modal.close()
  modal.replaceChildren()
  modal.className=''
  onSubmit=null
}
function lock(){
  epoch++
  clearDiet()
  disconnectGoogle()
  activeSave=null
  clearInterval(clockTimer)
  resetRecovery()
  closeModal()
  session=source=db=null
  current=''
  view=returnPage='home'
  app.replaceChildren()
  app.hidden=true
  gate.hidden=false
  $('#toast').hidden=true
  $('#toast').textContent=''
  showLogin()
  window.scrollTo(0,0)
}
const idleDeadline=()=>session.remember?Infinity:Date.now()+30*60*1000
function activity(){
  if(!session) return
  if(Date.now()>expire) return lock()
  expire=idleDeadline()
}
for(const name of ['pointerdown','keydown','scroll']) document.addEventListener(name,activity,{capture:true,passive:true})
setInterval(()=>{
  if(session&&Date.now()>expire) lock()
  else if(session&&!document.hidden&&!modal.open&&['home','plan'].includes(view)&&db.asOf!==today()) render()
},5000)
window.addEventListener('pagehide',event=>{
  if(event.persisted&&session?.remember) return
  if(session||pendingAccount) lock()
})
window.addEventListener('pageshow',event=>{
  if(!event.persisted||!session) return
  try{
    if(session.snapshot!==localStorage.getItem(session.store)||!savedHint()) return lock()
    showElapsed()
  }catch{lock()}
})
document.addEventListener('visibilitychange',()=>{
  if(session&&Date.now()>expire) lock()
  else if(session&&!document.hidden) showElapsed()
})
window.addEventListener('storage',e=>{
  if(session&&(e.key===session.store||e.key===hintKey||!e.key)){
    lock()
    notice('Carnet ou compte modifié dans un autre onglet. Rouvre-le pour continuer.')
  }
})

let envelope,pendingAccount,loginFrame,loginTimer
const outputError=message=>$('#error').textContent=message
const connection=$('#connection')
const remember=$('#remember'),forget=$('#forget')
const hintKey='tempo.google.hint.'+location.pathname.replace(/index\.html$/,'')
const validEmail=value=>typeof value==='string'&&value.length<=254&&/^[^\s@]+@[^\s@]+$/.test(value)
function savedHint(){
  try{
    const hint=localStorage.getItem(hintKey)
    return validEmail(hint)?hint:''
  }catch{return ''}
}
function forgetAccount(){
  try{localStorage.removeItem(hintKey)}catch{return false}
  return true
}
forget.onclick=()=>{
  if(!forgetAccount()) return outputError('Impossible d’effacer cette adresse. Vérifie le stockage du navigateur.')
  remember.checked=false
  showLogin()
}
function loginOptions(){
  const hint=savedHint()
  $('#loginIntro').textContent=hint?'Compte mémorisé · '+hint.slice(0,1)+'•••@'+hint.split('@')[1]:
    'Choisis ton compte Google pour retrouver ton programme et tes séances.'
  $('#rememberLabel').hidden=!!hint
  forget.hidden=!hint
  if(hint) remember.checked=true
  return hint
}
function bindAccount(account){
  clearTimeout(expiryTimer)
  account.file=source.google.file
  googleSession=account
  googleMessage=''
  expiryTimer=setTimeout(()=>{
    if(googleSession!==account) return
    disconnectGoogle()
    googleMessage='Accès Google expiré. Tes saisies restent sur cet appareil.'
    if($('#googleInfo')||googleFrame) googlePanel()
    refreshStatus()
  },Math.max(0,account.deadline-Date.now()))
}
function cancelLogin(){
  clearTimeout(loginTimer)
  pendingAccount?.close()
  pendingAccount=null
  loginFrame=null
  connection.replaceChildren()
}
async function showLogin(message=''){
  const at=epoch
  cancelLogin()
  const hint=loginOptions()
  outputError(message)
  connection.textContent='Préparation de la connexion…'
  try {
    envelope=await configuration()
    if(at!==epoch||session) return
    const frame=document.createElement('iframe')
    frame.title='Connexion Google'
    frame.className='googleFrame'
    frame.onload=()=>{
      if(frame===loginFrame) frame.contentWindow.postMessage({client:envelope.client,hint},location.origin)
    }
    frame.src='google.html?v=6'
    loginFrame=frame
    connection.replaceChildren(frame)
  } catch {
    if(at!==epoch) return
    outputError('Connexion indisponible. Vérifie ton réseau puis réessaie.')
    connection.innerHTML=btn('retry','Réessayer','arrow','secondary')
  }
}
function selectAccess(account){
  const {client,picker,accessFile}=envelope
  dialog('Autoriser Tempo',`<p>Pour la première connexion, sélectionne « Tempo · Accès privé » dans Google Drive. Si ce fichier n’apparaît pas, vérifie le compte choisi.</p>
    <iframe title="Fichier privé Tempo" class="googleFrame chooseFile" src="google.html?v=6"></iframe>`,null,true)
  const frame=$('iframe',modal)
  loginFrame=frame
  frame.onload=()=>{
    if(frame===loginFrame&&account===pendingAccount)
      frame.contentWindow.postMessage({client,picker,file:accessFile,access:true,token:account.token},location.origin)
  }
}
async function openAccount(account,allowPicker){
  const at=++epoch
  const current=()=>at===epoch&&pendingAccount===account
  connection.textContent='Vérification de ton accès…'
  try {
    const result=await unlock(envelope,account,current)
    if(!current()||!account.active) throw Error()
    source=result.source
    Object.assign(source.google,{client:envelope.client,picker:envelope.picker})
    db=model(result.changes)
    session=result
    session.remember=account.remember
    if(account.remember&&validEmail(account.email)){
      try{localStorage.setItem(hintKey,account.email)}catch{forgetAccount()}
    }else forgetAccount()
    bindAccount(account)
    pendingAccount=null
    cancelLogin()
    expire=idleDeadline()
    gate.hidden=true
    app.hidden=false
    go('home')
    if(account.remember&&!savedHint()) notice('Adresse indisponible. Ton carnet reste ouvert dans cet onglet.')
    if(result.migrated) notice('Tes anciennes saisies ont été récupérées sur cet appareil.')
  }catch(err){
    if(!current()) return
    if(allowPicker&&err.status===404&&account.active) return selectAccess(account)
    session=source=db=null
    showLogin(err.message==='denied'?'Ce compte Google n’est pas autorisé à ouvrir ce carnet.':err.message==='stale'?'Le carnet a changé. Réessaie.':
      'Ouverture impossible. Vérifie ton compte Google, ta connexion et le stockage du navigateur. Les saisies existantes sont conservées.')
  }
}
// Le sélecteur communique aussi avec sa fenêtre parente pendant le chargement.
// Seule une réponse finale de Tempo peut fermer la fenêtre.
function googleReply(event,frame,choosingFile) {
  if(!frame||event.source!==frame.contentWindow||event.origin!==location.origin) return false
  const message=event.data
  if(!message||typeof message!=='object') return false
  if(typeof message.error==='string'&&message.error) return true
  return choosingFile?typeof message.selected==='string':typeof message.token==='string'
}
window.addEventListener('message',event=>{
  if(session||!googleReply(event,loginFrame,!!pendingAccount)) return
  const message=event.data
  loginFrame=null
  if(modal.open) closeModal()
  if(message?.error) {
    cancelLogin()
    outputError(String(message.error))
    connection.innerHTML=btn('retry','Réessayer','arrow','secondary')
    return
  }
  if(pendingAccount){
    if(message?.selected===envelope.accessFile) return openAccount(pendingAccount,false)
    return showLogin('Fichier privé non autorisé.')
  }
  if(typeof message?.token!=='string'||!message.token||!Number.isFinite(message.lifetime)||message.lifetime<=30)
    return showLogin('Autorisation Google non confirmée.')
  pendingAccount=new GoogleSession({},message.token,Math.min(3600,message.lifetime))
  pendingAccount.remember=remember.checked
  loginTimer=setTimeout(()=>{
    if(!pendingAccount) return
    epoch++
    closeModal()
    showLogin('Connexion expirée. Réessaie.')
  },120000)
  openAccount(pendingAccount,true)
})
showLogin()
function go(next,id='',stay=false) {
  if(next==='session'&&view!=='session') returnPage=view
  view=next
  current=id
  render()
  if(!stay) window.scrollTo(0,0)
}
function render(){
  refreshCalendar()
  clearInterval(clockTimer)
  const pages={home,plan,logs,stats,diet,profile,library,session:detail,settings,training:trainingView}
  app.innerHTML=`<header><div class="head inner">
    <button class="brand" data-a="page" data-id="home" aria-label="Tempo, accueil"><img src="assets/tempo.svg" alt="">TEMPO</button>
    <nav>${nav('home','Accueil')}${nav('plan','Programme','Plan')}${nav('logs','Suivi')}${nav('stats','Stats')}${nav('diet','Diète')}${nav('library','Exercices','Exos')}${nav('profile','Profil')}</nav>
    <div class="headtools">${btn('export','Excel','down','secondary small')}${tool('exchange','Échanges','transfer')}${tool('page','Paramètres','settings','settings')}${tool('lock','Verrouiller le carnet','lock')}</div>
    </div></header>
    <main class="inner content">${view==='training'?'':resumeBar()}${pages[view]()}</main>
    <footer class="inner"><span>${icon('shield')}${session.role==='coach'?'Coach':'Athlète'} · Données chiffrées sur cet appareil</span>
      <div>${btn('exchange','Échanges','transfer','plain')}${btn('help','Mode d’emploi','help','plain')}</div>
    </footer>`
  showElapsed()
  if(view==='training'||db.training.some(run=>run.recovery?.end>Date.now())) clockTimer=setInterval(showElapsed,500)
  if(view==='stats') mountStats($('#stats'),db.logs,today(),esc)
}
const heading=(title,actions='',kicker='')=>`<div class="heading"><div>${kicker?`<div class="eyebrow">${esc(kicker)}</div>`:''}<h1>${esc(title)}</h1></div><div class="actions">${actions}</div></div>`
const empty=(title,text,action='')=>`<div class="empty panel">${icon('plan')}<h3>${title}</h3><p>${text}</p>${action}</div>`
function sessionCard(p) {
  return `<button type="button" class="sessionCard panel" data-a="open" data-id="${esc(p.id)}">
    <div class="row"><span class="eyebrow">${esc(date(p.date))}</span>${label(p)}</div>
    <div class="row"><strong class="display">${esc(p.title)}</strong><span class="diagonal">${icon('arrow')}</span></div>
    <div class="sub">${icon('plan')}${join(p.moves.length+' exercices',p.repeat?'Rappel du lundi':p.block)}</div>
    </button>`
}
function home(){
  const planned=schedule()
  const complete=orderedLogs().filter(l=>l.fields[1]==='Réalisée')
  const remaining=planned.filter(p=>!['Réalisée','Annulée'].includes(state(p)))
  const next=remaining.find(p=>!running(p.id)&&p.date>=today())||remaining.find(p=>!running(p.id))||planned[0]
  const week=db.activeWeek||next?.week
  const list=planned.filter(p=>p.week===week)
  const done=list.filter(p=>state(p)==='Réalisée').length
  const rate=list.length?Math.round(100*done/list.length):0
  const user=db.profile.B4.trim().split(/\s+/)[0]
  const title=session.role==='coach'?`Suivi de ${user||'l’athlète'}`:`Bonjour${user?', '+user:''}`
  return `${heading(title,btn('log','Saisir une séance','plus','secondary'),session.role==='coach'?'Espace coach':'Espace athlète')}
    <div class="heroGrid">
    ${next?`<section class="hero panel">
      <div class="eyebrow"><span class="dot"></span>${remaining.some(p=>!running(p.id))?'Prochaine séance':'Séance du programme'}</div>
      <h2 class="display">${esc(next.title)}</h2>
      <div class="meta"><span>${icon('date')}${esc(date(next.date))}</span><span>${icon('plan')}${next.moves.length} exercices</span></div>
      <button class="primary" data-a="open" data-id="${next.id}">Voir la séance ${icon('arrow')}</button>
      </section>`:empty('Programme vide','Ajoute ta première séance.',btn('editplan','Ajouter','plus'))}
      <section class="panel progress">
      <div class="row"><h2>Progression</h2>${btn('page','Stats','stats','link','stats')}</div>
      <div class="meter"><div class="ring"><svg viewBox="0 0 110 110" aria-hidden="true"><circle cx="55" cy="55" r="48"/><circle cx="55" cy="55" r="48" pathLength="100" stroke-dasharray="${Math.min(rate,100)} 100"/></svg><strong>${rate}<small>%</small></strong></div>
        <div><b>${done} <span>/ ${list.length}</span></b><p>Séances de la semaine</p></div></div>
      <div class="line"><span>Dernière séance</span><b>${complete.length?compact(complete[0].fields[0]):'Aucune'}</b></div>
      <div class="line"><span>Objectif</span><b>${pretty(db.profile.D4)}</b></div>
      </section>
    </div>
    <div class="sectionheading"><h2>${week?'Semaine '+esc(week):'Mes séances'}</h2>${btn('page','Tout le programme','arrow','link','plan')}</div>
    <div class="cards">${list.map(sessionCard).join('')}</div>
    <aside class="hint">${icon('transfer')}<p>Sauvegarde locale chiffrée. <button data-a="google">${googleLabel()}</button> ou <button data-a="exchange">Échanges</button> pour retrouver tes données sur un autre appareil.</p></aside>`
}
function plan(){
  const weeks=Map.groupBy?Map.groupBy(schedule(),p=>p.week):schedule().reduce((m,p)=>m.set(p.week,[...(m.get(p.week)||[]),p]),new Map())
  const drafts=db.plans.filter(p=>!p.title)
  const cards=([week,list])=>`<div class="sectionheading"><h2>Semaine ${esc(week||'—')}</h2><span class="sub">${week===db.activeWeek?'En cours · ':''}${list.length} séance${list.length===1?'':'s'}</span></div><div class="cards">${list.map(sessionCard).join('')}</div>`
  const previous=[],upcoming=[]
  for(const entry of weeks) (+entry[0]<+db.activeWeek?previous:upcoming).push(entry)
  return heading('Programme',btn('editplan','Ajouter une séance','plus','primary'),'Planification')+
    (db.activeWeek?`<p class="rotationNote">Le dimanche reprend la séance du lundi. Chaque semaine, Tempo décale l’ordre des trois séances du coach et programme les trois semaines suivantes.</p>`:'')+
    upcoming.map(cards).join('')+
    (previous.length?`<details class="pastWeeks"><summary>Semaines précédentes (${previous.length})</summary>${previous.reverse().map(cards).join('')}</details>`:'')+
    (drafts.length?`<h2 class="sectionheading">Brouillons</h2>`+drafts.map(p=>`<article class="row panel padded"><div><h3>Semaine ${esc(p.week)}</h3><p>Cette ligne incomplète ne compte pas comme séance planifiée.</p></div>${btn('editplan','Compléter','edit','secondary',p.id)}</article>`).join(''):'')
}
const spaced=t=>esc(t).replace(/(\d)à(?=\d)/g,'$1 à ').replace(/(\d)(kg|min|s)\b/g,'$1 $2')
const phaseText=split=>split.map(p=>`${p.sets} × ${p.reps.replace(' à ','–')} rép. à ${p.kg} kg`).join(' puis ')
const repIssue=m=>/kg/i.test(m.reps)
function warning(m,split){
  if(repIssue(m)) return `<small class="flag">Répétitions à confirmer. Le fichier indique « ${spaced(m.reps)} ».</small>`
  return !split&&/kg\s*\/?\s*\d/i.test(m.load)?'<small class="flag">Charge à confirmer avec le coach</small>':''
}
function detail(){
  const p=db.plans.find(p=>p.id===current)
  if(!p) return plan()
  const log=linked(p.id)
  const rows=p.moves.map((m,i)=>{
    const split=phases(m)
    const cells=split?[m.sets,split.map(p=>p.reps).join(' / '),split.map(p=>p.kg+' kg').join(' / '),'Top set / Back-off']:
      [m.sets,repIssue(m)?'À confirmer':m.reps,m.load,m.tempo]
    return `<tr><td>${number(i+1)}</td><th scope="row">${esc(m.name)}${warning(m,split)}${split?`<small class="phaseText">${phaseText(split)}</small>`:''}</th>
      ${cells.map((v,j)=>`<td data-label="${esc(source.planLabels[6+j])}">${spaced(v)||'—'}</td>`).join('')}</tr>`
  })
  return `${btn('page',returnPage==='home'?'Accueil':'Programme','back','plain back',returnPage)}
    ${heading(p.title,tool('editplan','Modifier la séance','edit',p.id)+btn('log',log?'Modifier le suivi':'Saisir le suivi','logs','secondary',p.id),'Semaine '+p.week+'  /  '+date(p.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}
    ${state(p)==='Réalisée'||running(p.id)?'':`<section class="panel kickoff"><div><h3>Suivi en direct</h3><p>Note tes séries au fil de la séance. La durée sera calculée automatiquement.</p></div>${btn('start','Démarrer la séance','timer','primary',p.id)}</section>`}
    <section class="panel padded recap"><div class="meta">${label(p)}<span>${icon('plan')}${esc(p.block)} · ${p.moves.length} exercices</span><span>${icon('timer')}Repos ${spaced(p.rest)||'—'}</span><span>RPE ${esc(p.rpe||'—')} · RIR ${esc(p.rir||'—')}</span></div>
    ${p.rotation?`<p>${p.repeat?'Rappel du lundi · Bilan séparé':'Rotation automatique de Tempo'}</p>`:''}
    ${p.note?`<p>${esc(p.note.replace(/\s+/g,' '))}</p>`:''}</section>
    <section class="panel table"><table><thead><tr><th>N°</th><th>Exercice</th><th>Séries</th><th>Répétitions</th><th>Charge</th><th>Tempo</th></tr></thead><tbody>${rows.join('')}</tbody></table></section>
    <details class="panel padded"><summary>Charge, RPE et RIR</summary>${source.tips.slice(0,3).map(t=>`<p>${esc(t)}</p>`).join('')}</details>`
}
function stats(){
  return heading('Stats',btn('page','Suivi','logs','secondary small','logs'),'Ma progression')+'<div id="stats"></div>'
}
function logs(){
  const entries=orderedLogs()
  const level=entries.filter(l=>l.fields[1]==='Réalisée')
  const send=entries.length?btn('pickreports','Envoyer','send','primary'):''
  return heading('Suivi',send+btn('log','Saisir une séance','plus',send?'secondary':'primary'),'Journal d’entraînement')+
    `<aside class="panel gSummary"><div><h3>Google Sheets</h3><p id="gStatus">${esc(googleStatus())}</p></div>${btn('google',googleLabel(),'transfer','secondary small')}</aside>`+
    (!entries.length?empty('Aucune séance terminée','Ouvre une séance du programme pour démarrer le suivi ou saisis ta séance manuellement.',btn('page','Voir le programme','plan','secondary','plan')):
    `<div class="meta totals"><span>${icon('check')}${level.length} réalisée(s)</span><span>${icon('timer')}${level.some(l=>l.fields[3]!=='')?level.reduce((total,l)=>total+Number(l.fields[3]),0)+' min':'Durée non renseignée'}</span></div>`+
    entries.map(({id,fields:f})=>`<article class="panel padded log"><div class="row"><div><span class="eyebrow">${join(compact(f[0]),f[1])}</span><h2>${esc(f[2])}</h2></div>${tool('editlog','Modifier le suivi','edit',id)}</div>
      <dl class="stats">${f.map((val,i)=>i>=3&&val!==''?pair(source.logLabels[i],val):'').join('')}</dl>
      <div class="gRow"><span data-sent="${esc(id)}">${esc(logState(id))}</span>
        <div class="reportActions">${btn('sharelog','Envoyer au coach','send','primary small',id)}${session.changes[id]?.value?.kind==='log'?btn('sendlog','Envoyer à Sheets','transfer','plain',id):''}</div></div></article>`).join(''))
}
const pair=(label,value)=>`<div><dt>${esc(label)}</dt><dd>${pretty(value)}</dd></div>`
let dietCopy=null,dietTab=0,dietLoading=false,dietFailed=false
function clearDiet(){
  dietCopy=null
  dietTab=0
  dietFailed=dietLoading=false
}
function dietLink(label,excel=false,style='secondary'){
  const file=encodeURIComponent(source.diet.file)
  return `<a class="dietLink ${style}" target="_blank" rel="noopener noreferrer" href="https://docs.google.com/spreadsheets/d/${file}/${excel?'export?format=xlsx':'edit?usp=drivesdk'}">${icon(excel?'down':'arrow')}${esc(label)}</a>`
}
function diet(){
  if(!source.diet) return heading('Diète')+'<p>Recharge la page pour ouvrir la diète.</p>'
  const title=heading('Diète',dietCopy?dietLink('Google Sheets',false,'secondary small'):'','Nutrition')
  if(!dietCopy&&!dietLoading&&!dietFailed){
    dietLoading=true
    const ref=session
    savedDiet(ref).then(copy=>{
      if(ref!==session||dietCopy) return
      dietCopy=copy
      if(view==='diet') render()
    }).catch(()=>{
      if(ref!==session) return
      dietFailed=true
      if(view==='diet') render()
    })
  }
  const upload=btn('dietimport',dietCopy?'Actualiser avec un fichier Excel':'Importer la diète (.xlsx)','file','secondary')
  const buttons=btn('dietgoogle',dietCopy?'Actualiser depuis Google':'Charger depuis Google','transfer','primary')+dietLink('Télécharger la diète',true)
  if(!dietCopy){
    return title+`<section class="panel dietStart">
      <div class="dietMark">${icon('diet')}</div>
      <h2>Plan alimentaire</h2>
      <p>Consulte la dernière version de ton coach avec le compte Google qui a accès au document.</p>
      <div class="dietButtons">${buttons}${dietLink('Ouvrir la diète')}</div>
    </section>
    <section class="panel dietLocal"><div><h3>Lire la diète dans Tempo</h3>
      <p>${dietFailed?'Lecture de la copie impossible. Le fichier précédent est conservé. ':''}Charge le fichier du coach depuis Google ou importe une copie Excel. La copie est chiffrée dans ce navigateur.</p></div>${upload}</section>`
  }
  const sheet=dietCopy.tabs[dietTab]
  const stamp=dietCopy.timestamp?'Copie importée le '+new Date(dietCopy.timestamp).toLocaleDateString('fr-FR'):'Copie du classeur du coach'
  return title+`<section class="panel dietBook">
    <div class="dietTabs">${dietCopy.tabs.map((t,i)=>`<button data-a="diettab" data-id="${i}" aria-pressed="${i===dietTab}">${esc(t.title)}</button>`).join('')}</div>
    ${sheetTable(sheet,esc)}
    <div class="dietFooter"><span>${stamp} · Lecture seule</span>${btn('dietcopy','Télécharger cette copie','down','plain')}</div>
    </section>
    <section class="panel dietLocal"><div><h3>Version du coach</h3><p>Actualise la copie pour récupérer les dernières modifications du coach. Le fichier partagé reste inchangé.</p></div><div class="stack">${buttons}${upload}</div></section>`
}
$('#dietFile').onchange=async e=>{
  const file=e.target.files[0],ref=session
  e.target.value=''
  if(!ref||!file) return
  await saveDiet(ref,file)
}
async function loadGoogleDiet(select=true){
  const account=googleSession,ref=session
  if(!account?.active) return googlePanel()
  const action=$('[data-a=dietgoogle]')
  if(action) action.disabled=true
  try{
    const file=await account.dietWorkbook(ref.source.diet.file)
    if(account===googleSession&&account.active) await saveDiet(ref,file)
  }catch(err){
    if(account!==googleSession) return
    if(select&&err.status===404&&view==='diet'&&!modal.open) return openGoogleFrame('diet')
    notice(err.message)
  }finally{if(action) action.disabled=false}
}
async function saveDiet(ref,file){
  try {
    const copy=await importDiet(ref,file,()=>ref===session)
    if(ref!==session) return
    dietCopy=copy
    dietFailed=false
    dietTab=0
    if(view==='diet') render()
    notice('Diète enregistrée dans ce navigateur.')
  }catch(err){
    if(ref===session) notice(err.name==='QuotaExceededError'?'Stockage insuffisant. La copie précédente est conservée.':'Choisis un classeur .xlsx lisible de 2 Mo maximum.')
  }
}
function library(){
  return heading('Exercices',btn('exercise','Ajouter un exercice','plus','primary'),'Bibliothèque')+
    `<label class="search">${icon('search')}<input id="search" type="search" placeholder="Rechercher un exercice, une zone, du matériel…" aria-label="Rechercher un exercice"></label>
    <div class="shelf">${db.library.map(({id,fields:f})=>`<article class="panel padded fiche"><div class="row"><div class="eyebrow">${esc(f[0])}</div>${tool('exercise','Modifier la fiche','edit',id)}</div>
      <h2>${esc(f[1])}</h2><p>${esc(f[2])}</p><div class="sub">${icon('plan')}${join(f[3],f[4])}</div>
      <details><summary>Consignes et variantes</summary><dl>${f.slice(5).map((v,i)=>pair(source.exerciseLabels[i+5],v)).join('')}</dl></details></article>`).join('')}</div>
      <p id="none" ${db.library.length?'hidden':''}>Aucun exercice trouvé.</p>`
}
function profile(){
  return heading('Profil athlète',btn('editprofile','Modifier','edit','primary'),db.profile.B4)+
    `<div class="shelf">${['Informations générales','Informations sportives'].map((title,i)=>`<section class="panel padded"><h2>${title}</h2>
    <dl class="rows">${source.profileKeys.slice(i*10,10+i*10).map((key,j)=>pair(source.profileLabels[i*10+j],db.profile[key])).join('')}</dl></section>`).join('')}</div>`
}
function settings(){
  return heading('Paramètres',btn('refs','Modifier les listes','edit','primary'),'Listes de référence')+
    `<div class="cards">${db.refs.map((list,i)=>`<section class="panel padded"><h2>${esc(source.refNames[i])}</h2><ul>${list.map(r=>`<li>${esc(r)}</li>`).join('')}</ul></section>`).join('')}</div>`
}

function dialog(title,content,submitAction=null,wide=false,actions='',shareOnSave=false) {
  document.body.append($('#toast'))
  $('#toast').hidden=true
  modal.className=wide?'wide':''
  modal.innerHTML=`<form id="edit" autocomplete="off"><div class="row modalhead"><h2 id="modal-heading">${esc(title)}</h2>${tool('close','Fermer','close')}</div>
    <div class="body">${content}<p role="alert" id="issue"></p></div>
    ${submitAction?`<div class="bar">${actions}${shareOnSave?'':btn('close','Annuler')}<button class="primary">Enregistrer</button>
      ${shareOnSave?'<button type="submit" class="secondary" name="shareAfterSave">Enregistrer et envoyer</button>':''}</div>`:''}</form>`
  onSubmit=submitAction
  if(!modal.open) modal.showModal()
  modal.scrollTop=0
}
modal.addEventListener('cancel',e=>{e.preventDefault();closeModal();if(!session) showLogin()})
modal.addEventListener('submit',async e=>{
  e.preventDefault()
  const submit=onSubmit
  if(!submit) return
  const form=e.target
  const button=$('button.primary:not([type="button"])',form)
  if(button.disabled) return
  button.disabled=true
  try {
    await submit(new FormData(form),e.submitter?.name==='shareAfterSave')
  } catch(err){
    const issue=$('#issue',form)
    const msg=err.message==='stale'?'Le carnet a changé. Rouvre-le avant de réessayer.':'Impossible d’enregistrer. Vérifie l’espace disponible sur cet appareil.'
    issue.textContent=msg
    issue.scrollIntoView({block:'nearest'})
  }finally{button.disabled=false}
})
async function commit(changes,removed=false) {
  const ref=session,token=epoch
  const next=model(changes)
  await save(ref,changes,()=>token===epoch)
  if(token!==epoch) return
  db=next
  closeModal()
  if(view==='training'&&!running(current)) go(removed?'plan':'logs')
  else if(view==='session'&&!db.plans.some(p=>p.id===current)) go('plan')
  else render()
  notice(removed?'Élément supprimé sur cet appareil.':'Enregistré sur cet appareil.')
}
const update=(id,value)=>commit({...session.changes,[id]:revision(value,session.changes[id])},!value)
const del=id=>id?tool('remove','Supprimer','trash',id):''
const val=(form,name)=>String(form.get(name)||'').trim()
const choices=list=>list.map(v=>`<option value="${esc(v)}"></option>`).join('')
const options=(list,value)=>list.map(v=>`<option ${v===value?'selected':''} value="${esc(v)}">${esc(v||'—')}</option>`).join('')
function field(name,title,value='',kind='text',extra='',list=null,full=false) {
  const attr=`name="${name}" ${extra}`
  const values=list?`list="l${name}"`:''
  const widget=kind==='area'?`<textarea ${attr} maxlength="12000">${esc(value)}</textarea>`:
    Array.isArray(kind)?`<select ${attr}>${options(kind,value)}</select>`:
    `<input type="${kind}" ${attr} ${values} value="${esc(value)}" maxlength="512">${list?`<datalist id="l${name}">${choices(list)}</datalist>`:''}`
  return `<label class="${full?'full':''}">${esc(title)}${widget}</label>`
}
const grid=body=>`<div class="fields">${body}</div>`
function editProfile() {
  const suggestions={B7:db.refs[0],D4:db.refs[1],D5:db.refs[1],B10:db.refs[3]}
  dialog('Modifier le profil',grid(source.profileKeys.map((k,i)=>field(k,source.profileLabels[i],db.profile[k],+k.slice(1)>=11?'area':'text',k==='B4'?'required':'',suggestions[k])).join('')),
    form=>update('profile',{kind:'profile',fields:Object.fromEntries(source.profileKeys.map(k=>[k,val(form,k)]))}),true)
}
function editRefs() {
  dialog('Listes de référence','<p>Écris une valeur par ligne. Ces listes servent de suggestions dans les formulaires.</p>'+grid(db.refs.map((list,i)=>field('v'+i,source.refNames[i],list.join('\n'),'area','rows="10"')).join('')),
    form=>update('refs',{kind:'refs',lists:db.refs.map((_,i)=>val(form,'v'+i).split('\n').map(s=>s.trim()).filter(Boolean))}),true)
}
function editExercise(id) {
  const record=db.library.find(r=>r.id===id)
  const suggestions={3:db.refs[3],4:db.refs[0]}
  dialog(record?'Modifier la fiche':'Nouvel exercice',grid(source.exerciseLabels.map((t,i)=>field('x'+i,t,record?.fields[i],i>4?'area':'text',i===1?'required':'',suggestions[i],i>=4)).join('')),
    form=>update(id||crypto.randomUUID(),{kind:'exercise',fields:source.exerciseLabels.map((_,i)=>val(form,'x'+i))}),true,del(id))
}
const moveKeys=['name','sets','reps','load','tempo']
function moveRow(move={}) {
  return `<div class="move">${moveKeys.map((k,i)=>field(k,source.planLabels[5+i],move[k],'text',i===0?'required list="names"':i===4?'list="methods"':'')).join('')}${tool('less','Retirer cet exercice','close')}</div>`
}
function editPlan(id) {
  const p=db.plans.find(p=>p.id===id)||{week:'1'}
  const fields=[field('week','Semaine',p.week,'number','min="1" required'),field('date','Date prévue',p.date,'date','required'),
    field('title','Séance',p.title,'text','required',db.refs[2]),field('block','Bloc',p.block,'text','',source.blocks),field('rest','Repos',p.rest),
    field('rpe','RPE',p.rpe),field('rir','RIR',p.rir),field('note','Consignes / variante',p.note,'area','',null,true)]
  const names=db.library.map(e=>e.fields[1])
  dialog(p.title?'Modifier la séance':'Nouvelle séance',grid(fields.join(''))+
    `<h3>Exercices</h3><datalist id="names">${choices(names)}</datalist><datalist id="methods">${choices(db.refs[4])}</datalist>
    <div id="moves">${(p.moves?.length?p.moves:[{}]).map(moveRow).join('')}</div>
    ${btn('more','Ajouter un exercice','plus')}<details><summary>Charge, RPE et RIR</summary>${source.tips.slice(0,3).map(t=>`<p>${esc(t)}</p>`).join('')}</details>`,
    form=>{
      const moves=$$('.move',modal).map(el=>Object.fromEntries(moveKeys.map(k=>[k,$(`[name="${k}"]`,el).value.trim()])))
      const title=val(form,'title')
      const when=val(form,'date')
      if(!title||!moves.length||moves.some(m=>!m.name)) return $('#issue').textContent='Renseigne la séance et chaque exercice.'
      const record={kind:'plan',moves,day:date(when,{weekday:'long'}).toUpperCase()}
      for(const k of ['title','week','date','block','rest','rpe','rir','note']) record[k]=val(form,k)
      return update(id||crypto.randomUUID(),record)
    },true,del(id))
}
let clockTimer,activeSave=null
const emptySet=()=>({kg:'',count:''})
function setValue(set,key,includePlan){
  return (includePlan?set.suggested?.[key]:undefined)??set[key]
}
const doneCount=run=>run.moves.filter(m=>m.done).length
const elapsed=run=>Math.max(0,Date.now()-run.startedAt)
function clockText(run) {
  const seconds=Math.floor(elapsed(run)/1000)
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(number).join(':')
}
function showElapsed() {
  const run=view==='training'?running(current):null
  const timer=$('#elapsed')
  if(timer&&run&&!modal.open){
    const elapsedText=clockText(run)
    if(timer.textContent!==elapsedText) timer.textContent=elapsedText
  }
  refreshRecovery(db.training,run)
  for(const badge of $$('[data-rest-label]')){
    const item=db.training.find(t=>t.id===badge.dataset.restLabel)
    const text=restLabel(item)
    if(badge.textContent!==text) badge.textContent=text
  }
  if(!run&&!db.training.some(item=>item.recovery?.end>Date.now())) clearInterval(clockTimer)
}
function resumeBar(){
  return db.training.map(run=>`<aside class="resume panel"><div>${icon('timer')}<b>${esc(run.title)} en cours</b><span>${doneCount(run)}/${run.moves.length} exercices</span>${run.recovery?`<span data-rest-label="${esc(run.id)}"></span>`:''}</div>${btn('resume','Reprendre','arrow','secondary',run.planId)}</aside>`).join('')
}
async function startTraining(id,button){
  const existing=running(id)
  if(existing) return go('training',id)
  const p=db.plans.find(p=>p.id===id)
  if(!p||state(p)==='Réalisée'||button.disabled) return
  const previous=linked(id)
  const run={kind:'training',planId:id,startedAt:Date.now(),date:today(),title:p.title,rest:p.rest,note:p.note,previous,
    moves:p.moves.map(prepareMove)}
  button.disabled=true
  const token=epoch
  try {
    await update(previous?.id||'log-'+id,run)
    if(token===epoch) {
      $('#toast').hidden=true
      go('training',id)
    }
  } catch {
    button.disabled=false
    if(token===epoch) notice('Démarrage impossible. Vérifie le stockage de cet appareil.')
  }
}
function rangeButtons(range,timed,index){
  if(!range) return ''
  const [low,high]=range.map(Number)
  const span=high-low
  const choices=span<=5?Array.from({length:span+1},(_,i)=>low+i):
    timed&&span===15?[low,low+5,low+10,high]:[low,high]
  return `<div class="rangePicks" role="group" aria-label="Série ${index+1} · ${timed?'Secondes':'Répétitions'}">${choices.map(n=>
    btn('pickcount',String(n)+(timed?' s':''),'','',n)).join('')}</div>`
}
function setRow(move,set,index){
  const unit=move.timed?'Secondes':'Répétitions'
  const {kg,count,range}=target(move,index)
  const hint=range?range.join(' à '):count||'—'
  const bodyWeight=/^pdc$/i.test(move.load.trim())
  const input=(key,title,mode,placeholder)=>`<label>${title}<input type="text" inputmode="${mode}" data-part="${key}" value="${esc(setValue(set,key,true))}" placeholder="${placeholder}" maxlength="12" autocomplete="off" ${set.skipped?'disabled':''} aria-label="${esc(move.name)} · Série ${index+1} · ${title}"></label>`
  return `<div class="setRow${set.skipped?' skipped':''}" data-set="${index}"><b>${number(index+1)}</b>${input('kg',bodyWeight?'Lest (kg)':'Charge (kg)','decimal',bodyWeight?'PDC':kg||'—')}${input('count',unit,'numeric',hint)}${tool('skipset',(set.skipped?'Rétablir':'Ignorer')+' la série '+(index+1),set.skipped?'back':'close')}${set.skipped?'':rangeButtons(range,move.timed,index)}</div>`
}
function missingTargets(move){
  const missing=[]
  move.results.forEach((set,index)=>{
    if(set.skipped) return
    const planned=target(move,index)
    for(const key of ['kg','count']){
      if(planned[key]&&!setValue(set,key,true)) missing.push({set,key,value:planned[key]})
    }
  })
  return missing
}
function hasGaps(move){
  return missingTargets(move).length>0||move.results.some((set,index)=>
    !set.skipped&&!setValue(set,'count',true)&&(target(move,index).range||repIssue(move)))
}
function refreshMoveHints(card,move){
  $('[data-a="fillgaps"]',card).hidden=!missingTargets(move).length
  $('.incomplete',card).hidden=!move.done||!hasGaps(move)
}
function exerciseCard(m,i,open){
  const split=phases(m)
  const plan=split?phaseText(split):`${spaced(m.sets)} ${repIssue(m)?'séries':'× '+spaced(m.reps)}${m.load?' · '+spaced(m.load):''}`
  const method=split?'Top set puis back-off':m.tempo?'Tempo '+m.tempo:''
  return `<article class="trackMove panel" data-index="${i}">
    <div class="moveHeading">
      <label class="tick"><input type="checkbox" data-part="done" ${m.done?'checked':''} aria-label="${esc(m.name)} terminé"><span>${icon('check')}</span></label>
      <button type="button" class="expand" data-a="expand" aria-expanded="${open}" aria-controls="sets-${i}">
        <span><strong>${esc(m.name)}</strong><small>Prévu · ${plan}</small>${warning(m,split)}<small class="incomplete flag" ${m.done&&hasGaps(m)?'':'hidden'}>Série à compléter</small></span>${icon('next')}
      </button>
    </div>
    <div class="sets" id="sets-${i}" ${open?'':'hidden'}>
      <div class="sub">${join(method,/^pdc$/i.test(m.load.trim())?'Poids du corps': '',m.timed?'Durée en secondes':'')}</div>
      <button type="button" class="link fillGaps" data-a="fillgaps" ${missingTargets(m).length?'':'hidden'}>Compléter les champs vides avec le prévu</button>
      <div class="setRows">${m.results.map((set,index)=>setRow(m,set,index)).join('')}</div>
      <div class="row">${btn('addset','Ajouter une série','plus','plain')}${btn('unit',m.timed?'En répétitions':'En secondes','','plain')}</div>
    </div></article>`
}
function trainingView(){
  const run=running(current)
  if(!run) return logs()
  const index=run.moves.findIndex(m=>!m.done)
  return `<div class="training">
    ${heading(run.title,`<div class="chrono">${icon('timer')}<time id="elapsed">${clockText(run)}</time></div>`,'Séance en cours')}
    <div class="workbar panel">
      <div class="row"><strong id="counter">${doneCount(run)} / ${run.moves.length} exercices</strong><small id="autosave" role="status">Enregistré sur cet appareil</small></div>
      <progress id="workProgress" value="${doneCount(run)}" max="${run.moves.length}"></progress>
      <div class="row restHeading"><div>
        <span class="restPlan">${run.rest?'Repos · '+spaced(run.rest):'Minuteur de repos'}</span>
        <strong id="restStatus" role="status"></strong>
      </div>${btn('finish','Terminer la séance','check','primary',run.planId)}</div>
      <div id="restPanel" role="group" aria-label="Minuteur de récupération"></div>
    </div>
    <p class="workHelp">Après chaque série, touche une durée pour lancer le repos. Coche l’exercice pour valider les valeurs prévues. Modifie les écarts et utilise la croix pour ignorer une série.</p>
    ${run.note?`<p class="coachNote">${esc(run.note.replace(/\s+/g,' '))}</p>`:''}
    ${run.moves.map((m,i)=>exerciseCard(m,i,i===index)).join('')}
    <div class="endRun">${btn('discard','Abandonner la saisie','trash','plain',run.planId)}</div>
  </div>`
}
function toggleSets(card,open){
  $('.sets',card).hidden=!open
  $('.expand',card).setAttribute('aria-expanded',String(open))
}
function showSaveStatus(text){
  const status=$('#autosave')
  if(status) status.textContent=text
}
// Coalesce rapid typing, save only encrypted snapshots and keep focus on the active input.
function saveTraining(run){
  showSaveStatus('Enregistrement…')
  if(activeSave) {
    activeSave.dirty=true
    return
  }
  const task={dirty:true}
  activeSave=task
  const ref=session,token=epoch
  task.promise=(async()=>{
    try {
      while(task.dirty && token===epoch){
        task.dirty=false
        const {id,...value}=structuredClone(run)
        await save(ref,{...ref.changes,[id]:revision(value,ref.changes[id])},()=>token===epoch)
      }
      if(token===epoch) showSaveStatus('Enregistré sur cet appareil')
    } catch {
      if(token===epoch) showSaveStatus('Échec de sauvegarde. Réessaie avant de quitter.')
    } finally {
      if(activeSave===task) activeSave=null
    }
  })()
}
function liveInput(input){
  const card=input.closest('.trackMove')
  const run=running(current)
  const move=run.moves[+card.dataset.index]
  if(input.dataset.part==='done'){
    if(input.checked&&move.results.every(s=>s.skipped)){
      input.checked=false
      toggleSets(card,true)
      return notice('Rétablis ou ajoute une série pour valider cet exercice.')
    }
    move.done=input.checked
    $('#counter').textContent=doneCount(run)+' / '+run.moves.length+' exercices'
    $('#workProgress').value=doneCount(run)
    const incomplete=move.done&&hasGaps(move)
    toggleSets(card,!move.done||incomplete)
    if(incomplete) notice('Complète les séries ou ignore celles que tu n’as pas faites.')
    else if(move.done) {
      const next=$$('.trackMove').find((c,i)=>!run.moves[i].done)
      if(next) toggleSets(next,true)
    }
  }else{
    const set=move.results[+input.closest('.setRow').dataset.set]
    set[input.dataset.part]=input.value.trim()
    delete set.suggested?.[input.dataset.part]
    input.removeAttribute('aria-invalid')
  }
  refreshMoveHints(card,move)
  saveTraining(run)
}
function moveAction(button,action){
  const card=button.closest('.trackMove')
  const run=running(current)
  const move=run.moves[+card.dataset.index]
  if(action==='expand') return toggleSets(card,$('.sets',card).hidden)
  if(action==='pickcount'){
    const input=$('[data-part="count"]',button.closest('.setRow'))
    input.value=button.dataset.id
    return liveInput(input)
  }
  if(action==='fillgaps'){
    for(const {set,key,value} of missingTargets(move)){
      set.suggested??={}
      set.suggested[key]=value
    }
    card.outerHTML=exerciseCard(move,+card.dataset.index,true)
  }else if(action==='skipset'){
    const row=button.closest('.setRow')
    const index=+row.dataset.set
    const set=move.results[index]
    set.skipped=!set.skipped
    row.outerHTML=setRow(move,set,index)
    refreshMoveHints(card,move)
    if(move.done&&move.results.every(s=>s.skipped)){
      const done=$('[data-part="done"]',card)
      done.checked=false
      return liveInput(done)
    }
  }else if(action==='unit'){
    if(move.results.some(s=>s.count)&&!confirm('Changer l’unité de toutes les séries de cet exercice en conservant les nombres saisis ?')) return
    for(const set of move.results) delete set.suggested?.count
    move.timed=!move.timed
    card.outerHTML=exerciseCard(move,+card.dataset.index,true)
  }else{
    const set=emptySet()
    move.results.push(set)
    $('.setRows',card).insertAdjacentHTML('beforeend',setRow(move,set,move.results.length-1))
    $('.setRow:last-child input',card).focus()
  }
  saveTraining(run)
}
function reviewRun(run){
  const lines=[],choices=[]
  for(const [i,m] of run.moves.entries()){
    const results=[]
    for(const [j,set] of m.results.entries()){
      if(set.skipped) continue
      const kg=setValue(set,'kg',m.done).replace(',','.')
      const count=setValue(set,'count',m.done)
      if(!kg&&!count) continue
      const invalid=kg&&!/^\d+(?:\.\d+)?$/.test(kg)?'kg':count&&!/^\d+$/.test(count)?'count':''
      if(invalid) {
        const card=$(`.trackMove[data-index="${i}"]`)
        toggleSets(card,true)
        const input=$(`[data-set="${j}"] [data-part="${invalid}"]`,card)
        input.setAttribute('aria-invalid','true')
        input.focus()
        input.scrollIntoView({block:'center'})
        notice(invalid==='kg'?'Indique une charge en kg, par exemple 12,5.':'Indique un nombre entier ou laisse le champ vide.')
        return null
      }
      const result=[kg?kg.replace('.',',')+' kg':'',count?count+(m.timed?' s':' rép.'):''].filter(Boolean).join(' × ')
      results.push(`S${j+1} ${result}`)
      if(!m.timed) choices.push({label:`${m.name} · Série ${j+1} · ${result}`,values:[m.name,kg,count]})
    }
    if(m.done||results.length) lines.push(m.name+' — '+(results.join(' / ')||'effectué'))
  }
  return {choices,summary:lines.join('\n')}
}
function finishTraining(id) {
  const run=running(id)
  if(!run) return
  const review=reviewRun(run)
  if(!review) return
  const previous=run.previous?.fields
  const f=source.logLabels.map((_,i)=>previous?.[i]??'')
  const minutes=Math.round(elapsed(run)/60000)
  f.splice(0,4,run.date,'Réalisée',run.title,minutes?String(minutes):'')
  const preferred=review.choices.find(c=>c.values[1]&&c.values[2])||review.choices[0]
  const suggested=!f.slice(6,9).some(Boolean)&&preferred
  if(suggested) f.splice(6,3,...preferred.values)
  const n=doneCount(run)
  const gaps=run.moves.filter(m=>m.done&&hasGaps(m)).map(m=>m.name)
  const unchecked=run.moves.filter(m=>!m.done&&m.results.some(s=>!s.skipped&&(s.kg||s.count))).map(m=>m.name)
  const info=`<p>${n} exercice${n===1?'':'s'} coché${n===1?'':'s'} sur ${run.moves.length}. Vérifie le bilan avant de l’enregistrer.</p>`+
    (gaps.length?`<p class="flag">Séries incomplètes pour ${esc(gaps.join(', '))}. Reviens à la séance pour les compléter. Les valeurs manquantes resteront vides.</p>`:'')+
    (unchecked.length?`<p class="flag">Exercices à cocher pour valider les valeurs proposées · ${esc(unchecked.join(', '))}. Seules tes saisies seront reprises pour ces exercices.</p>`:'')
  const select=review.choices.length?`<label class="full">Série repère pour le coach<select id="pickResult">
    <option value="">Saisie libre</option>${review.choices.map((choice,i)=>`<option value="${i}" ${suggested===choice?'selected':''}>${esc(choice.label)}</option>`).join('')}
    </select></label>`:''
  const preview=review.summary?`<details class="review"><summary>Détail ajouté au commentaire Excel</summary><p>${pretty(review.summary)}</p></details>`:''
  editLog(null,id,{run,f,info,select,preview,review})
}

function editLog(id,planId,finish=null) {
  const record=finish?.run||(id?db.logs.find(e=>e.id===id):linked(planId||'none'))
  const live=running(record?.planId||planId)
  if(live&&!finish) return go('training',live.planId)
  const p=db.plans.find(p=>p.id===(record?.planId||planId))
  const f=finish?.f||record?.fields||[today(),'Réalisée',p?.title||'']
  const types=['date',source.statuses,'text','number','number','number','text','number','number','number',['',...source.pain],'area']
  const attrs=['required','required','required','min="0" step="1"','min="0" max="10" step="any"','min="0" max="24" step="any"','','step="any" min="0"','step="1" min="0"','min="1" max="10" step="any"','','']
  const menu=`<label class="full">Séance du programme<select name="planId"><option value="">Hors programme</option>${schedule().map(s=>`<option value="${s.id}" ${s.id===p?.id?'selected':''}>${join(s.title,compact(s.date))}</option>`).join('')}</select></label>`
  const hints={2:db.refs[2],6:Array.from(new Set([...db.plans.flatMap(p=>p.moves.map(m=>m.name)),...db.library.map(e=>e.fields[1])]))}
  const fields=source.logLabels.map((t,i)=>field('v'+i,t,f[i],types[i],attrs[i],hints[i],i===11))
  const content=finish?finish.info+grid(fields.slice(0,4).join(''))+
    '<h3>Ressenti</h3>'+grid([4,5,9,10,11].map(i=>fields[i]).join(''))+finish.preview+
    '<h3>Exercice repère</h3><p>Vérifie la série à reporter dans Excel. Tu peux modifier les valeurs proposées.</p>'+grid(finish.select+fields.slice(6,9).join('')):
    grid(menu+fields.join(''))
  const sharing=googleSession?.active&&(googleSession.autoSheet||googleSession.autoDrive)
  const message=sharing?`<p class="sharing">À l’enregistrement · ${autoLabel()}</p>`:''
  const canShare=(finish||!record)&&!googleSession?.autoSheet
  dialog(finish?'Bilan de la séance':record?'Modifier le suivi':'Saisir une séance',content+`<p>${esc(source.tips[3])}</p>`+message,
    async (form,shareAfterSave)=>{
      const link=finish?planId:val(form,'planId')
      if(!finish&&running(link)) return $('#issue').textContent='Cette séance est en cours. Reprends-la pour enregistrer son bilan.'
      if(link&&db.logs.some(l=>l.planId===link&&l.id!==record?.id)) return $('#issue').textContent='Cette séance a déjà un suivi. Modifie-le dans le journal ou choisis « Hors programme ».'
      // Separate devices creating a result for the same session must resolve a conflict on import.
      const logId=finish?record.id:link?'log-'+link:record&&!record.planId?record.id:crypto.randomUUID()
      const old=finish?record.previous:record
      const value={kind:'log',syncId:old?.syncId||old?.id||crypto.randomUUID(),planId:link,fields:source.logLabels.map((_,i)=>val(form,'v'+i))}
      if(finish){
        value.fields[11]=[value.fields[11],finish.review.summary].filter(Boolean).join('\n\n')
        if(value.fields[11].length>32767) return $('#issue').textContent='Le commentaire dépasse la capacité de la cellule Excel. Raccourcis la saisie.'
      }
      const account=googleSession
      const token=epoch
      if(record&&record.id!==logId) {
        const changes=session.changes
        await commit({...changes,[record.id]:revision(null,changes[record.id]),[logId]:revision(value,changes[logId],changes[record.id])})
      } else await update(logId,value)
      if(token!==epoch) return
      if(finish||!record) {
        if(view!=='logs') go('logs')
        const row=$$('[data-sent]').find(item=>item.dataset.sent===logId)?.closest('.log')
        row?.classList.add('justSaved')
        row?.scrollIntoView({block:'nearest'})
      }
      if(sharing&&account===googleSession) syncToGoogle(logId,account.autoSheet,account.autoDrive)
      else if(account&&!account.active) notice('Bilan local enregistré. Reconnecte Google pour l’envoyer.')
      if(shareAfterSave) shareReport(logId)
    },true,finish?'':del(record?.id),canShare)
  if(finish){
    const pick=$('#pickResult')
    if(pick){
      pick.onchange=()=>{
        const values=finish.review.choices[pick.value]?.values||['','','']
        values.forEach((v,k)=>$(`[name=v${k+6}]`,modal).value=v)
      }
      for(const i of [6,7,8]) $(`[name=v${i}]`,modal).oninput=()=>pick.value=''
    }
    return
  }
  const planMenu=$('[name=planId]',modal)
  planMenu.onchange=e=>{
    const pick=db.plans.find(s=>s.id===e.target.value)
    if(pick) $('[name=v2]',modal).value=pick.title
  }
}
const googleLabel=()=>googleSession?.active?'Gérer Google':'Reconnexion Google'
const autoLabel=()=>[googleSession.autoSheet?'Envoi au coach':'',googleSession.autoDrive?'Copie chiffrée sur Drive':''].filter(Boolean).join(' · ')
function googleStatus(){
  if(googleMessage) return googleMessage
  if(!googleSession?.active) return 'Les bilans restent sur cet appareil jusqu’à leur envoi.'
  if(googleSession.access==='read') return 'Classeur en lecture seule. Utilise « Envoyer au coach » pour partager tes bilans.'
  return autoLabel()?'À chaque bilan enregistré · '+autoLabel():'Compte connecté. Envoi manuel uniquement.'
}
function logState(id) {
  const receipt=sentLogs.get(id)
  return receipt?.rev===session.changes[id]?.rev?receipt.label:'Sur cet appareil'
}
function refreshStatus(){
  if(!session) return
  const area=$('#gStatus')
  if(area) area.textContent=googleStatus()
  for(const item of $$('[data-sent]')) item.textContent=logState(item.dataset.sent)
  const info=$('#googleInfo')
  if(info) info.textContent=googleStatus()
  for(const b of $$('button[data-a=google]')) b.lastChild.textContent=googleLabel()
}
function disconnectGoogle(){
  clearTimeout(expiryTimer)
  googleSession?.close()
  googleSession=null
  googleMessage=''
  sentLogs.clear()
  refreshStatus()
}
async function renewGoogle(message,frame){
  const ref=session
  const current=()=>session===ref&&googleFrame===frame
  if(message.error||!message.token||!Number.isFinite(message.lifetime)||message.lifetime<=30){
    googleMessage=message.error||'Autorisation Google non confirmée.'
    return googlePanel()
  }
  const account=new GoogleSession({},message.token,Math.min(3600,message.lifetime))
  try{
    const result=await unlock(envelope,account,current)
    if(!current()||!account.active||result.member!==ref.member||result.role!==ref.role) throw Error()
    googleSession?.close()
    bindAccount(account)
    googleMessage='Compte reconnecté. Tu peux reprendre les échanges avec Google.'
  }catch{
    account.close()
    if(!current()) return
    googleMessage='Reconnexion impossible. Vérifie ton réseau et utilise le même compte Google.'
  }
  googleFrame=null
  googlePanel()
  refreshStatus()
}
function googlePanel(){
  const g=googleSession,config=source.google
  if(!config?.file) return dialog('Google','<p>Recharge la page pour obtenir la configuration du classeur.</p>')
  const link=`<a class="sheetLink" href="https://docs.google.com/spreadsheets/d/${encodeURIComponent(config.file)}/edit" rel="noopener noreferrer" target="_blank">Ouvrir le classeur du coach ↗</a>`
  const info=`<p id="googleInfo" role="status">${esc(googleStatus())}</p>`
  if(!g?.active){
    dialog('Reconnexion Google',info+`<p>Ton carnet reste ouvert. Reconnecte le même compte pour utiliser Drive et Sheets.</p>
      <iframe title="Reconnexion Google" class="googleFrame" src="google.html?v=6"></iframe>`+btn('disconnect','Se déconnecter','','plain'))
    const frame=$('iframe',modal)
    googleFrame=frame
    frame.dataset.purpose='renew'
    frame.onload=()=>{
      if(frame===googleFrame&&session) frame.contentWindow.postMessage({client:config.client,hint:session.remember?savedHint():''},location.origin)
    }
    return
  }
  dialog('Compte Google',`${info}
    <h3>Suivi partagé</h3>
    <p>${g.access==='edit'?'Classeur vérifié · Écriture autorisée.':'Sélectionne le fichier partagé pour vérifier tes droits.'} Une fois activé, chaque bilan enregistré pendant cette connexion envoie ses 12 champs, y compris le ressenti et le détail des séries, aux personnes ayant accès au classeur.</p>
    <div class="stack">${g.access==='edit'?btn('enableSheets',g.autoSheet?'Arrêter l’envoi automatique':'Activer l’envoi des bilans','transfer',g.autoSheet?'secondary':'primary'):btn('pickfile','Associer le classeur du coach','file','primary')}${link}</div>
    <h3>Sauvegarde personnelle</h3><p>Chaque sauvegarde crée un fichier .tempo chiffré sur ton Drive. Il contient les modifications du carnet, y compris les saisies en cours au moment de la copie.</p>
    <div class="stack">${btn('backup','Sauvegarder maintenant','lock')}
    ${btn('enableDrive',g.autoDrive?'Arrêter les copies automatiques':'Sauvegarder après chaque bilan','check')}
    ${btn('restore','Retrouver une sauvegarde','down')}</div>
    <div class="gBottom">${btn('disconnect','Se déconnecter','','plain')}<span>${savedHint()?'Compte mémorisé':'Accès temporaire'}</span></div>`)
  refreshStatus()
}
function openGoogleFrame(purpose='coach',id=''){
  const config=source.google
  if(!googleSession?.active) return googlePanel()
  const diet=purpose==='diet'
  const file=diet?source.diet.file:config.file
  const prompt=diet?'Choisis la diète à lire. Le fichier restera inchangé.':id?
    'Choisis le classeur du coach pour y envoyer les 12 champs du bilan sélectionné, y compris le ressenti et les séries.':'Choisis le fichier partagé. Tempo vérifiera ton accès avant tout envoi.'
  dialog(diet?'Diète du coach':'Classeur du coach',
    `<p>${prompt}</p><iframe title="Autorisation Google" class="googleFrame chooseFile" src="google.html?v=6"></iframe>`,null,true)
  const frame=$('iframe',modal)
  googleFrame=frame
  frame.dataset.purpose=purpose
  frame.dataset.report=id
  frame.dataset.rev=session.changes[id]?.rev||''
  frame.onload=()=>{
    if(googleFrame===frame&&googleSession?.active) frame.contentWindow.postMessage({...config,file,token:googleSession.token},location.origin)
  }
}
window.addEventListener('message',async event=>{
  if(!session||!googleReply(event,googleFrame,googleFrame?.dataset.purpose!=='renew')) return
  const message=event.data
  const {purpose,report,rev}=googleFrame.dataset
  if(purpose==='renew') return renewGoogle(message,googleFrame)
  googleFrame=null
  if(purpose==='diet'||report){
    closeModal()
    if(message?.error) return notice(String(message.error))
    if(!googleSession?.active) return googlePanel()
    if(purpose==='diet'&&message?.selected===source.diet.file) return loadGoogleDiet(false)
    if(purpose==='coach'&&report&&rev&&message?.selected===source.google.file&&session.changes[report]?.rev===rev)
      return syncToGoogle(report,true,false)
    return notice('Sélection non confirmée. Aucune modification envoyée.')
  }
  if(message?.error) {googleMessage=String(message.error);return googlePanel()}
  if(purpose==='coach'&&googleSession?.active&&message?.selected===source.google.file) {
    const g=googleSession
    googleMessage='Vérification des droits…'
    googlePanel()
    try {
      await g.checkAccess()
      await g.readSheet(source)
      if(g===googleSession) googleMessage='Classeur vérifié. Tu peux activer l’envoi ou envoyer un bilan depuis Suivi.'
    } catch(err) {
      if(g===googleSession) {if(g.access==='edit') g.access='';googleMessage=err.message}
    }
    if(g===googleSession) {
      if($('#googleInfo')) googlePanel()
      refreshStatus()
    }
    return
  }
  googleMessage='Sélection du fichier non confirmée.'
  googlePanel()
})
function toggleSheets(){
  const g=googleSession
  if(!g?.active||g.access!=='edit') return googlePanel()
  g.autoSheet=!g.autoSheet
  googleMessage=''
  googlePanel()
}
async function syncToGoogle(id,sheet,drive,select=false){
  const g=googleSession,ref=session
  if(!g?.active) return googlePanel()
  const snapshot=ref.snapshot
  const entry=ref.changes[id]
  if(sheet&&entry?.value?.kind!=='log') return
  const mark=label=>{if(sheet) sentLogs.set(id,{rev:entry.rev,label})}
  const backup=$('[data-a=backup]',modal)
  if(backup) backup.disabled=true
  googleMessage='Envoi en cours…'
  mark(googleMessage)
  refreshStatus()
  await g.enqueue(async()=>{
    if(g!==googleSession) return
    const results=[]
    if(sheet){
      try{
        const value={...entry.value,syncId:entry.value.syncId||id}
        const line=await g.sendLog(ref.source,{...entry,value})
        if(g!==googleSession) return
        const msg='Google Sheets · Ligne '+line+' vérifiée'
        mark(msg)
        results.push(msg)
      }catch(err){
        if(g!==googleSession) return
        if(select&&err.needsSelection&&view==='logs'&&!modal.open&&ref.changes[id]?.rev===entry.rev){
          mark('Sur cet appareil')
          googleMessage='Classeur non associé. Le bilan reste enregistré sur ton appareil.'
          refreshStatus()
          return openGoogleFrame('coach',id)
        }
        mark(g.access==='read'?'Sheets en lecture seule · Utilise « Envoyer au coach »':'Envoi non confirmé')
        if(g.access==='read'&&select&&!modal.open&&view==='logs'&&ref.changes[id]?.rev===entry.rev)
          shareReport(id,'Google Sheets est en lecture seule. Envoie ton bilan par message ou en fichier Excel.')
        results.push(err.message)
      }
    }
    if(drive&&g===googleSession){
      try{
        await g.backup(ref.store,snapshot||await seal(ref.key,{}))
        results.push('Copie Drive vérifiée')
      }catch(err){results.push(err.message)}
    }
    if(g!==googleSession) return
    googleMessage=results.join(' · ')
    if(backup) backup.disabled=false
    refreshStatus()
    notice(googleMessage)
  })
}
async function restoreDrive(){
  const g=googleSession
  if(!g?.active) return googlePanel()
  const element=$('#googleInfo')
  element.textContent='Recherche des sauvegardes…'
  try{
    const files=await g.copies(session.store)
    if(g!==googleSession||!element.isConnected) return
    dialog('Sauvegardes sur Drive',`<p>${files.length?'Choisis une copie récente pour vérifier les changements avant de les importer.':'Aucune copie Tempo trouvée sur ce compte.'}</p>
      <div class="stack">${files.map(f=>btn('openCopy',new Date(f.createdTime).toLocaleString('fr-FR'),'down','secondary',f.id)).join('')}${btn('google','Retour','back','plain')}</div>`)
  }catch(err){if(element.isConnected) element.textContent=err.message}
}
function pickReports(){
  const entries=orderedLogs()
  if(!entries.length) return
  dialog('Envoyer mes séances',`<p>Coche les bilans à transmettre à ton coach.</p>
    <div class="reportList">${entries.map(({id,fields:f})=>`<label>
      <input type="checkbox" name="report" value="${esc(id)}">
      <span><b>${esc(f[2])}</b><small>${join(compact(f[0]),f[1])}</small></span></label>`).join('')}</div>
    <div class="reportBar">${btn('previewreports','Continuer','arrow','primary')}</div>`)
  const next=$('[data-a=previewreports]',modal)
  const refresh=()=>{
    const count=$$('input[name=report]:checked',modal).length
    next.disabled=!count
    next.lastChild.textContent=count?'Continuer ('+count+')':'Continuer'
  }
  $('.reportList',modal).onchange=refresh
  refresh()
}
function reportText(fields){
  return source.logLabels.map((label,i)=>{
    const raw=fields[i]
    const value=i===0&&raw?compact(raw):[3,4,5,7,8,9].includes(i)?raw.replace('.',','):raw
    return label+' — '+(value||'—')
  }).join('\n')
}
function shareReport(ids,warning=''){
  const selected=new Set(Array.isArray(ids)?ids:[ids])
  const records=orderedLogs().filter(log=>selected.has(log.id)).reverse()
  if(!records.length||records.length!==selected.size) return notice('Vérifie les séances sélectionnées.')
  const single=records.length===1,id=records[0].id
  const title=single?records[0].fields[2]:records.length+' séances'
  const preview=records.map(log=>reportText(log.fields)).join('\n\n──────────\n\n')
  let file,canSendFile=false
  try{
    file=reportWorkbook(source.logLabels,records)
    canSendFile=!!navigator.share&&!!navigator.canShare?.({files:[file]})
  }catch{ /* Le texte reste disponible sans partage de fichier. */ }
  dialog('Envoyer au coach',`${warning?`<p class="sendWarning">${esc(warning)}</p>`:''}
    <div class="reportTitle"><b>${esc(title)}</b><small>${esc(compact(records[0].fields[0]))}${single?'':' – '+esc(compact(records.at(-1).fields[0]))}</small></div>
    <p>Ces 12 champs incluent ton ressenti et le détail des séries renseignées. Vérifie le destinataire avant l’envoi.</p>
    <div class="stack">
      ${navigator.share?btn('reportshare','Envoyer par message','send','primary'):''}
      ${canSendFile?btn('sendxlsx','Partager le fichier Excel','file','secondary'):''}
      ${btn('reportcopy','Copier le texte','transfer',navigator.share?'secondary':'primary')}
      ${file?btn('reportxlsx','Télécharger le bilan Excel','down','secondary'):''}
    </div>
    <p>Seuls les bilans sélectionnés sont inclus. Ce partage ne modifie pas Google Sheets.</p>
    <label>Aperçu du message<textarea id="reportText" readonly rows="7">${esc(preview)}</textarea></label>
    ${single&&session.changes[id]?.value?.kind==='log'?btn('reportfile','Exporter ce bilan chiffré (.tempo)','down','plain',id):''}`)
  if(file) $('[data-a=reportxlsx]',modal).onclick=()=>download(file,file.name)
  if(canSendFile) $('[data-a=sendxlsx]',modal).onclick=()=>sendReport({files:[file]})
}
async function sendReport(payload){
  const at=epoch
  try{await navigator.share(payload)}
  catch(error){
    if(at===epoch&&error.name!=='AbortError'&&$('#reportText',modal))
      $('#issue',modal).textContent='Partage indisponible. Copie le texte ou télécharge le bilan Excel pour le joindre à ton message.'
  }
}
function exportPanel() {
  dialog('Télécharger en Excel',`<p>Les six onglets sont réunis dans un seul classeur Excel.</p>
    <div class="stack">${btn('xlsx','Télécharger le carnet à jour (.xlsx)','down','primary')}
    ${btn('original','Télécharger le fichier d’origine (.xlsx)','down')}
    ${source.diet?dietLink('Télécharger la diète (.xlsx)',true):''}</div>
    <aside class="hint">${icon('lock')}<p>Ces fichiers Excel contiennent les informations privées en clair. Garde-les dans un endroit sûr.</p></aside>`)
}
function exchange() {
  dialog('Échanges',`<p>${esc(googleStatus())}</p>
    ${btn('google',googleLabel(),'transfer')}
    <h3>Envoyer mes modifications</h3><p>Télécharge la sauvegarde chiffrée et envoie-la en privé. L’autre membre peut l’importer depuis son compte Google.</p>
    ${btn('send','Exporter un fichier .tempo','down','primary')}
    <h3>Recevoir une mise à jour</h3><p>Choisis le fichier .tempo reçu pour vérifier les changements avant de les intégrer.</p>
    ${btn('receive','Importer un fichier .tempo','file')}
    <aside class="hint">${icon('shield')}<p>Exporte une sauvegarde avant de changer d’appareil ou d’effacer les données du navigateur.</p></aside>`)
}
const describe=record=>!record?'Suppression':({plan:join('Séance',record.title,compact(record.date)),training:join('En cours',record.title,compact(record.date)),log:join('Suivi',record.fields?.[2],record.fields?.[0]),profile:'Profil',exercise:join('Exercice',record.fields?.[1]),refs:'Paramètres'})[record.kind]
$('#file').onchange=async e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(!file||!session) return
  await reviewImport(file.text())
}
async function reviewImport(body){
  const token=epoch
  try {
    const incoming=await restore(session,await body)
    if(epoch!==token) return
    const here=session.changes
    const {additions,conflicts}=compare(here,incoming)
    if(!Object.keys(additions).length&&!conflicts.length) {
      closeModal()
      return notice('Le carnet est déjà à jour.')
    }
    const items=Object.entries(additions).map(([id,r])=>`<li>${describe(r.value)||''}${!r.value?' · '+describe(here[id]?.value||source.base[id]):''}</li>`)
    const conflictFields=conflicts.map(id=>`<div class="conflict">
      ${field(id,'Modifications simultanées — '+(here[id].value?.title||incoming[id].value?.title||'choisir une version'),'',['','Conserver ici','Utiliser la version reçue'],'required')}
      ${[here[id],incoming[id]].map((r,i)=>`<details><summary>${i?'Version reçue':'Version locale'}</summary><p>${describe(r.value)}</p><pre>${esc(JSON.stringify(r.value,null,2))}</pre></details>`).join('')}</div>`)
    dialog('Vérifier l’import',`<p>${items.length} changement(s) et ${conflicts.length} conflit(s). Les autres fiches restent inchangées.</p><ul>${items.join('')}</ul>${conflictFields.join('')}`,form=>{
      const merged={...here,...additions}
      for(const id of conflicts) merged[id]=revision((val(form,id)==='Conserver ici'?here:incoming)[id].value,here[id],incoming[id])
      return commit(merged)
    })
  }catch{if(epoch===token) notice('Fichier invalide ou associé à un autre carnet.')}
}
document.addEventListener('input',e=>{
  if(e.target.dataset.part && session&&view==='training') return liveInput(e.target)
  if(e.target.id!=='search') return
  const term=clean(e.target.value)
  $$('.fiche').forEach((el,i)=>el.hidden=!clean(db.library[i].fields.join(' ')).includes(term))
  $('#none').hidden=!!$('.fiche:not([hidden])')
})
document.addEventListener('click',async e=>{
  const restButton=e.target.closest('button[data-rest]')
  if(restButton&&session&&view==='training'&&!modal.open)
    return restAction(restButton,running(current),saveTraining,notice)
  const button=e.target.closest('button[data-a]')
  if(!button) return
  const {a,id}=button.dataset
  if(!session) {
    if(a==='retry') showLogin()
    if(a==='close'){closeModal();showLogin()}
    return
  }
  const token=epoch
  while(activeSave) await activeSave.promise
  if(token!==epoch) return
  refreshCalendar()
  switch(a) {
    case 'lock':return lock()
    case 'close':return closeModal()
    case 'page':return go(id)
    case 'open':return go(running(id)?'training':'session',id)
    case 'start':return startTraining(id,button)
    case 'resume':return go('training',id)
    case 'expand':case 'addset':case 'unit':case 'skipset':case 'fillgaps':case 'pickcount':return moveAction(button,a)
    case 'finish':return finishTraining(id)
    case 'discard':{
      const run=running(id)
      if(run&&confirm('Abandonner cette saisie et ses séries ? Le programme sera conservé.')) {
        try{await update(run.id,run.previous||null)}catch{notice('Impossible d’abandonner la saisie.')}
      }
      return
    }
    case 'editprofile':return editProfile()
    case 'refs':return editRefs()
    case 'exercise':return editExercise(id)
    case 'editplan':return editPlan(id)
    case 'log':return editLog(null,id)
    case 'editlog':return editLog(id)
    case 'more':
      $('#moves').insertAdjacentHTML('beforeend',moveRow())
      $('.move:last-child input').focus()
      return
    case 'less':
      if($$('.move').length>1) button.closest('.move').remove()
      else notice('Conserve au moins un exercice.')
      return
    case 'remove':
      if(confirm('Supprimer cette fiche du carnet sur cet appareil ?')) {
        try{await update(id,null)}catch{notice('Suppression impossible. Rouvre ton carnet.')}
      }
      return
    case 'help':return dialog('Mode d’emploi',`<p>Ouvre une séance et choisis « Démarrer la séance ». Coche les exercices et note tes résultats. « Terminer la séance » prépare le bilan. Vérifie la série repère et renseigne ton ressenti, puis enregistre pour ajouter une ligne dans le suivi Excel.</p><p>${session.remember?'Cet onglet reste ouvert. Utilise le cadenas pour verrouiller le carnet.':'Le carnet se verrouille après 30 minutes d’inactivité.'} La durée continue de s’écouler. Tu peux la corriger dans le bilan.</p>${source.guide.map(s=>`<p>${esc(s)}</p>`).join('')}${btn('exchange','Échanges','transfer')}`)
    case 'export':return exportPanel()
    case 'dietimport':return $('#dietFile').click()
    case 'dietgoogle':return loadGoogleDiet()
    case 'dietcopy':if(dietCopy) download(unpack(dietCopy.workbook),'Tempo-diete.xlsx');return
    case 'diettab':dietTab=Number(id);render();return
    case 'exchange':return exchange()
    case 'google':return googlePanel()
    case 'pickfile':return openGoogleFrame()
    case 'enableSheets':return toggleSheets()
    case 'enableDrive':{
      if(!googleSession?.active) return googlePanel()
      googleSession.autoDrive=!googleSession.autoDrive
      googleMessage=''
      return googlePanel()
    }
    case 'disconnect':
      if(!forgetAccount()) notice('Impossible d’effacer cette adresse sur cet appareil.')
      remember.checked=false
      return lock()
    case 'backup':return syncToGoogle('',false,true)
    case 'restore':return restoreDrive()
    case 'openCopy':return reviewImport(googleSession.download(id))
    case 'pickreports':return pickReports()
    case 'previewreports':return shareReport($$('input[name=report]:checked',modal).map(el=>el.value))
    case 'sharelog':return shareReport(id)
    case 'reportcopy':{
      const field=$('#reportText',modal)
      try{
        await navigator.clipboard.writeText(field.value)
        if(token===epoch) notice('Texte copié. Tu peux le coller dans ton message.')
      }catch{
        if(field.isConnected){field.focus();field.select();notice('Choisis Copier dans le texte sélectionné.')}
      }
      return
    }
    case 'reportshare':return sendReport({text:$('#reportText',modal).value})
    case 'reportfile':{
      const entry=session.changes[id]
      if(entry?.value?.kind!=='log') return
      try{
        const body=await seal(session.key,{[id]:entry})
        if(token===epoch) download(body,`Tempo-bilan-${entry.value.fields[0]}.tempo`,'application/octet-stream')
      }catch{if(token===epoch) notice('Export du bilan impossible.')}
      return
    }
    case 'sendlog':{
      return syncToGoogle(id,true,false,true)
    }
    case 'receive':return $('#file').click()
    case 'send':{
      const token=epoch
      try{
        const data=await seal(session.key,session.changes)
        if(token===epoch) download(data,`Tempo-${today()}.tempo`,'application/octet-stream')
      }catch{notice('Export impossible.')}
      return
    }
    case 'original':return download(unpack(source.workbook),'Tempo-original.xlsx')
    case 'xlsx':
      try {download(buildExcel(source,db),`Tempo-${today()}.xlsx`)}
      catch {notice('Téléchargement impossible. Tes données restent enregistrées.')}
      return
  }
})
