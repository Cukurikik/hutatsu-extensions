# Patch tiga provider berdasarkan bukti probe-cards-4.txt / lol_s2.html / ot_list.html.
import re

# --- anime-indo.lol: search memakai ?q= (bukti 16x list-anime di lol_s2.html) ---
p = 'providers/animeindo.js'
s = open(p).read()
if '/search.php?q=' in s:
    s = s.replace(
        "var url = SITE + '/search.php?q=' + encodeURIComponent(q) + (n > 1 ? '&page=' + n : '');",
        "var url = SITE + '/?q=' + encodeURIComponent(q) + (n > 1 ? '&page=' + n : '');")
    s = s.replace("'/search.php'", "'/search.php', '/search'")
    open(p, 'w').write(s)
    print('animeindo: search -> ?q= (bukti lol_s2.html)')

# --- kotakanime: search pakai /anime-list/ ?s=; kartu dari kk-card (bukti ot_list.html) ---
p2 = 'providers/kotakanime.js'
t = open(p2).read()
if 'kk-card' not in t:
    t = t.replace("var chunks = _chunks(html, 'article', '');",
                  "var chunks = _chunks(html, 'a', 'kk-card');\n"
                  "  if (!chunks.length) chunks = _chunks(html, 'article', '');")
    open(p2, 'w').write(t)
    print('kotakanime: kartu dari a.kk-card (bukti ot_list.html)')
if "'?s='" in t and '/anime-list/' not in t:
    t = t.replace(
        "var url = SITE + '/?s=' + encodeURIComponent(q) + (n > 1 ? '&paged=' + n : '');",
        "var url = SITE + '/anime-list/?s=' + encodeURIComponent(q) + (n > 1 ? '&paged=' + n : '');")
    open(p2, 'w').write(t)
    print('kotakanime: search -> /anime-list/?s=')

# --- animechina: search pakai /anime/?s= karena /cari/?q= tanpa kartu (bukti s_animechina_cari.html) ---
p3 = 'providers/animechina.js'
u = open(p3).read()
if '/cari/?q=' in u:
    u = u.replace(
        "var url = SITE + '/cari/?q=' + encodeURIComponent(q) + (n > 1 ? '&page=' + n : '');",
        "var url = SITE + '/anime/?s=' + encodeURIComponent(q) + (n > 1 ? '&paged=' + n : '');")
    open(p3, 'w').write(u)
    print('animechina: search -> /anime/?s=')
