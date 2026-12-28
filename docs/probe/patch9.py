# Bug: di anime-indo.lol SEMUA href kartu adalah halaman episode (bukti lol_s2.html:
# /psyren-episode-10/, /black-clover-2nd-season-episode-13/, /ao-no-hako-season-2-episode-12/).
# Filter !_isEpisode di search/popular/getHomePage membuat hasil selalu 0.
# Perbaikan: jangan buang URL episode; kartu episode tetap item yang sah.

p = 'providers/animeindo.js'
s = open(p).read()

old_filter = "filter(function (it) { return !_isEpisode(it.url); })"
n = s.count(old_filter)
s = s.replace(old_filter, "")

# Rapikan: 'return _cards(html);' tetap valid setelah filter dihapus.
s = s.replace("_cards(html).",
              "_cards(html).")

open(p, 'w').write(s)
print('animeindo: filter !_isEpisode dihapus dari', n, 'tempat')
