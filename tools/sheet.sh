#!/usr/bin/env bash
# tools/sheet.sh out.png a.png b.png ...   (two per row)
o=$1; shift; n=$#; a=(); f=""; i=0; for x in "$@"; do a+=(-i "$x"); f+="[$i]scale=960:-2,setsar=1[v$i];"; i=$((i+1)); done
l=""; for ((j=0;j<n;j++)); do l+="[v$j]"; done; p=""; for ((j=0;j<n;j++)); do p+="$(( j%2*960 ))_$(for ((k=0;k<j/2;k++)); do printf 'h0+'; done)0|"; done
ffmpeg -v error -y "${a[@]}" -filter_complex "$f${l}xstack=inputs=$n:layout=${p%|}:fill=black" -frames:v 1 "$o"
