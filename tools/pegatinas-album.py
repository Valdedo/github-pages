"""Genera las pegatinas del álbum (versión 2027) en frontend/public/v27/album/*.webp a partir de los dibujos de
frontend/src/v27/tejado/album.js (una línea de pincel y una mancha). Uso: python3 tools/pegatinas-album.py [clave …]   (sin claves, todas)
Al cambiar alguna, sube el «?v=» de `foto` en frontend/src/v27/coleccion.js, para que los móviles no enseñen la de antes.
Hace falta node_modules de frontend (esbuild) y Playwright con Chrome."""
import base64, pathlib, subprocess, sys
from playwright.sync_api import sync_playwright

FRONT = pathlib.Path(__file__).resolve().parent.parent / "frontend"
SALIDA = FRONT / "public/v27/album"
LADO = 420  # px de la imagen final (en el álbum se ve a unos 120-150)

ENTRADA = """
import { DIBUJO, FONDO, dibuja } from './src/v27/tejado/album.js'; import { TODAS, HUECO } from './src/v27/coleccion.js';
export const claves = Object.keys(DIBUJO); export const faltan = TODAS.map(x => x.k).filter(k => !DIBUJO[k]);
export const mal = TODAS.filter(x => DIBUJO[x.k] && DIBUJO[x.k][0] !== x.f).map(x => x.k);
export function una(k, S) {
  const [f, c] = DIBUJO[k], e = document.createElement('canvas'); e.width = e.height = S; const x = e.getContext('2d'), P = new Path2D(HUECO[f]), z = S / 260;
  x.scale(z, z); x.lineJoin = 'round'; x.save(); x.shadowColor = 'rgba(18,58,38,.28)'; x.shadowBlur = 9 * S / 420; x.shadowOffsetY = 5 * S / 420; x.fillStyle = '#fff'; x.fill(P); x.restore();
  x.lineWidth = 3; x.strokeStyle = '#fff'; x.stroke(P); x.translate(130, 130); x.scale(.915, .915); x.translate(-130, -130); x.clip(P); x.fillStyle = FONDO[c]; x.fillRect(0, 0, 260, 260); dibuja(x, k);
  return e.toDataURL('image/webp', .9).split(',')[1];
}
"""
js = subprocess.run([str(FRONT / "node_modules/.bin/esbuild"), "--bundle", "--format=iife", "--global-name=P", "--loader=js"],
                    input=ENTRADA, cwd=FRONT, capture_output=True, text=True, check=True).stdout
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    g = b.new_page(); g.set_content("<html><body></body></html>"); g.add_script_tag(content=js)
    if g.evaluate("P.faltan.length + P.mal.length"):
        sys.exit(f"Sin dibujo: {g.evaluate('P.faltan')} · con otra forma que su familia: {g.evaluate('P.mal')}")
    claves = sys.argv[1:] or g.evaluate("P.claves")
    for k in claves:
        (SALIDA / f"{k}.webp").write_bytes(base64.b64decode(g.evaluate("([k, s]) => P.una(k, s)", [k, LADO])))
    b.close()
print(len(claves), "pegatinas en", SALIDA)
