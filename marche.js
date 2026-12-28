const $=s=>document.querySelector(s), D=$('dialog'), I=n=>'<i data-lucide="'+n+'"></i>',icons=()=>lucide.createIcons(),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),key='marcheLS4',ids=Array.from({length:18},(_,i)=>'ABC'[i/6|0]+(1+i%6)),zone=id=>({A:'Allée centrale',B:'Aile gauche',C:'Aile droite'})[id[0]],time=()=>new Date().toLocaleString('fr-FR',{timeZone:'Africa/Lubumbashi',dateStyle:'short',timeStyle:'short'})
const admin=document.body.dataset.space==='admin',space=admin?'admin':'expo'
const config=window.MARCHE||{},valid=/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(config.url)&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.publishableKey)
const client=valid?window.supabase.createClient(config.url.replace(/\/$/,''),config.publishableKey,{auth:{storageKey:'noel-'+space+'-'+new URL(config.url).hostname,persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null
let db,u,page=0,sel='A1',zoom=1,channel=0,target=0,timer,identity,busy=false,ready=false,fetching=false,version=0,mode='login',guest=false
const logo=`<div class="line brand"><svg width="37" height="48" viewBox="0 0 40 50" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"><path d="M20 10L9 23H15L5 34H12L2 43H38L28 34H35L25 23H31Z M20 43V49"/><path d="M20 1V9M16 5H24M17 2L23 8M17 8L23 2"/></svg><div>Marché de Noël<small>${admin?'ADMINISTRATION':'LUBUMBASHI'}</small></div></div>`
function authScreen(next='login',msg=''){
 mode=admin&&next==='signup'?'login':next
 ready=false;guest=false;D.close();document.body.classList.add('auth');$('header').innerHTML=''
 let signup=mode==='signup',recover=mode==='forgot',reset=mode==='reset'
 $('main').innerHTML=`<div class=shell><div class=poster>${logo}<div class=copy><h2>${admin?'Le marché en un coup d’œil.':'Votre place au marché.'}</h2><p>${admin?'Suivez les réservations et accompagnez les exposants.':'Choisissez votre stand et retrouvez vos reçus à tout moment.'}</p></div></div>
 <section class=login><div class=kicker>${I(admin?'shield-check':'store')} ${admin?'Administration':'Espace exposant'}</div>
 <h1>${signup?'Créer mon compte':recover?'Mot de passe oublié':reset?'Nouveau mot de passe':'Connexion'}</h1>
 <p>${admin?'Accès réservé à l’équipe organisatrice.':signup?'Utilisez le nom de votre entreprise et une adresse e-mail accessible.':recover?'Recevez un lien pour choisir un nouveau mot de passe.':reset?'Choisissez un mot de passe unique.':'Retrouvez vos stands, vos messages et vos reçus.'}</p>
 <form class=stack onsubmit="event.preventDefault();authenticate(this)">
 ${signup?'<label>Entreprise<input name=company autocomplete=organization maxlength=80 required></label>':''}
 ${reset?'':'<label>Adresse e-mail<input name=email type=email autocomplete=username placeholder="nom@entreprise.cd" required></label>'}
 ${recover?'':`<label>Mot de passe<div class=eye><input type=password name=password autocomplete="${signup||reset?'new-password':'current-password'}" ${signup||reset?'minlength=10 placeholder="10 caractères minimum"':''} required><button class=clear type=button aria-label="Afficher ou masquer le mot de passe" onclick="let i=this.previousElementSibling;i.type=i.type==='password'?'text':'password'">${I('eye')}</button></div></label>`}
 <button class=primary ${client?'':'disabled'}>${signup?'Créer mon compte':recover?'Envoyer le lien':reset?'Enregistrer':'Se connecter'} ${I('arrow-right')}</button></form>
 <div role=status class=hint>${esc(msg||(!client?'Connexion en attente de la configuration Supabase.':''))}</div>
 <div class="bottom stack">${mode==='login'?btn('Mot de passe oublié ?', "authScreen('forgot')",'clear')+(admin?'':btn('Créer un compte exposant',"authScreen('signup')")):btn('Retour à la connexion',"authScreen()",'clear')}
 ${admin?'<a href="./index.html">Espace exposant</a>':!client?btn('Voir le plan des stands','showPlan()','clear'):''}</div></section></div>`;icons()
}
function hint(msg){if($('.hint'))$('.hint').textContent=msg;else toast(msg)}
async function authenticate(f){
 if(!client||busy)return
 const email=f.email?.value.trim(),password=f.password?.value,company=f.company?.value.trim()
 if(mode==='signup'&&!company)return hint('Indiquez le nom de votre entreprise.')
 const redirectTo=location.origin+location.pathname
 busy=true;f.querySelector('.primary').disabled=true;hint('Un instant…')
 try{
 let answer
 if(mode==='signup')answer=await client.auth.signUp({email,password,options:{data:{company},emailRedirectTo:redirectTo}})
 else if(mode==='forgot')answer=await client.auth.resetPasswordForEmail(email,{redirectTo:redirectTo+'?reset=1'})
 else if(mode==='reset')answer=await client.auth.updateUser({password})
 else answer=await client.auth.signInWithPassword({email,password})
 if(answer.error)throw answer.error
 if(mode==='forgot')return authScreen('login','Si ce compte existe, un lien sera envoyé par e-mail.')
 if(mode==='signup'&&!answer.data.session)return authScreen('login','Consultez votre boîte mail pour confirmer votre inscription, puis connectez-vous.')
 if(mode==='reset')history.replaceState({},'',location.pathname)
 await enter()
 }catch(e){hint(e.code==='invalid_credentials'?'E-mail ou mot de passe incorrect.':e.code==='email_not_confirmed'?'Confirmez votre e-mail avant de continuer.':e.code==='over_email_send_rate_limit'?'Trop de demandes. Réessayez dans quelques minutes.':e.code==='weak_password'?'Choisissez un mot de passe plus robuste.':e.message==='Espace non autorisé'?'Ce compte n’a pas accès à cet espace.':'Connexion impossible. Vérifiez votre connexion et la configuration du projet.')}
 finally{busy=false;f.querySelector('.primary').disabled=false}
}
async function enter(){
 const {data,error}=await client.rpc('marche_api',{action:'role',payload:{}})
 if(error)throw error
 if(data.admin!==admin){await client.auth.signOut({scope:'local'});authScreen('login','Ce compte n’a pas accès à cet espace.');return}
 identity=(await client.auth.getSession()).data.session?.user.email;await refresh();document.body.classList.remove('auth');ready=true;go(0)
}
function clearSession(){
 version++;identity=null;db=null;pending=null;ready=false;target=0;channel=0;D.innerHTML='';authScreen()
}
async function logout(){clearSession();await client.auth.signOut({scope:'local'})}
function profile(){
 if(guest)return location.reload()
 pop(admin?'Administration':'Mon compte','<h3>'+esc(me().name)+'</h3><small>'+esc(identity)+'</small>'+(!admin?btn(I('heart')+' Mes favoris',"pop('Mes favoris',list(me().fav))"):'')+btn('Se déconnecter','logout()','primary full'))
}
async function boot(){
 authScreen()
 if(!client)return
 client.auth.onAuthStateChange((ev,session)=>{
 if(ev==='SIGNED_OUT')clearSession()
 if(ev==='PASSWORD_RECOVERY')authScreen('reset')
 if(ev==='SIGNED_IN'&&ready&&session?.user.email!==identity)location.reload()
 })
 try{
 let {data:{session}}=await client.auth.getSession()
 if(new URLSearchParams(location.search).has('reset')){history.replaceState({},'',location.pathname);return session?authScreen('reset'):authScreen('forgot','Lien expiré. Demandez un nouveau lien.')}
 if(session)await enter()
 }catch{authScreen('login','Accès indisponible. Vérifiez votre compte et l’installation de la base.')}
}
function showPlan(){
 if(client||admin)return
 guest=true;u=0;db={users:[{name:'Visiteur',fav:[],alerts:[]}],stands:Object.fromEntries(ids.map(id=>[id,{price:200,blocked:['B2','B6','A4','C3','C5'].includes(id)}]))}
 document.body.classList.remove('auth');render()
 $('nav').remove();$('header .line:last-child').innerHTML=btn('Retour','location.reload()','');$('.tools button').remove()
}
const me=()=>db.users[u],S=id=>db.stands[id],own=id=>!admin&&S(id).owner===u,taken=id=>S(id).blocked||S(id).owner!=null,mine=()=>ids.filter(own),color=id=>own(id)?'#2269c3':taken(id)?'#cc4d45':'#13845c',status=id=>own(id)?'Mon stand':taken(id)?'Réservé':'Disponible',pill=id=>'<span class=pill style="--c:'+color(id)+'">'+status(id)+'</span>',btn=(txt,fn,cl='full')=>'<button type=button class="'+cl+'" onclick="'+fn+'">'+txt+'</button>',rule='<div class=rule></div>',title=(a,b)=>'<div class=row><h2>'+a+'</h2>'+b+'</div>'
function toast(t){$('#toast').textContent=t;$('#toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,3500)}
function pop(t,html){D.innerHTML='<div class="pad stack">'+title(t,btn(I('x'),'D.close()','clear'))+html+'</div>';if(!D.open)D.showModal();D.scrollTop=0;icons()}
function go(n){D.close();page=n;zoom=1;render();scrollTo(0,0)}
const picture=new Image()
picture.src='marche.jpg'
const coords=[[335,1148],[574,1148],[338,980],[571,980],[339,820],[570,820],[113,381],[230,381],[348,381],[111,650],[229,650],[346,650],[562,381],[680,381],[797,381],[563,650],[680,650],[797,650]]
function plan(){return `<div class=scene><div class=viewport><div class=terrain><canvas width=910 height=1230></canvas>${ids.map((id,i)=>{let [x,y]=coords[i];return `<button class=spot style="left:${(x-56)/9.1}%;top:${(y-268)/12.3}%" onclick="pick('${id}')" aria-label="Stand ${id} · ${status(id)}"></button>`}).join('')}</div></div><div class=legend>${['Disponible','Réservé','Mon stand'].slice(0,admin?2:3).map((l,i)=>'<span><b style="--c:'+['#13845c','#cc4d45','#2269c3'][i]+'"></b>'+l+'</span>').join('')}</div><div class=tools>${(admin?btn(I('scan-line'),'scan()','square'):btn(I('heart'),"pop('Mes favoris',list(me().fav))",'square'))+btn(I('plus'),'scaleMap(.5)','square')+btn(I('minus'),'scaleMap(-.5)','square')}</div></div>`}
function paint(){
let c=$('.terrain canvas');if(!c)return
if(!picture.naturalWidth){picture.onload=paint;return}
let g=c.getContext('2d');g.translate(0,-191)
g.drawImage(picture,0,0)
g.save();g.translate(0,520);g.scale(1,-1);g.drawImage(picture,0,260,910,40,0,260,910,72);g.restore()
g.save();g.translate(910,0);g.scale(-1,1);g.drawImage(picture,0,1220,117,201,0,1220,117,201);g.restore()
ids.forEach((id,i)=>{
let [x,y]=coords[i],w=i<2?65:57,h=i<2?88:78
let region=g.getImageData(x-w,y-h-191,w*2,h+28),d=region.data
for(let j=0;j<d.length;j+=4){
let r=d[j],v=d[j+1],b=d[j+2],dy=Math.floor(j/4/(2*w))-h,dx=Math.abs(j/4%(2*w)-w)
if(dy>10+dx*.38||dy< -h+dx*.33-3)continue
let red=r>v*1.24&&r>b*1.13&&b>v*.62,green=v>r*1.17&&v>=b*.91&&b>r*.94
if(!red&&!green)continue
let l=red?r*.75:v
if(own(id)){d[j]=l*.27;d[j+1]=l*.93;d[j+2]=l*1.7}
else if(taken(id)&&green){d[j]=l*1.34;d[j+1]=l*.42;d[j+2]=l*.4}
else if(!taken(id)&&red){d[j]=l*.24;d[j+1]=l;d[j+2]=l*.78}
}
g.putImageData(region,x-w,y-h-191)
if(id===sel||i===0){g.save();g.beginPath();g.moveTo(x-w,y-h+21);g.lineTo(x,y-h-3);g.lineTo(x+w,y-h+21);g.lineTo(x+w,y+h-4);g.lineTo(x-w,y+h-4);g.closePath();g.lineJoin='round';g.shadowColor='#ff9c00';g.shadowBlur=id===sel?13:0;g.strokeStyle=id===sel?'#ffb32d':'#dfd5c9';g.lineWidth=10;g.stroke();if(id===sel){g.strokeStyle='#fff8d2';g.lineWidth=4;g.stroke()}g.restore()}
})
g.resetTransform()
}
function scaleMap(z){let v=$('.viewport'),m=$('.terrain'),r=(v.scrollLeft+v.clientWidth/2)/v.scrollWidth,t=(v.scrollTop+v.clientHeight/2)/v.scrollHeight;zoom=Math.max(1,Math.min(3,zoom+z));m.style.width=zoom===1?'':v.clientWidth*zoom+'px';m.style.height=zoom*100+'%';v.scrollTo(r*v.scrollWidth-v.clientWidth/2,t*v.scrollHeight-v.clientHeight/2)}
function pick(id){sel=id;$('aside').innerHTML=details();paint();icons()}
function list(ids){return ids.map(id=>btn('<span>Stand '+id+'<small>'+zone(id)+' · '+S(id).price+' $</small></span>'+pill(id)+I('chevron-right'),"sel='"+id+"';go(0)")).join('')||'<p>Aucun stand pour le moment.</p>'}
function manageStand(){let s=S(sel);pop('Stand '+sel,s.owner!=null?account(sel):btn(s.blocked?'Rendre disponible':'Marquer comme réservé','D.close();blockStand()','primary full')+btn('Modifier le tarif','pricing()'))}
function details(){
let id=sel,s=S(id),active=me().fav.includes(id)
if(guest)return '<div class=strip><div><h2>Stand '+id+'</h2><small>Plan indicatif</small></div><b class=price>'+s.price+' $</b>'+btn('Retour','location.reload()','primary')+'</div>'
let action=admin?btn('Gérer','manageStand()','primary'):own(id)?btn(due(s)?'Solde':'Reçu',due(s)?'pay(sel)':'receipt(sel)','primary'):taken(id)?'':mine().length>=2?btn('Mes stands','go(1)',''):btn('Réserver','pay(sel)','primary')
return `<div class=strip><div aria-live="polite"><h2>Stand ${id}</h2><small style="color:${color(id)}">${status(id)}</small></div><b class=price>${s.price} $</b>${admin?'':`<button aria-label="Favori" aria-pressed="${active}" class="round ${active?'heart':''}" onclick="fav()">${I('heart')}</button>`}${action}</div>`
}
const paid=s=>s.pay.reduce((a,b)=>a+b.sum,0),due=s=>s.price-paid(s)
function account(id){let s=S(id);return `<div class="stack top"><b>${esc(db.users[s.owner].name)}</b><div class=row>Versé · ${paid(s)} $ <b>Solde · ${due(s)} $</b></div>${s.until&&due(s)?'<small>Échéance · '+s.until.split('-').reverse().join('/')+'</small>':''}${due(s)?admin?btn('Fixer une échéance',`deadline('${id}')`)+btn('Envoyer un rappel',`remind('${id}')`):btn('Régler le solde',`pay('${id}')`,'primary full'):''}${btn(I('qr-code')+' Reçu et code QR',`receipt('${id}')`)}</div>`}
function pay(id){let s=S(id),sum=own(id)?due(s):s.price;pop('Stand '+id,`<p>${zone(id)} · ${sum} $ à régler</p><form class=stack onsubmit="event.preventDefault();confirmPay('${id}',this)"><label>Montant<select name=amount><option value="${sum}">${own(id)?'Solde':'Paiement intégral'} · ${sum} $</option>${own(id)?'':'<option value="'+sum/2+'">Première tranche · '+sum/2+' $</option>'}</select></label><label>Mobile Money<select name=op><option>Orange Money</option><option>Airtel Money</option><option>M-Pesa</option></select></label><label>Numéro de téléphone<input type=tel name=phone placeholder="08X XXX XXXX" required pattern="(\\+?243|0)[0-9]{9}" oninput="this.value=this.value.replace(/ /g,'')" title="10 chiffres avec le zéro ou +243 et 9 chiffres"></label><small>Paiement simulé, aucun débit réel. Le numéro reste sur cet écran.</small><button class=primary>Continuer ${I('arrow-right')}</button></form>`)}
function confirmPay(id,f){let a=+f.amount.value,op=f.op.value,s=S(id),left=(own(id)?due(s):s.price)-a;pop('Confirmer le paiement',`<h3>Stand ${id} · ${op}</h3><p>${esc(f.phone.value)}</p><div class=row>À payer maintenant <b class=price>${a} $</b></div><div class=row>Solde après paiement <b>${left} $</b></div><p class=bubble>Simulation sans débit. Aucun code PIN requis.</p>${btn('Valider le paiement',`finish('${id}',${a},'${op}',${s.price},${own(id)})`,'primary full')+btn('Retour',`pay('${id}')`)}`)}
function receipt(id){let s=S(id),q=qrcode(0,'M');q.addData(s.code);q.make();pop('Reçu de réservation',`<div class=center><h3>Stand ${id} · ${zone(id)}</h3><p>${esc(db.users[s.owner].name)}</p>${q.createImgTag(6,24,'Code de réservation')}<small>${s.code}</small></div>${s.pay.map(p=>'<div class=row>'+p.op+' · '+p.date+'<b>'+p.sum+' $</b></div>').join('')}<b>Solde restant · ${due(s)} $</b><small>Simulation · Aucun débit réel</small>${btn('Imprimer / PDF','window.print()','primary full')+btn('Fermer','D.close()')}`)}
function pricing(){pop('Tarification',`<form class=stack onsubmit="event.preventDefault();setPrice(this)"><select name=area><option value=one>Stand ${sel}</option><option value=zone>${zone(sel)}</option><option value=all>Toutes les allées</option></select><label>Prix en dollars<input name=amount type=number required min=1 max=99999 value=${S(sel).price}></label><small>Les réservations avec versement conservent leur tarif.</small><button class=primary>Enregistrer</button></form>`)}
function messages(){let who=admin?target:u;return `<section class="narrow box pad stack"><div class=row>${['Annonces','Messages privés'].map((t,i)=>btn(t,'channel='+i+';render()',channel===i?'primary full':'full')).join('')}</div>
${channel&&admin&&target<0?'<p>Aucun exposant inscrit.</p>':channel&&admin?'<select aria-label="Exposant" onchange="target=+this.value;render()">'+db.users.map((v,i)=>v.admin?"":'<option value='+i+' '+(target===i?'selected':'')+'>'+esc(v.name)+'</option>').join('')+'</select>':''}
<p>${channel&&admin&&target<0?'':channel?'Conversation privée avec '+(admin?esc(db.users[who].name):'l’organisation'):'Communications de l’organisation à tous les exposants'}</p>
${channel&&admin&&target<0?'':channel||admin?'<form class=stack onsubmit="event.preventDefault();sendMsg(this)"><textarea required maxlength=1400 name=msg placeholder="'+(channel?'Écrire un message…':'Nouvelle annonce…')+'"></textarea><button class=primary>'+I('send')+(channel?'Envoyer':'Publier et notifier')+'</button></form>':''}
${(channel?db.chat.filter(m=>m.who===who):db.news).map(m=>'<div class="bubble '+(m.admin===admin?'mine':'')+'"><small>'+(m.admin?'Organisation':esc(db.users[m.who].name))+' · '+m.date+'</small>'+esc(m.text)+'</div>').join('')||'<small>Aucun message pour le moment.</small>'}</section>`}
function photos(){return `<section class="narrow stack"><div class="box pad stack"><h3>État du stand à la fermeture</h3><p>Chaque soir à 20 h, photographiez votre stand avant de partir. L’organisation pourra consulter la photo datée.</p>${admin?'':mine().length?`<select id=which aria-label="Stand">${mine().map(i=>'<option value='+i+'>Stand '+i+'</option>').join('')}</select><label class=btn>${I('camera')}Prendre une photo<input hidden type=file accept="image/*" capture=environment onchange="readImg(this,'photo')"></label>`:btn('Choisir mon stand','go(0)')}</div>${db.photos.filter(p=>admin||p.user===u).map(p=>`<div class="box pad stack"><b>Stand ${p.id} · ${esc(db.users[p.user].name)} · ${p.date}</b><img alt="État du stand" data-photo loading="lazy"></div>`).join('')}</section>`}
let pending
async function readImg(f,mode){if(!f.files.length)return;try{let pic=await createImageBitmap(f.files[0]),c=document.createElement('canvas'),k=Math.min(1,(mode==='photo'?900:1800)/Math.max(pic.width,pic.height));c.width=pic.width*k;c.height=pic.height*k;let ctx=c.getContext('2d');ctx.drawImage(pic,0,0,c.width,c.height);if(mode==='scan'){let code=jsQR(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height);return check(code?.data)}pending={id:$('#which').value,user:u,date:time(),src:c.toDataURL('image/jpeg',.68)};pop('Stand '+pending.id,'<img alt="Aperçu" src="'+pending.src+'">'+btn('Envoyer la photo','storePhoto()','primary full'))}catch{alert('Photo illisible. Réessayez avec une image nette.')}finally{f.value=''}}
function scan(){pop('Contrôle des accès',`<label class=btn>${I('scan-line')}Photographier le QR<input hidden type=file accept="image/*" capture=environment onchange="readImg(this,'scan')"></label><label class=btn>Importer une image<input hidden type=file accept="image/*" onchange="readImg(this,'scan')"></label><form class=stack onsubmit="event.preventDefault();check(this.ref.value.trim())"><input name=ref required placeholder="Référence du reçu"><button>Vérifier</button></form>`)}
async function check(code){try{await refresh()}catch{return pop('Contrôle impossible','Vérifiez la connexion.')}let i=ids.find(id=>code&&S(id).code===code);if(i)receipt(i);else pop('Code non reconnu','<p>Aucune réservation correspondante.</p>'+btn('Réessayer','scan()'))}
function render(){let tabs=['Plan','Mes stands','Messages','Fermeture'];if(admin)tabs[1]='Réservations';let a=admin?db:me();$('header').innerHTML=`<div class=bar><div class="line brand"><svg width="37" height="48" viewBox="0 0 40 50" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"><path d="M20 10L9 23H15L5 34H12L2 43H38L28 34H35L25 23H31Z M20 43V49"/><path d="M20 1V9M16 5H24M17 2L23 8M17 8L23 2"/></svg><div>Marché de Noël<small>${admin?'ADMINISTRATION':'LUBUMBASHI'}</small></div></div><nav>${tabs.map((t,i)=>btn(I(['map','store','message-circle','camera'][i])+t,'go('+i+')',i===page?'active':'')).join('')}</nav><div class=line>${btn(I('bell')+((a.alerts?.length||0)>(a.read||0)?'<i class=dot></i>':''),'alerts()','')+btn(admin?I('shield'):I('user-round'),'profile()','avatar')}</div></div>`;
$('header .avatar').setAttribute('aria-label','Mon compte');$('header .line:last-child button').setAttribute('aria-label','Notifications')
$('main').innerHTML=`<div class="row intro"><div>${admin?'<small>ADMINISTRATION</small>':''}<h1>${page?tabs[page]:'Plan des stands'}</h1>${page?'':'<p>'+(admin?'Gérez les tarifs et les disponibilités.':'Sélectionnez un emplacement pour réserver votre stand.')+'</p>'}</div>${admin?btn(I('scan-line')+' Scanner','scan()',''):page?'':btn(I('heart')+' Favoris'+(me().fav.length?' ('+me().fav.length+')':''),"pop('Mes favoris',list(me().fav))",'')}</div>`+(page===0?'<div class=layout>'+plan()+'<aside class=box>'+details()+'</aside></div>':page===1?reservations():page===2?messages():photos());icons();paint();if(page===3)loadPhotos()}
function reservations(){let arr=admin?ids.filter(i=>S(i).owner!=null):mine();return (admin?'<p>'+arr.length+' réservation(s) · '+arr.reduce((v,i)=>v+paid(S(i)),0)+' $ versés · '+arr.reduce((v,i)=>v+due(S(i)),0)+' $ restants</p>':'')+'<div class=grid>'+(arr.map(id=>'<section class="box pad">'+title('Stand '+id,'<b>'+S(id).price+' $</b>')+'<p>'+zone(id)+'</p>'+account(id)+'</section>').join('')||'<div class="box pad stack"><p>Aucune réservation enregistrée.</p>'+btn('Voir le plan','go(0)')+'</div>')+'</div>'}
const dateFR=s=>new Date(s).toLocaleString('fr-FR',{timeZone:'Africa/Lubumbashi',dateStyle:'short',timeStyle:'short'})
async function refresh(action='read',payload={}){
 const revision=++version
 const {data:r,error}=await client.rpc('marche_api',{action,payload:{...payload,space}})
 if(revision!==version)return false
 if(error){if(error.message==='Espace non autorisé'||error.code==='PGRST301')clearSession();throw error}
 if(!r||r.admin!==admin)throw Error('Accès refusé')
 let prev=db?.users[target]?.id
 let users=r.users.filter(v=>!v.admin||v.id===r.me)
 let index=id=>users.findIndex(v=>v.id===id)
 u=index(r.me)
 target=prev&&index(prev)>=0?index(prev):users.findIndex(v=>!v.admin)
 const alerts=(r.alerts||[]).map(a=>a.body+' · '+dateFR(a.date))
 const read=(r.alerts||[]).filter(a=>!a.unread).length
 Object.assign(users[u],{fav:r.fav||[],alerts,read})
 const stands=r.stands
 for(const b of r.bookings||[])Object.assign(stands[b.stand],{owner:index(b.owner_id),price:b.total,code:b.code,until:b.deadline,pay:b.pay.map(x=>({date:dateFR(x.created_at),op:x.operator,sum:x.amount}))})
 let chat=[],news=[]
 for(let m of r.messages||[])(m.recipient?chat:news).push({text:m.body,admin:m.from_admin,who:index(m.recipient),date:dateFR(m.created_at)})
 const photos=(r.photos||[]).map(x=>({id:x.stand,user:index(x.uid),date:dateFR(x.created_at),path:x.path}))
 db={users,stands,alerts,read,chat,news,photos}
 return true
}
async function commit(action,payload={},done=()=>{D.close();render()}){
 if(!ready||busy)return
 busy=true
 try{if(await refresh(action,payload))done()}
 catch(e){
 if(!ready)return
 D.close()
 let known=['Stand déjà réservé','Accès refusé','Tarif modifié','Deux stands maximum','Solde déjà réglé','Une réservation existe','Exposant introuvable']
 toast(known.includes(e.message)?e.message:'Enregistrement impossible. Vérifiez la connexion.')
 try{if(await refresh())render()}catch{}
 }finally{busy=false}
}
function finish(id,a,op,price,balance){commit(balance?'balance':'book',{stand:id,operator:op,price,half:a<price},()=>{sel=id;go(1);receipt(id)})}
function fav(){let on=!me().fav.includes(sel);commit('favorite',{stand:sel,on},()=>{pick(sel);toast(on?'Ajouté aux favoris':'Retiré des favoris')})}
function blockStand(){commit('block',{stand:sel,blocked:!S(sel).blocked})}
function setPrice(f){commit('price',{stand:sel,price:+f.amount.value,area:f.area.value})}
function deadline(id){pop('Échéance du solde',`<form class=stack onsubmit="event.preventDefault();commit('deadline',{stand:'${id}',day:this.day.value})"><label>Date limite<input type=date required name=day></label><button class=primary>Enregistrer</button></form>`)}
function remind(id){commit('remind',{stand:id},()=>{D.close();toast('Rappel envoyé')})}
function sendMsg(f){if(f.msg.value.trim())commit(channel?'message':'announce',{body:f.msg.value.trim(),to:db.users[target]?.id})}
function alerts(){pop('Notifications',me().alerts.map(t=>'<div class=bubble>'+esc(t)+'</div>').join('')||'<p>Aucune notification.</p>');commit('seen',{},()=>render())}
async function storePhoto(){
 if(!ready||busy||!pending)return
 const upload=pending,path=upload.id+'/'+crypto.randomUUID()+'.jpg'
 busy=true
 try{
 const blob=await (await fetch(upload.src)).blob()
 const {error}=await client.storage.from('marche-fermeture').upload(path,blob,{contentType:'image/jpeg'})
 if(error)throw error
 busy=false
 await commit('photo',{stand:upload.id,path},()=>{pending=null;go(3);toast('Photo enregistrée')})
 }catch{alert('Envoi impossible. Vérifiez le stockage et la connexion.')}finally{busy=false}
}
async function loadPhotos(){
 const photos=db.photos
 if(!photos.length)return
 const {data,error}=await client.storage.from('marche-fermeture').createSignedUrls(photos.map(p=>p.path),600)
 if(photos!==db?.photos||page!==3)return
 document.querySelectorAll('img[data-photo]').forEach((img,i)=>{
 let url=data?.[i]?.signedUrl
 if(error||!url)img.alt='Photo indisponible';else img.src=url
 })
}
setInterval(async()=>{
 if(!ready||busy||fetching||document.hidden||D.open||$('textarea:focus')||$('textarea')?.value)return
 fetching=true
 try{
 let old=JSON.stringify(db)
 if(await refresh()&&old!==JSON.stringify(db)&&!D.open&&!$('textarea')?.value&&!$('textarea:focus')){
 let view=$('.viewport'),x=view?.scrollLeft,y=view?.scrollTop,z=zoom
 render()
 if(page===0&&view&&z>1){zoom=1;scaleMap(z-1);$('.viewport').scrollTo(x,y)}
 }
 if(!admin&&mine().length){
 const t=new Date(Date.now()+7200000).toISOString(),day=t.slice(0,10)
 for(let id of mine())if(S(id).until&&S(id).until<=day&&due(S(id))&&!sessionStorage[u+id+day]){
 sessionStorage[u+id+day]='1';toast('Solde du stand '+id+' à régler')}
 if(t.slice(11,13)==='20'&&!sessionStorage[u+day]){sessionStorage[u+day]='1';toast('Pensez à photographier votre stand.')}
 }
 }catch{if(ready)toast('Actualisation indisponible.')}finally{fetching=false}
},15000)
boot()
