"""Builds Wave.html: one file with the page, its styles and its script, plus the update check."""
import re, subprocess, sys
version = sys.argv[1].lstrip('v') if len(sys.argv) > 1 else '1.0.0'
html = open('index.html', encoding='utf-8').read()
css = open('style.css', encoding='utf-8').read()
js = open('app.js', encoding='utf-8').read()
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + css + '\n</style>')
html = html.replace('<script src="app.js"></script>', '<script>\n' + js + '\n</script>')
open('Wave.html', 'w', encoding='utf-8').write(html)
subprocess.run([sys.executable, 'tools/inject.py', 'Wave.html', 'Vakajank-cy/Wave', version, 'Wave', 'Wave.html'], check=True)
