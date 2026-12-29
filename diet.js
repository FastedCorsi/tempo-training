import {unzipSync,strFromU8} from './assets/fflate.js'
import {pack,unpack,seal,readChanges} from './vault.js?v=2'

const elements=(node,name)=>Array.from(node?.getElementsByTagNameNS('*',name)||[])
const text=(node,name)=>elements(node,name).map(t=>t.textContent).join('')
const invalid=()=>{throw Error('format')}
const maxBytes=2*1024*1024

// Lire les valeurs présentes dans le fichier, sans exécuter les formules ou charger de liens externes.
function display(cell,strings,formats,date1904){
  const value=text(cell,'v')
  const type=cell.getAttribute('t')
  if(type==='inlineStr') return text(cell,'t')
  if(!value) return elements(cell,'f').length?'Résultat à consulter dans Excel':''
  if(type==='s') return strings[Number(value)]??invalid()
  if(type==='b') return value==='1'?'VRAI':'FAUX'
  if(type&&type!=='n'||!Number.isFinite(Number(value))) return value
  const fmt=formats[Number(cell.getAttribute('s'))]||''
  const n=Number(value)
  const pattern=fmt.split(';')[0].replace(/"[^"]*"|\\./g,'')
  if(/[dyh]|m+:|:ss/i.test(pattern)){
    const date=new Date(Date.UTC(date1904?1904:1899,date1904?0:11,date1904?1:30)+Math.round(n*86400000))
    const parts=[]
    if(/[dy]/i.test(pattern)) parts.push(date.toLocaleDateString('fr-FR',{timeZone:'UTC'}))
    if(/[h:]/i.test(pattern)) parts.push(date.toISOString().slice(11,/s/i.test(pattern)?19:16))
    if(parts.length) return parts.join(' ')
  }
  const percent=pattern.includes('%')
  const digits=pattern.match(/\.([0#]+)/)?.[1]
  const decimals=digits?Math.min(12,digits.length):10
  const unit=fmt.match(/"([^"]+)"\s*$/)?.[1]||''
  return (percent?n*100:n).toLocaleString('fr-FR',{maximumFractionDigits:decimals})+(percent?' %':'')+unit
}
function parseBook(bytes){
  if(bytes.length>maxBytes) invalid()
  let total=0
  const files=unzipSync(bytes,{filter:entry=>{
    if(!/^xl\/(?:workbook\.xml|_rels\/workbook\.xml\.rels|styles\.xml|sharedStrings\.xml|worksheets\/sheet\d+\.xml)$/.test(entry.name)) return false
    total+=entry.originalSize
    if(total>18*1024*1024) invalid()
    return true
  }})
  function xml(name){
    if(!files[name]) return null
    const raw=strFromU8(files[name])
    if(/<!DOCTYPE|<!ENTITY/i.test(raw)) invalid()
    const doc=new DOMParser().parseFromString(raw,'application/xml')
    if(elements(doc,'parsererror').length) invalid()
    return doc
  }
  const book=xml('xl/workbook.xml')
  const date1904=['1','true'].includes(elements(book,'workbookPr')[0]?.getAttribute('date1904'))
  const rels=elements(xml('xl/_rels/workbook.xml.rels'),'Relationship')
  const strings=elements(xml('xl/sharedStrings.xml'),'si').map(item=>text(item,'t'))
  const style=xml('xl/styles.xml')
  const formats=new Map([[9,'0%'],[10,'0.00%'],[14,'dd/mm/yyyy'],[15,'dd/mm/yyyy'],[16,'dd/mm'],[17,'mmm-yy'],[18,'hh:mm'],[19,'hh:mm:ss'],[20,'hh:mm'],[21,'hh:mm:ss'],[22,'dd/mm/yyyy hh:mm']])
  for(const item of elements(style,'numFmt')) formats.set(+item.getAttribute('numFmtId'),item.getAttribute('formatCode'))
  const styles=elements(elements(style,'cellXfs')[0],'xf').map(x=>formats.get(+x.getAttribute('numFmtId')))
  const tabs=elements(book,'sheet').filter(s=>!['hidden','veryHidden'].includes(s.getAttribute('state')))
  if(!tabs.length) invalid()
  return tabs.map(tab=>{
    const ref=tab.getAttribute('r:id')||tab.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')
    const target=rels.find(r=>r.getAttribute('Id')===ref)?.getAttribute('Target')
    const sheet=xml(target?.startsWith('/')?target.slice(1):'xl/'+target)
    if(!sheet) invalid()
    const rows=[]
    for(const row of elements(sheet,'row')){
      if(['true','1'].includes(row.getAttribute('hidden'))) continue
      const cells=[]
      for(const cell of elements(row,'c')){
        const label=display(cell,strings,styles,date1904)
        if(!label.trim()) continue
        const column=cell.getAttribute('r')?.match(/^[A-Z]+/)?.[0]
        if(!column) invalid()
        cells.push([column,label])
      }
      if(cells.length) rows.push(cells)
    }
    return {title:tab.getAttribute('name'),rows}
  })
}
const storageKey=ref=>ref.store+'.nutrition.'+ref.role
export async function savedDiet(ref){
  const body=localStorage.getItem(storageKey(ref))
  const previous=body===null?localStorage.getItem(ref.legacyStore+'.nutrition.'+ref.role):null
  const value=body?await readChanges(ref.key,body):previous?await readChanges(ref.legacyKey,previous):ref.source.diet
  return value?.workbook?{...value,tabs:parseBook(unpack(value.workbook))}:null
}
export async function importDiet(ref,file,active){
  if(!file.name.toLowerCase().endsWith('.xlsx')||file.size>maxBytes) invalid()
  const bytes=new Uint8Array(await file.arrayBuffer())
  const tabs=parseBook(bytes)
  if(!tabs.some(t=>t.rows.length)) invalid()
  const value={workbook:pack(bytes),timestamp:Date.now()}
  const encrypted=await seal(ref.key,value)
  if(!active()) return
  localStorage.setItem(storageKey(ref),encrypted)
  return {...value,tabs}
}

export function sheetTable(sheet,esc){
  if(!sheet?.rows.length) return '<p class="padded">Aucune cellule renseignée sur cette feuille.</p>'
  const columns=[...new Set(sheet.rows.flatMap(row=>row.map(([key])=>key)))].sort((a,b)=>a.length-b.length||a.localeCompare(b))
  const body=sheet.rows.map(row=>{
    if(row.length===1&&row[0][0]===columns[0]&&columns.length>1)
      return '<tr class="dietSection"><td colspan="'+columns.length+'">'+esc(row[0][1])+'</td></tr>'
    const values=new Map(row)
    return '<tr>'+columns.map(c=>'<td>'+esc(values.get(c))+'</td>').join('')+'</tr>'
  }).join('')
  return '<div class="dietScroll" tabindex="0" role="region" aria-label="'+esc(sheet.title)+'"><table class="dietTable"><thead><tr>'+
    columns.map(c=>'<th scope="col">'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>'
}
