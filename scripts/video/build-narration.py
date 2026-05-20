#!/usr/bin/env python3
"""Build narrated video segments using natural neural TTS (edge-tts) or macOS say."""
import asyncio
import json
import math
import os
import subprocess
import sys

WORK = os.environ.get("WORK", "")
FRAMES = os.environ.get("FRAMES", "")
SEGMENTS_JSON = os.environ.get("SEGMENTS_JSON", "")
VOICE = os.environ.get("VOICE", "en-US-AriaNeural")
RATE = os.environ.get("RATE", "")
TTS_ENGINE = os.environ.get("TTS_ENGINE", "edge")  # edge | say


def duration(path: str) -> float:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "csv=p=0", path,
        ],
        text=True,
    ).strip()
    return float(out)


async def speak_edge(text: str, out_mp3: str) -> None:
    import edge_tts

    rate = RATE if RATE else "+0%"
    if rate and not rate.startswith(("+", "-")):
        rate = f"+{rate}%"
    communicate = edge_tts.Communicate(text, VOICE, rate=rate)
    await communicate.save(out_mp3)


def speak_say(text: str, out_audio: str) -> None:
    voice = VOICE if VOICE else "Daniel"
    rate = RATE if RATE else "175"
    ext = os.path.splitext(out_audio)[1]
    if ext != ".aiff":
        out_audio = out_audio.replace(ext, ".aiff")
    subprocess.run(["say", "-v", voice, "-r", rate, "-o", out_audio, text], check=True)


def has_edge_tts() -> bool:
    try:
        import edge_tts  # noqa: F401
        return True
    except ImportError:
        return False


async def synthesize(text: str, seg_dir: str) -> str:
    if TTS_ENGINE == "edge" and has_edge_tts():
        mp3 = os.path.join(seg_dir, "narration.mp3")
        await speak_edge(text, mp3)
        return mp3
    aiff = os.path.join(seg_dir, "narration.aiff")
    speak_say(text, aiff)
    return aiff


async def main() -> None:
    segments = json.load(open(SEGMENTS_JSON))
    concat_path = os.path.join(WORK, "concat.txt")
    open(concat_path, "w").close()

    engine = "edge-tts (neural)" if TTS_ENGINE == "edge" and has_edge_tts() else "macOS say"
    print(f"Narration engine: {engine}, voice: {VOICE}")

    for i, seg in enumerate(segments):
        sid = seg["id"]
        text = seg["narration"]
        seg_dir = os.path.join(WORK, "segments", f"{i:02d}")
        os.makedirs(seg_dir, exist_ok=True)

        audio = await synthesize(text, seg_dir)
        dur = max(4, math.ceil(duration(audio) + 0.5))

        png = os.path.join(FRAMES, f"{sid}.png")
        slide = os.path.join(seg_dir, "slide.png")
        if os.path.isfile(png):
            subprocess.run(["cp", png, slide], check=True)
        else:
            subprocess.run(
                [
                    "ffmpeg", "-y", "-f", "lavfi",
                    "-i", "color=c=0x132238:s=1920x1080:d=1",
                    "-frames:v", "1", slide,
                ],
                check=True,
                capture_output=True,
            )

        part = os.path.join(seg_dir, "part.mp4")
        subprocess.run(
            [
                "ffmpeg", "-y", "-loop", "1", "-i", slide,
                "-i", audio, "-c:v", "libx264", "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-t", str(dur), part, "-loglevel", "error",
            ],
            check=True,
        )
        with open(concat_path, "a") as f:
            f.write(f"file '{part}'\n")
        print(f"  [{i + 1}/{len(segments)}] {sid} ({dur}s)")


if __name__ == "__main__":
    if not WORK or not FRAMES or not SEGMENTS_JSON:
        print("Missing WORK, FRAMES, or SEGMENTS_JSON env vars", file=sys.stderr)
        sys.exit(1)
    asyncio.run(main())
