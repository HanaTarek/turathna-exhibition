#!/usr/bin/env bash
# Usage: make-hls.sh input.mp4 output-folder
# Produces the same layout as your existing *-abr folders, but with 240p / 360p / 720p only (no 1080p, to save storage):
#   output-folder/master.m3u8, v0/index.m3u8 + seg_000.ts ..., v1/, v2/   (2-second pieces)
# Only renditions that are not taller than the source are made (never upscales).
set -euo pipefail
IN="$1"; OUT="$2"
rm -rf "$OUT"; mkdir -p "$OUT"

# Probe the source. "-of default=nw=1:nk=1" prints plain values, one per line. (csv output gets a trailing comma, e.g. "1280,",
# on phone videos that carry rotation data, which used to break the integer checks below.)
SRC_W=$(ffprobe -v error -select_streams v:0 -show_entries stream=width  -of default=nw=1:nk=1 "$IN" | head -n1 | tr -dc '0-9')
SRC_H=$(ffprobe -v error -select_streams v:0 -show_entries stream=height -of default=nw=1:nk=1 "$IN" | head -n1 | tr -dc '0-9')
# Phone videos are often stored sideways with a "rotate 90/270" flag. ffmpeg turns them upright, so the height that
# matters is the DISPLAYED one: swap width and height for a quarter turn.
ROT=$(ffprobe -v error -select_streams v:0 -show_entries stream_side_data=rotation -of default=nw=1:nk=1 "$IN" | head -n1 || true)
[ -z "$ROT" ] && ROT=$(ffprobe -v error -select_streams v:0 -show_entries stream_tags=rotate -of default=nw=1:nk=1 "$IN" | head -n1 || true)
ROT=${ROT%%.*}; ROT=${ROT#-}
if [ "$ROT" = "90" ] || [ "$ROT" = "270" ]; then SRC_H=$SRC_W; fi
if [ -z "$SRC_H" ]; then echo "make-hls: cannot read the video height of $IN" >&2; exit 1; fi
HAS_AUDIO=$(ffprobe -v error -select_streams a -show_entries stream=index -of default=nw=1:nk=1 "$IN" | head -n1 || true)

HEIGHTS=(240 360 720)
MAXRATE=(400 800 2800)        # kbit/s
USE=()
for i in "${!HEIGHTS[@]}"; do
  if [ "${HEIGHTS[$i]}" -le "$SRC_H" ]; then USE+=("$i"); fi
done
# source smaller than 240p: keep one rendition at the source height
if [ "${#USE[@]}" -eq 0 ]; then HEIGHTS=("$SRC_H"); MAXRATE=(400); USE=(0); fi

N=${#USE[@]}
FILTER="[0:v]split=${N}"
for k in $(seq 0 $((N-1))); do FILTER+="[s$k]"; done
FILTER+=";"
for k in $(seq 0 $((N-1))); do
  FILTER+="[s$k]scale=-2:${HEIGHTS[${USE[$k]}]},format=yuv420p[o$k];"
done
FILTER=${FILTER%;}

ARGS=(-y -i "$IN" -filter_complex "$FILTER")
VMAP=""
for k in $(seq 0 $((N-1))); do
  R=${MAXRATE[${USE[$k]}]}
  ARGS+=(-map "[o$k]" -c:v:$k libx264 -profile:v high -preset veryfast -crf 23
         -maxrate:v:$k ${R}k -bufsize:v:$k $((R*2))k)
  if [ -n "$HAS_AUDIO" ]; then
    ARGS+=(-map "0:a:0" -c:a:$k aac -b:a:$k 96k -ac 2)
    VMAP+="v:$k,a:$k "
  else
    VMAP+="v:$k "
  fi
done
ARGS+=(-g 48 -keyint_min 48 -sc_threshold 0 -force_key_frames "expr:gte(t,n_forced*2)"
       -f hls -hls_time 2 -hls_playlist_type vod -hls_flags independent_segments
       -hls_segment_type mpegts -hls_segment_filename "$OUT/v%v/seg_%03d.ts"
       -master_pl_name master.m3u8 -var_stream_map "${VMAP% }" "$OUT/v%v/index.m3u8")

ffmpeg -hide_banner -loglevel error "${ARGS[@]}"
echo "HLS ready in $OUT"
