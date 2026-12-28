#!/usr/bin/env bash
# Probe penentu: id youtube donghuazone, host sarang-film21 (player LK21), cover drakor.
set -u
cd "$(dirname "$0")/raw" || exit 1
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
OUT=probe-det4.txt
: > "$OUT"

echo '== donghuazone: jejak id youtube ==' >> "$OUT"
grep -oE 'ignielYTlazy[^>]{0,200}' pl_dz.html | head -3 >> "$OUT"
grep -oE 'i\.ytimg\.com/vi/[A-Za-z0-9_-]{6,20}' pl_dz.html | sort -u | head -5 >> "$OUT"
grep -oE 'data-(id|yt|youtube|video|embed)="[A-Za-z0-9_-]{6,20}"' pl_dz.html | sort -u | head -6 >> "$OUT"
grep -oE 'youtube[^"'\'' ]{0,40}' pl_dz.html | sort -u | head -5 >> "$OUT"

echo '== muvipro: host player sarang ==' >> "$OUT"
c=$(curl -sS -L --compressed --max-time 20 -A "$UA" -o mv_sarang.html -w '%{http_code}' 'https://sarang-film21.net/?post_type=episode&p=64408' 2>/dev/null || echo ERR)
echo "sarang $c $(wc -c < mv_sarang.html 2>/dev/null)B" >> "$OUT"
tr -d '\n\r' < mv_sarang.html | grep -oiE '<(iframe|video|source)\b[^>]{0,170}' | head -4 >> "$OUT"
grep -oE 'data-(embed|video|src|url)="[^"]{6,160}"' mv_sarang.html | sort -u | head -6 >> "$OUT"

echo '== drakor: kandidat cover non-analytics ==' >> "$OUT"
tr -d '\n\r' < dr_ep.html | grep -oE 'https://[a-z0-9.-]*(d-cdn|cdn)[^"'\'' ]{0,90}\.(jpg|jpeg|webp|png)' | sort -u | head -6 >> "$OUT"

rm -f mv_sarang.html
