#!/usr/bin/env python3
"""Construit la web app iPhone de Repère (dossier repere/) à partir du code
source d'origine (dossier repere-source/web et repere-source/worker).

Usage, depuis la racine du dépôt :  python3 outils/repere-pwa/construire.py
Pour une nouvelle version de Repère : remplacer repere-source/ par le nouveau
code source, relancer ce script, puis publier (le numéro VERSION du cache
hors ligne change tout seul)."""
import hashlib, pathlib, re, shutil, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC, TOOLS, OUT = ROOT / 'repere-source', ROOT / 'outils' / 'repere-pwa', ROOT / 'repere'

def must_replace(text, old, new, name):
    if old not in text:
        sys.exit(f'Texte introuvable dans {name} : {old!r} (le code source a changé, adapter construire.py)')
    return text.replace(old, new)

if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir()

# 1. Fichiers de l'interface, tels quels
for f in ['style.css', 'content.js', 'icon.svg', 'besoin.js', 'entrainement.js']:
    shutil.copy(SRC / 'web' / f, OUT / f)
shutil.copy(SRC / 'worker' / 'api.js', OUT / 'api.js')
shutil.copy(SRC / 'worker' / 'catalog.js', OUT / 'catalog.js')
shutil.copy(TOOLS / 'local-api.js', OUT / 'local-api.js')
shutil.copy(TOOLS / 'sauvegarde.js', OUT / 'sauvegarde.js')
shutil.copy(TOOLS / 'manifest.webmanifest', OUT / 'manifest.webmanifest')

# 2. app.js : textes qui parlaient d'un serveur en ligne -> l'iPhone
app = (SRC / 'web' / 'app.js').read_text(encoding='utf-8')
for old, new in [
    ('Les ajouts enregistrés sont conservés dans votre espace privé.',
     'Les ajouts enregistrés sont conservés dans cet iPhone. Pensez à faire une sauvegarde de temps en temps.'),
    ('Ajout enregistré dans votre espace privé.', 'Ajout enregistré dans cet iPhone.'),
    ('l’ajout est conservé dans votre espace privé.', 'l’ajout est conservé dans cet iPhone.'),
    ('Lecture complète du serveur…', 'Lecture complète des ajouts…'),
    ('Archiver ces fiches en ligne', 'Archiver ces fiches dans le carnet'),
    ("'Espace privé actualisé · '", "'Carnet actualisé · '"),
]:
    app = must_replace(app, old, new, 'app.js')
(OUT / 'app.js').write_text(app, encoding='utf-8')

# 3. index.html : chemins relatifs (GitHub Pages sert l'app dans un sous-dossier) + balises iPhone
html = (SRC / 'web' / 'index.html').read_text(encoding='utf-8')
html = must_replace(html, 'href="/icon.svg"', 'href="icon.svg"', 'index.html')
html = must_replace(html, 'href="/style.css"', 'href="style.css"', 'index.html')
html = must_replace(html, '<script src="/content.js"></script><script src="/app.js"></script><script src="/besoin.js"></script><script src="/entrainement.js"></script>',
                    '<script src="local-api.js"></script><script src="content.js"></script><script src="app.js"></script><script src="besoin.js"></script><script src="entrainement.js"></script><script src="sauvegarde.js"></script>'
                    '<script>if("serviceWorker" in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js"));</script>',
                    'index.html')
html = must_replace(html, '</title>',
                    '</title><link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png">'
                    '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">'
                    '<meta name="apple-mobile-web-app-title" content="Repère"><meta name="apple-mobile-web-app-status-bar-style" content="default">',
                    'index.html')
(OUT / 'index.html').write_text(html, encoding='utf-8')

# 4. Icônes PNG (à partir de icon.svg, avec le navigateur Chromium)
svg = (SRC / 'web' / 'icon.svg').read_text(encoding='utf-8')
js = r'''
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();
for(const s of [180,192,512]){await p.setViewportSize({width:s,height:s});
await p.setContent(`<html><body style="margin:0;background:#163c35">${process.env.SVG.replace(/<svg /,'<svg style="display:block;width:'+s+'px;height:'+s+'px" ').replace(/rx="44"/,'rx="0"')}</body></html>`);
await p.screenshot({path:process.env.OUT+'/icon-'+s+'.png'});}await b.close();})();'''
subprocess.run(['node', '-e', js], check=True, env={**__import__('os').environ, 'SVG': svg, 'OUT': str(OUT)})

# 5. Service worker : VERSION = empreinte des fichiers, pour forcer la mise à jour hors ligne
h = hashlib.sha256()
for p in sorted(OUT.iterdir()):
    h.update(p.name.encode()); h.update(p.read_bytes())
sw = (TOOLS / 'sw.js').read_text(encoding='utf-8').replace('__VERSION__', h.hexdigest()[:10])
(OUT / 'sw.js').write_text(sw, encoding='utf-8')
print('Construit :', OUT)
