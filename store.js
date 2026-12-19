const K='taskmaster.v1';
let LSOK=null,DBOK=null,DB=null,dbTried=false,dbTimer=null;
const BUILD='2026-12-16 a';
let S=load(), tab='tasks', F={st:'active',pr:'',pri:'',fo:''}, X={mode:'events',from:'',to:'',pr:'',bytask:false,bill:'',hide:{}}, TF={from:'',to:'',pr:'',cat:'',sub:'',task:'',q:'',bill:''}, PV='', TV='', PA=false, FM=false;

function load(){
  try{localStorage.setItem(K+'.t','1');localStorage.removeItem(K+'.t');LSOK=true}catch(e){LSOK=false}
  try{const s=JSON.parse(localStorage.getItem(K));if(s&&Array.isArray(s.tasks))return s}catch(e){}
  return {tasks:[],projects:[],folders:[],cats:[],entries:[],timer:null};
}
function save(){
  S.savedAt=Date.now();
  try{localStorage.setItem(K,JSON.stringify(S));LSOK=true}catch(e){LSOK=false}
  pushDb();status();
  if(typeof fileSync=='function')fileSync();
}
/* Account-level copy (only where the host provides the db capability) */
async function initDb(){
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
  try{
    if(window.claude&&claude.use){
      const db=await claude.use('db'),user=await claude.use('user'),id=user&&await user.id();
      if(db&&id){
        const c=db.collection('data/users/'+id),m=await c.doc('tk-meta').get();
        DB=c;DBOK=true;
        if(m.exists){
          const md=m.data();
          if((md.savedAt||0)>(S.savedAt||0)){
            let str='';
            for(let i=0;i<md.n;i++){const d=await c.doc('tk-'+i).get();str+=d.exists?d.data().s:''}
            const o=JSON.parse(str);
            if(o&&Array.isArray(o.tasks)){S=o;S.savedAt=md.savedAt;try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}render()}
          }else if((S.savedAt||0)>(md.savedAt||0))pushDb();
        }else if(S.tasks.length||S.entries.length||S.projects.length)pushDb();
      }
    }
  }catch(e){DB=null;DBOK=false}
  dbTried=true;status();
}
function pushDb(){
  if(!DB)return;
  clearTimeout(dbTimer);
  dbTimer=setTimeout(async()=>{
    try{
      const str=JSON.stringify(S),N=60000,n=Math.max(1,Math.ceil(str.length/N));
      for(let i=0;i<n;i++)await DB.doc('tk-'+i).set({s:str.slice(i*N,(i+1)*N)});
      await DB.doc('tk-meta').set({n,savedAt:S.savedAt});
      DBOK=true;
    }catch(e){DBOK=false}
    status();
  },800);
}
function status(){
  const w=document.getElementById('warn');if(w)w.hidden=!(LSOK===false&&dbTried&&!DBOK);
  const el=document.getElementById('sst');
  if(el)el.textContent='Saved to: '+([LSOK?'this browser':'',DBOK?'your Claude account':'',typeof FS!='undefined'&&FS.h&&!FS.msg?'the file '+FS.h.name:''].filter(Boolean).join(' and ')||'nowhere (storage is blocked in this view)')+'.';
}
