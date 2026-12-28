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
export async function unlock(code) {
  const normalized=code.toUpperCase().replace(/[-\s]/g,'')
  if(!/^[A-HJKMNP-TV-Z0-9]{30}$/.test(normalized)) return null
  const response=await fetch('./carnet.bin',{cache:'no-store',credentials:'omit',redirect:'error'})
  if(!response.ok) throw Error()
  const envelope=await response.json()
  if(envelope.format!==1) throw Error()
  const material=await crypto.subtle.importKey('raw',utf.encode(normalized),'PBKDF2',false,['deriveKey'])
  const slots=await Promise.all(envelope.slots.map(async slot=>{
    const kek=await crypto.subtle.deriveKey({name:'PBKDF2',salt:unpack(slot.salt),iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['decrypt'])
    return openBox(kek,slot.box,'tempo/access/1').catch(()=>null)
  }))
  const match=slots.find(Boolean)
  if(!match) return null
  const key=await crypto.subtle.importKey('raw',unpack(match.key),'AES-GCM',false,['encrypt','decrypt'])
  const source=await openBox(key,envelope.box,'tempo/content/1')
  const store='tempo.v1.'+envelope.slots[0].salt
  const snapshot=localStorage.getItem(store)
  const changes=snapshot ? await readChanges(key,snapshot) : {}
  return {key, store, source, changes, snapshot, role:match.role}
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
