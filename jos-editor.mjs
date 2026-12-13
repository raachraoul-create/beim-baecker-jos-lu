import {firebaseConfig,langs,slots,safeJpeg,original,baseline} from './jos-data.mjs';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,signOut,sendPasswordResetEmail,browserSessionPersistence,setPersistence} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import {getFirestore,doc,getDocFromServer,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';
const app=initializeApp(firebaseConfig), auth=getAuth(app), db=getFirestore(app), ref=doc(db,'josPublic','homepage');
const $=id=>document.getElementById(id), say=s=>$('note').textContent=s;
let draft=baseline(), initialRev=0, permitted=false, pending=0, changed=false;
const label=(s,n)=>{const l=document.createElement('label');l.textContent=s;l.append(n);return l;};
function mark(){changed=true;}
function repaint(){
  $('pictures').replaceChildren(); $('copy').replaceChildren();
  for(const k of slots){
    const f=document.createElement('fieldset'), legend=document.createElement('legend');legend.textContent=original[k].label;f.append(legend);
    const img=new Image(), file=document.createElement('input'), labelText=document.createElement('input');
    const old=draft[k];img.src=old.mode==='custom'?old.data:old.mode==='default'&&original[k].src?original[k].src:'data:,';
    img.alt=old.caption||original[k].label;img.hidden=old.mode==='hidden'||(old.mode==='default'&&!original[k].src);
    file.type='file';file.accept='image/jpeg,image/png,image/webp';labelText.maxLength=100;labelText.value=old.caption;labelText.placeholder='Zum Beispill: Eist neit Brout';labelText.disabled=old.mode!=='custom';
    labelText.addEventListener('input',()=>{draft[k].caption=labelText.value;mark();});
    file.addEventListener('change',async()=>{
      const f=file.files[0];if(!f)return;
      pending++;try{const data=await compress(f);draft[k]={mode:'custom',data,caption:labelText.value.trim()||original[k].label};mark();repaint();say('Foto prett. Späicher fir se op der Websäit ze weisen.');}catch{say('D’Foto konnt net geluede ginn. Probéier eng JPG-, PNG- oder WebP-Datei.');}finally{pending--;}
    });
    const del=document.createElement('button');del.type='button';del.className='secondary';del.textContent='Foto ewechhuelen';del.disabled=img.hidden;
    del.addEventListener('click',()=>{draft[k]={mode:'hidden',data:'',caption:''};mark();repaint();say('Foto ewechgeholl. D’Ännerung ass nach net verëffentlecht.');});
    const reset=document.createElement('button');reset.type='button';reset.className='secondary';reset.textContent='Original restauréieren';reset.hidden=!original[k].src||old.mode==='default';
    reset.addEventListener('click',()=>{draft[k]={mode:'default',data:'',caption:''};mark();repaint();});
    f.append(img,label('Foto dobäisetzen oder ersetzen',file),label('Kuerz Beschreiwung fir d’Foto',labelText),del,reset);$('pictures').append(f);
  }
  for(const l of langs){
    const f=document.createElement('fieldset'), legend=document.createElement('legend');legend.textContent={lb:'Lëtzebuergesch',de:'Deutsch',fr:'Français',pt:'Português'}[l];f.append(legend);
    for(const [k,max] of [['title',100],['body',1200]]){
      const inp=document.createElement(k==='title'?'input':'textarea');
      inp.maxLength=max;inp.value=draft[l][k];inp.placeholder='Eidel = Originaltext behalen';
      inp.addEventListener('input',()=>{draft[l][k]=inp.value;mark();});
      f.append(label(k==='title'?'Titel':'Text',inp));
    }
    $('copy').append(f);
  }
}
async function compress(file){
  if(file.size>15e6||!['image/jpeg','image/webp','image/png'].includes(file.type))throw Error();
  const url=URL.createObjectURL(file), img=new Image();
  try{img.src=url;await img.decode();if(img.width*img.height>80e6||!img.width||!img.height) throw Error();
    const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d',{alpha:false});
    for(const px of [1050,900,740,620]){
      const scale=Math.min(1,px/Math.max(img.width,img.height));
      canvas.width=Math.max(1,Math.round(img.width*scale)); canvas.height=Math.max(1,Math.round(img.height*scale));
      ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
      for(const q of [.8,.65,.52]){const data=canvas.toDataURL('image/jpeg',q);if(safeJpeg(data))return data;}
    }
    throw Error();
  }finally{URL.revokeObjectURL(url);}
}
$('login').addEventListener('submit',async e=>{e.preventDefault();try{await setPersistence(auth,browserSessionPersistence);await signInWithEmailAndPassword(auth,$('email').value.trim(),$('password').value);$('password').value='';}catch{say('D’Umeldung huet net geklappt. Iwwerpréif E-Mail a Passwuert.');}});
$('reset').addEventListener('click',async()=>{if(!$('email').reportValidity())return;try{await sendPasswordResetEmail(auth,$('email').value.trim());}catch{}say('Wann deng E-Mail fir dësen Zougang ageriicht ass, kriss du e Link. Kuck och am Spam.');});
$('leave').addEventListener('click',()=>signOut(auth));
onAuthStateChanged(auth,async user=>{
  permitted=false;$('editor').hidden=true;$('auth-box').hidden=!!user;
  if(!user){if(!changed)say('Mell dech mat denger E-Mail un.');return;}
  try{const a=await getDocFromServer(doc(db,'josEditorIds',user.uid));if(!a.exists())throw Error();
    const snap=await getDocFromServer(ref);
    if(auth.currentUser?.uid!==user.uid)return;
    const d=snap.data();initialRev=d?.updatedAt?.toMillis()||0;draft=baseline(d);changed=false;permitted=true;repaint();$('editor').hidden=false;say('Du bass ageloggt.');
  }catch{await signOut(auth);say('Dësen Zougang ass nach net fräigeschalt oder d’Verbindung feelt.');}
});
$('save').addEventListener('click',async()=>{
  if(!permitted||pending||!changed)return;
  if(!slots.every(k=>draft[k].mode!=='custom'||draft[k].caption.trim())){say('Gëff all neier Foto eng kuerz Beschreiwung.');return;}
  if(!confirm('Dës Ännerungen op der Websäit verëffentlechen?'))return;
  $('save').disabled=true; let saved=false;
  try{const p=baseline(draft);for(const l of langs){p[l].title=p[l].title.trim();p[l].body=p[l].body.trim();}
    await runTransaction(db,async t=>{const current=(await t.get(ref)).data();if((current?.updatedAt?.toMillis()||0)!==initialRev)throw Error('conflict');t.set(ref,{...p,updatedAt:serverTimestamp()});});
    saved=true;
    const check=(await getDocFromServer(ref)).data(); if(!check)throw Error();
    initialRev=check.updatedAt.toMillis();draft=baseline(check);changed=false;repaint();say('Ännerunge gespäichert.');
  }catch(err){say(saved?'Gespäichert, mee d’Kontroll huet net geklappt. Lued d’Säit nei.':err.message==='conflict'?'Een aneren huet d’Säit geännert. Lued d’Säit nei, fir näischt ze iwwerschreiwen.':'Net gespäichert. Probéier nach eng Kéier.');}
  finally{$('save').disabled=false;}
});
