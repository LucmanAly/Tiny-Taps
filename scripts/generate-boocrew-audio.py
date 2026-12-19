#!/usr/bin/env python3
"""Record Boo Crew picture-quiz lines that have no recording yet.

The quiz narration is a Kokoro neural voice. This script uses Kokoro v1.0
with the af_heart voice, which matches the existing clips closely, at the
speed that matches each kind of line. Like the other clips, the output is a
24 kHz mono 96 kbps MP3 with the same short lead-in and tail, as loud as the
existing clips of its kind and peaking no higher than about -3 dBFS.

Development tool only, never a runtime dependency. Setup:
  pip install kokoro-onnx            (tested with 0.6)
  Put kokoro-v1.0.onnx and voices-v1.0.bin from the model-files-v1.0 release
  of github.com/thewh1teagle/kokoro-onnx in .cache/kokoro, or set KOKORO_DIR.
  ffmpeg and node must be on the PATH.

Usage, from the repository root:
  python3 scripts/generate-boocrew-audio.py              # missing clips only
  python3 scripts/generate-boocrew-audio.py witch-d ...  # remake these clips
Then list any new files in sw.js and bump the release version.
"""
import json
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLUES = os.path.join(ROOT, 'boo-crew', 'quiz', 'clues.js')
SOUNDS = os.path.join(ROOT, 'boo-crew', 'quiz', 'sounds')
MODELS = os.environ.get('KOKORO_DIR', os.path.join(ROOT, '.cache', 'kokoro'))
VOICE = 'af_heart'
RATE = 24000
# Questions are read a little more slowly than hints, and the cheer is quicker.
SPEED = {'question': 0.83, 'hint': 0.85, 'yes': 0.92}
# Median speech level (dBFS) of the existing clips of each kind.
LEVEL = {'question': -17.3, 'hint': -18.5, 'yes': -17.6}
# Spellings the voice reads better than the text on screen.
SAY = {'Awoooo!': 'Ah-woooo!'}
PEAK = 10 ** (-3 / 20)
LEAD, TAIL = 0.11, 0.27


def load_clues():
    script = ("const fs=require('fs');"
              "process.stdout.write(JSON.stringify(new Function("
              "fs.readFileSync(process.argv[1],'utf8')+';return booClues')()))")
    out = subprocess.run(['node', '-e', script, CLUES], capture_output=True, check=True, text=True)
    return json.loads(out.stdout)


def spoken(text):
    text = text.replace('*', '')
    for shown, said in SAY.items():
        text = text.replace(shown, said)
    return text.replace('’', "'").replace('“', '"').replace('”', '"')


def kind(key):
    if key == 'yes':
        return 'yes'
    return 'hint' if key.startswith('h') else 'question'


def speech_level(audio):
    """dBFS of the 20 ms frames that carry speech."""
    hop = RATE // 50
    frames = np.sqrt((audio[:len(audio) // hop * hop].reshape(-1, hop) ** 2).mean(1))
    voiced = frames[frames > frames.max() * 0.1]
    return 20 * np.log10(np.sqrt((voiced ** 2).mean()))


def limit(audio, ceiling):
    """Turn down the rare peak above the ceiling, smoothly over 4 ms."""
    reach = int(0.002 * RATE)
    need = np.minimum(1, ceiling / np.maximum(np.abs(audio), 1e-9))
    padded = np.pad(need, reach, mode='edge')
    gain = np.lib.stride_tricks.sliding_window_view(padded, 2 * reach + 1).min(axis=1)
    # Averaging the windowed minimum keeps every sample under the ceiling.
    gain = np.convolve(np.pad(gain, reach, mode='edge'), np.ones(2 * reach + 1) / (2 * reach + 1), 'valid')
    return audio * gain


def render(kokoro, text, speed, level):
    audio, rate = kokoro.create(spoken(text), voice=VOICE, speed=speed, lang='en-us')
    assert rate == RATE
    audio = np.asarray(audio, dtype=np.float64)
    audio = limit(audio * 10 ** ((level - speech_level(audio)) / 20), PEAK)
    heard = np.flatnonzero(np.abs(audio) > 0.01)
    start, end = heard[0] - int(LEAD * RATE), heard[-1] + int(TAIL * RATE)
    clip = np.zeros(end - start)
    lo, hi = max(start, 0), min(end, len(audio))
    clip[lo - start:hi - start] = audio[lo:hi]
    fade = int(0.005 * RATE)
    clip[:fade] *= np.linspace(0, 1, fade)
    clip[-fade:] *= np.linspace(1, 0, fade)
    return clip


def encode(clip, path, tmp):
    wav = os.path.join(tmp, 'clip.wav')
    with wave.open(wav, 'wb') as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(RATE)
        out.writeframes((np.clip(clip, -1, 1) * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', wav,
                    '-codec:a', 'libmp3lame', '-b:a', '96k', '-ar', str(RATE), '-ac', '1', path],
                   check=True)


def decode(path):
    raw = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', path,
                          '-f', 's16le', '-ac', '1', '-ar', str(RATE), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype='<i2') / 32768


def write_mp3(clip, path, level):
    # MP3 coding shifts the level a little, so correct it once on the result.
    with tempfile.TemporaryDirectory() as tmp:
        encode(clip, path, tmp)
        clip = limit(clip * 10 ** ((level - speech_level(decode(path))) / 20), PEAK)
        encode(clip, path, tmp)


def main(only):
    clues = load_clues()
    wanted = []
    for fid, row in clues.items():
        for key, text in row.items():
            name = f'{fid}-{key}'
            path = os.path.join(SOUNDS, name + '.mp3')
            if name in only or (not only and not os.path.exists(path)):
                wanted.append((name, key, text, path))
    unknown = set(only) - {name for name, *_ in wanted}
    if unknown:
        sys.exit('No line in clues.js for: ' + ', '.join(sorted(unknown)))
    if not wanted:
        print('Every line already has a recording.')
        return
    kokoro = Kokoro(os.path.join(MODELS, 'kokoro-v1.0.onnx'), os.path.join(MODELS, 'voices-v1.0.bin'))
    for name, key, text, path in wanted:
        clip = render(kokoro, text, SPEED[kind(key)], LEVEL[kind(key)])
        write_mp3(clip, path, LEVEL[kind(key)])
        print(f'{name}.mp3  {len(clip) / RATE:.2f}s  {spoken(text)}')


if __name__ == '__main__':
    main(sys.argv[1:])
