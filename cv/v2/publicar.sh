#!/bin/bash
# Builds natochi.cv/cv (cv/index.html) from cv/v2/index.html, which is the one to edit.
cd "$(dirname "$0")" || exit 1
sed -e "s#url(fonts/#url(v2/fonts/#g" -e "s#'logos/'#'v2/logos/'#g" index.html > ../index.html
