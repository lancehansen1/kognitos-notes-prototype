"""Build a standalone static page from the Design canvas artboard (.dc.html)."""
import html, json, re, sys, pathlib

src = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
out_dir = pathlib.Path(sys.argv[2])
out_dir.mkdir(parents=True, exist_ok=True)
here = pathlib.Path(__file__).parent

xdc = re.search(r"<x-dc>(.*)</x-dc>", src, re.S).group(1)
helmet = re.search(r"<helmet>(.*?)</helmet>", xdc, re.S).group(1).strip()
template = re.sub(r"<helmet>.*?</helmet>", "", xdc, count=1, flags=re.S).strip()
script_m = re.search(r'<script type="text/x-dc" data-dc-script data-props="([^"]*)">(.*?)</script>', src, re.S)
props_decl = json.loads(html.unescape(script_m.group(1)))
logic = script_m.group(2).strip()
assert "</script" not in logic.lower()

preact_js = (here / "vendor/preact.min.js").read_text()
runtime_js = (here / "runtime.js").read_text()

page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kognitos Notes: Hi-Fi Prototype</title>
<meta name="description" content="Interactive high-fidelity prototype: notes that live on the steps of a Kognitos automation. UCSC HCI capstone with Kognitos.">
<meta name="robots" content="noindex">
{helmet}
</head>
<body>
<div id="dc-root"></div>
<template id="dc-template">
{template}
</template>
<script>{preact_js}</script>
<script>{runtime_js}</script>
<script>
{logic}
(function () {{
  // Prototype switches via the URL, e.g. ?dark=1, ?blank=1, ?annotations=1
  var q = new URLSearchParams(location.search);
  var on = function (k) {{ var v = q.get(k); return v === '1' || v === 'true'; }};
  window.__dcMount(Component, {{ showNotes: on('annotations'), dark: on('dark'), blank: on('blank') }});
}})();
</script>
</body>
</html>
"""
(out_dir / "index.html").write_text(page, encoding="utf-8")
print("props declared:", list(props_decl))
print("wrote", out_dir / "index.html", len(page), "bytes")
