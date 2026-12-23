#!/usr/bin/env python3
"""生成鲸饮主题应用图标（16/32/48/128）：整鲸 + 水滴气泡。

鲸身轮廓由附件参考图矢量化描摹后平滑得到；明暗对照原版：鲸身亮白渐变，
尾鳍、右腹侧、胸鳍下垂为冷 lavender 阴影，水滴带白色高光，眼睛 periwinkle。
"""
import os
import cairosvg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "extension", "assets")

WHALE = "M 106.37 39.0 L 104.96 35.02 L 103.34 31.75 L 101.51 29.19 L 99.48 27.33 L 97.23 26.18 L 94.0 26.51 L 89.77 28.34 L 84.54 31.66 L 78.32 36.47 L 72.65 41.46 L 67.53 46.66 L 62.94 52.04 L 58.9 57.62 L 55.51 61.43 L 52.75 63.48 L 50.64 63.77 L 49.16 62.29 L 48.62 60.37 L 49.0 58.0 L 50.32 55.18 L 52.56 51.91 L 54.29 48.69 L 55.51 45.52 L 56.21 42.39 L 56.4 39.32 L 55.62 37.68 L 53.86 37.49 L 51.12 38.74 L 47.4 41.43 L 44.44 44.01 L 42.22 46.48 L 40.77 48.84 L 40.06 51.08 L 37.95 52.87 L 34.42 54.22 L 29.49 55.12 L 23.14 55.57 L 20.0 56.49 L 20.06 57.9 L 23.33 59.8 L 29.81 62.17 L 35.51 64.75 L 40.45 67.53 L 44.61 70.53 L 48.01 73.74 L 51.53 76.49 L 55.19 78.8 L 58.97 80.66 L 62.88 82.07 L 65.86 83.77 L 67.91 85.75 L 69.03 88.03 L 69.22 90.59 L 69.85 91.87 L 70.91 91.87 L 72.4 90.59 L 74.32 88.03 L 77.22 85.3 L 81.1 82.42 L 85.95 79.38 L 91.78 76.17 L 96.58 72.98 L 100.32 69.81 L 103.03 66.65 L 104.7 63.51 L 106.03 60.29 L 107.02 56.99 L 107.68 53.61 L 108.0 50.15 L 107.89 46.56 L 107.34 42.84 Z"
SHADE = [
    "M 53.75 37.07 L 46.31 41.3 L 41.31 45.73 L 38.75 50.34 L 31.5 53.87 L 19.58 56.3 L 16.19 59.12 L 21.31 62.33 L 27.6 64.31 L 35.03 65.08 L 39.64 63.42 L 41.44 59.31 L 44.71 55.53 L 49.45 52.07 L 51.57 51.5 L 51.05 53.8 L 52.46 49.96 L 55.8 39.96 Z",
    "M 98.8 24.58 L 97.91 24.83 L 97.52 29.96 L 97.65 39.96 L 99.83 42.65 L 104.06 38.04 L 105.72 34.19 L 104.83 31.11 L 103.1 28.29 L 100.53 25.73 Z",
    "M 51.18 77.13 L 51.95 78.41 L 54.39 80.14 L 58.49 82.32 L 61.95 83.73 L 64.77 84.38 L 67.01 84.44 L 68.68 83.93 L 69.58 82.39 L 69.7 79.82 L 69.32 78.09 L 68.42 77.2 L 63.68 76.68 L 55.09 76.56 Z",
]
DROP0 = "M 21.06 84.7 L 20.54 85.21 L 20.29 85.91 L 20.29 86.81 L 20.48 87.52 L 20.87 88.03 L 21.31 88.28 L 21.83 88.28 L 22.21 88.09 L 22.47 87.71 L 22.66 86.87 L 22.79 85.59 L 22.72 84.82 L 22.47 84.57 L 22.08 84.44 L 21.57 84.44 Z"
DROP1 = "M 40.03 98.48 L 40.03 98.86 L 40.29 99.24 L 40.8 99.63 L 41.31 99.82 L 41.82 99.82 L 42.21 99.76 L 42.46 99.63 L 42.72 99.37 L 42.98 98.99 L 43.11 98.67 L 43.11 98.41 L 42.91 98.16 L 42.53 97.9 L 41.89 97.77 L 40.99 97.77 L 40.41 97.9 L 40.16 98.16 Z"
DROP_HL = [(26.28, 84.02), (44.73, 95.47)]
EYE_X, EYE_Y, EYE_R = 58.55, 50.06, 2.0

SHADE_PATHS = "\n".join(f'  <path d="{p}" fill="#d6dcfc"/>' for p in SHADE)
HL_PATHS = "\n".join(
    f'  <ellipse cx="{x}" cy="{y}" rx="1.1" ry="1.4" fill="#ffffff" opacity="0.85"/>'
    for x, y in DROP_HL
)

SVG = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
 <defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
   <stop offset="0" stop-color="#4757ff"/><stop offset=".55" stop-color="#6379ff"/><stop offset="1" stop-color="#7d93ff"/>
  </linearGradient>
  <linearGradient id="whaleBody" x1="0" y1="1" x2="1" y2="0">
   <stop offset="0" stop-color="#eef1ff"/><stop offset=".5" stop-color="#f3f6ff"/><stop offset="1" stop-color="#f7faff"/>
  </linearGradient>
  <clipPath id="r"><rect x="7" y="7" width="114" height="114" rx="28"/></clipPath>
  <clipPath id="whaleClip"><path d="{WHALE}"/></clipPath>
 </defs>
 <rect x="7" y="7" width="114" height="114" rx="28" fill="url(#bg)"/>
 <g clip-path="url(#r)">
  <circle cx="92" cy="40" r="20" fill="#ffffff" opacity="0.10"/>
  <circle cx="100" cy="106" r="22" fill="#ffffff" opacity="0.08"/>
  <circle cx="16" cy="98" r="12" fill="#ffffff" opacity="0.08"/>
  <path d="{WHALE}" fill="url(#whaleBody)"/>
  <g clip-path="url(#whaleClip)">
{SHADE_PATHS}
  </g>
  <path d="{DROP0}" fill="#e9f0ff"/>
  <path d="{DROP1}" fill="#eef3ff"/>
{HL_PATHS}
  <circle cx="{EYE_X}" cy="{EYE_Y}" r="{EYE_R}" fill="#5b6dfd"/>
 </g>
</svg>
"""


def main():
    os.makedirs(ASSETS, exist_ok=True)
    for size in (16, 32, 48, 128):
        cairosvg.svg2png(
            bytestring=SVG.encode("utf-8"),
            write_to=os.path.join(ASSETS, f"whale{size}.png"),
            output_width=size,
            output_height=size,
            background_color="none",
        )
    print("icons written:", sorted(os.listdir(ASSETS)))


if __name__ == "__main__":
    main()
