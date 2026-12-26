"""Genera las pegatinas del álbum (versión 2027) en frontend/public/v27/album/*.webp a partir de los dibujos de
tools/pegatinas-album/ (SVG). Uso: python3 tools/pegatinas-album.py [nombre …]   (sin nombres, todas)
Hace falta node_modules de frontend (esbuild), Playwright con Chrome y Pillow."""
import base64, io, pathlib, subprocess, sys
from PIL import Image
from playwright.sync_api import sync_playwright

AQUI = pathlib.Path(__file__).resolve().parent
FRONT = AQUI.parent / "frontend"
SALIDA = FRONT / "public/v27/album"
LADO = 420  # px de la imagen final (en el álbum se ve a unos 120-150)

js = subprocess.run([str(FRONT / "node_modules/.bin/esbuild"), str(AQUI / "pegatinas-album/dibujos.mjs"), "--bundle", "--format=iife",
                     "--global-name=P", "--loader:.ts=ts"], capture_output=True, text=True, check=True).stdout
# Borde blanco redondeado (se difumina la silueta y se corta) y sombra suave: como una pegatina troquelada
BORDE = """<filter id="borde" x="-10%" y="-10%" width="120%" height="125%" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation="4.2" result="b"/><feComponentTransfer in="b" result="d"><feFuncA type="linear" slope="22" intercept="-1.6"/></feComponentTransfer>
<feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="blanco"/>
<feGaussianBlur in="d" stdDeviation="3" result="s1"/><feOffset in="s1" dy="3.5" result="s2"/><feFlood flood-color="#0B1F14" flood-opacity=".3"/><feComposite in2="s2" operator="in" result="sombra"/>
<feMerge><feMergeNode in="sombra"/><feMergeNode in="blanco"/><feMergeNode in="SourceGraphic"/></feMerge></filter>"""
LETRA = base64.b64encode((FRONT / "src/v27/fuentes/barlow-condensed-latin-800-normal.woff2").read_bytes()).decode()
FUENTE = f"@font-face{{font-family:CF;font-weight:800;src:url(data:font/woff2;base64,{LETRA})}}"

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    g = b.new_page(viewport={"width": 260, "height": 260}, device_scale_factor=LADO / 260)
    g.set_content(f"<html><head><style>{FUENTE}body{{margin:0;background:transparent}}</style></head><body><span style='font:800 20px CF'>1</span></body></html>")
    g.add_script_tag(content=js)
    g.wait_for_timeout(400)
    todas = g.evaluate("Object.keys(P.DIBUJOS)")
    for n in sys.argv[1:] or todas:
        g.evaluate("([n,b])=>{document.body.innerHTML=`<svg width=260 height=260 viewBox='0 0 260 260' xmlns='http://www.w3.org/2000/svg'><defs>${b}</defs>${P.DIBUJOS[n]}</svg>`}", [n, BORDE])
        im = Image.open(io.BytesIO(g.screenshot(omit_background=True))).convert("RGBA")
        im.save(SALIDA / f"{n}.webp", quality=86, method=6)
    b.close()
print(len(sys.argv[1:] or todas), "pegatinas en", SALIDA)
