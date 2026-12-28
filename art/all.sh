#!/bin/sh
# builds every kit file again, one after the other. usage: art/all.sh [w1 w2 ...]
cd "$(dirname "$0")/.." || exit 1
for f in ${*:-w1 w2 w3 w4 w5 w6 shared landmarks classroom}; do
  python3 "art/$f.py" > "/tmp/$f.log" 2>&1 || echo "$f FAILED, see /tmp/$f.log"
  grep "layout\| MB" "/tmp/$f.log"
done
python3 art/readme.py
