# Patch animeindo & kotakanime dari bukti lol_s2.html dan ot_ongoing.html.

# --- animeindo: judul dari <p>/alt, cover dari data-original (bukan src loading.gif) ---
p = 'providers/animeindo.js'
s = open(p).read()

if 'data-original' not in s:
    s = s.replace(
        "var names = ['data-src', 'data-lazy-src', 'src'];",
        "var names = ['data-original', 'data-src', 'data-lazy-src', 'src'];", 1)
    print('animeindo: cover membaca data-original (bukti lol_s2.html)')

if '_titleFromAnchor' not in s:
    old_title = "    var title = _txt(_attr(m[1], 'title')) ||\n"
    new_title = (
      "    var title = _txt(_attr(m[1], 'title')) ||\n"
      "              _txt(_first(m[2], /<p\\b[^>]*>([^<]{2,140})</i)) ||\n"
      "              _txt(_first(m[2], /<img\\b[^>]*alt=\"([^\"]{2,140})\"/i)) ||\n")
    if old_title in s:
        s = s.replace(old_title, new_title, 1)
        print('animeindo: judul dari <p> lalu alt (bukti kartu list-anime)')

open(p, 'w').write(s)

# --- kotakanime: search pakai halaman daftar yang kartunya terbukti ---
p2 = 'providers/kotakanime.js'
t = open(p2).read()
if '/anime-list/?s=' in t and "'/anime/?s='" not in t:
    t = t.replace(
        "var url = SITE + '/anime-list/?s=' + encodeURIComponent(q) + (n > 1 ? '&paged=' + n : '');",
        "var url = SITE + '/anime/?s=' + encodeURIComponent(q) + (n > 1 ? '&paged=' + n : '');")
    print('kotakanime: search -> /anime/?s= (dicoba sebelum /anime-list/?s=)')

if 'kk-card-a' not in t.split('function _cards')[0].split('var SKIP')[0] and "'kk-card'" in t:
    t = t.replace("_chunks(html, 'article', 'kk-card')",
                  "_chunks(html, 'a', 'kk-card')")
    print('kotakanime: kartu diambil dari a.kk-card-a (bukti ot_ongoing.html)')

open(p2, 'w').write(t)
