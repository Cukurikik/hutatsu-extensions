#!/usr/bin/env bash
# Probe penentu: pola URL episode drakor, id youtube donghuazone, aksi ajax player LK21.
set -u
cd "$(dirname "$0")/raw" || exit 1
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
OUT=probe-det3.txt
: > "$OUT"

APG='https://drakorid.to/nonton/tantara-2026/'
EP1=$(grep -oE 'youtube.com/embed/[A-Za-z0-9_-]+' dr_ep.html | head -1)
echo "ep1_iframe=$EP1" >> "$OUT"
for u in "$APG?ep=2" "${APG%/}-episode-2/" "https://drakorid.to/nonton/tantara-2026-episode-2/" "https://drakorid.to/episode/tantara-2026-2/"; do
  c=$(curl -sS -L --compressed --max-time 15 -A "$UA" -o t.html -w '%{http_code}' "$u" 2>/dev/null || echo ERR)
  id=$(grep -oE 'youtube.com/embed/[A-Za-z0-9_-]+' t.html | head -1)
  echo "$c $u -> $id" >> "$OUT"
done

echo '== donghuazone: petunjuk id youtube ==' >> "$OUT"
tr -d '\n\r' < pl_dz.html | grep -oiE '.{100}ignielYTlazy.{0,200}' | head -2 >> "$OUT"
grep -oE 'data-(id|yt|youtube|video|src)="[^"]{2,30}"' pl_dz.html | sort -u | head -8 >> "$OUT"
grep -oE 'youtu\.be/[A-Za-z0-9_-]{6,20}|[?&]v=[A-Za-z0-9_-]{6,20}' pl_dz.html | sort -u | head -6 >> "$OUT"

echo '== LK21 admin-ajax player ==' >> "$OUT"
for act in muvipro_player_content get_player_data muvipro_get_player gmr_player player_content; do
  body=$(curl -sS --max-time 12 -A "$UA" -H 'X-Requested-With: XMLHttpRequest' \
    -H 'Referer: https://lk21layarkaca21film.live/eps/renegade-nell-season-1-episode-1/' \
    -d "action=$act&id=64408&post_id=64408&episode=1" \
    'https://lk21layarkaca21film.live/wp-admin/admin-ajax.php' 2>/dev/null | head -c 220)
  echo "$act => $body" >> "$OUT"
done

echo "Selesai: $(wc -l < "$OUT") baris"
