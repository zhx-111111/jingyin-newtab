#!/usr/bin/env python3
"""生成鲸饮主题应用图标（16/32/48/128）：整鲸 + 水滴气泡。输出到 extension/assets。"""
import os
import cairosvg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "extension", "assets")

SVG = """
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
 <defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
   <stop offset="0" stop-color="#7d93e0"/><stop offset=".5" stop-color="#9e90c2"/><stop offset="1" stop-color="#335abc"/>
  </linearGradient>
  <clipPath id="r"><rect x="6" y="6" width="116" height="116" rx="26"/></clipPath>
 </defs>
 <rect x="6" y="6" width="116" height="116" rx="26" fill="url(#bg)"/>
 <g clip-path="url(#r)">
  <circle cx="96" cy="38" r="18" fill="#ffffff" opacity="0.08"/>
  <circle cx="30" cy="92" r="12" fill="#ffffff" opacity="0.07"/>
  <circle cx="96" cy="98" r="16" fill="#ffffff" opacity="0.07"/>
  <path d="M98 40 C107 46 107 62 99 72 C91 82 75 87 61 85 C47 83 37 77 33 68 C29 61 28 55 30 49 C26 47 24 43 26 39 C32 43 36 49 37 54 C34 50 33 45 34 41 C40 45 42 51 42 56 C48 49 60 45 72 44 C84 43 92 36 98 40 Z" fill="#f4f8ff"/>
  <path d="M52 80 C64 87 82 87 92 80 C82 74 64 74 54 76 Z" fill="#dfeafd"/>
  <path d="M64 84 C68 90 72 94 74 94 C68 96 60 94 58 88 Z" fill="#e8f0ff"/>
  <circle cx="92" cy="54" r="3" fill="#33508a"/>
  <path d="M46 90 C46 94 42 96 40 94 C38 92 40 88 46 90 Z" fill="#dbeafe"/>
  <path d="M58 94 C58 98 54 100 52 98 C50 96 52 92 58 94 Z" fill="#bcd2f2"/>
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
