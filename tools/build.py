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
once("</head>", "<style>@media(max-width:720px){#noSave{position:fixed;left:14px;bottom:14px;z-index:60;box-shadow:0 8px 24px rgba(0,0,0,.25)}}</style></head>")
once('$("btnRecent").onclick=', (root / "tools/save.js").read_text(encoding="utf-8") + '$("btnRecent").onclick=')

# wording that pointed at the Google Sheet
once("Check the NO Outbox tab in Customer Legend.", "Check the operations@ Sent folder.")
once("Check that its trigger is running (NO Outbox tab in Customer Legend).", "Check the script link in Settings.")

(root / "public/no/index.html").write_text(s, encoding="utf-8")
print("built", len(s))
