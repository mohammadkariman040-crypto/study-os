#!/usr/bin/env python3
"""Remove only the edge-connected black matte from the original Study OS symbol."""
from collections import deque
from pathlib import Path
from PIL import Image

path = Path("study-os-symbol-v112.png")
if not path.exists():
    raise SystemExit("Original symbol file is missing.")

image = Image.open(path).convert("RGBA")
pixels = image.load()
width, height = image.size

def is_black_matte(pixel):
    red, green, blue, alpha = pixel
    if alpha == 0:
        return False
    return max(red, green, blue) <= 58 and (max(red, green, blue) - min(red, green, blue)) <= 28

visited = bytearray(width * height)
queue = deque()

def seed(x, y):
    index = y * width + x
    if not visited[index] and is_black_matte(pixels[x, y]):
        visited[index] = 1
        queue.append((x, y))

for x in range(width):
    seed(x, 0)
    seed(x, height - 1)
for y in range(height):
    seed(0, y)
    seed(width - 1, y)

while queue:
    x, y = queue.popleft()
    if x > 0:
        seed(x - 1, y)
    if x + 1 < width:
        seed(x + 1, y)
    if y > 0:
        seed(x, y - 1)
    if y + 1 < height:
        seed(x, y + 1)

removed = 0
for y in range(height):
    for x in range(width):
        if visited[y * width + x]:
            red, green, blue, alpha = pixels[x, y]
            if alpha:
                pixels[x, y] = (red, green, blue, 0)
                removed += 1

alpha_values = image.getchannel("A")
alpha_min, alpha_max = alpha_values.getextrema()
corners = [pixels[0, 0], pixels[width - 1, 0], pixels[0, height - 1], pixels[width - 1, height - 1]]
print(f"source={path} size={width}x{height} removed_black_background_pixels={removed}")
print(f"alpha_range_after={alpha_min}..{alpha_max} corner_alpha={[p[3] for p in corners]}")

if removed:
    image.save(path, format="PNG", optimize=True)
    check = Image.open(path).convert("RGBA")
    if check.getchannel("A").getextrema()[0] != 0:
        raise SystemExit("PNG validation failed: transparent pixels were not retained.")
    print("Saved original emblem with exterior black matte made transparent; RGB artwork was not redrawn.")
else:
    print("No edge-connected black matte found. The source may already be transparent; no pixels were changed.")
