import re

# --- drakor: episode dari tombol data-episode -> URL ?ep=N ---
p = 'providers/drakor.js'
s = open(p).read()
if '_episodes' in s and '?ep=' not in s:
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
    # getVideoSources membuang fragment agar tidak ikut ke fetch
    s = s.replace("var target = String(episodeUrl || '');", "var target = String(episodeUrl || '').replace(/#.*$/, '');")
    open(p, 'w').write(s)
    print('drakor: episode -> ?ep=N')

# --- muvipro: player idmuvi bersifat AJAX, catat kandidat ---
p2 = 'providers/muvipro.js'
t = open(p2).read()
if 'muvipro_player_content_id' not in t:
    anchor = "  var s = String(html || '');"
    add = ("  // Player idmuvi: div#muvipro_player_content_id[data-id] diisi AJAX
"
           "  // (bukti probe-embed-3.txt: #p1/#p2 = tab-content-ajax kosong, tanpa iframe).
"
           "  if (!out.length) {
"
           "    var pid = _first(html, /data-id=\"(\\\\d+)\"/i);
"
           "    if (pid) add('https://lk21layarkaca21film.live/?p=' + pid);
"
           "  }
")
    idx = t.index(anchor)
    t = t[:idx] + add + t[idx:]
    open(p2, 'w').write(t)
    print('muvipro: kandidat player AJAX dicatat')
