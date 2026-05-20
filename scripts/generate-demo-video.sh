#!/usr/bin/env bash
# Generates hackathon-demo.mp4 at repo root using macOS 'say' + ffmpeg.
# Replace with your own screen recording for best hackathon score.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/hackathon-demo.mp4"
WORK="$ROOT/target/demo-video-build"

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "ffmpeg required. Install: brew install ffmpeg"
  exit 1
fi

if ! command -v say >/dev/null 2>&1; then
  echo "macOS 'say' required for narration audio."
  exit 1
fi

rm -rf "$WORK"
mkdir -p "$WORK/segments"
: > "$WORK/concat.txt"

slides=(
  "OpsPulse Commerce Observatory|Hackathon 2.0 observability demo"
  "Application|JWT auth, products, customers, orders, pagination, validation"
  "Docker Compose|PostgreSQL, Prometheus, Grafana, Loki, Promtail, Tempo"
  "Application Health|Request rate, error percent, P95, slowest endpoints"
  "Load test|k6 with 5200 plus requests and 25 virtual users"
  "Anomaly injection|Latency, random 500 errors, slow database query"
  "Database dashboard|HikariCP pool usage and acquire time under stress"
  "Logs dashboard|Errors, login failures, validation, trace ID filter"
  "Distributed traces|Tempo shows HTTP to service to database spans"
  "Conclusion|We can prove where and why the system slows down"
)

narration=(
  "This is OpsPulse Commerce Observatory, our hackathon submission for production observability."
  "The application provides JWT login and CRUD for products, customers, and orders with pagination and validation."
  "Everything runs in Docker Compose with PostgreSQL, Prometheus, Grafana, Loki, Promtail, and Tempo."
  "The Application Health dashboard shows request rate, error percentage, P95 latency, and the slowest endpoints."
  "We run k6 with over five thousand requests to simulate concurrent load and spike tests."
  "Anomaly injection adds latency, random five hundred errors, and a slow database query endpoint."
  "The Database Performance dashboard shows HikariCP connection pool pressure during slow queries."
  "Application Logs in Loki show errors, login failures, validation failures, and trace correlation."
  "In Tempo, traces show custom spans from HTTP through business logic to the database layer."
  "If this system slows down in production, we can prove exactly where and why using metrics, logs, and traces."
)

make_slide() {
  local png="$1" title="$2" subtitle="$3"
  if python3 - "$png" "$title" "$subtitle" <<'PY' 2>/dev/null; then
import sys
from PIL import Image, ImageDraw, ImageFont
path, title, subtitle = sys.argv[1:4]
img = Image.new("RGB", (1920, 1080), (19, 34, 56))
draw = ImageDraw.Draw(img)
try:
    font_l = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 56)
    font_s = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 36)
except OSError:
    font_l = ImageFont.load_default()
    font_s = ImageFont.load_default()
draw.text((960, 460), title, fill=(255, 255, 255), anchor="mm", font=font_l)
draw.text((960, 560), subtitle, fill=(17, 163, 154), anchor="mm", font=font_s)
img.save(path)
PY
    return 0
  fi
  return 1
}

i=0
for slide in "${slides[@]}"; do
  title="${slide%%|*}"
  subtitle="${slide##*|}"
  text="${narration[$i]}"
  seg="$WORK/segments/$(printf '%02d' "$i")"
  mkdir -p "$seg"

  say -v Samantha -r 175 -o "$seg/narration.aiff" "$text"
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$seg/narration.aiff")
  dur=$(python3 -c "import math; print(max(4, math.ceil(float('$dur')+1)))")

  if make_slide "$seg/slide.png" "$title" "$subtitle"; then
    ffmpeg -y -loop 1 -i "$seg/slide.png" -i "$seg/narration.aiff" \
      -c:v libx264 -pix_fmt yuv420p -c:a aac -t "$dur" "$seg/part.mp4" -loglevel error
  else
    ffmpeg -y -f lavfi -i "color=c=0x132238:s=1920x1080:d=$dur" -i "$seg/narration.aiff" \
      -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest "$seg/part.mp4" -loglevel error
  fi

  echo "file '$seg/part.mp4'" >> "$WORK/concat.txt"
  i=$((i + 1))
done

ffmpeg -y -f concat -safe 0 -i "$WORK/concat.txt" -c copy "$OUT" -loglevel error
echo "Created $OUT ($(du -h "$OUT" | cut -f1))"
echo "Tip: replace with a live screen recording via ./scripts/demo-walkthrough.sh for highest score."
