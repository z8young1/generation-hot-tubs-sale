#!/usr/bin/env python3
"""Build review.html: all eight dealer pages plus the booth sign in ONE self-contained file,
with a slim bar at the top to switch between them. For sharing a review link only.

Same idea as ../build-demo.py. CSS, JavaScript and images are inlined (only Google Fonts load from outside).
Links and forms move between pages inside the file. Forms send nothing in the review build.
The deployable pages are the separate .html files; rebuild this after editing any of them:
    python3 dealer-show/build-review.py
"""
import base64, mimetypes, pathlib, re

here = pathlib.Path(__file__).parent
root = here.parent

# (view id, source file, label in the bar, page title)
PAGES = [
    ("before", "index.html", "Before", "Before the show"),
    ("before-thanks", "thank-you.html", "Before thank-you", "Before the show: thank you"),
    ("during", "at-the-show.html", "During", "During the show"),
    ("during-thanks", "at-the-show-thank-you.html", "During thank-you", "During the show: thank you"),
    ("after", "after-the-show.html", "After", "After the show"),
    ("after-thanks", "after-the-show-thank-you.html", "After thank-you", "After the show: thank you"),
    ("scan", "scan.html", "QR page", "QR page"),
    ("scan-thanks", "scan-thank-you.html", "QR thank-you", "QR page: thank you"),
    ("sign", "booth-sign.html", "Booth sign", "Booth sign"),
]
VIEW_OF = {src: vid for vid, src, _, _ in PAGES}
ANCHORS = ["top", "talk", "talk-band", "why", "offer", "line", "fit", "details", "faq", "save-my-spot", "ask", "find"]


def data_uri(path):
    mime = mimetypes.guess_type(str(path))[0] or "application/octet-stream"
    return "data:%s;base64,%s" % (mime, base64.b64encode(path.read_bytes()).decode("ascii"))


_cache = {}


def inline_images(text, base):
    """Replace img/NAME with a data URI. base is the folder that img/ sits in."""
    def sub(m):
        p = base / "img" / m.group(1)
        if p not in _cache:
            _cache[p] = data_uri(p)
        return _cache[p]
    return re.sub(r"img/([A-Za-z0-9_.\-]+\.(?:webp|png|jpg|jpeg))", sub, text)


PIX = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
IMGMAP = {}


def defer_images(html):
    """Each photo is stored once (in a script map) and put on the page at load, so repeats do not bloat the file."""
    def sub(m):
        name = m.group(1)
        IMGMAP[name] = data_uri(here / "img" / name)
        return 'src="%s" data-img="%s"' % (PIX, name)
    return re.sub(r'src="img/([A-Za-z0-9_.\-]+)"', sub, html)


def body_of(name):
    src = (here / name).read_text(encoding="utf-8")
    m = re.search(r"<body([^>]*)>(.*?)</body>", src, re.S)
    attrs, body = m.group(1), m.group(2)
    body = re.sub(r"<script[^>]*>.*?</script>\s*", "", body, flags=re.S)
    return attrs, body


def relink(vid, html):
    for src, v in VIEW_OF.items():
        html = html.replace('href="%s"' % src, 'href="#%s"' % v)
        html = html.replace('data-next="%s"' % src, 'data-next="#%s"' % v)
    # in-page anchors get a per-page prefix so ids stay unique across the nine pages
    for a in ANCHORS:
        html = html.replace('id="%s"' % a, 'id="%s--%s"' % (vid, a))
        html = html.replace('href="#%s"' % a, 'href="#%s--%s"' % (vid, a))
    assert not re.search(r'(href|data-next)="[a-z-]+\.html', html), vid
    return html


views = []
for vid, src, label, title in PAGES:
    attrs, body = body_of(src)
    body = relink(vid, defer_images(body))
    cls = re.search(r'class="([^"]*)"', attrs)
    cls = (" " + cls.group(1)) if cls else ""
    pix = " data-pixel-lead" if "data-pixel-lead" in attrs else ""
    views.append('<div class="rv-view%s" data-view="%s" data-title="%s"%s hidden>%s</div>' % (cls, vid, title, pix, body))

# CSS: the sale styles (its water background points at ../img) plus the dealer additions
styles = (root / "styles.css").read_text(encoding="utf-8")
styles = inline_images(styles, root)
dealer_css = (here / "dealer.css").read_text(encoding="utf-8")
css = styles + "\n" + dealer_css

REVIEW_CSS = """
/* Review bar */
.rv-bar { position: sticky; top: 0; z-index: 100; background: #fff; border-bottom: 2px solid var(--ink); display: flex; align-items: center; gap: 10px; padding: 6px var(--gutter-r) 6px var(--gutter-l); }
.rv-bar b { flex: none; font-size: 0.72rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }
.rv-tabs { display: flex; gap: 6px; overflow-x: auto; min-width: 0; flex: 1; -webkit-overflow-scrolling: touch; scrollbar-width: thin; padding: 2px 0; }
.rv-tabs a { flex: none; display: inline-flex; align-items: center; min-height: 36px; padding: 0 12px; border: 2px solid var(--ink); border-radius: 999px; font-weight: 700; font-size: 0.85rem; text-decoration: none; color: var(--ink); background: #fff; white-space: nowrap; }
.rv-tabs a[aria-current="page"] { background: var(--sun); }
.rv-note { flex: none; font-size: 0.72rem; color: var(--muted); }
@media (max-width: 760px) { .rv-bar b, .rv-note { display: none; } }
.topbar { top: 49px; }
main [id], .rv-view [id] { scroll-margin-top: 140px; }
.rv-view[data-view="sign"] { background: #cfd6da; }
.rv-view[data-view="sign"] .sheet-wrap { padding: 24px 0 40px; }
"""

bar = ('<nav class="rv-bar" aria-label="Review: switch page"><b>Review</b><div class="rv-tabs">'
       + "".join('<a href="#%s">%s</a>' % (vid, label) for vid, _, label, _ in PAGES)
       + '</div><span class="rv-note">Forms send nothing</span></nav>')

cfg = (here / "config.js").read_text(encoding="utf-8")
js = (here / "dealer.js").read_text(encoding="utf-8")

import json
IMGJS = "(function(){var m=%s;document.querySelectorAll('img[data-img]').forEach(function(i){i.src=m[i.getAttribute('data-img')];});})();" % json.dumps(IMGMAP)
ROUTER = """
(function () {
  var ids = %s;
  var views = document.querySelectorAll("[data-view]");
  var tabs = document.querySelectorAll(".rv-tabs a");
  function show() {
    var raw = (location.hash || "#before").slice(1);
    var parts = raw.split("--");
    var v = ids.indexOf(parts[0]) >= 0 ? parts[0] : "before";
    var cur = null;
    views.forEach(function (el) { var on = el.getAttribute("data-view") === v; el.hidden = !on; if (on) cur = el; });
    tabs.forEach(function (a) { if (a.getAttribute("href") === "#" + v) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    document.title = "Review: " + cur.getAttribute("data-title") + " | Generation Hot Tubs";
    if (window.GHTDealer) window.GHTDealer.renderThanks(cur);
    var t = parts[1] && parts[1] !== "top" ? document.getElementById(raw) : null;
    if (t) t.scrollIntoView(); else window.scrollTo(0, 0);
    var active = document.querySelector('.rv-tabs a[aria-current="page"]');
    if (active && active.scrollIntoView) active.scrollIntoView({ inline: "center", block: "nearest" });
  }
  window.addEventListener("hashchange", show);
  show();
})();
""" % repr([p[0] for p in PAGES]).replace("'", '"')

out = ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
       '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
       '<meta name="robots" content="noindex">\n<title>Review: Generation Hot Tubs dealer show pages</title>\n'
       '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
       '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shrikhand&family=Hanken+Grotesk:wght@400;500;600;700;800&display=swap">\n'
       '<style>\n' + css + REVIEW_CSS + '</style>\n</head>\n<body>\n'
       '<!-- Review build made by build-review.py from the separate deployable pages. Forms send nothing. -->\n'
       + bar + "\n" + "\n".join(views)
       + '\n<script>\n' + cfg + '\n/* review build: forms never send */\nwindow.GHT.preview = true; window.GHT.formEndpoint = ""; window.GHT.metaPixelId = ""; window.GHT.revealScriptUrl = "";\n</script>\n'
       + '<script>\n' + js + '\n</script>\n<script>' + IMGJS + '</script>\n<script>' + ROUTER + '</script>\n</body>\n</html>\n')
(here / "review.html").write_text(out, encoding="utf-8")
print("built review.html", round(len(out) / 1e6, 2), "MB")
