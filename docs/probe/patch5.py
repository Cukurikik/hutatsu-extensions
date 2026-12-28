p = 'providers/drakor.js'
s = open(p).read()

# Cover detail: og:image valid -> pakai; kalau tidak, ambil <img> pertama yang
# ber-ekstensi gambar dan tidak termasuk BAD_IMG (sebelumnya bisa mengembalikan "").
old = ('    var og = _first(html, /<meta property="og:image" content="([^"]+)"/i);\n'
       '    var cover = _isImage(og) ? og : _coverOf(html);')
new = ('    var og = _first(html, /<meta property="og:image" content="([^"]+)"/i);\n'
       '    var cover = _isImage(og) ? og : _coverOf(html);\n'
       '    if (!cover) {\n'
       '      var imgs = String(html).match(/<img\\b[^>]*>/gi) || [];\n'
       '      for (var q = 0; q < imgs.length; q++) {\n'
       '        var cand = _attr(imgs[q], "data-src") || _attr(imgs[q], "src");\n'
       '        if (cand && _isImage(cand)) { cover = cand; break; }\n'
       '      }\n'
       '    }')
if old in s and '_isImage(og) ? og : _coverOf(html);\n    if (!cover)' not in s:
    s = s.replace(old, new)

# BAD_IMG: toleran, hanya aset non-gambar yang dibuang (bukan semua yang ber-'.js').
if "'.js/v1'" in s:
    s = s.replace("'.js/v1', ", "''")

open(p, 'w').write(s)
print('drakor: fallback cover gambar pertama')

p2 = 'providers/donghuazone.js'
t = open(p2).read()
# ID_YOUTUBE adalah placeholder -> jangan jadi URL; cari id asli, kalau tak ada pakai fallback.
if 'ID_YOUTUBE' not in t or 'PLACEHOLDER_EMBED' not in t:
    t = t.replace("var JUNK = [", "var PLACEHOLDER_EMBED = ['ID_YOUTUBE', 'ID_VIDEO', 'YOUTUBE_ID'];\nvar JUNK = [")
    old2 = "  var re2 = /data-embed\\s*=\\s*\"([^\"]{6,200})\"/gi;\n  while ((m = re2.exec(s)) !== null) add(m[1]);"
    new2 = ("  var re2 = /data-embed\\s*=\\s*\"([^\"]{6,200})\"/gi;\n"
            "  while ((m = re2.exec(s)) !== null) {\n"
            "    var dv = String(m[1]).toUpperCase();\n"
            "    var isPh = false;\n"
            "    for (var ph = 0; ph < PLACEHOLDER_EMBED.length; ph++) {\n"
            "      if (dv === PLACEHOLDER_EMBED[ph]) isPh = true;\n"
            "    }\n"
            "    if (!isPh) add(m[1]);\n"
            "  }")
    if old2 in t:
        t = t.replace(old2, new2)
        print('donghuazone: placeholder data-embed tidak jadi URL palsu')

open(p2, 'w').write(t)
