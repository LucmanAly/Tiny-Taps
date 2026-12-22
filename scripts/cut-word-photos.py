#!/usr/bin/env python3
"""Cuts the everyday objects of My First Words out of their studio photos.

Reads assets/words-photos/*.jpg (the flashcards, which stay as they are) and
writes assets/words-photos/cut/<name>.webp: the same photo on a transparent
background, for the fair where every word flies, bounces and drives around.

A development tool, never needed at runtime:
    pip install opencv-python-headless numpy pillow
    python3 scripts/cut-word-photos.py
"""
import glob
import os

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'words-photos')
SIZE = 512

# Parts as pale as the background behind them, drawn by hand.
KEEP = {
    'bed': [[(70, 352), (190, 285), (235, 258), (302, 257), (332, 178), (555, 205), (553, 245), (530, 272), (570, 285), (575, 330), (540, 345), (552, 390), (518, 422), (500, 418), (470, 440), (355, 508), (332, 480), (328, 410), (240, 392)]],
    'shoe': [[(80, 378), (62, 405), (60, 450), (78, 467), (102, 481), (140, 494), (190, 505), (240, 510), (330, 506), (380, 495), (440, 473), (520, 452), (556, 442), (578, 420), (586, 385), (578, 352), (330, 420), (160, 420)], [(478, 262), (500, 222), (556, 206), (560, 250), (545, 268), (512, 272)]],
    'book': [[(20, 355), (270, 134), (608, 210), (606, 222), (597, 236), (597, 290), (608, 297), (606, 310), (400, 550), (385, 548), (26, 440)]],
    'car': [[(330, 470), (350, 400), (430, 410), (432, 480), (400, 535), (350, 525)], [(585, 390), (598, 360), (615, 370), (617, 410), (600, 440), (586, 430)]],
}
# Nothing outside these outlines belongs to the object: they end the shadows.
WITHIN = {
    'banana': [(30, 330), (70, 330), (270, 370), (400, 330), (500, 220), (530, 100), (580, 100), (585, 230), (593, 290), (575, 350), (530, 415), (470, 468), (400, 505), (340, 521), (290, 524), (230, 517), (170, 497), (120, 468), (75, 425), (38, 382)],
    'apple': [(88, 300), (95, 220), (150, 140), (250, 80), (320, 80), (440, 140), (505, 220), (512, 300), (495, 385), (430, 487), (370, 526), (330, 537), (290, 536), (250, 538), (200, 523), (150, 483), (108, 400)],
    'star': [(320, 90), (347, 108), (402, 233), (542, 250), (563, 270), (552, 297), (448, 386), (478, 530), (472, 557), (445, 564), (310, 493), (180, 562), (150, 558), (141, 520), (172, 390), (68, 292), (62, 270), (85, 248), (240, 233), (293, 108)],
    'bus': [(12, 490), (45, 512), (62, 542), (100, 544), (135, 525), (142, 506), (285, 512), (297, 547), (330, 569), (362, 561), (387, 525), (395, 500), (490, 487), (510, 509), (550, 513), (576, 490), (628, 440), (628, 190), (390, 130), (110, 125), (12, 220)],
    'train': [(38, 545), (60, 563), (195, 561), (215, 552), (250, 566), (290, 537), (350, 541), (420, 522), (480, 507), (560, 484), (620, 474), (634, 300), (520, 190), (240, 140), (120, 140), (40, 420)],
    'spoon': [(75, 150), (88, 117), (125, 110), (182, 127), (233, 178), (262, 230), (268, 268), (332, 303), (402, 362), (482, 422), (562, 452), (593, 490), (587, 517), (555, 527), (518, 517), (468, 473), (398, 402), (318, 328), (250, 298), (200, 300), (150, 283), (103, 237), (77, 185)],
}
SOLID = {'car', 'bus', 'train', 'shoe', 'book', 'apple', 'ball', 'hat', 'star', 'banana', 'boat', 'airplane'}
SHADED = {'bed', 'shoe', 'book', 'car', 'apple', 'ball', 'banana', 'hat', 'star', 'chair', 'cup'}
SMOOTH = {'apple', 'ball', 'banana', 'star', 'spoon', 'hat', 'cup', 'book', 'shoe', 'bed'}


def polygon(points, shape):
    out = np.zeros(shape, np.uint8)
    cv2.fillPoly(out, [np.array(points)], 1)
    return out


def edge(im):
    return np.concatenate([im[:14].reshape(-1, 3), im[:, :8].reshape(-1, 3), im[:, -8:].reshape(-1, 3)])


def cut(name, im):
    h, w = im.shape[:2]
    yy, xx = np.mgrid[:h, :w]
    if name == 'moon':
        return im, np.clip(236 - np.hypot(xx - 319, yy - 313.5) + 0.5, 0, 1)
    if name == 'sun':
        # A glow has no edge: how much whiter it is than the sky behind it.
        f, far = im.astype(np.float32), np.hypot(xx - 322, yy - 292)
        sky = np.array([np.median(f[..., c][far > 300]) for c in range(3)], np.float32)
        a = np.clip((f[..., 2] - sky[2] - 6) / (250 - sky[2]), 0, 1) * np.clip((318 - far) / 60, 0, 1)
        im = np.clip((f - (1 - a[..., None]) * sky) / np.maximum(a[..., None], 0.05), 0, 255).astype(np.uint8)
        im[..., 0] = np.minimum(im[..., 0], (im[..., 2] * np.where(far < 108, 1, 0.72)).astype(np.uint8))
        return im, a
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32)
    ref = np.median(edge(lab), 0)
    hue, light = np.hypot(lab[..., 1] - ref[1], lab[..., 2] - ref[2]), np.abs(lab[..., 0] - ref[0])
    mask = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
    mask[(hue > 10) | (light > 60)] = cv2.GC_PR_FGD
    mask[(hue > 28) | (light > 95)] = cv2.GC_FGD
    mask[(hue < 4) & (light < 22)] = cv2.GC_BGD
    if name in SHADED:
        # A shadow is the background, darker by the same share in every color.
        share = im.astype(np.float32) / np.median(edge(im), 0)
        mean = share.mean(2)
        even = share.std(2) / np.maximum(mean, 0.01) < (0.13 if name in ('ball', 'star', 'hat') else 0.09)
        mask[even & (mean < 1.03) & (mean > (0.62 if name in ('chair', 'cup') else 0.3))] = cv2.GC_BGD
    for part in KEEP.get(name, []):
        mask[polygon(part, (h, w)) == 1] = cv2.GC_FGD
    if name == 'ball':
        mask[np.hypot(xx - 313, yy - 314) > 208] = cv2.GC_BGD
        mask[np.hypot(xx - 313, yy - 314) < 204] = cv2.GC_FGD
    if name == 'bed':
        mask[polygon([(338, 512), (470, 447), (558, 397), (566, 424), (604, 426), (604, 639), (332, 639), (330, 560)], (h, w)) == 1] = cv2.GC_BGD
    if name == 'shoe':
        # The dark under the sole, right along its edge.
        sole = [(0, 440), (58, 455), (76, 470), (100, 484), (140, 498), (190, 509), (240, 514), (290, 515), (335, 510), (380, 499), (440, 477), (520, 456), (560, 445), (582, 424), (639, 410), (639, 639), (0, 639)]
        mask[polygon(sole, (h, w)) == 1] = cv2.GC_BGD
    if name in WITHIN:
        mask[polygon(WITHIN[name], (h, w)) == 0] = cv2.GC_BGD
    mask[:3] = mask[:, :2] = mask[:, -2:] = cv2.GC_BGD
    cv2.grabCut(im, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    m = ((mask == 1) | (mask == 3)).astype(np.uint8)
    if name in SMOOTH:
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    count, label, stats, _ = cv2.connectedComponentsWithStats(m)
    keep = np.isin(label, [i for i in range(1, count) if stats[i, 4] > stats[1:, 4].max() * 0.03]).astype(np.uint8)
    if name in SOLID:
        count, label, stats, _ = cv2.connectedComponentsWithStats(1 - keep)
        for i in range(1, count):
            x, y, ww, hh, _ = stats[i]
            if x > 0 and y > 0 and x + ww < w and y + hh < h:
                keep[label == i] = 1
    a = cv2.GaussianBlur(cv2.morphologyEx(keep, cv2.MORPH_CLOSE, np.ones((3, 3))).astype(np.float32), (0, 0), 1.1)
    a = np.clip((a - 0.5) * 1.9 + 0.35, 0, 1)
    if name == 'house':
        # The lawn runs off the photo: give it round corners.
        q = np.hypot(np.maximum(np.abs(xx - 320) - 240, 0), np.maximum(yy - 560, 0))
        a *= np.clip(78 - q, 0, 1)
    return im, a


def main():
    os.makedirs(os.path.join(ROOT, 'cut'), exist_ok=True)
    for path in sorted(glob.glob(os.path.join(ROOT, '*.jpg'))):
        name = os.path.basename(path)[:-4]
        im, a = cut(name, cv2.imread(path))
        out = Image.fromarray(np.dstack([im[..., ::-1], (a * 255).astype(np.uint8)]))
        out = out.crop(out.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())
        k = SIZE * 0.96 / max(out.size)
        out = out.resize((round(out.width * k), round(out.height * k)), Image.LANCZOS)
        page = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
        page.paste(out, ((SIZE - out.width) // 2, (SIZE - out.height) // 2))
        page.save(os.path.join(ROOT, 'cut', name + '.webp'), quality=86, method=6)


if __name__ == '__main__':
    main()
