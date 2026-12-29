const measures={
  sessions:['Séances cumulées','séances'],
  load:['Charge maximale','kg'],
  reps:['Répétitions par série','rép.'],
  minutes:['Durée','min',3],
  energy:['Énergie','/ 10',4],
  sleep:['Sommeil','h',5],
  rpe:['Effort ressenti (RPE)','/ 10',9]
}
const number=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2})
const dateLabel=iso=>new Date(iso+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'})
const shortDate=iso=>iso.slice(8)+'/'+iso.slice(5,7)
const keyFor=name=>name.trim().replace(/\s+/g,' ').toLocaleLowerCase('fr-FR')
function numeric(raw){
  const text=String(raw??'').trim().replace(',','.')
  return /^\d+(?:\.\d+)?$/.test(text)&&Number.isFinite(Number(text))?Number(text):null
}

// Les anciens bilans contiennent les séries dans le commentaire du coach.
// Seules les lignes au format produit par le carnet sont interprétées.
function measurements(fields){
  const exercises=new Map()
  function record(label,kg,count){
    const name=String(label||'').trim()
    const load=numeric(kg),reps=numeric(count)
    if(!name||load===null&&reps===null) return
    const key=keyFor(name)
    const item=exercises.get(key)||{name,load:null,reps:null}
    if(load!==null) item.load=Math.max(load,item.load??0)
    if(reps!==null) item.reps=Math.max(reps,item.reps??0)
    exercises.set(key,item)
  }
  for(const line of String(fields[11]||'').split(/\r?\n/)){
    const parts=line.match(/^(.+) — (S\d+ .+)$/)
    if(!parts) continue
    const sets=parts[2].split(' / ').map(s=>s.match(/^S\d+ (?:(\d+(?:[,.]\d+)?) kg(?: × )?)?(?:(\d+) (rép\.|s))?$/))
    if(sets.some(set=>!set||!set[1]&&!set[2])) continue
    for(const [,load,count,unit] of sets) record(parts[1],load,unit==='rép.'?count:null)
  }
  record(fields[6],fields[7],fields[8])
  return exercises
}

export function mountStats(root,logs,today,esc){
  const done=logs.filter(({fields:f})=>f[1]==='Réalisée'&&/^\d{4}-\d\d-\d\d$/.test(f[0])&&Number.isFinite(Date.parse(f[0])))
    .sort((a,b)=>a.fields[0].localeCompare(b.fields[0]))
    .map(({id,fields})=>({id,fields,date:fields[0],exercises:measurements(fields)}))
  if(!done.length){
    root.innerHTML=`<section class="panel empty"><h2>Ta première séance</h2>
      <p>Enregistre une séance réalisée pour voir ton premier point. La courbe apparaîtra dès le deuxième.</p>
      <button class="primary" data-a="page" data-id="plan">Voir le programme</button>
      <button class="secondary" data-a="log">Saisir une séance</button></section>`
    return
  }
  const metrics=Object.keys(measures)
  root.innerHTML=`<section class="panel padded trend">
    <div class="trendFilters">
      <label>Indicateur<select id="metric">${metrics.map(key=>`<option value="${key}">${measures[key][0]}</option>`).join('')}</select></label>
      <label id="exerciseFilter" hidden>Exercice<select id="exercise"></select></label>
      <label>Période<select id="period"><option value="0">Tout</option><option value="30">30 jours</option><option value="90">90 jours</option><option value="365">1 an</option></select></label>
    </div>
    <div id="trendBody"></div></section>`
  const get=id=>root.querySelector('#'+id)
  const metric=get('metric'),exercise=get('exercise'),period=get('period'),body=get('trendBody')
  function exercisesFor(key){
    const names=new Map()
    for(const log of done) for(const [id,m] of log.exercises){
      if(m[key]===null) continue
      const option=names.get(id)||{name:m.name,count:0}
      option.count++
      names.set(id,option)
    }
    return [...names].sort((a,b)=>b[1].count-a[1].count||a[1].name.localeCompare(b[1].name,'fr'))
  }
  if(exercisesFor('load')[0]?.[1].count>=2) metric.value='load'
  function render(){
    const key=metric.value,[title,unit,index]=measures[key]
    const byExercise=key==='load'||key==='reps'
    get('exerciseFilter').hidden=!byExercise
    if(byExercise){
      const previous=exercise.value
      const list=exercisesFor(key)
      exercise.replaceChildren(...list.map(([id,item])=>new Option(item.name,id)))
      if(list.some(([id])=>id===previous)) exercise.value=previous
      get('exerciseFilter').hidden=!list.length
    }
    const days=Number(period.value)
    const since=Date.parse(today)-(days-1)*86400000
    const points=[]
    for(const log of done){
      const day=Date.parse(log.date)
      if(days&&(day<since||log.date>today)) continue
      const value=byExercise?log.exercises.get(exercise.value)?.[key]:
        key==='sessions'?points.length+1:numeric(log.fields[index])
      if(Number.isFinite(value)) points.push({...log,value})
    }
    if(!points.length){
      body.innerHTML=`<div class="noPoints"><h2>Aucune mesure</h2><p>${days?'Essaie une période plus longue.':'Renseigne cet indicateur dans un bilan de séance réalisée.'}</p>
        <button class="secondary" data-a="page" data-id="logs">Voir le suivi</button></div>`
      return
    }
    const last=points.length-1,values=points.map(p=>p.value)
    const peak=Math.max(...values),bottom=Math.min(...values)
    const diff=values[last]-values[0]
    const format=v=>number.format(v)+' '+(key==='sessions'&&v===1?'séance':unit)
    const scale=key==='energy'||key==='rpe'
    const step=key==='reps'||key==='sessions'?1:.5
    const padding=Math.max(step,(peak-bottom)*.16)
    const lo=scale||key==='sessions'?0:Math.max(0,Math.floor((bottom-padding)/step)*step)
    const hi=scale?10:Math.max(lo+step,Math.ceil((peak+(key==='sessions'?0:padding))/step)*step)
    const x=i=>last?i*100/last:50
    const y=v=>100*(hi-v)/(hi-lo)
    const line=values.map((v,i)=>x(i).toFixed(3)+','+y(v).toFixed(3)).join(' ')
    const ticks=last>=2&&last%2===0?[0,last/2,last]:last?[0,last]:[0]
    const hint=key==='sessions'?'Cumul des séances réalisées sur la période.':byExercise?
      'Meilleure valeur par séance pour cet exercice, d’après les séries et le repère du bilan.':'Une mesure par séance réalisée. Les valeurs manquantes sont ignorées.'
    body.innerHTML=`<div class="trendHead"><div><p>${esc(byExercise?exercise.selectedOptions[0].text:title)}</p>
      <strong id="trendValue"></strong></div>${last?`<div class="trendDiff">${diff>0?'+':''}${format(diff)}<small>sur la période</small></div>`:''}</div>
      <div class="plotWrap">
        <div class="scale" aria-hidden="true">${[hi,(hi+lo)/2,lo].map(n=>`<span>${number.format(n)}</span>`).join('')}</div>
        <div class="plot">
          <svg width="100%" height="100%" aria-hidden="true">
            <defs><linearGradient id="tint" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#d1ff44" stop-opacity=".28"/><stop offset="1" stop-color="#d1ff44" stop-opacity=".01"/></linearGradient></defs>
            ${[0,25,50,75,100].map(n=>`<line y1="${n}%" y2="${n}%" x2="100%" stroke="#393d37" stroke-dasharray="4 5"/>`).join('')}
            ${last?`<svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" overflow="visible">
              <polygon points="0,100 ${line} 100,100" fill="url(#tint)"/>
              <polyline points="${line}" fill="none" stroke="#d1ff44" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
            </svg>`:''}
            ${last<35?values.map((v,i)=>`<circle cx="${x(i)}%" cy="${y(v)}%" r="3.5" fill="#d1ff44"/>`).join(''):''}
            <line id="guide" y2="100%" stroke="#d1ff44" stroke-dasharray="3 4" opacity=".65"/>
            <circle id="spot" r="6" fill="#121511" stroke="#d1ff44" stroke-width="3"/>
          </svg>
          <input id="cursor" type="range" min="0" max="${last}" step="1" value="${last}" aria-label="Séance sur la courbe" ${last?'':'disabled'}>
        </div>
        <div class="dates">${ticks.map(i=>`<span>${shortDate(points[i].date)}</span>`).join('')}</div>
      </div>
      <div class="pointInfo"><button class="icon" id="prev" aria-label="Séance précédente">←</button>
        <div aria-live="polite"><b id="pointTitle"></b><p id="pointDate"></p></div>
        <button class="icon" id="next" aria-label="Séance suivante">→</button></div>
      <p class="trendHint">${last?hint:'Premier point enregistré. La prochaine mesure tracera la courbe.'}</p>
      <button class="secondary" id="trendSend" data-a="sharelog">Envoyer cette séance</button>`
    const cursor=get('cursor')
    function point(i){
      const item=points[i],cx=x(i)+'%'
      cursor.value=i
      cursor.setAttribute('aria-valuetext',dateLabel(item.date)+' · '+format(item.value))
      get('trendValue').textContent=format(item.value)
      get('pointTitle').textContent=item.fields[2]
      get('pointDate').textContent=dateLabel(item.date)+' · '+(i+1)+' / '+points.length
      get('spot').setAttribute('cx',cx)
      get('spot').setAttribute('cy',y(item.value)+'%')
      for(const attr of ['x1','x2']) get('guide').setAttribute(attr,cx)
      get('prev').disabled=i===0
      get('next').disabled=i===last
      get('trendSend').dataset.id=item.id
    }
    cursor.oninput=()=>point(Number(cursor.value))
    get('prev').onclick=()=>point(Number(cursor.value)-1)
    get('next').onclick=()=>point(Number(cursor.value)+1)
    point(last)
  }
  for(const filter of [metric,exercise,period]) filter.onchange=render
  render()
}
