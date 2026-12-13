import {firebaseConfig, baseline, langs, original, slots} from './jos-data.mjs';
let lang = () => {
  const values = [document.documentElement.lang,new URLSearchParams(location.search).get('lang')];
  try { values.unshift(localStorage.getItem('bbj_lang')); } catch {}
  return values.find(v=>langs.includes(v)) || 'lb';
};
const endpoint = 'https://firestore.googleapis.com/v1/projects/'+firebaseConfig.projectId+'/databases/(default)/documents/josPublic/homepage';
const unpack = fs => Object.fromEntries(Object.entries(fs||{}).map(([k,v])=>[k,v.mapValue?unpack(v.mapValue.fields):v.stringValue]));
fetch(endpoint,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(3800)}).then(r=>r.ok?r.json():null).then(doc=>{
  if(!doc?.fields)return;
  const d=baseline(unpack(doc.fields)), about=document.getElementById('about');
  if(!about)return;
  const copy={title:about.querySelector('[data-i18n="about_title"]'),body:about.querySelector('[data-i18n="about_text"]')};
  function renderCopy(){
    const t=d[lang()];
    for(const k of ['title','body']) if(copy[k]&&t[k]&&copy[k].textContent!==t[k])copy[k].textContent=t[k];
  }
  renderCopy();
  // Existing translations update these elements in place; only overwrite a language with a saved value.
  const watcher=new MutationObserver(renderCopy);
  for(const n of Object.values(copy)) if(n)watcher.observe(n,{characterData:true,childList:true,subtree:true});
  for(const k of slots){
    const v=d[k]; let img=original[k].src&&about.querySelector('img[src="'+original[k].src+'"]');
    if(v.mode==='hidden'&&img){(img.closest('figure')||img).hidden=true;img.style.display='none';returnSlot(k, img);continue;}
    if(v.mode!=='custom')continue;
    if(!img){
      const wrap=document.createElement('div');wrap.className='container';
      img=new Image();img.loading='lazy';img.style.cssText='width:100%;height:auto;max-height:520px;object-fit:contain;display:block;margin:12px auto;border-radius:18px';wrap.append(img);about.append(wrap);
    }
    img.src=v.data;img.alt=v.caption;
  }
  function returnSlot(k,img){if(k==='bread'){const badge=img.parentElement?.querySelector('.intro-badge');if(badge)badge.hidden=true;}}
}).catch(()=>{});
// A missing document, offline connection, or disabled rules leaves the original website intact.
