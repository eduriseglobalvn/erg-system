"""Hiep si thu hai: doi mau xanh (ao, long vu) sang do, giu nguyen giap va mat.
python second_knight.py <assets/shared/knight.webp> <assets/shared/knight-2.webp>"""
import sys
from PIL import Image, ImageChops
im = Image.open(sys.argv[1]).convert('RGBA'); h, s, v = im.convert('RGB').convert('HSV').split()
blue = h.point(lambda x: 255 if 135 < x < 185 else 0)
vivid = s.point(lambda x: max(0, min(255, (x - 110) * 5)))
red = Image.merge('HSV', (h.point(lambda x: (x - 154) % 256), s, v)).convert('RGB')
out = Image.composite(red, im.convert('RGB'), ImageChops.multiply(blue, vivid)); out.putalpha(im.getchannel('A'))
out.save(sys.argv[2], quality=90, method=6)
