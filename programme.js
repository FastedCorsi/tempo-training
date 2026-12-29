// Calendar days, independent of DST and the device's UTC offset.
const dayMs=86400000
const iso=ms=>new Date(ms).toISOString().slice(0,10)
const slotId=date=>'s'+date.replaceAll('-','')
const dayName=date=>new Date(date+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long'}).toUpperCase()
const byDate=(a,b)=>(a.date||'9999').localeCompare(b.date||'9999')

export function calendar(base,changes,plans,today){
  // The original workbook has three templates and an empty fourth line.
  const source=Object.entries(base).filter(([,p])=>p.kind==='plan'&&p.week==='1')
  const templates=source.map(([,p])=>p).filter(p=>p.title&&p.date&&p.moves.length).sort(byDate)
  const blank=source.find(([,p])=>!p.title&&!p.date&&!p.moves.length)?.[0]
  const start=Date.parse(templates[0]?.date)
  if(templates.length!==3||!blank||new Date(start).getUTCDay()!==1||
    !templates.every((p,i)=>Date.parse(p.date)===start+2*i*dayMs))
    return {plans,activeWeek:null}

  const offset=Math.max(0,Math.floor((Date.parse(today)-start)/(7*dayMs)))
  const result=plans.filter(p=>p.id!==blank||blank in changes)
  const occupied=new Map(result.filter(p=>p.date&&p.title).map(p=>[p.date,p]))
  const dated=result.filter(p=>p.date&&p.title)
  const weeks=new Set(Array.from({length:offset+4},(_,i)=>i))
  // Retain links to future sessions when restoring on a device with an earlier date.
  for(const {value} of Object.values(changes)){
    const id=value?.planId
    if(!/^s\d{8}$/.test(id)) continue
    const ms=Date.parse(id.slice(1,5)+'-'+id.slice(5,7)+'-'+id.slice(7))
    const index=Math.floor((ms-start)/(7*dayMs))
    if(index>offset+3) weeks.add(index)
  }
  for(const index of weeks){
    const week=String(index+1)
    const monday=start+index*7*dayMs
    const first=iso(monday),last=iso(monday+6*dayMs)
    let booked=dated.filter(p=>p.date>=first&&p.date<=last).length
    for(let slot=index===0?3:0;slot<4;slot++){
      const date=iso(monday+slot*2*dayMs)
      const id=index===0?blank:slotId(date)
      if(id in changes||occupied.has(date)||booked>=4) continue
      const repeat=slot===3
      const template=templates[(index+slot)%3]
      const model=repeat?occupied.get(first)||template:template
      const plan={...model,id,week,date,day:dayName(date),title:model.title+(repeat?'2':''),rotation:true,repeat}
      result.push(plan)
      occupied.set(date,plan)
      booked++
    }
  }
  return {plans:result.sort(byDate),activeWeek:String(offset+1)}
}

// Split only when all three columns agree on the two phases.
export function phases(move){
  const blocks=move.tempo.trim().match(/^(\d+)\s*top\s*sets?\s*[+,/]?\s*(\d+)\s*back[\s-]*offs?$/i)
  const loads=move.load.trim().match(/^(\d+(?:[.,]\d+)?)\s*kg\s*\/?\s*(\d+(?:[.,]\d+)?)\s*kg$/i)
  const reps=move.reps.trim().match(/^(\d+)\s*\/\s*(\d+)(?:\s*(?:à|[-–])\s*(\d+))?$/i)
  if(!blocks||!loads||!reps||!+blocks[1]||!+blocks[2]||+blocks[1]+ +blocks[2]!==+move.sets||
     !/^\d+$/.test(move.sets)||+move.sets>50||+reps[3]<+reps[2]) return null
  return [
    {sets:+blocks[1],kg:loads[1],reps:reps[1]},
    {sets:+blocks[2],kg:loads[2],reps:reps[3]?reps[2]+' à '+reps[3]:reps[2]}
  ]
}
export function target(move,index,split=phases(move)){
  if(!/^\d+$/.test(move.sets)||+move.sets>50||index>=+move.sets) return {}
  const phase=split?.[index<split[0].sets?0:1]
  const kg=phase?.kg??move.load.trim().match(/^(\d+(?:[.,]\d+)?)\s*(?:kg)?$/i)?.[1]
  const reps=phase?.reps??move.reps.trim()
  const timed=/\d\s*(?:s|sec|secondes?)\b/i.test(reps)
  if(move.timed!==undefined&&move.timed!==timed) return {kg}
  const count=reps.match(/^(\d+)\s*(?:s|sec|secondes?|rép(?:étitions?)?s?\.?)?$/i)?.[1]
  const range=reps.match(/^(\d+)\s*(?:à|[-–])\s*(\d+)\s*(?:s|sec|secondes?)?$/i)
  return {kg,count,range:range&&+range[1]<+range[2]?[range[1],range[2]]:null}
}

export function prepareMove(move){
  const timed=/\d\s*(?:s|sec|secondes?)\b/i.test(move.reps)
  const fixedSets=/^\d+$/.test(move.sets)&&+move.sets>0&&+move.sets<=50
  const split=phases(move)
  const results=Array.from({length:fixedSets?+move.sets:1},(_,index)=>{
    const {kg,count}=target(move,index,split)
    return {kg:'',count:'',suggested:{kg,count}}
  })
  return {...move,done:false,timed,results}
}
