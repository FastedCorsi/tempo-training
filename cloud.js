// Les jetons restent en mémoire et les destinations sont fixes.
const drive='https://www.googleapis.com/drive/v3/files'
const upload='https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id'
const mime='application/vnd.google-apps.spreadsheet'
const marker='tempo.bilan.v1'
const full='Les 200 lignes de suivi sont occupées. Vérifie le classeur avec ton coach.'
const conflict='La ligne a changé dans Google Sheets. Compare-la avec le bilan avant toute correction.'
const invalid='La feuille ou ses 12 colonnes ont changé. Envoi interrompu.'
const noEdit='Ce compte ne peut pas modifier le classeur. Demande le rôle Éditeur à ton coach.'
const expired='Connexion Google expirée. Reconnecte-toi pour continuer.'
const failure='Connexion interrompue. Vérifie le fichier avant de réessayer.'
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const fail=message=>{throw new Error(message)}
async function digest(value){
  const bytes=new TextEncoder().encode(JSON.stringify(value))
  const hash=await crypto.subtle.digest('SHA-256',bytes)
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
}
function sheetRow(fields) {
  if(!Array.isArray(fields)||fields.length!==12||!fields.every(v=>typeof v==='string'&&v.length<=32767)
    ||!fields[1]||!fields[2]||!/^\d{4}-\d\d-\d\d$/.test(fields[0])) fail('Vérifie les champs du bilan.')
  return fields.map((s,i)=>{
    if(!s) return null
    if(i===0) {
      const ms=Date.parse(s+'T00:00:00Z')
      if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==s) fail('Vérifie la date du bilan.')
      return ms/86400000+25569
    }
    if(![3,4,5,7,8,9].includes(i)) return s
    const n=Number(s.replace(',','.'))
    if(!Number.isFinite(n)) fail('Vérifie les nombres du bilan.')
    return n
  })
}
function cellValue(cell){
  if(!cell) return null
  const v=cell.userEnteredValue
  if(!v) return cell.effectiveValue?{computed:true}:null
  return v.numberValue??v.stringValue??v
}
function changeCells(sheetId,rowIndex,before,after) {
  // Seules les cellules modifiées sont ciblées. Conserver styles, notes et validations.
  return after.flatMap((v,columnIndex)=>{
    if(v===before[columnIndex]) return []
    const cell=v===null?{}:{userEnteredValue:typeof v==='number'?{numberValue:v}:{stringValue:v}}
    return [{updateCells:{start:{sheetId,rowIndex,columnIndex},rows:[{values:[cell]}],fields:'userEnteredValue'}}]
  })
}
export class GoogleSession {
  constructor(config,token,lifetime) {
    this.file=config.file
    this.token=token
    this.deadline=Date.now()+1000*(lifetime-30)
    this.controller=new AbortController()
    this.autoSheet=false
    this.autoDrive=false
    this.access=''
    this.queue=Promise.resolve()
  }
  get active(){return !!this.token&&Date.now()<this.deadline}
  close(){
    this.token=''
    this.controller.abort()
  }
  enqueue(task){
    const job=this.queue.then(task)
    this.queue=job.catch(()=>{})
    return job
  }
  async request(url,body,contentType='application/json',plain=false) {
    if(!this.active) fail(expired)
    const controller=new AbortController()
    const stop=()=>controller.abort()
    const timer=setTimeout(stop,25000)
    this.controller.signal.addEventListener('abort',stop)
    const headers={Authorization:'Bearer '+this.token}
    if(body) headers['Content-Type']=contentType
    try {
      const result=await fetch(url,{headers,method:body?'POST':'GET',body:body&&typeof body!=='string'?JSON.stringify(body):body,
        signal:controller.signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'})
      if(result.status===401) {this.close();fail(expired)}
      if(result.status===403) fail('Accès refusé par Google. Vérifie les droits du compte et les API du projet.')
      if(result.status===404) throw Object.assign(new Error('Fichier introuvable pour ce compte. Vérifie le partage.'),{status:404})
      if(result.status===429) fail('Google est occupé. Réessaie dans un instant.')
      if(!result.ok) fail('Google n’a pas confirmé l’opération. Vérifie le fichier avant de réessayer.')
      if(plain==='xlsx') return await result.blob()
      return plain?await result.text():await result.json()
    } catch(err) {
      if(err instanceof TypeError||err instanceof SyntaxError||controller.signal.aborted) fail(failure)
      throw err
    } finally {
      clearTimeout(timer)
      this.controller.signal.removeEventListener('abort',stop)
    }
  }
  async memberId(){
    const fields=this.remember?'permissionId,emailAddress':'permissionId'
    const profile=await this.request('https://www.googleapis.com/drive/v3/about?fields=user('+fields+')')
    if(!profile.user?.permissionId) fail('Compte Google non reconnu.')
    this.email=this.remember?profile.user.emailAddress:''
    return profile.user.permissionId
  }
  async dietWorkbook(fileId){
    if(!/^[\w-]{25,100}$/.test(fileId)||fileId===this.file) fail('Classeur de diète incorrect.')
    const type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    const base=drive+'/'+fileId
    const info=await this.request(base+'?supportsAllDrives=true&fields=id,mimeType,trashed,capabilities(canDownload)')
    if(info.id!==fileId||info.trashed||![mime,type].includes(info.mimeType)) fail('Classeur de diète introuvable.')
    if(info.capabilities?.canDownload===false) fail('Le téléchargement de cette diète est désactivé.')
    const url=info.mimeType===mime?base+'/export?mimeType='+encodeURIComponent(type):base+'?alt=media&supportsAllDrives=true'
    const blob=await this.request(url,undefined,undefined,'xlsx')
    return new File([blob],'Diete.xlsx',{type})
  }
  async checkAccess(){
    const file=await this.request(drive+'/'+this.file+'?supportsAllDrives=true&fields=id,mimeType,trashed,capabilities(canEdit)')
    if(file.id!==this.file||file.mimeType!==mime||file.trashed) fail('Le fichier attendu doit être un classeur Google Sheets actif.')
    this.access=file.capabilities?.canEdit?'edit':'read'
    if(this.access==='read') {
      this.autoSheet=false
      fail(noEdit)
    }
  }
  async readSheet(source){
    const base='https://sheets.googleapis.com/v4/spreadsheets/'+this.file
    const range="'"+source.tabs[3].replaceAll("'","''")+"'!A4:L204"
    const fields='spreadsheetId,sheets(properties(sheetId,title),data(startRow,rowData(values(userEnteredValue,effectiveValue))))'
    const [book,result]=await Promise.all([
      this.request(base+'?'+new URLSearchParams({ranges:range,fields})),
      this.request(base+'/developerMetadata:search',{dataFilters:[{developerMetadataLookup:{metadataKey:marker,visibility:'PROJECT'}}]})
    ])
    const tab=book.sheets?.[0]
    const grid=tab?.data?.[0]
    const sheetId=tab?.properties?.sheetId
    if(book.spreadsheetId!==this.file||tab?.properties?.title!==source.tabs[3]||!Number.isInteger(sheetId)||grid?.startRow!==3) fail(invalid)
    const row=index=>Array.from({length:12},(_,i)=>cellValue(grid.rowData?.[index-3]?.values?.[i]))
    if(!equal(row(3),source.logLabels)) fail(invalid)
    const markers=(result.matchedDeveloperMetadata||[]).map(({developerMetadata:m})=>{
      const location=m.location?.dimensionRange
      if(m.metadataKey!==marker||location?.dimension!=='ROWS'||location.sheetId!==sheetId) fail(invalid)
      const [id,rev,hash]=m.metadataValue.split('|')
      return {id,rev,hash,index:location.startIndex,metadataId:m.metadataId}
    })
    return {base,sheetId,row,markers}
  }
  async sendLog(source,entry) {
    if(entry?.value?.kind!=='log'||!/^([a-f0-9-]{36}|log-(s\d+|[a-f0-9-]{36}))$/.test(entry.value.syncId)) fail('Enregistre à nouveau le bilan avant de l’envoyer.')
    const {syncId,fields}=entry.value
    const after=sheetRow(fields)
    const hash=await digest(after)
    try {await this.checkAccess()} catch(err) {
      if(err.status===404) err.needsSelection=true
      throw err
    }
    const {base,sheetId,row,markers}=await this.readSheet(source)
    const linked=markers.filter(m=>m.id===syncId)
    if(linked.length>1) fail(conflict)
    const known=linked[0]
    let index=known?.index
    if(known&&(!Number.isInteger(index)||index<4||index>=204)) fail(conflict)
    for(let i=4;i<204;i++){
      const values=row(i)
      if(i!==known?.index&&values[0]===after[0]&&values[2]===after[2]) fail('Une séance de ce nom existe déjà à cette date dans le classeur. Vérifie la ligne '+(i+1)+'.')
      if(index===undefined&&values.every(v=>v===null)&&!markers.some(m=>m.index===i)) index=i
    }
    if(index===undefined) fail(full)
    const before=row(index)
    if(known) {
      if(known.hash!==await digest(before)) fail(conflict)
      if(equal(before,after)) return index+1
      if(!entry.history.includes(known.rev)) fail(conflict)
    }
    // Une création concurrente au même emplacement échoue sur l’identifiant unique.
    // Les métadonnées sont liées à la ligne, sans ajouter de colonne au classeur.
    const metadataValue=[syncId,entry.rev,hash].join('|')
    const requests=changeCells(sheetId,index,before,after)
    if(known) {
      requests.push({updateDeveloperMetadata:{
        dataFilters:[{developerMetadataLookup:{metadataId:known.metadataId}}],
        developerMetadata:{metadataValue},fields:'metadataValue'}})
    } else {
      requests.push({createDeveloperMetadata:{developerMetadata:{
        metadataId:1800000000+index,metadataKey:marker,metadataValue,visibility:'PROJECT',
        location:{dimensionRange:{sheetId,dimension:'ROWS',startIndex:index,endIndex:index+1}}
      }}})
    }
    await this.request(base+':batchUpdate',{requests})
    const saved=await this.readSheet(source)
    if(!saved.markers.some(m=>m.id===syncId&&m.index===index&&m.hash===hash&&m.rev===entry.rev)||!equal(saved.row(index),after))
      fail('Écriture non confirmée. Vérifie le classeur avant de réessayer.')
    return index+1
  }
  // Une copie par sauvegarde. Aucun remplacement ou effacement des copies précédentes.
  async backup(store,encrypted) {
    const tag=await digest(store)
    const boundary='tempo-'+crypto.randomUUID()
    const name='Tempo-'+new Date().toISOString().slice(0,19).replaceAll(':','-')+'Z.tempo'
    const metadata={name,appProperties:{tempo:tag},mimeType:'application/octet-stream'}
    const body=['--'+boundary,'Content-Type: application/json; charset=UTF-8','',JSON.stringify(metadata),
      '--'+boundary,'Content-Type: application/octet-stream','',encrypted,'--'+boundary+'--',''].join('\r\n')
    const saved=await this.request(upload,body,'multipart/related; boundary='+boundary)
    if(!saved.id||await this.download(saved.id)!==encrypted) fail('Copie non confirmée. Vérifie ton Drive.')
  }
  async copies(store) {
    const q="trashed=false and appProperties has { key='tempo' and value='"+await digest(store)+"' }"
    const query=new URLSearchParams({q,spaces:'drive',orderBy:'createdTime desc',pageSize:20,fields:'files(id,createdTime)'})
    return (await this.request(drive+'?'+query)).files||[]
  }
  async download(id) {
    if(!/^[a-zA-Z0-9_-]+$/.test(id)) fail('Copie introuvable.')
    return this.request(drive+'/'+id+'?alt=media',undefined,undefined,true)
  }
}
