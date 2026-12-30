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
# let the Orders list open an order on this screen (same steps as Recent POs)
once('$("btnRecent").onclick=', 'window.__noReady=()=>!!(customers.length&&products.length&&syncReady);\n'
     'window.__noOpen=x=>{ try{ status("inStatus","",""); rebuildFromLog(x); S.openedNote=`Opened ${T(x[2])} ${T(x[3])?"PO "+T(x[3]).replace(/^\'/,""):""}.`; renderChecks(); return true; }catch(e){ console.error(e); return false; } };\n'
     '$("btnRecent").onclick=')
# wording that pointed at the Google Sheet
once("Check the NO Outbox tab in Customer Legend.", "Check the operations@ Sent folder.")
once("Check that its trigger is running (NO Outbox tab in Customer Legend).", "Check the script link in Settings.")

(root / "public/no/index.html").write_text(s, encoding="utf-8")
print("built", len(s))
