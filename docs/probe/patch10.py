# Bug animeindo: _chunks mengembalikan ISI elemen, padahal href ada di tag pembuka,
# sehingga anchor kartu tidak pernah terbaca. Bukti lol_s2.html:
#   <a href="/<slug>-episode-N/">
#     <div class="list-anime"><img class="lazy" data-original="..." alt="Psyren"/>
#       <p>Psyren</p><span class="eps">10</span></div>
#   </a>
# Perbaikan: baca pasangan (anchor, div.list-anime) dengan satu regex dari markup itu.

p = 'providers/animeindo.js'
s = open(p).read()

start = s.index('function _cards(html) {')
end = s.index('function _episodes', start)

baru = '''function _cards(html) {
  var out = [], seen = {};
  var s = String(html || '');

  // Bukti lol_s2.html: <a href="..."><div class="list-anime">...</div></a>
  var re = /<a\\b([^>]*)>\\s*<div\\b[^>]*class="[^"]*list-anime[^"]*"[^>]*>([\\s\\S]*?)<\\/div>/gi;
  var m;
  while ((m = re.exec(s)) !== null) {
    var c = _cardFrom(m[1], m[2]);
    if (!c) continue;
    var k = _key(c.url);
    if (seen[k]) continue;
    seen[k] = 1;
    out.push(c);
    if (out.length >= 40) break;
  }
  if (out.length) return out;

  // fallback: anchor same-host apa pun strukturnya (bisa juga dari /anime-list/).
  var re2 = /<a\\b([^>]*)>([\\s\\S]*?)<\\/a>/gi;
  while ((m = re2.exec(s)) !== null) {
    var c2 = _cardFrom(m[1], m[2]);
    if (!c2) continue;
    var k2 = _key(c2.url);
    if (seen[k2]) continue;
    seen[k2] = 1;
    out.push(c2);
    if (out.length >= 40) break;
  }
  return out;
}

'''

s = s[:start] + baru + s[end:]

# Judul kartu: alt <img> lalu <p> lalu <span class="eps"> (bukti markup).
if '_animeindoTitle' not in s:
    helper = ("// Judul kartu anime-indo.lol: alt <img>, lalu <p>, lalu title attr.\n"
              "function _animeindoTitle(attrs, inner) {\n"
              "  var t = _txt(_first(inner, /<img\\b[^>]*alt=\"([^\"]{2,140})\"/i));\n"
              "  if (t && t.length > 1) return t;\n"
              "  t = _txt(_first(inner, /<p\\b[^>]*>([^<]{2,140})</i));\n"
              "  if (t && t.length > 1) return t;\n"
              "  t = _txt(_first(inner, /<h[1-6]\\b[^>]*>([\\s\\S]*?)<\\/h[1-6]>/i));\n"
              "  return t || _txt(_attr(attrs, 'title')) || _txt(inner);\n"
              "}\n\n")
    anchor = '// Kartu: anchor same-host dengan href ke halaman anime'
    if anchor in s:
        s = s.replace(anchor, helper + anchor, 1)

open(p, 'w').write(s)
print('animeindo: _cards membaca pasangan anchor + div.list-anime (bukti lol_s2.html)')
