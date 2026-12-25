#!/usr/bin/env bash
# Downloads the course videos (all CC BY 3.0, credited in each lesson) from Wikimedia Commons and
# converts them to MP4 for the API's video stream. Needs curl and ffmpeg with libx264.
set -euo pipefail
out="$(cd "$(dirname "$0")/.." && pwd)/backend/uploads/videos"
mkdir -p "$out"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

while read -r name url; do
  [ -s "$out/$name.mp4" ] && continue
  echo "Fetching $name"
  curl -fsSL --retry 3 --retry-delay 5 -A 'eduplatform-content-fetch/1.0' -o "$tmp/src" "https://upload.wikimedia.org/wikipedia/commons/$url"
  ffmpeg -nostdin -v error -y -i "$tmp/src" -vf "scale=-2:'min(720,ih)'" -c:v libx264 -preset veryfast -crf 26 \
    -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart "$tmp/out.mp4"
  mv "$tmp/out.mp4" "$out/$name.mp4"
  sleep 2 # Wikimedia throttles rapid downloads.
done <<'LIST'
algo-01-sorting 7/7b/15_Sorting_Algorithms_in_6_Minutes.webm
algo-02-dijkstra b/b4/Dijkstra_s_algorithm_explained.webm
git-01-version-control f/fa/What_is_VCS-_%28Git-SCM%29_%E2%80%A2_Git_Basics_-1.webm
git-02-what-is-git 0/06/What_is_Git-_%28Git-SCM%29_%E2%80%A2_Git_Basics_-2.webm
git-03-get-going 5/53/Get_Going_%28Git-SCM%29_%E2%80%A2_Git_Basics_-3.webm
git-04-quick-wins 4/40/Quick_Wins_with_Git_%28Git-SCM%29_%E2%80%A2_Git_Basics_-4.webm
git-05-pull-requests 2/2b/Pull_Requests_%E2%80%A2_GitHub_%26_Git_Foundations.webm
git-06-reset 2/2c/Reset%E2%80%A2_GitHub_%26_Git_Foundations.webm
LIST
