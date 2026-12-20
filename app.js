const TABS=[['tasks','Tasks',vTasks],['time','Ledger',vTime],['insights','Insights',vInsights],['projects','Projects',vProjects],['export','Export',vExport],['settings','Settings',vSettings]];
function render(){
  fixCreated();fixStatus();
  $('#nav').innerHTML=TABS.map(([k,l])=>`<button data-tab="${k}" class="${tab==k?'on':''}">${l}${k=='settings'&&UPD.avail?' <span class="dot"></span>':''}</button>`).join('');
  const tv=TV&&task(TV);if(TV&&!tv)TV='';
  if(!tv)FM=false;
  $('#nav').style.display=tv?'none':'';
  $('#main').innerHTML=fileBanner()+(tv?(FM?vFocus(tv):vTaskDetail(tv)):TABS.find(t=>t[0]==tab)[2]());
  document.body.style.overflow=FM?'hidden':'';
  tbar();status();
}
TF.from=TF.to=today();
render();initDb();initFile();
