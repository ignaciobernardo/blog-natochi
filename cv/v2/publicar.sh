#!/bin/bash
# Builds natochi.cv/cv. Edit the text in cv/v2/index.html.
exec python3 "$(dirname "$0")/publicar.py"
