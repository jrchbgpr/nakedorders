/* ---- web app: open, new, save ---- */
function noFp(){ return JSON.stringify([T(S.customer),T(S.po),T(S.dwsSO),S.orderDate,S.shipDate,S.invDate,T(S.dc),S.del,S.wh||"",shipText(),lineText(),S.lines.map(l=>[l.qty,l.unit])]); }
const noHas=()=>!!(T(S.customer)||T(S.po)||T(S.dwsSO)||S.lines.length);
const noDirty=()=>S.savedFp?noFp()!==S.savedFp:noHas();
let noTouched=false, noBusy=false, noPass=false;
["pointerdown","keydown"].forEach(t=>document.addEventListener(t,()=>{ noTouched=true; },true));
window.__noReady=()=>!!(customers.length&&products.length&&syncReady);
window.__noDirty=noDirty;
window.__noSaved=()=>!!S.logKey;
let noReads=0;
window.__noReading=()=>noReads>0||$("btnUploadOpen").disabled;
const noRead=async f=>{ noReads++; try{ await f(); }finally{ noReads--; } };
const noCalm=()=>{ if(hdrMode==="done") hdrSync(); };
[["btnEmailDd","Email"],["btnDlDd","Download"],["btnViewPO","Preview"],["btnSku","Find SKU"]].forEach(([id,t])=>{ $(id).title=t; $(id).ariaLabel=t; });
let noEditing=false, noSnap="", noAgain=false;
window.__noNew=()=>{ noEditing=false; noCalm(); $("btnClear").click(); noPaint(); };
window.__noOpen=x=>{ try{ noEditing=false; noCalm(); status("inStatus","",""); rebuildFromLog(x); S.openedNote=`Opened ${T(x[2])} ${T(x[3])?"PO "+T(x[3]).replace(/^'/,""):""}.`; renderChecks();
  S.savedFp=noFp(); noTouched=false; const mine=S.logKey;
  setTimeout(()=>{ if(!noTouched&&S.logKey===mine){ S.savedFp=noFp(); scheduleSave(); } },900);
  noPaint(); return true; }catch(e){ console.error(e); return false; } };
window.__noSave=async()=>{
  if(!T(S.customer)||!(T(S.po)||T(S.dwsSO))) return "need";
  try{
    while(logBusy) await new Promise(r=>setTimeout(r,150));
    S.read=true;
    // keep what already happened to this order (sent, logged), so saving never turns it back into a draft
    const r=await mcp.callTool(GS,"get_values",{spreadsheetId:NSI_ID,range:`'${LOG_TAB}'!A2:Q4000`},{cache:false});
    const rows=(r.payload&&r.payload.values)||[]; const want=[S.logKey,logKeyOf(S.customer,S.po,S.dwsSO)].filter(Boolean);
    for(const k of want){ const hit=[...rows].reverse().find(x=>logKeyOf(x[2],x[3],x[4])===k);
      if(hit){ const fresh=!S.logKey;
        if(fresh&&S.incoming&&!/removed from recent/i.test(T(hit[1]))){ if(window.NO_READER) return "stay"; if(!(await window.parent.NO_APP.confirm("Replace Order?","Replace",true,`PO ${S.po} is already in Orders${T(hit[4])?" as "+T(hit[4]).replace(/^'/,""):""}. Saving replaces its details.`))) return "stay"; }
        const before=T(hit[1]).split(/\s*→\s*/).filter(v=>v&&!/removed from recent/i.test(v)&&!(noAgain&&v==="Cancelled")); S.steps=[...new Set([...before,...S.steps])]; S.logKey=k;
        if(!T(S.dwsSO)&&T(hit[4])){ let was={}; try{ was=JSON.parse(hit[16]||"{}"); }catch(e){} if(fresh||(was.soLocked&&!S.soFree)){ S.dwsSO=T(hit[4]).replace(/^'/,""); S.soLocked=!!was.soLocked; render(false); } }
        break; } }
    logNote=""; await writeLog();
    if(logNote||!S.logKey) return "fail";
    if(S.incoming&&!window.NO_READER){ const id=S.incoming; S.incoming=""; window.parent.NO_APP.incomingDone(id); }
    noEditing=false; noPaint();
    return "ok";
  }catch(e){ console.error(e); return "fail"; }
};
$("noSave").onclick=async()=>{ const b=$("noSave"); noBusy=true; b.disabled=true; b.textContent="Saving…";
  const res=await window.__noSave(); noBusy=false; b.disabled=false;
  if(res!=="stay") window.parent.NO_APP.toast(res==="ok"?"Saved":res==="need"?"Add a Customer and PO # or SO # First":"Couldn't Save"); };
// a saved order opens locked; Edit unlocks it, saving locks it again
const noOff=()=>S.steps.includes("Cancelled");
const noLocked=()=>!!S.logKey&&!noEditing;
const noZone=".cols3,#lines,#btnAdd,#btnWhDd,#whPop";
function noPaint(){
  const card=document.querySelector(".appCard"), lb=card.classList.contains("lbMode"), saved=!!S.logKey, lock=noLocked(), dirty=noDirty(), off=noOff();
  if(!window.NO_READER) window.parent.NO_APP.openKey(S.logKey||"",saved||lb?null:[T(S.dwsSO)||(window.__noReading()?"Reading…":"New Order"),[T(S.customer),T(S.po)].filter(Boolean).join(" "),S.incoming||""]);
  if(!window.NO_READER){ const n=window.parent.NO_APP.listOpen()?"Close":"Back"; if($("noList").title!==n){ $("noList").title=n; $("noList").ariaLabel=n; } $("noList").classList.toggle("back",n==="Back"); }
  const show=(id,on)=>{ const v=on&&!lb?"":"none"; if($(id).style.display!==v) $(id).style.display=v; };
  const t=lb?"Labels":[T(S.customer),T(S.po)?"PO "+T(S.po):T(S.dwsSO)].filter(Boolean).join(" ")||"New Order";
  if($("poTitle").textContent!==t){ $("poTitle").textContent=t; $("poTitle").title=t; }
  $("noState").hidden=lb||!off;
  $("stBox").classList.toggle("calm",hdrMode==="sync"&&!/not synced|stopped|couldn't|is off/i.test(lastSync));
  card.classList.toggle("noRO",lock); card.classList.toggle("noOff",off);
  if(!noBusy){ show("noSave",dirty&&!lock); $("noSave").textContent=saved?"Save Changes":"Save Order"; }
  show("noCancel",saved&&lock);
  $("noCancel").textContent=off?"Reopen Order":"Cancel Order"; $("noCancel").classList.toggle("bad",!off);
  show("noEdit",!off); $("noEdit").textContent=!saved?"Discard":lock?"Edit":dirty?"Discard":"Done"; $("noEdit").disabled=window.__noReading(); $("noEdit").classList.toggle("bad",!saved);
  $("btnClear").style.display=saved?"none":""; $("noDelete").style.display=saved?"":"none";
  document.querySelectorAll(noZone).forEach(z=>{ for(const n of [z,...z.querySelectorAll("input,select,button,label")]){
    if(n.classList.contains("soBtn")) continue;
    if(n.tagName==="INPUT"&&n.type!=="checkbox"){ if(n.id!=="fSO"&&n.readOnly!==lock) n.readOnly=lock; }
    else if(/^(SELECT|BUTTON|LABEL)$/.test(n.tagName)&&n.inert!==lock) n.inert=lock; } });
}
// when the tools sit in the title bar they keep their names unless the title would be cut
const noFit=()=>{ const root=document.documentElement, hdr=document.querySelector(".appCard > header"), t=$("poTitle"); root.classList.remove("noIcons");
  if(hdr.classList.contains("toolsUp")&&(t.scrollWidth>t.clientWidth+1||hdr.scrollWidth>hdr.clientWidth+1)) root.classList.add("noIcons"); };
new MutationObserver(noFit).observe(document.querySelector(".appCard > header"),{attributes:true,attributeFilter:["class"]});
new MutationObserver(noFit).observe($("poTitle"),{childList:true}); addEventListener("resize",noFit); new ResizeObserver(noFit).observe(document.querySelector(".hdrActions"));
// the title bar separates itself only once the page has scrolled beneath it
document.addEventListener("scroll",e=>{ if(e.target instanceof Element&&(e.target.matches(".appCard > .body")||e.target.id==="lb_body")) document.querySelector(".appCard > header").classList.toggle("lifted",e.target.scrollTop>2); },true);
setInterval(noPaint,300);
["pointerdown","mousedown","click","focus","focusin","keydown","beforeinput","input","change","drop"].forEach(t=>document.addEventListener(t,e=>{
  if(!noLocked()||!(e.target instanceof Element)||!e.target.closest(noZone)||e.target.closest(".soBtn")) return;
  if(t==="keydown"&&(e.key==="Tab"||e.metaKey||e.ctrlKey)) return;
  e.stopImmediatePropagation(); if(["keydown","beforeinput","drop"].includes(t)) e.preventDefault(); },true));
$("noList").onclick=()=>{ window.parent.location.hash="#/orders"; };
$("noEdit").onclick=async()=>{
  if(!S.logKey){ if(noDirty()&&!(await window.parent.NO_APP.confirm("Discard Order?","Discard",true,"","Keep Editing"))) return; window.__noNew(); window.parent.location.hash="#/orders"; return; }
  if(noLocked()){ noSnap=serialize(); noEditing=true; noPaint(); return; }
  if(noDirty()){ if(!(await window.parent.NO_APP.confirm("Discard Changes?","Discard",true,"","Keep Editing"))) return; restore(noSnap); render(true); scheduleSave(); }
  noEditing=false; noPaint(); };
$("noCancel").onclick=async()=>{ const A=window.parent.NO_APP, off=noOff(), key=S.logKey;
  if(!off&&(soBusy||soWaiting())) return A.toast("SO# Is Still Being Generated");
  if(!(await A.confirm(off?"Reopen Order?":"Cancel Order?",off?"Reopen Order":"Cancel Order",!off,off?"":"This only cancels it in NakedOrders. Cancel it in inFlow and SALES NSI too if it's there.",off?"Go Back":"Keep Order"))||S.logKey!==key) return;
  const was=[...S.steps]; if(off){ S.steps=S.steps.filter(x=>x!=="Cancelled"); noAgain=true; } else S.steps.push("Cancelled");
  const res=await window.__noSave(); noAgain=false;
  if(res!=="ok") S.steps=was;
  A.toast(res!=="ok"?"Couldn't Save":off?"Order Reopened":"Order Cancelled"); noPaint(); };
$("noDelete").onclick=async()=>{ const A=window.parent.NO_APP, key=S.logKey; $("menu").hidden=true;
  if(soBusy||soWaiting()) return A.toast("SO# Is Still Being Generated");
  if(!(await A.confirm("Delete Order?","Delete",true))||S.logKey!==key) return;
  const was=[...S.steps]; S.steps.push("Removed from Recent");
  if((await window.__noSave())!=="ok"){ S.steps=was; return A.toast("Not Deleted"); }
  window.__noNew(); window.parent.location.hash="#/orders"; A.toast("Deleted"); };
// loading another PO over unsaved work asks first
document.addEventListener("click",e=>{ const t=e.target.closest&&e.target.closest("#btnUploadOpen,#btnRecent"); if(!t||noPass||!noDirty()) return;
  e.preventDefault(); e.stopImmediatePropagation();
  window.parent.NO_APP.leave().then(ok=>{ if(ok){ noPass=true; t.click(); noPass=false; } }); },true);
window.addEventListener("beforeunload",e=>{ if(noDirty()){ e.preventDefault(); e.returnValue=""; } });
/* ---- web app: SO # from inFlow ---- */
const noApp=()=>window.parent.NO_APP;
const noIc=d=>`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
{ const f=$("fSO"), w=el("div",{className:"soWrap",id:"soWrap"}); f.replaceWith(w);
  w.append(f, el("button",{type:"button",className:"soBtn",id:"soEdit",title:"Edit SO #",ariaLabel:"Edit SO #",hidden:true,innerHTML:noIc("M4 20h4L19 9l-4-4L4 16zM13 7l4 4")}),
    el("button",{type:"button",className:"soBtn",id:"soGen",title:"Generate SO#",ariaLabel:"Generate SO#",hidden:true,innerHTML:noIc("M10.500 4.500l1.700 4.800 4.800 1.700-4.800 1.700-1.700 4.800-1.700-4.800L4 11l4.800-1.700zM18 3v4M16 5h4M18.500 16v4M16.500 18h4")})); }
let soJob=null, soBusy=false, soPolling=false, soToldFor="";
const soWaiting=()=>!!(S.soJob && !T(S.dwsSO) && (!soJob || soJob.id!==S.soJob || soJob.status==="queued" || soJob.status==="working"));
function soPaint(){
  const f=$("fSO"), g=$("soGen"), e=$("soEdit"), locked=!!(S.soLocked&&T(S.dwsSO)), wait=soBusy||soWaiting(), failed=!wait&&!T(S.dwsSO)&&soJob&&soJob.id===S.soJob&&soJob.status==="error";
  f.readOnly=locked||wait||noLocked(); f.classList.toggle("soLocked",locked); f.placeholder=wait?"Generating…":"SO-000000";
  e.hidden=!locked||noOff();
  g.hidden=noOff()||!!T(S.dwsSO)||S.source!=="po"||!(S.lines.length||wait);
  g.classList.toggle("busy",wait); g.classList.toggle("bad",!!failed);
  const tip=wait?"Stop Waiting":failed?(soJob.message||"Didn't Finish"):"Generate SO#"; if(g.title!==tip){ g.title=tip; g.ariaLabel=tip; }
  for(const id of ["mSO","dwsSO"]){ const n=$(id); if(n) n.readOnly=locked; }
}
async function soPoll(){
  if(soPolling||!S.soJob||T(S.dwsSO)||(soJob&&soJob.id===S.soJob&&soJob.status==="error"&&soToldFor===S.soJob&&Date.now()-soJob.checked<30000)) return;
  soPolling=true; const id=S.soJob;
  try{
    const r=await noApp().sb.from("import_jobs").select("id,status,so,message,updated_at").eq("id",id).maybeSingle();
    if(r.error||S.soJob!==id) return;
    if(!r.data){ if(!soBusy) soJob={id,status:"error",message:"Didn't Start",checked:Date.now()}; return; }
    const j={...r.data,checked:Date.now()}, quiet=Date.now()-new Date(j.updated_at).getTime();
    if(j.status==="queued"&&quiet>10*60000){ j.status="error"; j.message="Grok Bot hasn't started"; }
    if(j.status==="working"&&quiet>45*60000){ j.status="error"; j.message="Grok Bot didn't answer. Check inFlow"; }
    soJob=j;
    if(j.status==="done"&&!T(S.dwsSO)){
      const clean=!noDirty();
      S.dwsSO=j.so; S.soLocked=true; S.soFree=false; render(false);
      if(clean) S.savedFp=noFp();   // the server already saved the SO # on the order
      scheduleSave(); noApp().toast(`${j.so} Added`);
    } else if(j.status==="error"&&soToldFor!==id){ soToldFor=id; if(j.message!=="Stopped") noApp().toast(j.message||"Didn't Finish"); }
  }catch(e){ console.warn(e); } finally{ soPolling=false; soPaint(); }
}
setInterval(soPaint,300);
if(!window.NO_READER) setInterval(()=>{ if(!document.hidden) soPoll(); },4000);
$("soEdit").onclick=async()=>{ const was=S.dwsSO;
  if(!(await noApp().confirm("Edit SO #?","Proceed",false,`If you change ${was}, it might not match the inFlow records.`))||S.dwsSO!==was) return;
  if(noLocked()){ noSnap=serialize(); noEditing=true; }
  S.soLocked=false; S.soFree=true; noPaint(); soPaint(); scheduleSave(); $("fSO").focus(); };
$("soGen").onclick=async()=>{
  if(soBusy) return;
  if(soWaiting()){ const id=S.soJob; if(await noApp().confirm("Stop Waiting?","Stop",true,"Grok Bot may have already imported this order. Check inFlow before you try again.")){ await noApp().api({action:"stop_so",id}).catch(()=>{}); soToldFor=id; if(soJob) soJob.checked=0; soJob={id,status:"error",message:"Stopped",checked:0}; soPaint(); } return; }
  if(!T(S.customer)||!T(S.po)) return noApp().toast("Add a Customer and PO # First");
  renderChecks(); if($("btnInflow").disabled) return noApp().toast(S.revised?"Already in inFlow":"Finish the Fix Items in Notes First");
  const again=soJob&&soJob.id===S.soJob&&soJob.status==="error";
  if(!(await noApp().confirm(again?"Try Again?":"Generate SO#?",again?"Try Again":"Generate",false,again?`${soJob.message||"The last try didn't finish"}. Check that PO ${S.po} isn't already in inFlow.`:`Grok Bot will import PO ${S.po} into inFlow.`))) return;
  soBusy=true; soPaint(); const old=S.soJob||"";
  try{
    const id=crypto.randomUUID(); S.soJob=id; S.soFree=false; soJob=null;
    const saved=await window.__noSave();
    if(saved!=="ok"){ S.soJob=old; if(saved!=="stay") noApp().toast("Couldn't Save"); return; }
    if(T(S.dwsSO)) return noApp().toast(`Already ${S.dwsSO}`);   // saving found that the order already has its SO #
    const lines=S.lines.map(l=>{ const k=lineCalc(l); return {sku:k.p?k.p.SKU:"",cases:k.cases,eaches:Math.round(k.ea||0)}; });
    const r=await noApp().api({action:"generate_so",id,key:S.logKey,po:T(S.po),customer:T(S.customer),filename:`inFlow_${safe(S.customer)}_PO${safe(S.po)}.csv`,csv:toCSV([INFLOW_HEAD,...inflowRows()]),expected:{lines,total:poTotal(),ship_date:S.shipDate,invoice_date:S.invDate}});
    if(r.error){ soJob={id,status:"error",message:r.message||"Didn't Start",checked:Date.now()}; soToldFor=id; noApp().toast(r.message||"Didn't Start"); }
    else noApp().toast("Generating SO#, please wait. This might take a few minutes.");
  }catch(e){ console.error(e); soJob=null; noApp().toast("No Connection"); }
  finally{ soBusy=false; soPaint(); }
};
/* ---- web app: a new order starts from the New Order window ---- */
const noStart=()=>{ window.__noNew(); status("inStatus","",""); };
window.__noMarkets=t=>{ const az=parseAmazon(t); return az?["CA","US"].filter(k=>az[k].length):[]; };
window.__noPdf=f=>{ noStart(); files=[f]; pasteMode=false; noRead(readPO); };
window.__noPick=f=>{ noStart(); noRead(()=>readPicklist(f)); };
window.__noPaste=async(text,sample,pick)=>{ const az=parseAmazon(text);
  if(az){ const mks=["CA","US"].filter(k=>az[k].length); noStart(); loadAmazon(pick||mks[0],az[pick||mks[0]]); return null; }
  noStart(); if(sample&&!nextSample) await loadCounter(); $("poText").value=text; $("chkSample").checked=sample; pasteMode=true; noRead(readPO); return null; };
/* ---- web app: POs sent in by Grok Bot ---- */
window.__noReadFile=async(file,incoming)=>{
  noEditing=false; $("btnClear").click(); S=blank(); files=[file]; pasteMode=false; await readPO();
  if(!S.read) return {ok:false,why:T($("inStatus").textContent)||"Couldn't Read"};
  S.incoming=incoming; noPaint(); return {ok:true};
};
// background reader: turns one PDF into a saved draft, or says why a person needs to look
window.__noDraft=async(file,incoming)=>{
  const r=await window.__noReadFile(file,incoming); if(!r.ok) return r;
  if(!T(S.customer)||!T(S.po)||!S.lines.length) return {ok:false,look:true,why:"Needs Review"};
  const q=await mcp.callTool(GS,"get_values",{spreadsheetId:NSI_ID,range:`'${LOG_TAB}'!A2:E4000`},{cache:false});
  const po=T(S.po).toUpperCase();
  if(((q.payload&&q.payload.values)||[]).some(x=>T(x[3]).replace(/^'/,"").toUpperCase()===po&&!/removed from recent/i.test(T(x[1])))) return {ok:false,look:true,why:"Possible Revision",po:S.po,customer:S.customer};
  for(let i=0;i<40&&!S.pdf;i++) await new Promise(z=>setTimeout(z,500));
  return (await window.__noSave())==="ok"?{ok:true,po:S.po,customer:S.customer}:{ok:false,why:"Couldn't Save"};
};
