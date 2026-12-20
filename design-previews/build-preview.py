"""Wrap the design studies in a locally browsable comparison page."""
from pathlib import Path

root = Path(__file__).parent
fragment = (root / "home-directions.html").read_text()
head = """<!doctype html>
<html lang="it"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fabio Cozzolino — Direzioni per la home</title>
<style>
body{margin:0;background:#e4e3df;color:#252b29;font-family:Arial,sans-serif}
.review{max-width:1100px;margin:auto;padding:20px 14px}
.review h1{font:400 25px Georgia,serif;margin:0 0 12px}
.review nav{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}
.review button{background:#f9f8f4;border:1px solid #a5aaa4;border-radius:20px;padding:8px 15px;color:#28352e;font:14px Arial;cursor:pointer}
.review button[aria-pressed=true]{background:#26392d;color:white;border-color:#26392d}
.review button:focus-visible{outline:2px solid #356451;outline-offset:3px}
.review .note{font-size:13px;line-height:1.5;margin:12px 0}
</style></head><body><main class="review">
<h1>Quattro direzioni per la home</h1>
<nav aria-label="Direzioni grafiche">
<button data-index="0" aria-pressed="false">Editoriale</button>
<button data-index="1" aria-pressed="true">Precisione</button>
<button data-index="2" aria-pressed="false">Rivista</button>
<button data-index="3" aria-pressed="false">Personale</button>
</nav>"""
tail = """
<p class="note">Proposte di home · Testi dimostrativi in inglese</p>
<script>
const buttons = [...document.querySelectorAll('.review nav button')];
const studies = [...document.querySelectorAll('#fabio-directions [data-variant]')];
document.querySelector('#fabio-directions .viz-carousel').classList.remove('viz-carousel');
buttons.forEach((button, index) => button.addEventListener('click', () => {
  studies.forEach((study, i) => { study.hidden = i !== index; });
  buttons.forEach((item, i) => item.setAttribute('aria-pressed', String(i === index)));
}));
</script></main></body></html>"""
(root / "index.html").write_text(head + fragment + tail)
