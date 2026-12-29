const utf = new TextEncoder()
const text = new TextDecoder()
export const unpack = str => Uint8Array.from(atob(str), c => c.charCodeAt(0))
export function pack(bytes) {
  let s = ''
  for (let i=0;i<bytes.length;i+=16384) s+=String.fromCharCode(...bytes.subarray(i,i+16384))
  return btoa(s)
}
async function openBox(key, body, context) {
  const blob=unpack(body)
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:blob.slice(0,12),additionalData:utf.encode(context)},key,blob.slice(12))
  return JSON.parse(text.decode(raw))
}
const purpose='tempo/changes/1'
export async function seal(key, changes) {
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf.encode(purpose)},key,utf.encode(JSON.stringify(changes)))
  const blob=new Uint8Array(12+encrypted.byteLength)
  blob.set(iv)
  blob.set(new Uint8Array(encrypted),12)
  return pack(blob)
}
export const readChanges=(key, body)=>openBox(key,body,purpose)
export async function configuration(){
  const response=await fetch('./carnet.bin',{cache:'no-store',credentials:'omit',redirect:'error'})
  if(!response.ok) throw Error()
  const envelope=await response.json()
  if(envelope.format!==2||!/^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(envelope.client)||
    !/^[\w-]{15,120}$/.test(envelope.accessFile)||!envelope.box||!envelope.picker) throw Error()
  return envelope
}
const importKey=encoded=>crypto.subtle.importKey('raw',unpack(encoded),'AES-GCM',false,['encrypt','decrypt'])
export async function unlock(envelope,account,active) {
  // Google Drive contrôle l'accès au fichier privé pour chaque nouvelle session.
  const member=await account.memberId()
  const access=await account.download(envelope.accessFile)
  if(!active()||!account.active) throw Error()
  const key=await importKey(access)
  const {source,legacy,athlete,coach}=await openBox(key,envelope.box,'tempo/content/2')
  const role=member===athlete?'athlete':member===coach?'coach':''
  if(!role||!member||!active()) throw Error('denied')
  const legacyKey=await importKey(legacy.key)
  const store='tempo.v2.'+envelope.accessFile
  const snapshot=localStorage.getItem(store)
  const result={key,store,source,legacyKey,legacyStore:legacy.store,changes:{},snapshot,role,member}
  if(snapshot!==null) result.changes=await readChanges(key,snapshot)
  else {
    // Conserver l'original. Ne jamais présenter un carnet vide si la reprise échoue.
    const previous=localStorage.getItem(legacy.store)
    if(previous!==null){
      const imported=await readChanges(legacyKey,previous)
      compare({},imported)
      await save(result,imported,()=>active()&&account.active&&localStorage.getItem(legacy.store)===previous)
      result.migrated=true
    }
  }
  return result
}
export async function restore(session,encrypted) {
  try{return await readChanges(session.key,encrypted)}
  catch{return readChanges(session.legacyKey,encrypted)}
}

export async function save(session,changes,active) {
  const encrypted=await seal(session.key,changes)
  const write=()=>{
    if(!active() || session.snapshot!==localStorage.getItem(session.store)) throw Error('stale')
    localStorage.setItem(session.store,encrypted)
    session.snapshot=encrypted
    session.changes=changes
  }
  if(navigator.locks) await navigator.locks.request(session.store,write)
  else write()
}
export function revision(value,...parents) {
  const history=parents.filter(Boolean).flatMap(p=>[p.rev,...p.history])
  return {rev:crypto.randomUUID(),history:[...new Set(history)],value}
}
// Les éditions indépendantes se cumulent. Deux versions divergentes nécessitent un choix.
export function compare(here,other) {
  const additions={},conflicts=[]
  for(const [id,entry] of Object.entries(other)) {
    if(!/^(profile|refs|(log-)?([se]\d+|[a-f0-9-]{36}))$/.test(id) || !Array.isArray(entry.history) || !entry.rev) throw Error()
    const own=here[id]
    if(!own || entry.history.includes(own.rev)) additions[id]=entry
    else if(own.rev!==entry.rev && !own.history.includes(entry.rev)) conflicts.push(id)
  }
  return {additions,conflicts}
}
