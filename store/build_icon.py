#!/usr/bin/env python3
"""生成鲸饮主题应用图标（16/32/48/128）。输出到 extension/assets。"""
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
  <path d="M92 68 C100 62 108 58 115 57 C111 64 108 69 104 73 C108 77 111 82 115 89 C108 88 100 84 92 80 Z" fill="#bcd2f2"/>
  <path d="M24 71 C24 59 36 52 52 52 C70 52 86 58 93 66 L93 79 C86 87 68 91 50 90 C34 89 24 82 24 71 Z" fill="#f2f7ff"/>
  <path d="M34 84 C46 89 66 89 80 85 C72 80 52 79 38 80 Z" fill="#dfeafd"/>
  <path d="M48 84 C54 88 60 90 64 90 C58 92 50 91 45 87 Z" fill="#bcd2f2"/>
  <path d="M56 52 L60 45 L70 48 L64 55 Z" fill="#bcd2f2"/>
  <circle cx="37" cy="70" r="3" fill="#2b3a63"/>
  <path d="M28 79 C33 81 38 81 42 80" stroke="#2b3a63" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <g fill="#dbeafe"><circle cx="33" cy="44" r="2.4"/><circle cx="40" cy="42" r="2"/><circle cx="26" cy="42" r="2"/></g>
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
