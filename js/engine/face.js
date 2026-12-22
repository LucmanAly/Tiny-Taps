// Eyes and a mouth, drawn live on a game's canvas, so that anything with a face
// can follow a finger, blink, laugh, get dizzy or sleep.

const LINE = '#3a3357';

// (x, y) is the middle of the face and r how far it reaches. `look` is where
// the eyes point, each way from -1 to 1.
export function drawFace(g, x, y, r, { mood = 'smile', look = [0, 0], blink = false, line = LINE } = {}) {
  const ex = r * 0.44, ey = y - r * 0.2, big = mood === 'oh' || mood === 'laugh' ? 0.34 : 0.29;
  g.lineCap = g.lineJoin = 'round';
  for (const side of [-1, 1]) {
    const cx = x + side * ex;
    if (mood === 'sleep' || blink) {
      g.strokeStyle = line; g.lineWidth = r * 0.12;
      g.beginPath(); g.arc(cx, ey - r * 0.06, r * 0.22, 0.35, 2.8); g.stroke();
      continue;
    }
    if (mood === 'dizzy') {
      g.strokeStyle = line; g.lineWidth = r * 0.12;
      const d = r * 0.18;
      g.beginPath(); g.moveTo(cx - d, ey - d); g.lineTo(cx + d, ey + d); g.moveTo(cx + d, ey - d); g.lineTo(cx - d, ey + d); g.stroke();
      continue;
    }
    g.fillStyle = '#ffffff'; g.strokeStyle = line; g.lineWidth = r * 0.07;
    g.beginPath(); g.arc(cx, ey, r * big, 0, 7); g.fill(); g.stroke();
    const px = cx + look[0] * r * 0.11, py = ey + look[1] * r * 0.11;
    g.fillStyle = line;
    g.beginPath(); g.arc(px, py, r * big * 0.6, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(px + r * 0.06, py - r * 0.07, r * 0.065, 0, 7); g.fill();
  }
  const my = y + r * 0.36;
  g.strokeStyle = line; g.lineWidth = r * 0.11;
  if (mood === 'laugh') {
    g.fillStyle = '#8c3047';
    g.beginPath(); g.moveTo(x - r * 0.36, my - r * 0.08); g.lineTo(x + r * 0.36, my - r * 0.08); g.arc(x, my - r * 0.08, r * 0.36, 0, Math.PI); g.closePath(); g.fill();
    g.fillStyle = '#ff8f9c';
    g.beginPath(); g.ellipse(x, my + r * 0.16, r * 0.19, r * 0.11, 0, 0, 7); g.fill();
    g.lineWidth = r * 0.08;
    g.beginPath(); g.moveTo(x - r * 0.36, my - r * 0.08); g.lineTo(x + r * 0.36, my - r * 0.08); g.arc(x, my - r * 0.08, r * 0.36, 0, Math.PI); g.closePath(); g.stroke();
  } else if (mood === 'oh') {
    g.fillStyle = '#8c3047';
    g.beginPath(); g.ellipse(x, my + r * 0.06, r * 0.15, r * 0.2, 0, 0, 7); g.fill(); g.stroke();
  } else if (mood === 'dizzy') {
    g.beginPath(); g.moveTo(x - r * 0.3, my); g.quadraticCurveTo(x - r * 0.15, my - r * 0.2, x, my); g.quadraticCurveTo(x + r * 0.15, my + r * 0.2, x + r * 0.3, my); g.stroke();
  } else {
    const wide = mood === 'sleep' ? 0.14 : 0.3;
    g.beginPath(); g.moveTo(x - r * wide, my); g.quadraticCurveTo(x, my + r * wide * 1.1, x + r * wide, my); g.stroke();
  }
}
