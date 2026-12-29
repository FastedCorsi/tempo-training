import {zipSync,unzipSync,strFromU8,strToU8} from './assets/fflate.js'
import {unpack} from './vault.js?v=2'

const mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
export function download(bytes,name,type=mime) {
  const url=URL.createObjectURL(new Blob([bytes],{type}))
  const link=document.createElement('a')
  link.download=name
  link.href=url
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),20000)
}
const tags=(node,name)=>Array.from(node.getElementsByTagNameNS('*',name))
const child=(node,name)=>node.ownerDocument.createElementNS(node.namespaceURI,name)
const col=i=>String.fromCharCode(i+65)
const serial=iso=>iso?Date.parse(iso+'T00:00:00Z')/86400000+25569:''
const numeric=value=>/^\d+(?:[.,]\d+)?$/.test(value) ? Number(String(value).replace(',','.')) : value

function put(cell,value,style) {
  cell.replaceChildren()
  cell.removeAttribute('t')
  if(style!==undefined) cell.setAttribute('s',style)
  if(value==='' || value==null) return
  const isNum=typeof value==='number'
  const elem=child(cell,isNum?'v':'is')
  const target=isNum?elem:child(cell,'t')
  if(!isNum) {
    // Inline strings keep leading "=" and other user input literal in Excel.
    cell.setAttribute('t','inlineStr')
    elem.append(target)
    target.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve')
  }
  target.textContent=String(value).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'')
  cell.append(elem)
}
function result(doc,ref,formula,value) {
  const cell=doc.querySelector(`c[r="${ref}"]`)
  cell.setAttribute('t',typeof value==='number'?'n':'str')
  cell.querySelector('f').textContent=formula
  cell.querySelector('v').textContent=String(value)
}
function rowHeight(row,values,widths) {
  const lines=values.map((v,i)=>String(v??'').split('\n').reduce((n,line)=>n+Math.max(1,Math.ceil(line.length/widths[i])),0))
  const height=Math.max(...lines)
  if(height>1) {
    row.setAttribute('ht',Math.min(409,17*height+3))
    row.setAttribute('customHeight','1')
  }
}
function fillSheet(doc,rows,styles,widths,clearThrough,capacity) {
  const sheet=doc.querySelector('sheetData')
  const existing=new Map(tags(sheet,'row').map(row=>[+row.getAttribute('r'),row]))
  for(let i=0;i<Math.max(rows.length,clearThrough);i++) {
    const row=existing.get(i+5) || child(sheet,'row')
    if(!row.parentNode) {
      row.setAttribute('r',i+5)
      sheet.append(row)
    }
    const cells=new Map(tags(row,'c').map(c=>[c.getAttribute('r')[0],c]))
    const values=rows[i]||[]
    for(let j=0;j<widths.length;j++) {
      let cell=cells.get(col(j))
      if(!cell) {
        cell=child(row,'c')
        cell.setAttribute('r',col(j)+(i+5))
        const next=tags(row,'c').find(c=>c.getAttribute('r')[0]>col(j))
        row.insertBefore(cell,next||null)
      }
      put(cell,values[j],styles(j,i))
    }
    rowHeight(row,values,widths)
  }
  if(capacity && rows.length>capacity) {
    for(const [tag,attr] of [['autoFilter','ref'],['dataValidation','sqref'],['conditionalFormatting','sqref']]) {
      for(const rule of tags(doc,tag)) rule.setAttribute(attr,rule.getAttribute(attr).replaceAll(String(capacity+4),String(rows.length+4)))
    }
  }
}
function planRow(p) {
  const series=['name','sets','reps','load','tempo'].map(k=>p.moves.map(m=>'-'+m[k]).join('\n'))
  return [numeric(p.week),serial(p.date),p.title,p.day,p.block,...series,p.rest,numeric(p.rpe),numeric(p.rir),p.note]
}
function removeUnusedStrings(files,docs,xml) {
  const path='xl/sharedStrings.xml',shared=xml(path)
  const strings=tags(shared,'si'),used=new Map()
  let count=0
  for(const doc of docs) for(const c of doc.querySelectorAll('c[t="s"] v')) {
    const old=Number(c.textContent)
    if(!used.has(old)) used.set(old,used.size)
    c.textContent=String(used.get(old))
    count++
  }
  const sst=shared.documentElement
  sst.replaceChildren(...Array.from(used.keys(),idx=>strings[idx]))
  sst.setAttribute('count',count)
  sst.setAttribute('uniqueCount',used.size)
  files[path]=encode(shared)
}
const encode=doc=>strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'+new XMLSerializer().serializeToString(doc.documentElement))

// Construire un classeur neuf pour que les onglets, commentaires et métadonnées
// du classeur personnel ne puissent jamais accompagner les bilans sélectionnés.
export function reportWorkbook(labels,records) {
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
  const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const pkg='http://schemas.openxmlformats.org/package/2006'
  const files={}
  const add=(name,body)=>{files[name]=strToU8('<?xml version="1.0" encoding="UTF-8"?>'+body)}
  add('[Content_Types].xml',`<Types xmlns="${pkg}/content-types">
    <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
    <Default Extension="xml" ContentType="application/xml"/>
    <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
    <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
    <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
    </Types>`)
  add('_rels/.rels',`<Relationships xmlns="${pkg}/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`)
  add('xl/workbook.xml',`<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets><sheet name="SUIVI SEANCES" sheetId="1" r:id="rId1"/></sheets></workbook>`)
  add('xl/_rels/workbook.xml.rels',`<Relationships xmlns="${pkg}/relationships">
    <Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/>
    <Relationship Id="rId2" Type="${rel}/styles" Target="styles.xml"/></Relationships>`)
  add('xl/styles.xml',`<styleSheet xmlns="${ns}">
    <numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts>
    <fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFD1FF44"/><sz val="11"/><name val="Calibri"/></font></fonts>
    <fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF191B19"/></patternFill></fill></fills>
    <borders count="1"><border/></borders>
    <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
    <cellXfs count="4"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFill="1" applyFont="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
    <xf xfId="0" numFmtId="164" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top"/></xf></cellXfs>
    <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`)
  const widths=[16,17,26,14,15,14,31,17,17,13,22,68]
  const doc=new DOMParser().parseFromString(`<worksheet xmlns="${ns}">
    <sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
    <cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols>
    <sheetData/><autoFilter ref="A1:L${records.length+1}"/></worksheet>`,'application/xml')
  const rows=doc.querySelector('sheetData')
  for(const [i,values] of [labels,...records.map(record=>record.fields)].entries()){
    const row=child(rows,'row')
    row.setAttribute('r',i+1)
    row.setAttribute('ht',i?24:38)
    row.setAttribute('customHeight','1')
    if(i) rowHeight(row,values,widths)
    for(let j=0;j<12;j++){
      const cell=child(row,'c')
      cell.setAttribute('r',col(j)+(i+1))
      const v=values[j]??''
      put(cell,!i?v:j===0?serial(v):[3,4,5,7,8,9].includes(j)?numeric(v):v,!i?1:j===0?3:2)
      row.append(cell)
    }
    rows.append(row)
  }
  files['xl/worksheets/sheet1.xml']=encode(doc)
  return new File([zipSync(files,{level:6})],`Tempo-${records.length===1?'seance':'seances'}-${records[0].fields[0]}.xlsx`,{type:mime})
}

// Preserve the six original worksheets, comments, drawings, styles and relationships.
export function buildExcel(source,{profile,refs,plans,logs,library}) {
  const files=unzipSync(unpack(source.workbook))
  const xml=path=>new DOMParser().parseFromString(strFromU8(files[path]),'application/xml')
  const sheetPath=i=>'xl/worksheets/sheet'+(i+1)+'.xml'
  const docs=source.tabs.map((_,i)=>xml(sheetPath(i)))
  const [dash,athlete,program,journal,moves,settings]=docs
  const planned=plans.filter(p=>p.title).length
  const done=logs.filter(l=>l.fields[1]==='Réalisée')
  const last=Math.max(0,...done.map(l=>serial(l.fields[0])))
  const pEnd=Math.max(204,plans.length+4),lEnd=Math.max(204,logs.length+4)
  const dates=`'SUIVI SEANCES'!A5:A${lEnd}`,statuses=`'SUIVI SEANCES'!B5:B${lEnd}`
  result(dash,'B4',"'PROFIL ATHLETE'!B4",profile.B4)
  result(dash,'E4',"'PROFIL ATHLETE'!D4",profile.D4)
  result(dash,'B6',`COUNTA(PROGRAMMATION!C5:C${pEnd})`,planned)
  result(dash,'E6',`COUNTIF(${statuses},"Réalisée")`,done.length)
  result(dash,'B8','IFERROR(E6/B6,0)',planned?done.length/planned:0)
  result(dash,'E8',`IF(E6=0,"",_xlfn.MAXIFS(${dates},${statuses},"Réalisée"))`,last||'')
  for(const ref of source.profileKeys) {
    const value=['B5','B6','B9','D9'].includes(ref)?numeric(profile[ref]):profile[ref]
    put(athlete.querySelector(`c[r="${ref}"]`),value,17)
  }
  for(let n=4;n<=13;n++) rowHeight(athlete.querySelector(`row[r="${n}"]`),[profile['B'+n],profile['D'+n]],[26,31])
  const levels=athlete.querySelector('formula1')
  const lastLevel=4+refs[0].length
  if(lastLevel>4) levels.textContent=`INDIRECT("'PARAMETRES'!$A$5:$A$${lastLevel}")`
  else athlete.querySelector('dataValidations')?.remove()
  for(const rule of tags(program,'dataValidation')) {
    const ref=rule.getAttribute('sqref')
    if(ref.startsWith('J')) rule.setAttribute('sqref','L5:L204')
    if(ref.startsWith('K')) rule.setAttribute('sqref','M5:M204')
  }
  fillSheet(program,plans.map(planRow),j=>j===1?16:17,[9,14,13,12,17,28,10,13,13,18,11,13,12,33],4,200)
  // Keep the coach's single row per session readable when it contains a set-by-set report.
  const detailed=logs.some(({fields})=>fields[11]?.includes('\n'))
  if(detailed) journal.querySelector('col[min="12"][max="12"]').setAttribute('width','80')
  fillSheet(journal,logs.map(({fields})=>fields.map((v,i)=>i===0?serial(v):[3,4,5,7,8,9].includes(i)?numeric(v):v)),
    j=>j===0?16:17,[14,13,16,12,12,12,23,15,12,10,14,detailed?70:34],0,200)
  fillSheet(moves,library.map(e=>e.fields),()=>17,[15,24,22,18,15,42,30,27],8,100)
  const length=Math.max(...refs.map(values=>values.length))
  fillSheet(settings,Array.from({length},(_,i)=>refs.map(values=>values[i]||'')),(_,i)=>18+i%2,[18,26,22,23,24],10)
  const book=xml('xl/workbook.xml')
  const calc=book.querySelector('calcPr')
  for(const [k,v] of Object.entries({calcMode:'autoNoTable',fullCalcOnLoad:1,iterate:1,iterateCount:100,iterateDelta:0.001})) calc.setAttribute(k,v)
  for(const def of tags(book,'definedName')) {
    const id=Number(def.getAttribute('localSheetId'))
    const end={2:pEnd,3:lEnd,4:Math.max(104,library.length+4)}[id]
    if(end) def.textContent=def.textContent.replace(/\d+$/,String(end))
  }
  files['xl/workbook.xml']=encode(book)
  removeUnusedStrings(files,docs,xml)
  docs.forEach((doc,i)=>{files[sheetPath(i)]=encode(doc)})
  return zipSync(files,{level:6})
}
