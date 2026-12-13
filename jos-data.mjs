export const firebaseConfig = Object.freeze({
  apiKey: 'AIzaSyAQrP8u-gtP9DFwHXWYkgGv6cwfvHRrfpo',
  authDomain: 'baecker-jos-inhaltspflege.firebaseapp.com',
  projectId: 'baecker-jos-inhaltspflege',
  appId: '1:522134544177:web:6413545504c7a1e1bbda10'
});
export const langs = ['lb','de','fr','pt'];
export const slots = ['bread','shop','extra1','extra2'];
export const safeJpeg = s => typeof s === 'string' && s.length <= 180000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(s);
export const original = {
  bread: {src:'images/brot/brot-02.webp',label:'Foto nieft „Iwwer eis“'},
  shop: {src:'images/neu/verkaufswagen-abend-baecker-jos.jpg',label:'Foto vum Verkafswon'},
  extra1: {src:'',label:'Zousätzlech Foto 1'},
  extra2: {src:'',label:'Zousätzlech Foto 2'}
};
export function baseline(d={}){
  const out={};
  for(const l of langs) out[l]={title: typeof d[l]?.title==='string'?d[l].title.slice(0,100):'', body:typeof d[l]?.body==='string'?d[l].body.slice(0,1200):''};
  for(const k of slots){
    const v=d[k]; const mode=v?.mode;
    out[k]=mode==='custom'&&safeJpeg(v.data)&&typeof v.caption==='string'&&v.caption.trim()
      ? {mode,data:v.data,caption:v.caption.trim().slice(0,100)}
      : {mode:mode==='hidden'?'hidden':'default',data:'',caption:''};
  }
  return out;
}
