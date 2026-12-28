#!/usr/bin/env bash
# Scan struktur kartu + pemutar video dari HTML probe (baca lokal saja, tanpa request).
# Dipakai sebagai bukti sebelum menulis provider Hutatsu. Output: docs/probe/raw/probe-dom.txt
set -u
cd "$(dirname "$0")/raw" || exit 1
OUT=probe-dom.txt
: > "$OUT"

for page in *.html; do
  {
    echo "===== $page"
    printf 'classes : '
    grep -o 'class="[^"]*"' "$page" | sed -e 's/class="//' -e 's/"$//' \
      | tr ' ' '\n' | sort | uniq -c | sort -rn | head -4 | tr '\n' ' '
    echo
    printf 'itemprop: '
    grep -o 'itemprop="[a-zA-Z]*"' "$page" | sort -u | tr '\n' ' '
    echo
    printf 'host-seg: '
    grep -oE 'href="https?://[^"]+"' "$page" | sed -e 's/href="//' -e 's/"$//' \
      | sed -e 's#^https\?://##' | cut -d/ -f1-2 | sort | uniq -c | sort -rn | head -3 | tr '\n' ' '
    echo
    echo 'contoh_kartu:'
    tr -d '\n\r' < "$page" | grep -oE '<article[^>]*>.{0,180}' | head -2 | sed 's/^/  /'
    echo 'player:'
    grep -oiE '<(iframe|video|source)[^>]{0,120}' "$page" | head -3 | sed 's/^/  /'
    grep -oiE 'data-(video|src|file|url)="[^"]{0,90}"' "$page" | sort -u | head -3 | sed 's/^/  /'
    echo 'link_episode:'
    grep -oE 'href="[^"]*(episode|watch)[^"]*"' "$page" | sed -e 's/href="//' -e 's/"$//' \
      | sort -u | head -3 | sed 's/^/  /'
  } >> "$OUT"
done

echo "Selesai: $(wc -l < "$OUT") baris bukti di $OUT"
