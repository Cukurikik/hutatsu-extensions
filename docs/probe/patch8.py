# Patch animeindo: judul kartu dari alt <img> / <p> / <span>, bukan dari title attr.
# Bukti lol_s2.html: <div class="list-anime"><img class="lazy" data-original="..."
#   alt="Psyren"/> <p>Psyren</p><span class="eps">10</span></div></a>

p = 'providers/animeindo.js'
s = open(p).read()

if '_animeindoTitle' not in s:
    helper = ("// Judul kartu anime-indo.lol: alt <img>, lalu <p>, lalu h2/h3, lalu title attr.\n"
              "function _animeindoTitle(attrs, inner) {\n"
              "  var t = _txt(_first(inner, /<img\\b[^>]*alt=\"([^\"]{2,140})\"/i));\n"
              "  if (t && t.length > 1) return t;\n"
              "  t = _txt(_first(inner, /<p\\b[^>]*>([^<]{2,140})</i));\n"
              "  if (t && t.length > 1) return t;\n"
              "  t = _txt(_first(inner, /<h[1-6]\\b[^>]*>([\\s\\S]*?)<\\/h[1-6]>/i));\n"
              "  if (t && t.length > 1) return t;\n"
              "  t = _txt(_first(inner, /<span\\b[^>]*>([^<]{2,140})</i));\n"
              "  return t || _txt(_attr(attrs, 'title')) || _txt(inner);\n"
              "}\n\n")
    anchor = "// Kartu: anchor same-host dengan href ke halaman anime"
    s = s.replace(anchor, helper + anchor, 1)
    s = s.replace(
        "    var title = _txt(_attr(m[1], 'title')) ||\n"
        "                _txt(_first(m[2], /<img\\b[^>]*alt=\"([^\"]{2,140})\"/i)) ||\n"
        "                _txt(_first(m[2], /<h[1-6]\\b[^>]*>([\\s\\S]*?)<\\/h[1-6]>/i)) ||\n"
        "                _txt(m[2]);",
        "    var title = _animeindoTitle(m[1], m[2]);", 1)
    print('animeindo: judul dari alt/<p>/<span> (bukti lol_s2.html)')

open(p, 'w').write(s)
