#!/bin/bash
# sheet.sh out.png img1 img2 ... (up to 9)
out=$1; shift; n=$#; args=(); fc=""; st=""
for ((k=0;k<n;k++)); do args+=(-i "${@:k+1:1}"); fc+="[$k]scale=640:360[v$k];"; st+="[v$k]"; done
layout=$(python3 -c "n=$n;print('|'.join(f'{(i%3)*640}_{(i//3)*360}' for i in range(n)))")
if [ $n -eq 1 ]; then cp "$1" "$out"; exit; fi
ffmpeg -loglevel error -y "${args[@]}" -filter_complex "${fc}${st}xstack=inputs=${n}:layout=${layout}:fill=gray" "$out"
