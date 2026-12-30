"""Makes public/no/index.html from a copy of the NakedOrders page. NakedOrders' own code is unchanged apart from the
few additions below. Run: python3 tools/build.py"""
import pathlib
root = pathlib.Path(__file__).resolve().parent.parent
s = (root / "source/nakedorders-v188.html").read_text(encoding="utf-8")

def once(old, new):
    global s
    if s.count(old) != 1:
        raise SystemExit(f"expected exactly one match, found {s.count(old)}: {old[:60]}")
    s = s.replace(old, new)

# load the web app's tools before NakedOrders starts
once("<!doctype html><html><head>", '<!doctype html><html><head><script src="bridge.js"></script>')
# web app only: edits to an order are saved when Save is clicked; sending still records it by itself
once("lastSaved=body; lastRev=rev; retryN=0; if(S.logKey) scheduleLog(6000);", "lastSaved=body; lastRev=rev; retryN=0;")
once("scheduleSave(); if(S.logKey) scheduleLog(6000);\n}", "scheduleSave();\n}")
once("function logStep(step){ if(step && !S.steps.includes(step)) S.steps.push(step); scheduleLog(400); }",
     "function logStep(step){ if(step && !S.steps.includes(step)) S.steps.push(step); if(/emailed|logged to nsi|sent|added to dws/i.test(step||\"\")) scheduleLog(400); }")
once("const vals=[logRow()];", "const vals=[logRow()], savedNow=noFp();")
once('S.logKey=logKeyOf(S.customer,S.po,S.dwsSO); logTries=0; logNote="";', 'S.logKey=logKeyOf(S.customer,S.po,S.dwsSO); S.savedFp=savedNow; scheduleSave(); logTries=0; logNote="";')
once('<button role="menuitem" id="btnRecent">Recent POs</button>', '<button role="menuitem" id="btnRecent" style="display:none">Recent POs</button>')
once('<button role="menuitem" id="btnClear">Clear all</button>', '<button role="menuitem" id="btnClear">Clear all</button><button role="menuitem" id="noDelete" style="display:none">Delete Order</button>')
once('<span class="brand">Naked</span><span class="tape">Orders</span></h1>', 'New Order</h1><span id="noState" hidden>Cancelled</span>')
once('<h1 id="poTitle">', '<button class="btn iconbtn" id="noList" title="Close" aria-label="Close"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="x" d="M6 6l12 12M18 6L6 18"/><path class="b" d="M19 12H5M11 6l-6 6 6 6"/></svg></button><h1 id="poTitle">')
once('<td colspan="7" class="empty">Click PO Upload to load a PO.</td>', '<td colspan="6" class="empty">—</td>')
# each line shows our product name; the PO's own wording stays on hover, and in the small text when the line is flagged
once('<th>PO Line</th>', '<th>Product Name</th>')
once('el("td",{className:"desc"}, ln.desc||"—", el("small"', 'el("td",{className:"desc"}, el("span",{id:"ds"+i}), el("small"')
once('const ln=S.lines[i]; if(!ln||!$("cs"+i)) return; const k=lineCalc(ln);', 'const ln=S.lines[i]; if(!ln||!$("cs"+i)) return; const k=lineCalc(ln);\n  { const d=$("ds"+i), nm=T(ln.product).replace(/^[A-Z]{1,5}\\d+[A-Z]*\\s*[-–]\\s*/i,""); if(d){ d.textContent=nm||ln.desc||"—"; d.title=ln.desc?"PO: "+ln.desc:""; const mb=$("mb"+i); if(mb&&nm&&T(ln.desc)&&["bad","warn"].includes(lineCheck(ln)[0])) mb.textContent="PO: "+T(ln.desc)+(mb.textContent?" · "+mb.textContent:""); } }')
# flagged lines are tinted instead of having a Check column
once('el("td",{colSpan:7,className:"empty"', 'el("td",{colSpan:6,className:"empty"')
once('$("ck"+i).replaceChildren(iconEl(c, t.replace(/\\n(.)/g,(m,x)=>", "+x.toLowerCase())));', '{ const tr=$("ck"+i).parentElement, flag=c==="bad"||c==="warn"; tr.classList.toggle("flagBad",c==="bad"); tr.classList.toggle("flagWarn",c==="warn"); tr.title=flag?t.replace(/\\n(.)/g,(m,x)=>", "+x.toLowerCase()):""; }')
once('const ths=[...tbl.querySelectorAll("thead th")], r0', 'const ths=[...tbl.querySelectorAll("thead th")].filter(th=>th.offsetWidth), r0')
once('textContent:"Click PO Upload to load a PO."', 'textContent:"—"')
once('add("info","Click PO Upload to start."); return out;', 'return out;')
once('if(!out.length) out.push(["info","Click PO Upload to start."]);', '')
once('<button class="btn primary" id="btnUploadOpen">', '<button class="noTxt bad" id="noCancel" style="display:none">Cancel Order</button><button class="noTxt" id="noEdit" style="display:none">Edit</button><button class="btn primary" id="noSave" style="display:none">Save Changes</button>\n          <button class="btn primary" id="btnUploadOpen">')
once("</head>", "<style>@media(max-width:720px){#noSave{position:fixed;left:14px;bottom:14px;z-index:60;box-shadow:0 8px 24px rgba(0,0,0,.25)}}"
     ".soWrap{position:relative}.soWrap input{width:100%}.soWrap:has(.soBtn:not([hidden])) input{padding-right:40px}"
     ".soWrap input.soLocked{background:var(--line2)!important;color:var(--muted);cursor:default}"
     ".soBtn{position:absolute;right:6px;top:50%;width:28px;height:28px;margin-top:-14px;display:grid;place-items:center;border:0;padding:0;border-radius:8px;background:none;color:var(--muted);cursor:pointer;transition:opacity .25s,background .25s,color .25s}"
     ".soBtn[hidden]{display:none}.soBtn:hover{background:var(--line2);color:var(--ink)}.soLocked~.soBtn:hover{background:var(--line)}"
     "#soGen{color:var(--accent)}#soGen.bad{color:var(--bad)}"
     "#soGen.busy svg{display:none}#soGen.busy::before{content:'';width:14px;height:14px;border-radius:50%;border:2px solid var(--line);border-top-color:var(--accent,#0f766e);animation:soSpin .9s linear infinite}@keyframes soSpin{to{transform:rotate(360deg)}}"
     ".brandRow h1#poTitle{font:400 17px/1.3 var(--f-body);letter-spacing:0;margin-left:8px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#sysTxt,.lbHdrTxt{display:none!important}.stBox.calm{display:none}"
     "#noState{margin-left:10px;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600;background:var(--bad-bg);color:var(--bad);white-space:nowrap}#noState[hidden]{display:none}"
     ".noTxt{border:0;background:none;height:38px;padding:0 12px;border-radius:9px;font:400 14px var(--f-body);color:var(--accent);cursor:pointer;white-space:nowrap;transition:background .25s}.noTxt:hover{background:var(--line2)}.noTxt.bad{color:var(--bad)}"
     "header.toolsUp #noCancel{display:none!important}.secWrap,#btnUploadOpen{display:none!important}#noList{flex:none;border-color:transparent;background:none;margin-left:-8px}#noList:hover{background:var(--line2)}#noList path{transition:opacity .25s,transform .3s;transform-origin:center}#noList .b,#noList.back .x{opacity:0;transform:rotate(-45deg)}#noList.back .b{opacity:1;transform:none}"
     "html .appCard > header{flex-wrap:nowrap;box-sizing:border-box;height:52px;padding-block:0;border-bottom-color:transparent;box-shadow:none;transition:box-shadow .3s,border-color .3s}html .appCard > header.lifted{border-bottom-color:var(--line2);box-shadow:0 6px 14px -10px rgba(0,0,0,.28)}#noSave{font-weight:400}"
     "#ruleOrder,#ruleShip,#ruleInv{display:none}#lineTbl tr>:nth-child(6){display:none}#lineTbl tbody td{transition:background .3s}#lineTbl tr.flagBad td{background:var(--bad-bg)}#lineTbl tr.flagWarn td{background:var(--warn-bg)}"
     "html .wrap{grid-template-columns:minmax(0,1fr)}.appCard > header .brandRow,.appCard > header .brandRow > :has(#poTitle){min-width:0}#poTitle{min-width:0;flex:0 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.appCard > header .stBox{min-width:0;flex:0 99999 auto;overflow:hidden}"
     # the screen fits beside the list panel: tighter columns, and the tools become icons
     "html.noIcons header.toolsUp #btnEmailDd,html.noIcons header.toolsUp #btnDlDd,html.noIcons header.toolsUp #btnViewPO,html.noIcons header.toolsUp #btnSku{font-size:0;gap:3px}"
     "@media(max-width:1090px){html .wrap{min-width:716px}html .appCard>.body{padding-inline:12px}html .floatHeadPin{margin-inline:-12px}html .cols3 .col{padding:0 14px}html .cols3 .rule{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}html .cols3 .lblRow{min-width:0;gap:6px}"
     "html #lineTbl th:nth-child(2){width:112px}html #lineTbl th:nth-child(3){width:88px}html #lineTbl th:nth-child(4){width:92px}html #lineTbl th:nth-child(5){width:104px}html #lineTbl th:nth-child(7){width:36px}html #lineTbl th,html #lineTbl td{padding-inline:8px}}"
     ".noRO .cols3 input,.noRO .cols3 select{background:transparent!important;border-color:var(--line2)!important;cursor:default}.noRO .cols3 select{background-image:none!important}.noRO .custArrow,.noRO #btnAddr,.noRO .miniSw,.noRO #lines .x,.noRO #btnAdd{visibility:hidden}"
     ".noRO #lines select,.noRO #lines .skuIn{background-image:none!important}.noRO .skuCombo::after{display:none}.noRO #lines select,.noRO #lines input{border-color:transparent!important;background-color:transparent!important;cursor:default}.noOff #btnEmailDd{opacity:.4;pointer-events:none}"
     "</style></head>")
once('$("btnRecent").onclick=', (root / "tools/save.js").read_text(encoding="utf-8") + '$("btnRecent").onclick=')

# the background reader leaves the daily system check to the visible screen
once("async function dailyCheck(){", "async function dailyCheck(){ if(window.NO_READER) return;")

# wording that pointed at the Google Sheet
once("Check the NO Outbox tab in Customer Legend.", "Check the operations@ Sent folder.")
once("Check that its trigger is running (NO Outbox tab in Customer Legend).", "Check the script link in Settings.")

(root / "public/no/index.html").write_text(s, encoding="utf-8")
print("built", len(s))
