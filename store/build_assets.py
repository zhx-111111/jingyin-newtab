#!/usr/bin/env python3
"""生成 Microsoft Edge 加载项商店所需的物料：300 徽标、6 张截图、宣传磁贴。

输入来自仓库 extension/ 与 docs/media/，输出到 store/ 目录。
运行：python3 store/build_assets.py
"""
import os
import shutil
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STORE = os.path.join(ROOT, "store")
SCREEN = os.path.join(STORE, "screenshots")
EXT = os.path.join(ROOT, "extension")
MEDIA = os.path.join(ROOT, "docs", "media")

FONT_BOLD = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
FONT_REG = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"

# (源截图, 输出文件名)
SHOTS = [
    ("light.jpg", "01-浅色主界面.jpg"),
    ("dark.jpg", "02-深色银河.jpg"),
    ("search.jpg", "03-搜索引擎切换.jpg"),
    ("settings.jpg", "04-设置面板.jpg"),
    ("wallpaper.jpg", "05-壁纸选择.jpg"),
    ("work.jpg", "06-分类快捷方式.jpg"),
]


def cover(img: Image.Image, size) -> Image.Image:
    w, h = size
    iw, ih = img.size
    scale = max(w / iw, h / ih)
    nw, nh = int(iw * scale + 0.5), int(ih * scale + 0.5)
    img = img.resize((nw, nh), Image.LANCZOS)
    x = (nw - w) // 2
    y = (nh - h) // 2
    return img.crop((x, y, x + w, y + h))


def main():
    os.makedirs(SCREEN, exist_ok=True)

    # 1) 商店徽标 300x300（源 128，LANCZOS 放大）
    logo = Image.open(os.path.join(EXT, "assets", "lanqi128.png")).convert("RGBA")
    logo.resize((300, 300), Image.LANCZOS).save(os.path.join(STORE, "logo-300.png"))

    # 2) 六张截图（1280x800，JPEG q90）
    for src, dst in SHOTS:
        im = Image.open(os.path.join(MEDIA, src)).convert("RGB")
        if im.size != (1280, 800):
            im = cover(im, (1280, 800))
        im.save(os.path.join(SCREEN, dst), quality=90)

    # 3) 宣传磁贴
    bg = Image.open(os.path.join(EXT, "assets", "wallpapers", "lake.webp")).convert("RGB")

    def fit_font(text, path, max_size, max_width, weight=1.0):
        size = max_size
        while size > 10:
            f = ImageFont.truetype(path, size)
            if f.getlength(text) <= max_width:
                return f
            size -= 1
        return ImageFont.truetype(path, 10)

    def make_tile(size, out, title, subtitle, bg_src=bg):
        w, h = size
        canvas = cover(bg_src, size)
        # 深色渐变遮罩，保证白字可读
        overlay = Image.new("RGBA", size, (10, 16, 30, 150))
        canvas = Image.alpha_composite(canvas.convert("RGBA"), overlay)
        d = ImageDraw.Draw(canvas)
        # 左侧放徽标
        ls = int(h * 0.40)
        lx, ly = int(w * 0.06), (h - ls) // 2
        logo_big = Image.open(os.path.join(EXT, "assets", "lanqi128.png")).convert("RGBA")
        logo_r = logo_big.resize((ls, ls), Image.LANCZOS)
        canvas.paste(logo_r, (lx, ly), logo_r)
        tx = lx + ls + int(w * 0.035)
        avail = w - tx - int(w * 0.06)
        title_f = fit_font(title, FONT_BOLD, int(h * 0.20), avail)
        sub_f = fit_font(subtitle, FONT_REG, int(h * 0.10), avail)
        tb = d.textbbox((0, 0), title, font=title_f)
        sb = d.textbbox((0, 0), subtitle, font=sub_f)
        th = tb[3] - tb[1]
        sh = sb[3] - sb[1]
        block = th + int(h * 0.06) + sh
        ty = ly + (ls - block) // 2
        d.text((tx, ty), title, font=title_f, fill=(255, 255, 255, 255))
        d.text((tx, ty + th + int(h * 0.06)), subtitle, font=sub_f,
               fill=(226, 234, 248, 235))
        canvas.convert("RGB").save(os.path.join(STORE, out))

    make_tile((440, 280), "promo-small-440x280.png",
              "岚栖 · 新标签页", "时钟 · 天气 · 分组快捷方式")
    make_tile((1400, 560), "promo-large-1400x560.png",
              "岚栖 · 新标签页", "可换壁纸 · 跨设备同步 · 深浅色外观")

    print("物料已生成到", STORE)


if __name__ == "__main__":
    main()
