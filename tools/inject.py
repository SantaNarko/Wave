"""inject.py FILE REPO VERSION NAME ASSET — puts the update check before </body> (replacing an older one)."""
import re, sys
path, repo, version, name, asset = sys.argv[1:6]
s = open(path, encoding='utf-8').read()
s = re.sub(r'\n?<!-- update-check -->.*?<!-- /update-check -->\n?', '\n', s, flags=re.S)
js = open('tools/update-check.js', encoding='utf-8').read()
block = ('<!-- update-check -->\n<script>window.UPDATE_CHECK = { repo: %r, version: %r, name: %r, file: %r };</script>\n<script>\n%s</script>\n<!-- /update-check -->\n'
         % (repo, version, name, asset, js)).replace("'", "'")
i = s.rfind('</body>')
if i < 0:
    s += block
else:
    s = s[:i] + block + s[i:]
open(path, 'w', encoding='utf-8').write(s)
print('ok', path)
