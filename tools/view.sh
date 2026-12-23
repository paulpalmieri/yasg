#!/bin/zsh
# quick look at one character: tools/view.sh A_hero out
cd "$(dirname "$0")/.."
node tools/bake/sheet.ts $2_big.png 7 80 "${1}:idle:0147:0" &
node tools/bake/sheet.ts $2_mov.png 3 84 "${1}:idle::0" "${1}:run:1" "${1}:run:6" "${1}:attack:1" "${1}:attack:3" &
wait
