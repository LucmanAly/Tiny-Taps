#!/usr/bin/env python3
"""Draws one easy line around each animal cutout, for Trace It.

The line follows the picture's own alpha with the gaps between legs and ears
closed, starts at the top and goes around the way an O is written. The paths
printed here are ANIMAL_PATHS in js/data/trace-items.js. A development tool,
never needed at run time.

  python3 scripts/outline-animals.py            every animal that can be traced
  python3 scripts/outline-animals.py cat dog    only these

Needs opencv-python-headless, numpy and Pillow.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ART = Path(__file__).resolve().parent.parent / 'assets' / 'animal-art'
ANIMALS = ('dog cat cow duck sheep horse rooster pig lion elephant frog owl bear bee bunny '
           'butterfly dinosaur fish giraffe monkey shark turtle zebra').split()
SIZE, PAD, STOPS = 512, 120, 26


def ellipse(n):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))


def smooth(points, keep):
    """A closed line without its small wiggles."""
    n = len(points)
    wave = np.fft.fft(points[:, 0] + 1j * points[:, 1])
    wave *= np.exp(-(np.fft.fftfreq(n) * n / keep) ** 2)
    line = np.fft.ifft(wave)
    return np.stack([line.real, line.imag], 1)


def outline(name):
    picture = Image.open(ART / f'{name}.webp').convert('RGBA').resize((SIZE, SIZE))
    shape = (np.array(picture)[:, :, 3] > 90).astype(np.uint8)
    shape = cv2.copyMakeBorder(shape, PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, value=0)
    shape = cv2.morphologyEx(shape, cv2.MORPH_CLOSE, ellipse(113))
    shape = cv2.morphologyEx(shape, cv2.MORPH_OPEN, ellipse(41))
    shape = cv2.dilate(shape, ellipse(13))
    found, _ = cv2.findContours(shape, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    line = max(found, key=cv2.contourArea)[:, 0, :].astype(float) - PAD

    # 1024 points at even distances.
    ring = np.r_[line, line[:1]]
    far = np.r_[0, np.cumsum(np.hypot(*np.diff(ring, axis=0).T))]
    at = np.linspace(0, far[-1], 1025)[:-1]
    line = smooth(np.stack([np.interp(at, far, ring[:, 0]), np.interp(at, far, ring[:, 1])], 1), 13)

    after = np.roll(line, -1, 0)
    if np.sum(line[:, 0] * after[:, 1] - after[:, 0] * line[:, 1]) > 0:
        line = line[::-1]
    top = np.argmin(line[:, 1] + 0.15 * np.abs(line[:, 0] - SIZE / 2))
    line = np.roll(line, -top, 0)

    # A few smooth curves in Trace It's box of 300 by 240, with the picture in the middle.
    stops = line[np.linspace(0, 1024, STOPS + 1).astype(int)[:-1]] * 240 / SIZE + [30, 0]
    path = f'M{stops[0][0]:.0f} {stops[0][1]:.0f}'
    for i in range(STOPS):
        p0, p1, p2, p3 = [stops[(i + j) % STOPS] for j in (-1, 0, 1, 2)]
        a, b = p1 + (p2 - p0) / 6, p2 - (p3 - p1) / 6
        path += f'C{a[0]:.0f} {a[1]:.0f} {b[0]:.0f} {b[1]:.0f} {p2[0]:.0f} {p2[1]:.0f}'
    return path + 'Z'


for animal in sys.argv[1:] or ANIMALS:
    print(f"  {animal}: '{outline(animal)}',")
