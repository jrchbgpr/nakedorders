/* ---- web app: open, new, save ---- */
function noFp(){ return JSON.stringify([T(S.customer),T(S.po),T(S.dwsSO),S.orderDate,S.shipDate,S.invDate,T(S.dc),S.del,S.wh||"",shipText(),lineText(),S.lines.map(l=>[l.qty,l.unit])]); }
const noHas=()=>!!(T(S.customer)||T(S.po)||T(S.dwsSO)||S.lines.length);
const noDirty=()=>S.savedFp?noFp()!==S.savedFp:noHas();
let noTouched=false, noBusy=false, noPass=false;
["pointerdown","keydown"].forEach(t=>document.addEventListener(t,()=>{ noTouched=true; },true));
window.__noReady=()=>!!(customers.length&&products.length&&syncReady);
window.__noDirty=noDirty;
window.__noSaved=()=>!!S.logKey;
window.__noNew=()=>{ $("btnClear").click(); };
window.__noOpen=x=>{ try{ status("inStatus","",""); rebuildFromLog(x); S.openedNote=`Opened ${T(x[2])} ${T(x[3])?"PO "+T(x[3]).replace(/^'/,""):""}.`; renderChecks();
  S.savedFp=noFp(); noTouched=false; const mine=S.logKey;
  setTimeout(()=>{ if(!noTouched&&S.logKey===mine){ S.savedFp=noFp(); scheduleSave(); } },900);
  return true; }catch(e){ console.error(e); return false; } };
window.__noSave=async()=>{
  if(!T(S.customer)||!(T(S.po)||T(S.dwsSO))) return "need";
  try{
    while(logBusy) await new Promise(r=>setTimeout(r,150));
    S.read=true;
    // keep what already happened to this order (sent, logged), so saving never turns it back into a draft
    const r=await mcp.callTool(GS,"get_values",{spreadsheetId:NSI_ID,range:`'${LOG_TAB}'!A2:Q4000`},{cache:false});
    const rows=(r.payload&&r.payload.values)||[]; const want=[S.logKey,logKeyOf(S.customer,S.po,S.dwsSO)].filter(Boolean);
    for(const k of want){ const hit=[...rows].reverse().find(x=>logKeyOf(x[2],x[3],x[4])===k);
      if(hit){ const before=T(hit[1]).split(/\s*→\s*/).filter(v=>v&&!/removed from recent/i.test(v)); S.steps=[...new Set([...before,...S.steps])]; S.logKey=k; break; } }
    logNote=""; await writeLog();
    return !logNote&&S.logKey?"ok":"fail";
  }catch(e){ console.error(e); return "fail"; }
};
$("noSave").onclick=async()=>{ const b=$("noSave"); noBusy=true; b.disabled=true; b.textContent="Saving…";
  const res=await window.__noSave(); noBusy=false; b.disabled=false;
  window.parent.NO_APP.toast(res==="ok"?"Saved":res==="need"?"Add a Customer and PO # or SO # First":"Couldn't Save"); };
setInterval(()=>{ const b=$("noSave"); if(noBusy) return;
  const show=noDirty()&&!document.querySelector(".appCard").classList.contains("lbMode");
  b.style.display=show?"":"none"; b.textContent=S.logKey?"Save Changes":"Save Order"; },300);
// loading another PO over unsaved work asks first
document.addEventListener("click",e=>{ const t=e.target.closest&&e.target.closest("#btnUploadOpen,#btnRecent"); if(!t||noPass||!noDirty()) return;
  e.preventDefault(); e.stopImmediatePropagation();
  window.parent.NO_APP.leave().then(ok=>{ if(ok){ noPass=true; t.click(); noPass=false; } }); },true);
window.addEventListener("beforeunload",e=>{ if(noDirty()){ e.preventDefault(); e.returnValue=""; } });
