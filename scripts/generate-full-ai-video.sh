#!/usr/bin/env bash
# Full end-to-end hackathon-demo.mp4 with REAL UI screenshots + natural AI voice.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/hackathon-demo.mp4"
WORK="$ROOT/target/ai-video-build"
FRAMES="$WORK/frames"
SEGMENTS_JSON="$ROOT/scripts/video/segments.json"
# Natural neural voice (Microsoft Edge TTS). Alternatives: en-US-GuyNeural, en-US-JennyNeural
VOICE="${VOICE:-en-US-AriaNeural}"
TTS_ENGINE="${TTS_ENGINE:-edge}"
SKIP_CAPTURE="${SKIP_CAPTURE:-0}"

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "Install ffmpeg: brew install ffmpeg"
  exit 1
fi

echo "==> Setting up natural voice (edge-tts)..."
if ! python3 -c "import edge_tts" 2>/dev/null; then
  echo "    Installing edge-tts..."
  pip3 install --user edge-tts -q || pip3 install edge-tts -q
fi

if [[ "$SKIP_CAPTURE" != "1" ]]; then
  echo "==> Starting Docker stack (if needed)..."
  cd "$ROOT"
  docker compose up -d --build 2>/dev/null || true
  for i in $(seq 1 45); do
    if curl -sf "http://localhost:8080/actuator/health" >/dev/null 2>&1; then
      break
    fi
    sleep 2
  done
  if ! curl -sf "http://localhost:8080/actuator/health" >/dev/null 2>&1; then
    echo "Backend not healthy at http://localhost:8080"
    exit 1
  fi

  echo "==> Installing Playwright..."
  cd "$ROOT/scripts/video"
  npm install --silent
  npx playwright install chromium 2>/dev/null || npx playwright install chromium

  echo "==> Capturing live UI screenshots..."
  mkdir -p "$FRAMES"
  node capture-ui.mjs

  echo "==> Generating traffic for Grafana panels..."
  curl -sf "http://localhost:8080/api/anomaly?delayMs=300&errorPercent=10" >/dev/null || true
  curl -sf "http://localhost:8080/api/anomaly/slow-query?iterations=20" >/dev/null || true

  echo "==> Refreshing Grafana screenshots..."
  node recapture-grafana.mjs || true
else
  echo "==> SKIP_CAPTURE=1 — reusing existing frames in $FRAMES"
  if [[ ! -d "$FRAMES" ]] || [[ -z "$(ls -A "$FRAMES" 2>/dev/null)" ]]; then
    echo "No frames found. Run without SKIP_CAPTURE first."
    exit 1
  fi
fi

echo "==> Building video with human-like neural narration..."
export WORK FRAMES SEGMENTS_JSON VOICE RATE="${RATE:-}" TTS_ENGINE
python3 "$ROOT/scripts/video/build-narration.py"

echo "==> Merging into $OUT ..."
ffmpeg -y -f concat -safe 0 -i "$WORK/concat.txt" -c copy "$OUT" -loglevel error

echo ""
echo "Done: $OUT ($(du -h "$OUT" | cut -f1))"
echo "Voice: $VOICE ($TTS_ENGINE)"
echo ""
echo "Voice-only rebuild: SKIP_CAPTURE=1 ./scripts/generate-full-ai-video.sh"
echo "Male voice:         VOICE=en-US-GuyNeural ./scripts/generate-full-ai-video.sh"
