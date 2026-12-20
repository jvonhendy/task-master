/* ---------- actions ---------- */
const A={
  stop(){stopTimer()},
  tm(id){const same=S.timer&&S.timer.taskId==id;stopTimer();if(!same)S.timer={taskId:id,start:new Date().toISOString()}},
  done(id){
    const t=task(id);if(!t)return;
    if(stOf(t)!='done')setStatus(t,'done');
    else if(t.waitUntil&&t.waitUntil>today())undoWait(t);
    else setStatus(t,t.prevStatus&&t.prevStatus!='done'?t.prevStatus:'active');
  },
  clockin(){if(S.clock)return;S.clock={start:new Date().toISOString()};punch('in')},
  clockout(){if(!S.clock)return;stopTimer();const sh={id:uid(),start:S.clock.start,end:new Date().toISOString()};S.shifts.push(sh);S.clock=null;punch('out',sh.id)},
  receipt(id){showReceipt(id)},
  editshift(id){shiftForm(id)},
  addshift(){shiftForm('new')},
  edit(id){taskForm(id)}, newtask(id,el){taskForm(null,el.dataset.pr)},
  psheet(){PS=!PS}, fpr(id){F.pr=id;F.fo='';PS=false}, fcol(id){CF[id]=!CF[id]}, fhide(){F.hide=!F.hide}, ffo(id){F.fo=id;F.pr='';PS=false},
  viewproj(id){PV=id}, backproj(){PV=''}, viewtask(id){TV=id}, backtask(){TV='';FM=false}, focusgo(id){TV=id;FM=true}, focus(){FM=true}, unfocus(){FM=false}, arch(id){const p=proj(id);p.archived=!p.archived}, toggarch(){PA=!PA},
  clrtf(){TF={from:'',to:'',pr:'',cat:'',sub:'',task:'',q:'',bill:''}}, addtime(id){timeForm(id)}, newtime(){timeForm()},
  deltask(id){del('Delete this task and its logged time?',()=>{S.tasks=S.tasks.filter(t=>t.id!=id);S.entries=S.entries.filter(e=>e.taskId!=id);if(TV==id)TV='';if(S.timer&&S.timer.taskId==id)S.timer=null})},
  delentry(id){S.entries=S.entries.filter(e=>e.id!=id)},
  newproj(){projForm()}, editproj(id){projForm(id)},
  delproj(id){del('Delete this project? Its tasks stay but lose the project.',()=>{S.projects=S.projects.filter(p=>p.id!=id);S.tasks.forEach(t=>{if(t.projectId==id)t.projectId=''})})},
  newfolder(){folderForm()}, editfolder(id){folderForm(id)},
  delfolder(id){del('Delete this folder? Its projects become unfiled.',()=>{S.folders=S.folders.filter(f=>f.id!=id);S.projects.forEach(p=>{if(p.folderId==id)p.folderId=''})})},
  addsign(){const v=$('#newsign').value.trim();if(!v)return;S.opt=S.opt||{};S.opt.signoffs=[...signList(),v]},
  delsign(id){S.opt=S.opt||{};S.opt.signoffs=signList().filter((_,i)=>i!=+id)},
  signreset(){if(S.opt)delete S.opt.signoffs},
  togtf(){S.opt=S.opt||{};S.opt.tfHide=!S.opt.tfHide},
  tftoday(){TF={from:today(),to:today(),pr:'',cat:'',sub:'',task:'',q:'',bill:''}},
  spage(id){SP=id},
  updgo(){location.reload()},
  async updcheck(){await checkUpdate(true);render()},
  togcat(id){S.opt=S.opt||{};const m=S.opt.catShut=S.opt.catShut||{};m[id]=!m[id]},
  addcat(){const v=$('#newcat').value.trim();if(v)S.cats.push({id:uid(),name:v,subs:[]})},
  delcat(id){del('Delete this category and its subcategories?',()=>{S.cats=S.cats.filter(c=>c.id!=id)})},
  addsub(id){const v=$('#ns_'+id).value.trim();if(v)cat(id).subs.push({id:uid(),name:v})},
  delsub(id,el){const c=cat(id);c.subs=c.subs.filter(s=>s.id!=el.dataset.sid)},
  backup(){dl('docket-backup.json',JSON.stringify(S,null,1),'application/json')},
  colall(){X.hide={}}, colnone(){allRows()[0].forEach(h=>{X.hide[h]=true})},
  csv(){const r=buildRows();if(!r[0].length)return;dl('docket-'+X.mode+'-'+today()+'.csv','\ufeff'+r.map(x=>x.map(csvCell).join(',')).join('\r\n'),'text/csv')},
};
let DLC=null;
try{if(window.claude&&claude.use)claude.use('downloads').then(d=>{DLC=d}).catch(()=>{})}catch(e){}
function dl(name,text,type){
  if(DLC){DLC.save({filename:name,data:text}).catch(()=>{});return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;
  document.body.appendChild(a);a.click();a.remove();
}
const csvCell=v=>{v=String(v??'');return /[",\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};

document.addEventListener('click',e=>{
  const el=e.target.closest('[data-a],[data-tab]');if(!el)return;
  if(el.dataset.tab){tab=el.dataset.tab;PV='';TV='';render();return}
  const f=A[el.dataset.a];if(f){f(el.dataset.id,el);save();render()}
});
document.addEventListener('change',e=>{
  const el=e.target,d=el.dataset;
  if(d.i){IR[d.i]=el.value;render()}
  else if(d.f){F[d.f]=el.value;render()}
  else if(d.col){X.hide[d.col]=!el.checked;render()}
  else if(d.x){X[d.x]=el.type=='checkbox'?el.checked:el.value;render()}
  else if(d.t){TF[d.t]=el.value;if(d.t=='cat')TF.sub='';render()}
  else if(d.p){setProp(d.id,d.p,el)}
  else if(d.ch=='anim'){S.opt=S.opt||{};S.opt.anim=el.checked;save()}
  else if(d.ch=='sign'){const l=[...signList()],v=el.value.trim();if(v)l[+d.id]=v;else l.splice(+d.id,1);S.opt=S.opt||{};S.opt.signoffs=l;save();render()}
  else if(d.ch=='tnotes'){const t=task(d.id);if(t){t.notes=el.value;save()}}
  else if(d.ch=='enote'){const en=S.entries.find(x=>x.id==d.id);if(en){en.note=el.value.trim();save()}}
  else if(d.ch=='cname'){cat(d.id).name=el.value.trim()||cat(d.id).name;save()}
  else if(d.ch=='sname'){const s=sub(d.id,d.sid);s.name=el.value.trim()||s.name;save()}
  else if(d.ch=='restore'&&el.files[0]){
    el.files[0].text().then(t=>{const o=JSON.parse(t);if(o&&Array.isArray(o.tasks)){S=o;save();render()}}).catch(()=>{});
  }
});

document.addEventListener('keydown',e=>{if(e.key=='Escape'&&FM&&!$('#dlg').open){FM=false;render()}});
