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
once('<button class="btn primary" id="btnUploadOpen">', '<button class="btn primary" id="noSave" style="display:none">Save Changes</button>\n          <button class="btn primary" id="btnUploadOpen">')
once("</head>", "<style>@media(max-width:720px){#noSave{position:fixed;left:14px;bottom:14px;z-index:60;box-shadow:0 8px 24px rgba(0,0,0,.25)}}"
     ".soWrap{position:relative}.soWrap input{width:100%}.soWrap:has(.soBtn:not([hidden])) input{padding-right:40px}"
     ".soWrap input.soLocked{background:var(--line2)!important;color:var(--muted);cursor:default}"
     ".soBtn{position:absolute;right:6px;top:50%;width:28px;height:28px;margin-top:-14px;display:grid;place-items:center;border:0;padding:0;border-radius:8px;background:none;color:var(--muted);cursor:pointer;transition:opacity .25s,background .25s,color .25s}"
     ".soBtn[hidden]{display:none}.soBtn:hover{background:var(--line2);color:var(--ink)}.soLocked~.soBtn:hover{background:var(--line)}"
     "#soGen{opacity:0}.soWrap:hover #soGen,.soWrap:focus-within #soGen,#soGen.busy,#soGen.bad{opacity:1}#soGen.bad{color:var(--bad)}"
     "#soGen.busy svg{display:none}#soGen.busy::before{content:'';width:14px;height:14px;border-radius:50%;border:2px solid var(--line);border-top-color:var(--accent,#0f766e);animation:soSpin .9s linear infinite}@keyframes soSpin{to{transform:rotate(360deg)}}"
     "@media(hover:none){#soGen{opacity:1}}</style></head>")
once('$("btnRecent").onclick=', (root / "tools/save.js").read_text(encoding="utf-8") + '$("btnRecent").onclick=')

# the background reader leaves the daily system check to the visible screen
once("async function dailyCheck(){", "async function dailyCheck(){ if(window.NO_READER) return;")

# wording that pointed at the Google Sheet
once("Check the NO Outbox tab in Customer Legend.", "Check the operations@ Sent folder.")
once("Check that its trigger is running (NO Outbox tab in Customer Legend).", "Check the script link in Settings.")

(root / "public/no/index.html").write_text(s, encoding="utf-8")
print("built", len(s))
