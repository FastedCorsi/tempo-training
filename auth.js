// Document temporaire retiré à la fin de la connexion ou de la sélection.
const button=document.querySelector('#authorize')
const scope='https://www.googleapis.com/auth/drive.file'
const send=message=>parent.postMessage(message,location.origin)
function load(url) {
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.onload=resolve
    script.onerror=reject
    script.src=url
    document.head.append(script)
  })
}
async function authorize(client,hint) {
  await load('https://accounts.google.com/gsi/client')
  const oauth=google.accounts.oauth2
  const provider=oauth.initTokenClient({
    client_id:client,scope,include_granted_scopes:false,
    ...(hint?{login_hint:hint,prompt:''}:{prompt:'select_account'}),
    callback:reply=>{
      if(!reply.error&&reply.access_token&&oauth.hasGrantedAllScopes(reply,scope))
        send({token:reply.access_token,lifetime:Number(reply.expires_in)})
      else send({error:'Autorisation refusée. Tes données restent sur cet appareil.'})
    },
    error_callback:()=>send({error:'Connexion interrompue. Autorise les fenêtres de Google puis réessaie.'})
  })
  button.disabled=false
  button.textContent='Se connecter avec Google'
  button.onclick=()=>{
    button.disabled=true
    button.textContent='Confirme dans la fenêtre Google…'
    try{provider.requestAccessToken()}catch{send({error:'Impossible d’ouvrir Google.'})}
  }
}
async function choose({client,picker,file,token,access}) {
  await load('https://apis.google.com/js/api.js')
  await new Promise((callback,onerror)=>gapi.load('picker',{callback,onerror,timeout:15000,ontimeout:onerror}))
  const api=google.picker
  const view=new api.DocsView(access?api.ViewId.DOCS:api.ViewId.SPREADSHEETS).setFileIds(file)
  const dialog=new api.PickerBuilder()
    .setOAuthToken(token).setAppId(client.split('-')[0]).setDeveloperKey(picker)
    .setOrigin(location.origin).setLocale('fr').setTitle(access?'Autoriser le fichier privé Tempo':'Choisir le classeur du coach')
    .enableFeature(api.Feature.NAV_HIDDEN).addView(view)
    .setCallback(result=>{
      if(result.action===api.Action.CANCEL) send({error:'Sélection annulée.'})
      if(result.action===api.Action.PICKED) send(result.docs?.length===1&&result.docs[0].id===file
        ?{selected:file}:{error:'Ce fichier ne correspond pas à la demande.'})
    }).build()
  dialog.setVisible(true)
}
async function start(event) {
  if(parent===window||event.origin!==location.origin||event.source!==parent||!event.data?.client) return
  removeEventListener('message',start)
  try {
    if(event.data.token) await choose(event.data)
    else await authorize(event.data.client,event.data.hint)
  } catch {send({error:'Chargement de Google impossible. Vérifie ta connexion et les paramètres de Tempo.'})}
}
addEventListener('message',start)
