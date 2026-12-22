// The drawn pieces every part of the trip shares: the animal cutouts, a face
// behind lit glass for the windows, an animal in a space helmet, and numerals.

export function createPictures(audio, font) {
  const pictures = new Map(), faces = new Map();
  function picture(someone) {
    if (!pictures.has(someone.id)) {
      const img = new Image();
      img.src = someone.art;
      pictures.set(someone.id, img);
      if (someone.sound) audio.load(`animal:${someone.id}`, someone.sound);
    }
    return pictures.get(someone.id);
  }
  // Somebody's face behind lit glass, painted once.
  function portrait(someone) {
    const img = picture(someone);
    if (faces.has(someone.id)) return faces.get(someone.id);
    const c = document.createElement('canvas'), S = 168, { x, y, r } = someone.face, k = S / 2 / r;
    c.width = c.height = S;
    const p = c.getContext('2d');
    p.beginPath(); p.arc(S / 2, S / 2, S / 2, 0, 7); p.clip();
    const lamp = p.createRadialGradient(S / 2, S * 0.4, 4, S / 2, S / 2, S * 0.6);
    lamp.addColorStop(0, '#fffbe0'); lamp.addColorStop(1, '#ffd98a');
    p.fillStyle = lamp;
    p.fillRect(0, 0, S, S);
    if (!img.complete || !img.naturalWidth) return c;
    p.drawImage(img, S / 2 - x * k, S / 2 - y * k + S * 0.05, k, k);
    p.strokeStyle = 'rgba(255, 255, 255, 0.75)'; p.lineWidth = S * 0.045; p.lineCap = 'round';
    p.beginPath(); p.arc(S / 2, S / 2, S * 0.41, Math.PI * 1.06, Math.PI * 1.38); p.stroke();
    faces.set(someone.id, c);
    return c;
  }
  // A whole animal in a space helmet, its feet at (x, foot).
  function astronaut(c, someone, x, foot, size) {
    const img = picture(someone), f = someone.face;
    if (img.complete && img.naturalWidth) c.drawImage(img, x - size / 2, foot - size * 0.97, size, size);
    const hx = x - size / 2 + f.x * size, hy = foot - size * 0.97 + f.y * size, r = f.r * size * 1.14;
    c.fillStyle = 'rgba(205, 235, 255, 0.24)';
    c.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    c.lineWidth = Math.max(1.5, size * 0.024);
    c.beginPath(); c.arc(hx, hy, r, 0, 7); c.fill(); c.stroke();
    c.lineWidth = Math.max(2, size * 0.034);
    c.lineCap = 'round';
    c.beginPath(); c.arc(hx, hy, r * 0.78, Math.PI * 1.1, Math.PI * 1.42); c.stroke();
  }
  // A number with a thick dark outline, readable on anything.
  function write(c, value, x, y, size, color = '#ffffff') {
    c.font = `900 ${Math.round(size)}px ${font}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = size * 0.13;
    c.strokeStyle = '#4b3040';
    c.strokeText(String(value), x, y);
    c.fillStyle = color;
    c.fillText(String(value), x, y);
  }

  return { picture, portrait, astronaut, write };
}
