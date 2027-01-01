import json
import subprocess
import sys
from pathlib import Path

STRIPES, STRIPE_HEIGHT = 240, 90
COLUMNS, ROWS, FRAME_HEIGHT = 5, 4, 216
COVER_HEIGHT = 720
COVER_MOMENT = 0.45


def output(*command):
    return subprocess.check_output([str(part) for part in command], stdin=subprocess.DEVNULL)


def draw(source, before, filters, target):
    output("ffmpeg", "-v", "error", "-y", *before, "-i", source, "-vf", filters, "-frames:v", "1", "-q:v", "4", target)


def measure(source):
    found = json.loads(output(
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=width,height:format=duration", "-of", "json", source))
    stream = found["streams"][0]
    return stream["width"] / stream["height"], float(found["format"].get("duration", 0))


def make(folder):
    film, poster = folder / "film.mp4", folder / "poster.jpg"
    source = film if film.exists() else poster
    ratio, seconds = measure(source)
    look = {"ratio": round(ratio, 4)}
    if film.exists():
        stripes = f"fps={STRIPES / seconds},scale=1:{STRIPE_HEIGHT}:flags=area,tile={STRIPES}x1"
        grid = f"fps={COLUMNS * ROWS / seconds},scale=-2:{FRAME_HEIGHT},tile={COLUMNS}x{ROWS}"
        draw(film, [], grid, folder / "frames.jpg")
        draw(film, ["-ss", seconds * COVER_MOMENT], f"scale=-2:{COVER_HEIGHT}", folder / "cover.jpg")
        look |= {"columns": COLUMNS, "rows": ROWS}
    else:
        stripes = f"scale={STRIPES}:{STRIPE_HEIGHT}:flags=area"
    draw(source, [], stripes, folder / "curtain.png")
    (folder / "look.json").write_text(json.dumps(look, indent=2) + "\n")


if __name__ == "__main__":
    for name in sys.argv[1:]:
        make(Path(name))
