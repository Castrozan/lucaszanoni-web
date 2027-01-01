import json
import math
import subprocess
import sys
from pathlib import Path

STRIPES, STRIPE_HEIGHT = 240, 90
COLUMNS, ROWS, FRAME_HEIGHT = 5, 4, 216
COVER_HEIGHT = 720
COVER_MOMENT = 0.45
HUE_BINS = 36
NEXT_HUE_DISTANCE = 50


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


def oklch(red, green, blue):
    def linear(value):
        value /= 255
        return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4

    r, g, b = linear(red), linear(green), linear(blue)
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s
    bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
    return math.hypot(a, bb), math.degrees(math.atan2(bb, a)) % 360


def colours(source, before, filters):
    pixels = output("ffmpeg", "-v", "error", *before, "-i", source, "-vf", filters,
                    "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-")
    bins = [[0.0, 0.0, 0.0, 0.0] for _ in range(HUE_BINS)]
    for at in range(0, len(pixels), 3):
        chroma, hue = oklch(*pixels[at:at + 3])
        one = bins[int(hue / 360 * HUE_BINS) % HUE_BINS]
        one[0] += chroma
        one[1] += chroma * chroma
        one[2] += chroma * math.cos(math.radians(hue))
        one[3] += chroma * math.sin(math.radians(hue))

    def weight(index):
        return sum(bins[(index + step) % HUE_BINS][0] for step in (-1, 0, 1))

    def colour(index):
        near = [bins[(index + step) % HUE_BINS] for step in (-1, 0, 1)]
        total, squares, x, y = (sum(values) for values in zip(*near))
        return [round(math.degrees(math.atan2(y, x)) % 360), round(squares / total if total else 0, 3)]

    def apart(one, other):
        distance = abs(one - other) * 360 / HUE_BINS
        return min(distance, 360 - distance)

    first = max(range(HUE_BINS), key=weight)
    second = max((index for index in range(HUE_BINS) if apart(index, first) >= NEXT_HUE_DISTANCE), key=weight)
    return colour(first), colour(second)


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
    look["main"], look["second"] = colours(source, [], stripes)
    (folder / "look.json").write_text(json.dumps(look, indent=2) + "\n")


if __name__ == "__main__":
    for name in sys.argv[1:]:
        make(Path(name))
