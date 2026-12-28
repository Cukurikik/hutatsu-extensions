#!/usr/bin/env bash
# Memindai lokasi embed/sumber dari HTML probe lokal (tanpa request).
set -u
cd "$(dirname "$0")/raw" || exit 1
OUT=probe-embed-3.txt
: > "$OUT"
for f in pl_lk21.html pl_biosk.html pl_dz.html; do
  [ -f "$f" ] || continue
  echo "===== $f" >> "$OUT"
  tr -d '\n\r' < "$f" | grep -oiE '<(iframe|video|source|embed)[^>]{0,170}' | head -5 >> "$OUT"
  grep -oiE 'data-(embed|video|server|player|id)="[^"]{2,140}"' "$f" | sort -u | head -10 >> "$OUT"
  tr -d '\n\r' < "$f" | grep -oiE '.{50}(player-wrap|muvipro_player|tvideo).{0,180}' | head -2 >> "$OUT"
done
echo "Selesai: $(wc -l < "$OUT") baris"
