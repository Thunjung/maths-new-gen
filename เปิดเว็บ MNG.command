#!/bin/zsh
cd "$(dirname "$0")" || exit 1
if curl -fsS http://127.0.0.1:41763/ | grep -q '<title>MNG. Maths New Gen</title>'; then
  open 'http://127.0.0.1:41763/'
else
  exec /Library/Frameworks/Python.framework/Versions/3.13/bin/python3 serve.py --open
fi
