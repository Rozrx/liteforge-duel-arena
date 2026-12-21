#!/usr/bin/env python3
"""Refactor CSP LiteForge (lf-csp-refactor-21des).

Ekstrak semua <style>/<script> inline index.html -> assets/app.css +
assets/app-N.js (urutan persis), ubah handler on*="..." di template JS
menjadi data-lf-on<event> + registry terkompilasi di assets/lf-csp.js
(tanpa eval), dan style="..." menjadi data-lf-style yang diterapkan
via CSSOM oleh lf-csp.js. Hasilnya CSP bisa tanpa 'unsafe-inline'.

Jalankan sekali dari root repo: python3 scripts/build-csp.py
Sesudah refactor: CSS baru masuk assets/app.css, JS baru masuk
assets/app-N.js, handler baru pakai data-lf-onclick + entri registry
di assets/lf-csp.js. Jangan tambah inline script/style/onclick lagi.
"""
import re, hashlib, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
html = (ROOT / "index.html").read_text()
if "lf-csp-refactor" in html:
    sys.exit("index.html sudah ter-refactor")

# --- ekstrak blok style/script top-level (parser HTML, bukan regex) ---
from html.parser import HTMLParser
lines = html.split("\n")
offsets = [0]
for ln in lines:
    offsets.append(offsets[-1] + len(ln) + 1)
def pos2off(pos):
    return offsets[pos[0] - 1] + pos[1]
blocks = []  # (start,end,kind,content)
class P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.open = None
    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            raw = self.get_starttag_text()
            self.open = (tag, pos2off(self.getpos()),
                         pos2off(self.getpos()) + len(raw), dict(attrs))
    def handle_endtag(self, tag):
        if tag in ("script", "style") and self.open and self.open[0] == tag:
            endtag_start = pos2off(self.getpos())
            end = html.index(">", endtag_start) + 1
            blocks.append((self.open[1], end, tag,
                           html[self.open[2]:endtag_start], self.open[3]))
            self.open = None
P().feed(html)
css = []
scripts = []
for start, end, kind, content, attrs in blocks:
    if kind == "style":
        sid = attrs.get("id")
        css.append((f"/* style id={sid} */\n" if sid else "") + content)
    else:
        scripts.append(content)
print(f"style blocks={len(css)} script blocks={len(scripts)}")

# --- transform handler + style attr di JS ---
SPECIAL = {
    "${fn}": ("if(__a[0]==='directTap()')directTap();"
              "else if(__a[0]==='directAttackPick()')directAttackPick();", ["fn"]),
    "${handler}": ("if(__a[0]==='pdCustomInput(this)')pdCustomInput(this);"
                   "else if(__a[0]==='predCustomInput(this,0)')predCustomInput(this,0);"
                   "else if(__a[0]==='predCustomInput(this,1)')predCustomInput(this,1);",
                   ["handler"]),
    "${o.selFn}('yes')": ("if(__a[0]==='predSelM2')predSelM2('yes');"
                          "else if(__a[0]==='predSelD2')predSelD2('yes');", ["o.selFn"]),
    "${o.selFn}('no')": ("if(__a[0]==='predSelM2')predSelM2('no');"
                         "else if(__a[0]==='predSelD2')predSelD2('no');", ["o.selFn"]),
    "${o.ctaFn}": ("if(__a[0]==='placeMarketBet(PRED.selM)')placeMarketBet(PRED.selM);"
                   "else if(__a[0]==='placeDuelBet(PRED.selD)')placeDuelBet(PRED.selD);",
                   ["o.ctaFn"]),
    '${tgt?"stTap(3)":`showDetail(\'${f.id}\')`}':
        ("if(__a[0]==='true')stTap(3);else showDetail(__a[1]);", ["tgt", "f.id"]),
    '${view.mode==="bot"?"pvpPlayBot()":"pvpFindMatch()"}':
        ("if(__a[0]==='bot')pvpPlayBot();else pvpFindMatch();", ["view.mode"]),
    '$(\'#result\').classList.remove(\'on\');pvpLeave();go(\'pvp\');'
    '${view.mode==="bot"?"pvpPlayBot()":"pvpFindMatch()"}':
        ("$('#result').classList.remove('on');pvpLeave();go('pvp');"
         "if(__a[0]==='bot')pvpPlayBot();else pvpFindMatch();", ["view.mode"]),
}

def scan_attr(s, i):
    """i = index sesudah quote pembuka. Return (value, end_index_quote)."""
    depth = 0; instr = None; esc = False
    while i < len(s):
        c = s[i]
        if depth == 0:
            if s.startswith("${", i):
                depth = 1; i += 2; continue
            if c == '"':
                return i
            i += 1; continue
        if instr:
            if esc: esc = False
            elif c == "\\": esc = True
            elif c == instr: instr = None
            i += 1; continue
        if c in "'\"`": instr = c
        elif c == "{": depth += 1
        elif c == "}": depth -= 1
        i += 1
    raise ValueError("attr tidak tertutup")

def split_interp(code):
    """Pecah kode handler jadi segmen literal / ekspresi ${...}."""
    segs = []; i = 0; lit = ""
    while i < len(code):
        if code.startswith("${", i):
            if lit: segs.append(("lit", lit)); lit = ""
            depth = 1; instr = None; esc = False; j = i + 2
            while j < len(code) and depth:
                c = code[j]
                if instr:
                    if esc: esc = False
                    elif c == "\\": esc = True
                    elif c == instr: instr = None
                elif c in "'\"`": instr = c
                elif c == "{": depth += 1
                elif c == "}": depth -= 1
                j += 1
            segs.append(("expr", code[i + 2:j - 1]))
            i = j
        else:
            lit += code[i]; i += 1
    if lit: segs.append(("lit", lit))
    return segs

def unwrap_esc(expr):
    expr = expr.strip()
    if expr.startswith("esc(") and expr.endswith(")"):
        inner = expr[4:-1]
        # pastikan kurung seimbang: esc( menutup di akhir
        depth = 0; ok = True
        for idx, c in enumerate(inner):
            if c == "(": depth += 1
            elif c == ")":
                depth -= 1
                if depth < 0: ok = False
        if ok and depth == 0:
            return inner
    return expr

registry = {}   # (event, body) -> id
reg_list = []   # (id, event, body)
def reg_id(event, body):
    key = (event, body)
    if key not in registry:
        rid = f"h{len(reg_list)}"
        registry[key] = rid
        reg_list.append((rid, event, body))
    return registry[key]

def transform_js(src):
    out = []; i = 0
    pat = re.compile(r'\b(on[a-z]+|style)="')
    while True:
        m = pat.search(src, i)
        if not m:
            out.append(src[i:]); break
        name = m.group(1)
        # style="dark" assignment JS (didahului {) bukan atribut
        if name == "style" and src[m.start() - 1] not in " \t\n":
            out.append(src[i:m.end()]); i = m.end(); continue
        endq = scan_attr(src, m.end())
        code = src[m.end():endq]
        out.append(src[i:m.start()])
        if name == "style":
            out.append('data-lf-style="' + code + '"')
        else:
            event = name[2:]
            if code in SPECIAL:
                body, exprs = SPECIAL[code]
            else:
                segs = split_interp(code)
                exprs = []; body = ""; in_str = False
                for kind, seg in segs:
                    if kind == "lit":
                        body += seg
                        # lacak quote tunggal di literal
                        k = 0
                        while k < len(seg):
                            if seg[k] == "\\": k += 2; continue
                            if seg[k] == "'": in_str = not in_str
                            k += 1
                    else:
                        exprs.append(unwrap_esc(seg))
                        n = len(exprs) - 1
                        body += ("'+__a[%d]+'" % n) if in_str else ("Number(__a[%d])" % n)
            rid = reg_id(event, body)
            repl = f'data-lf-on{event}="{rid}"'
            if exprs:
                args = ",".join(f"String({e})" for e in exprs)
                repl += (f' data-lf-args-{event}='
                         f'"${{encodeURIComponent(JSON.stringify([{args}]))}}"')
            out.append(repl)
        i = endq + 1
    return "".join(out)

scripts = [transform_js(s) for s in scripts]
# HTML statis (panel auth) juga ditransform: handler/style inline -> data-lf-*
_out=[]; _last=0; _css=False
for _start,_end,_kind,_content,_attrs in blocks:
    _out.append(html[_last:_start])
    if _kind=="style" and not _css:
        _out.append("<!--LF_CSS_LINK-->"); _css=True
    _last=_end
_out.append(html[_last:])
skeleton=transform_js("".join(_out))
css_text = "\n".join(css)
# selector [onclick] -> [data-lf-onclick]
css_text = css_text.replace("[onclick]", "[data-lf-onclick]")
scripts = [s.replace('"button,[onclick],', '"button,[data-lf-onclick],')
             .replace('removeAttribute("onclick")', 'removeAttribute("data-lf-onclick")')
             .replace('removeAttribute("onerror")', 'removeAttribute("data-lf-onerror")')
             .replace('o.setAttribute("onclick",hc.getAttribute("onclick")||"");',
                      'o.setAttribute("data-lf-onclick",hc.getAttribute("data-lf-onclick")||"");'
                      'o.setAttribute("data-lf-args-click",hc.getAttribute("data-lf-args-click")||"");')
           for s in scripts]

# --- tulis aset ---
assets = ROOT / "assets"
(assets / "app.css").write_text(
    "/* lf-csp-refactor-21des: semua CSS inline diekstrak ke sini, urutan persis. */\n"
    + css_text)
script_files = []
for idx, s in enumerate(scripts, 1):
    fn = f"app-{idx}.js"
    (assets / fn).write_text(
        f"/* lf-csp-refactor-21des: script inline #{idx} diekstrak, urutan persis. */\n" + s)
    script_files.append(fn)

# --- registry + shim lf-csp.js ---
reg_js = ",\n".join(
    f'{rid}:function(event,__a){{{body}}}' for rid, event, body in reg_list)
shim = """/* lf-csp-refactor-21des: registry handler terkompilasi (tanpa eval)
   + penerapan data-lf-style via CSSOM. Dimuat sebelum app-N.js. */
(function(){
"use strict";
var REG={
__REG__
};
var EVENTS=["click","input","change","keydown","error","pointermove","pointerleave","pointerup"];
function applyStyle(el){
  var v=el.getAttribute&&el.getAttribute("data-lf-style");
  if(v!=null){el.style.cssText=v;el.removeAttribute("data-lf-style");}
}
function bind(el){
  if(!el.getAttribute)return;
  applyStyle(el);
  EVENTS.forEach(function(ev){
    var id=el.getAttribute("data-lf-on"+ev);
    if(!id)return;
    var flag="__lfBound_"+ev;
    if(el[flag])return;el[flag]=true;
    el.addEventListener(ev,function(event){
      var cur=el.getAttribute("data-lf-on"+ev);
      if(!cur||!REG[cur])return;
      var raw=el.getAttribute("data-lf-args-"+ev),args=[];
      if(raw){try{args=JSON.parse(decodeURIComponent(raw));}catch(e){args=[];}}
      return REG[cur].call(el,event,args);
    });
  });
}
function process(root){
  if(!root||root.nodeType!==1)return;
  bind(root);
  if(root.querySelectorAll)
    root.querySelectorAll("[data-lf-style],[data-lf-onclick],[data-lf-oninput],"
      +"[data-lf-onchange],[data-lf-onkeydown],[data-lf-onerror],"
      +"[data-lf-onpointermove],[data-lf-onpointerleave],[data-lf-onpointerup]")
      .forEach(bind);
  if(root.tagName==="TEMPLATE"&&root.content)process(root.content);
}
/* Terapkan sinkron sesudah innerHTML/insertAdjacentHTML/outerHTML,
   supaya layout terukur sama seperti style/handler inline dulu. */
var desc=Object.getOwnPropertyDescriptor(Element.prototype,"innerHTML");
if(desc&&desc.set){
  Object.defineProperty(Element.prototype,"innerHTML",{
    configurable:true,enumerable:desc.enumerable,get:desc.get,
    set:function(v){desc.set.call(this,v);process(this);}
  });
}
var origInsert=Element.prototype.insertAdjacentHTML;
Element.prototype.insertAdjacentHTML=function(pos,v){
  origInsert.call(this,pos,v);process(this.parentNode||this);
};
var odesc=Object.getOwnPropertyDescriptor(Element.prototype,"outerHTML");
if(odesc&&odesc.set){
  Object.defineProperty(Element.prototype,"outerHTML",{
    configurable:true,enumerable:odesc.enumerable,get:odesc.get,
    set:function(v){var p=this.parentNode;odesc.set.call(this,v);if(p)process(p);}
  });
}
/* Jaring pengaman jalur DOM lain (cloneNode, appendChild, dsb). */
new MutationObserver(function(muts){
  muts.forEach(function(m){
    m.addedNodes.forEach(function(n){process(n);});
  });
}).observe(document.documentElement,{childList:true,subtree:true});
window.__lfCspProcess=process;
if(document.body)process(document.body);
})();
"""
(assets / "lf-csp.js").write_text(shim.replace("__REG__", reg_js))
print(f"registry handlers={len(reg_list)}")

# --- tulis ulang index.html ---
def ver(p):
    return hashlib.sha256((assets / p).read_bytes()).hexdigest()[:10]
new_html = skeleton.replace("<!--LF_CSS_LINK-->",
    f'<link rel="stylesheet" href="assets/app.css?v={ver("app.css")}">')
tags = [f'<script src="assets/lf-csp.js?v={ver("lf-csp.js")}"></script>']
tags += [f'<script src="assets/{fn}?v={ver(fn)}"></script>' for fn in script_files]
new_html = new_html.replace("</body>",
    "<!-- lf-csp-refactor-21des -->\n" + "\n".join(tags) + "\n</body>")
(ROOT / "index.html").write_text(new_html)
print("index.html", len(html), "->", len(new_html))
