#!/usr/bin/env python3
"""生成鲸饮主题应用图标（16/32/48/128）：整鲸 + 水滴气泡。

鲸身轮廓由附件参考图矢量化描摹后平滑得到，再套用品牌渐变配色；
背景为品牌蓝紫渐变，鲸身白系，水滴浅蓝，眼睛深蓝。
输出到 extension/assets。
"""
import os
import cairosvg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "extension", "assets")

WHALE = "M 106.37 39.0 L 104.96 35.02 L 103.34 31.75 L 101.51 29.19 L 99.48 27.33 L 97.23 26.18 L 94.0 26.51 L 89.77 28.34 L 84.54 31.66 L 78.32 36.47 L 72.65 41.46 L 67.53 46.66 L 62.94 52.04 L 58.9 57.62 L 55.51 61.43 L 52.75 63.48 L 50.64 63.77 L 49.16 62.29 L 48.62 60.37 L 49.0 58.0 L 50.32 55.18 L 52.56 51.91 L 54.29 48.69 L 55.51 45.52 L 56.21 42.39 L 56.4 39.32 L 55.62 37.68 L 53.86 37.49 L 51.12 38.74 L 47.4 41.43 L 44.44 44.01 L 42.22 46.48 L 40.77 48.84 L 40.06 51.08 L 37.95 52.87 L 34.42 54.22 L 29.49 55.12 L 23.14 55.57 L 20.0 56.49 L 20.06 57.9 L 23.33 59.8 L 29.81 62.17 L 35.51 64.75 L 40.45 67.53 L 44.61 70.53 L 48.01 73.74 L 51.53 76.49 L 55.19 78.8 L 58.97 80.66 L 62.88 82.07 L 65.86 83.77 L 67.91 85.75 L 69.03 88.03 L 69.22 90.59 L 69.85 91.87 L 70.91 91.87 L 72.4 90.59 L 74.32 88.03 L 77.22 85.3 L 81.1 82.42 L 85.95 79.38 L 91.78 76.17 L 96.58 72.98 L 100.32 69.81 L 103.03 66.65 L 104.7 63.51 L 106.03 60.29 L 107.02 56.99 L 107.68 53.61 L 108.0 50.15 L 107.89 46.56 L 107.34 42.84 Z"
DROP0 = "M 21.06 84.7 L 20.54 85.21 L 20.29 85.91 L 20.29 86.81 L 20.48 87.52 L 20.87 88.03 L 21.31 88.28 L 21.83 88.28 L 22.21 88.09 L 22.47 87.71 L 22.66 86.87 L 22.79 85.59 L 22.72 84.82 L 22.47 84.57 L 22.08 84.44 L 21.57 84.44 Z"
DROP1 = "M 40.03 98.48 L 40.03 98.86 L 40.29 99.24 L 40.8 99.63 L 41.31 99.82 L 41.82 99.82 L 42.21 99.76 L 42.46 99.63 L 42.72 99.37 L 42.98 98.99 L 43.11 98.67 L 43.11 98.41 L 42.91 98.16 L 42.53 97.9 L 41.89 97.77 L 40.99 97.77 L 40.41 97.9 L 40.16 98.16 Z"
EYE_X, EYE_Y, EYE_R = 58.55, 50.06, 2.0

SVG = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
 <defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
   <stop offset="0" stop-color="#7d93e0"/><stop offset=".5" stop-color="#9e90c2"/><stop offset="1" stop-color="#335abc"/>
  </linearGradient>
  <clipPath id="r"><rect x="7" y="7" width="114" height="114" rx="28"/></clipPath>
 </defs>
 <rect x="7" y="7" width="114" height="114" rx="28" fill="url(#bg)"/>
 <g clip-path="url(#r)">
  <circle cx="92" cy="40" r="20" fill="#ffffff" opacity="0.08"/>
  <circle cx="100" cy="106" r="22" fill="#ffffff" opacity="0.07"/>
  <circle cx="16" cy="98" r="12" fill="#ffffff" opacity="0.07"/>
  <path d="{WHALE}" fill="#f4f8ff"/>
  <path d="{DROP0}" fill="#dbeafe"/>
  <path d="{DROP1}" fill="#bcd2f2"/>
  <circle cx="{EYE_X}" cy="{EYE_Y}" r="{EYE_R}" fill="#33508a"/>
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
