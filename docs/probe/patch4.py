import re

p = 'providers/drakor.js'
s = open(p).read()

# 1) Bangun ulang _episodes: URL memakai ?ep=N (bukti: HTTP 200, iframe sama untuk ?ep=2).
start = s.index('function _episodes(')
end = s.index('function _genres(')
baru = '''function _episodes(html, pageUrl) {
  var out = [], seen = {};
  var base = String(pageUrl || '').replace(/[?#].*$/, '');
  var re = /<button\\b([^>]*)>/gi, m;
  var s = String(html || '');
  while ((m = re.exec(s)) !== null) {
    var n = _attr(m[1], 'data-episode');
    if (!n || !/^[0-9]{1,4}$/.test(n)) continue;
    var label = _txt(_attr(m[1], 'data-ep-label')) || ('Episode ' + n);
    var url = base + '?ep=' + encodeURIComponent(n);
    var k = _key(url);
    if (seen[k]) continue;
    seen[k] = 1;
    out.push({ id: k, title: label, url: url, number: n,
               type: TYPE, sourceId: SOURCE_ID });
  }
  return out;
}

'''
s = s[:start] + baru + s[end:]

# 2) Cover: hanya URL yang benar-benar gambar (buang analytics.js, logo, loader).
if '_isImage' not in s:
    anchor = 'function _coverOf(chunk) {'
    helper = ('function _isImage(u) {\n'
              '  var p = String(u || \'\').toLowerCase();\n'
              '  if (!/^https?:/.test(p)) return false;\n'
              '  if (p.indexOf(\'.js\') > 0 || p.indexOf(\'.css\') > 0) return false;\n'
              '  for (var i = 0; i < BAD_IMG.length; i++) if (p.indexOf(BAD_IMG[i]) >= 0) return false;\n'
              '  return /\\.(jpg|jpeg|png|webp|avif|gif)(\\?|$)/.test(p);\n'
              '}\n\n')
    s = s.replace(anchor, helper + anchor, 1)

start = s.index('function _coverOf(')
end = s.index('// Kartu sah:')
cover = '''function _coverOf(chunk) {
  var m = String(chunk).match(/<img\\b[^>]*>/gi) || [];
  for (var i = 0; i < m.length; i++) {
    var names = ['data-src', 'data-lazy-src', 'src'];
    for (var j = 0; j < names.length; j++) {
      var v = _attr(m[i], names[j]);
      if (v && _isImage(v)) return v;
    }
    var ss = _attr(m[i], 'srcset');
    if (ss) {
      var first = ss.split(',')[0].split(' ')[0];
      if (_isImage(first)) return first;
    }
  }
  for (var k = 0; k < m.length; k++) {
    var csv = _first(m[k], /, (\\S+)/);
    if (csv && _isImage(csv)) return csv;
  }
  return '';
}

'''
s = s[:start] + cover + s[end:]

# 3) getDetail: cover lewat og:image yang divalidasi _isImage, bukan sembarang <img>.
s = s.replace("    var cover = _coverOf(html);",
              "    var og = _first(html, /<meta property=\"og:image\" content=\"([^\"]+)\"/i);\n"
              "    var cover = _isImage(og) ? og : _coverOf(html);")

# 4) Genre: buang label 'Kategori'/'Category' yang bukan genre.
s = s.replace("    if (!t || t.length > 30) continue;",
              "    if (!t || t.length > 30) continue;\n"
              "    if (/^(kategori|category)$/i.test(t)) continue;")

open(p, 'w').write(s)
print('drakor dipatch: ?ep=N, cover gambar nyata, genre bersih')
