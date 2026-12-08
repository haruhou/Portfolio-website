"""Turns scripts/world-map.svg (one <path id="ISO"> per country) into
src/data/countryShapes.json: compact path data plus a label point per country.

Run from the project root:  python3 scripts/build-country-shapes.py
"""
import json
import math
import re

SOURCE = "scripts/world-map.svg"
TARGET = "src/data/countryShapes.json"
MIN_STEP = 0.3  # drop points closer than this (map units); invisible at map size
BOTTOM = 492  # nothing but ocean below this, so trim the viewBox


def fmt(value):
    text = f"{value:.1f}".rstrip("0").rstrip(".")
    return "0" if text in ("", "-0") else text


svg = open(SOURCE).read()
width, height = [float(x) for x in re.search(r'viewBox="([^"]+)"', svg).group(1).split()[2:]]
shapes = {}

for match in re.finditer(r'<path id="([^"]+)" d="([^"]+)"', svg):
    code, d = match.groups()
    rings, ring, x, y = [], None, 0.0, 0.0
    for cmd, args in re.findall(r"([MLHVZ])([^MLHVZ]*)", d):
        nums = [float(n) for n in re.findall(r"-?\d+\.?\d*", args)]
        if cmd == "M":
            x, y = nums
            ring = [(x, y)]
            rings.append(ring)
        elif cmd == "L":
            x, y = nums
            ring.append((x, y))
        elif cmd == "H":
            x = nums[0]
            ring.append((x, y))
        elif cmd == "V":
            y = nums[0]
            ring.append((x, y))

    parts, best, best_area = [], None, -1.0
    for points in rings:
        kept = [points[0]]
        for point in points[1:-1]:
            if math.dist(point, kept[-1]) >= MIN_STEP:
                kept.append(point)
        if len(points) > 1:
            kept.append(points[-1])
        parts.append("M" + "L".join(f"{fmt(px)} {fmt(py)}" for px, py in kept) + "Z")

        xs, ys = [p[0] for p in points], [p[1] for p in points]
        area = (max(xs) - min(xs)) * (max(ys) - min(ys))
        if area > best_area:
            best_area = area
            best = ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2)

    shapes[code] = {"d": "".join(parts), "cx": round(best[0], 1), "cy": round(best[1], 1)}

out = {"viewBox": [0, 0, round(width, 1), BOTTOM], "shapes": shapes}
json.dump(out, open(TARGET, "w"), separators=(",", ":"))
print(f"{len(shapes)} countries -> {TARGET}")
