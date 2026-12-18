#!/usr/bin/env python3
"""Build WordPress-ready bundles of the dealer show pages (same method as the root build-wp.py).

Each bundle is one Custom HTML block (styles, markup and scripts inline) for a WordPress page that uses the
"Elementor Canvas" template. Output goes to dealer-show/wp-bundles/*.txt. Run from anywhere:
    python3 dealer-show/build-wp.py

Pages on generationhottubs.com:
  /dealer-show/                          <- wp-bundles/dealer-show.txt                  (index.html, before the show)
  /dealer-show/thank-you/                <- wp-bundles/thank-you.txt                    (thank-you.html)
  /dealer-show/at-the-show/              <- wp-bundles/at-the-show.txt                  (at-the-show.html, during)
  /dealer-show/at-the-show/thank-you/    <- wp-bundles/at-the-show-thank-you.txt        (at-the-show-thank-you.html)
  /dealer-show/after-the-show/           <- wp-bundles/after-the-show.txt               (after-the-show.html)
  /dealer-show/after-the-show/thank-you/ <- wp-bundles/after-the-show-thank-you.txt     (after-the-show-thank-you.html)
  /dealer-show/scan/                     <- wp-bundles/scan.txt                         (scan.html, QR page)
  /dealer-show/scan/thank-you/           <- wp-bundles/scan-thank-you.txt               (scan-thank-you.html)

booth-sign.html and booth-sign.pdf are print files, not website pages, so they are not bundled.
The CSS (../styles.css plus dealer.css) is scoped under #ght so the theme cannot restyle the page.
"""
import base64, re, pathlib

here = pathlib.Path(__file__).parent
root = here.parent
out_dir = here / "wp-bundles"
out_dir.mkdir(exist_ok=True)

BASE = "/dealer-show/"
URLS = {
    "index.html": BASE,
    "thank-you.html": BASE + "thank-you/",
    "at-the-show.html": BASE + "at-the-show/",
    "at-the-show-thank-you.html": BASE + "at-the-show/thank-you/",
    "after-the-show.html": BASE + "after-the-show/",
    "after-the-show-thank-you.html": BASE + "after-the-show/thank-you/",
    "scan.html": BASE + "scan/",
    "scan-thank-you.html": BASE + "scan/thank-you/",
}
UP = "https://generationhottubs.com/wp-content/uploads/"
# Each image in dealer-show/img maps back to the ORIGINAL file on the client's site. The converted .webp files
# are smaller copies for local use; the live pages point at the originals (some are 2 MB PNGs, see README).
# To serve a lighter copy instead, upload the .webp to the Media Library and change its line here.
IMAGES = {
    "GenZ.webp": "2024/02/GenZ.png",
    "GenX.webp": "2024/02/GenX.png",
    "Silent.webp": "2026/12/dealer-show-silent.webp",
    "Boomer.webp": "2026/12/dealer-show-boomer.webp",
    "Millennial.webp": "2024/02/Millennial.png",
    "Alpha.webp": "2024/02/Alpha.png",
    "IMG_3738.webp": "2026/12/dealer-show-gh-tubs.webp",
    "GH550-Img.webp": "2024/12/GH550-Img.webp",
    "gh-14000.webp": "2026/09/gh-14000.webp",
    "GH-800-Deluxe.jpg": "2024/01/GH-800-Deluxe.jpg",
    "Generation-Featured-Image.jpg": "2024/01/Generation-Featured-Image.jpg",
    "GHT-Location-1.webp": "2023/11/GHT-Location-1.webp",
    "Generation-Hot-Tub-Logo-Circle.png": "2023/11/Generation-Hot-Tub-Logo-Circle.png",
}
# styles.css (in the repo root) still names one root-level image; it is hidden on these pages but keep the URL valid.
ROOT_IMAGES = {"Product-Classic-BG-1.webp": "2023/11/Product-Classic-BG-1.webp"}
SCOPE = "#ght"


def media(text):
    for name, path in {**IMAGES, **ROOT_IMAGES}.items():
        text = text.replace("img/" + name, UP + path)
    assert "img/" not in re.sub(r"<img", "", text), "unmapped image path"
    return text


def split_top(s, sep=","):
    parts, depth, cur = [], 0, ""
    for ch in s:
        if ch in "([":
            depth += 1
        elif ch in ")]":
            depth -= 1
        if ch == sep and depth == 0:
            parts.append(cur); cur = ""
        else:
            cur += ch
    parts.append(cur)
    return [p.strip() for p in parts if p.strip()]


def scope_selector(sel):
    if sel == ":root":
        return SCOPE
    if sel.startswith("html"):
        return sel
    if sel == "body" or sel.startswith("body "):
        return SCOPE + sel[4:]
    if sel.startswith("body."):
        return SCOPE + sel[4:]
    return SCOPE + " " + sel


def scope_css(css):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    out, i, n = [], 0, len(css)
    while i < n:
        j = css.find("{", i)
        if j < 0:
            break
        head = css[i:j].strip()
        depth, k = 1, j + 1
        while depth:
            if css[k] == "{": depth += 1
            elif css[k] == "}": depth -= 1
            k += 1
        body = css[j + 1:k - 1]
        if head.startswith("@media") or head.startswith("@supports") or head.startswith("@container"):
            out.append(head + " {\n" + scope_css(body) + "}\n")
        elif head.startswith("@"):
            out.append(head + " {" + body + "}\n")
        else:
            sels = ", ".join(scope_selector(s) for s in split_top(head))
            if head == "body":
                body = body.replace("overflow-x: hidden", "overflow-x: clip")
            out.append(sels + " {" + body + "}\n")
        i = k
    return "".join(out)


RESET = """
/* WordPress wrapper: reset theme and Elementor kit styles inside the page */
html, body { margin: 0; padding: 0; background: #fffaf2; }
body { overflow-x: hidden; }
#ght *, #ght *::before, #ght *::after { all: revert; }
#ght { display: block; min-height: 100vh; }
"""

# Booth sign rules and the scan page body class are not used inside the WordPress wrapper
css_src = (root / "styles.css").read_text(encoding="utf-8") + "\n" + (here / "dealer.css").read_text(encoding="utf-8")
css_src = css_src.split("/* ---------- Booth sign")[0]  # the print sign is its own file
css = RESET + scope_css(media(css_src))
assert ":root" not in css

config_js = (here / "config.js").read_text(encoding="utf-8")
dealer_js = (here / "dealer.js").read_text(encoding="utf-8")

FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com">\n'
         '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shrikhand&family=Hanken+Grotesk:wght@400;500;600;700;800&display=swap">\n')
NOOPT = ' data-no-optimize="1" data-no-defer="1" data-no-minify="1"'


def relink(html):
    html = html.replace('href="index.html#', 'href="' + URLS["index.html"] + '#')
    for name, url in URLS.items():
        html = html.replace('href="' + name + '"', 'href="' + url + '"')
        html = html.replace('data-next="' + name + '"', 'data-next="' + url + '"')
    assert not re.search(r'(href|data-next)="[a-z-]+\.html', html)
    return html


def bundle(src, dest):
    page = (here / src).read_text(encoding="utf-8")
    m = re.search(r"<body([^>]*)>(.*?)</body>", page, re.S)
    attrs, body = m.group(1), m.group(2)
    inline = re.findall(r"<script>(.*?)</script>", body, re.S)
    body = re.sub(r"<script[^>]*>.*?</script>\s*", "", body, flags=re.S)
    body = media(relink(body))
    # body attributes (class="scan", data-pixel-lead) move onto an inner div
    wrap_attrs = attrs.strip()
    scripts = [config_js, dealer_js] + inline
    html = ("<!-- wp:html -->\n" + FONTS
            + "<style" + NOOPT + ">\n" + css + "</style>\n"
            + '<div id="ght">\n' + ("<div " + wrap_attrs + ">\n" if wrap_attrs else "") + body.strip() + ("\n</div>" if wrap_attrs else "") + "\n</div>\n"
            # WordPress turns && and < inside inline scripts into HTML entities, so each script
            # travels as a base64 data URL it cannot touch.
            + "".join('<script src="data:text/javascript;charset=utf-8;base64,'
                      + base64.b64encode(s.strip().encode("utf-8")).decode("ascii")
                      + '"' + NOOPT + '></script>\n' for s in scripts)
            + "<!-- /wp:html -->\n")
    assert html.count("<!-- /wp:html -->") == 1
    (out_dir / dest).write_text(html, encoding="utf-8")
    print(dest, len(html), "bytes")


bundle("index.html", "dealer-show.txt")
bundle("thank-you.html", "thank-you.txt")
bundle("at-the-show.html", "at-the-show.txt")
bundle("at-the-show-thank-you.html", "at-the-show-thank-you.txt")
bundle("after-the-show.html", "after-the-show.txt")
bundle("after-the-show-thank-you.html", "after-the-show-thank-you.txt")
bundle("scan.html", "scan.txt")
bundle("scan-thank-you.html", "scan-thank-you.txt")
