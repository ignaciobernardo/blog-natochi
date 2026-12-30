#!/bin/bash
# Prints cv/v2/index.html to A4 PDF with headless Chrome.
#   ./pdf.sh          -> ernesto-bernardo-cv.pdf        (flecha: name + logo + arrow)
#   ./pdf.sh tinta    -> ernesto-bernardo-cv-tinta.pdf  (logo + brand wash)
cd "$(dirname "$0")" || exit 1
if [ "$1" = tinta ]; then q='?estilo=tinta'; out=ernesto-bernardo-cv-tinta.pdf; else q=''; out=ernesto-bernardo-cv.pdf; fi
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu \
  --no-pdf-header-footer --virtual-time-budget=4000 --allow-file-access-from-files \
  --print-to-pdf="$PWD/$out" "file://$PWD/index.html$q" 2>/dev/null
ls -la "$out"
