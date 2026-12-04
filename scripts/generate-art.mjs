// Makes the picture banners used in the app (genre tiles, page headers) and saves them in assets/art.
// It draws each picture itself (layered gradients, glows and silhouettes), so there is no watermark and no limit.
// Optional: run with AI=1 to try the free Pollinations image service first (it is rate limited and may add a watermark).
// It also writes src/lib/art.generated.ts, the list the app uses to find the pictures.
// Pictures that already exist are kept. Delete one (or run with FORCE=1) to make a new one.
import fs from 'node:fs';
import sharp from 'sharp';

const STYLE = 'digital painting, cinematic lighting, rich colors, soft glow, highly detailed illustration, no text, no letters, no watermark';
const ITEMS = [
  ['genre-fantasy', 768, 296, 'a glowing magical castle on a floating island, dragons in a twilight sky, fantasy world', '#2E5AA8'],
  ['genre-romance', 768, 296, 'two silhouettes under a sunset with falling petals, warm pink and gold sky, romantic mood', '#8A2F4B'],
  ['genre-sci-fi', 768, 296, 'a futuristic city with neon lights and a giant ringed planet, spaceship flying, science fiction', '#1F6F6B'],
  ['genre-mystery', 768, 296, 'a foggy victorian street at night with a lone detective and a glowing lantern, mystery', '#6B3A82'],
  ['genre-adventure', 768, 296, 'an explorer on a mountain ridge looking at a vast valley and ancient ruins at sunrise, adventure', '#B4452F'],
  ['genre-humor', 768, 296, 'a playful colorful scene of cartoon confetti, bright cheerful shapes and funny characters, joyful', '#3A7D44'],
  ['genre-horror', 768, 296, 'a haunted old house under a blood moon with crows and mist, dark horror atmosphere', '#4A3A6B'],
  ['genre-historical', 768, 296, 'an ancient kingdom with stone walls, knights and banners at golden hour, historical epic', '#A8742E'],
  ['genre-drama', 768, 296, 'a person standing alone at a rainy window with city lights reflecting, emotional drama', '#7A3B3B'],
  ['genre-poetry', 768, 296, 'a calm moonlit lake with floating paper lanterns and soft watercolor sky, poetic dreamy', '#3B6B7A'],
  ['studio-manuscript', 520, 320, 'warm glowing manuscript pages with a quill pen, amber light', '#B4452F'],
  ['studio-idea', 520, 320, 'a bright idea spark with rays and stars, violet', '#6B3A82'],
  ['studio-characters', 520, 320, 'layered character silhouettes with soft glow, blue', '#2E5AA8'],
  ['studio-world', 520, 320, 'a small planet with mountains and an orbit ring, teal', '#1F6F6B'],
  ['studio-plot', 520, 320, 'a winding story path with glowing waypoints, gold and indigo', '#A8742E'],
  ['studio-assistant', 520, 320, 'floating conversation bubbles with sparkles, rose', '#8A2F4B'],
  ['hero-discover', 900, 420, 'a magical library with floating glowing books and warm light beams, blue tones', '#2F5FD0'],
  ['hero-studio', 900, 420, 'a writer desk at night with a glowing feather pen, floating pages turning into stars, blue and violet', '#5A3FC0'],
  ['hero-comics', 900, 420, 'bold pop-art comic book panels with bright halftone dots and action lines, vivid colors', '#C2285A'],
  ['hero-profile', 900, 420, 'a dreamy sky of soft blue clouds and stars with an open book glowing, peaceful', '#3563D8'],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FORCE = process.env.FORCE === '1' || process.env.FRESH === '1';

// ---- Drawn artwork: layered scenes made from gradients, glows and silhouettes (no watermark, no limits) ----
function maker(key, w, h) {
  let seed = [...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const f = (n) => Number(n).toFixed(1);
  const stars = (n, maxY = h * 0.7, op = 0.85) => Array.from({ length: n }, () => `<circle cx="${f(rnd() * w)}" cy="${f(rnd() * maxY)}" r="${f(0.6 + rnd() * 1.6)}" fill="#fff" opacity="${f(0.2 + rnd() * op)}"/>`).join('');
  const glow = (cx, cy, r, c, o = 0.9) => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${c}" opacity="${o}" filter="url(#bl)"/>`;
  const ridge = (base, amp, color, steps = 9, o = 1) => {
    let d = `M0 ${h} L0 ${f(base)}`;
    for (let i = 1; i <= steps; i++) d += ` L${f((w * i) / steps)} ${f(base - rnd() * amp)}`;
    return `<path d="${d} L${w} ${h} Z" fill="${color}" opacity="${o}"/>`;
  };
  const skyline = (base, color, minH, maxH, lit) => {
    let out = ''; let x = -5;
    while (x < w) {
      const bw = 18 + rnd() * 38, bh = minH + rnd() * (maxH - minH);
      out += `<rect x="${f(x)}" y="${f(base - bh)}" width="${f(bw)}" height="${f(bh + 400)}" fill="${color}"/>`;
      if (lit) for (let k = 0; k < bh / 14; k++) if (rnd() > 0.55) out += `<rect x="${f(x + 4 + rnd() * (bw - 10))}" y="${f(base - bh + 6 + k * 12)}" width="3" height="4" fill="${lit}" opacity="${f(0.4 + rnd() * 0.6)}"/>`;
      x += bw + 2 + rnd() * 5;
    }
    return out;
  };
  const sky = (c1, c2, c3) => `<linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="0.6" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></linearGradient>`;
  const wrap = (defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs>${defs}<filter id="bl" x="-50%" y="-50%" width="200%" height="200%"><filter-blur/></filter><filter id="bs"><feGaussianBlur stdDeviation="${f(h / 40)}"/></filter></defs><rect width="${w}" height="${h}" fill="url(#sk)"/>${body}</svg>`.replace('<filter-blur/>', `<feGaussianBlur stdDeviation="${f(h / 11)}"/>`);
  const castle = (cx, base, scale, color) => {
    const u = scale;
    const towers = [[-70, 70, 26], [-40, 105, 30], [0, 140, 36], [42, 100, 30], [74, 68, 24]];
    let out = `<rect x="${f(cx - 90 * u)}" y="${f(base - 50 * u)}" width="${f(180 * u)}" height="${f(60 * u)}" fill="${color}"/>`;
    for (const [dx, th, tw] of towers) {
      const x = cx + dx * u;
      out += `<rect x="${f(x - (tw / 2) * u)}" y="${f(base - th * u)}" width="${f(tw * u)}" height="${f(th * u)}" fill="${color}"/><polygon points="${f(x - (tw / 2 + 4) * u)},${f(base - th * u)} ${f(x)},${f(base - (th + 34) * u)} ${f(x + (tw / 2 + 4) * u)},${f(base - th * u)}" fill="${color}"/>`;
    }
    return out;
  };
  return { rnd, f, stars, glow, ridge, skyline, sky, wrap, castle };
}

function fallbackSvg(key, w, h, base) {
  const m = maker(key, w, h);
  const { rnd, f, stars, glow, ridge, skyline, sky, wrap, castle } = m;
  switch (key) {
    case 'genre-fantasy':
      return wrap(sky('#0e1240', '#4b2a86', '#e0689a'), stars(70, h * 0.6) + glow(w * 0.72, h * 0.3, h * 0.2, '#ffe9b8', 0.95) + `<circle cx="${f(w * 0.72)}" cy="${f(h * 0.3)}" r="${f(h * 0.11)}" fill="#fff6de"/>` + ridge(h * 0.72, h * 0.25, '#2a1d5e') + castle(w * 0.36, h * 0.8, h / 300, '#120c33') + ridge(h * 0.9, h * 0.12, '#0b0724'));
    case 'genre-romance':
      return wrap(sky('#5a2a6e', '#e0527f', '#ffb86b'), glow(w * 0.5, h * 0.62, h * 0.35, '#ffd27a', 0.9) + `<circle cx="${f(w * 0.5)}" cy="${f(h * 0.62)}" r="${f(h * 0.2)}" fill="#ffe7b0"/>` + `<rect y="${f(h * 0.7)}" width="${w}" height="${f(h * 0.3)}" fill="#7a2b5e" opacity="0.7"/>` + Array.from({ length: 22 }, () => `<circle cx="${f(rnd() * w)}" cy="${f(rnd() * h)}" r="${f(3 + rnd() * 7)}" fill="#ffd1e1" opacity="${f(0.25 + rnd() * 0.5)}"/>`).join(''));
    case 'genre-sci-fi':
      return wrap(sky('#04121f', '#0b3b53', '#1f8f8f'), stars(90, h * 0.8) + glow(w * 0.75, h * 0.32, h * 0.3, '#4fe3dc', 0.5) + `<circle cx="${f(w * 0.75)}" cy="${f(h * 0.32)}" r="${f(h * 0.2)}" fill="#1b6f86"/><ellipse cx="${f(w * 0.75)}" cy="${f(h * 0.32)}" rx="${f(h * 0.38)}" ry="${f(h * 0.07)}" fill="none" stroke="#9ff3ee" stroke-width="3" opacity="0.75" transform="rotate(-18 ${f(w * 0.75)} ${f(h * 0.32)})"/>` + skyline(h * 0.95, '#06202c', h * 0.12, h * 0.5, '#7ff7ef') + skyline(h, '#031219', h * 0.08, h * 0.3, '#4fe3dc'));
    case 'genre-mystery':
      return wrap(sky('#150a24', '#2d1b4d', '#5a3a7a'), stars(30, h * 0.5, 0.5) + glow(w * 0.2, h * 0.3, h * 0.18, '#ffe8a8', 0.8) + `<circle cx="${f(w * 0.2)}" cy="${f(h * 0.3)}" r="${f(h * 0.07)}" fill="#fff0c8"/>` + skyline(h * 0.9, '#0d0718', h * 0.2, h * 0.6, '#ffd47a') + `<ellipse cx="${f(w * 0.6)}" cy="${f(h * 0.85)}" rx="${f(w * 0.5)}" ry="${f(h * 0.12)}" fill="#bfa8e0" opacity="0.25" filter="url(#bs)"/>`);
    case 'genre-adventure':
      return wrap(sky('#3b2a6b', '#ef7b45', '#ffd27a'), glow(w * 0.62, h * 0.55, h * 0.3, '#fff0b0', 0.9) + `<circle cx="${f(w * 0.62)}" cy="${f(h * 0.55)}" r="${f(h * 0.13)}" fill="#fffbe0"/>` + ridge(h * 0.62, h * 0.35, '#b2503a', 8) + ridge(h * 0.78, h * 0.3, '#7a2f35', 10) + ridge(h * 0.92, h * 0.22, '#3d1a2c', 12));
    case 'genre-humor': {
      const cols = ['#ffd23f', '#ff6b6b', '#4ecdc4', '#ffffff', '#a06cd5', '#ff9f1c'];
      let o = '';
      for (let i = 0; i < 46; i++) {
        const x = rnd() * w, y = rnd() * h, c = cols[Math.floor(rnd() * cols.length)], s = 8 + rnd() * 22;
        o += i % 3 === 0 ? `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s / 2)}" fill="${c}" opacity="0.9"/>` : i % 3 === 1 ? `<rect x="${f(x)}" y="${f(y)}" width="${f(s)}" height="${f(s / 2.4)}" rx="3" fill="${c}" opacity="0.9" transform="rotate(${f(rnd() * 180)} ${f(x)} ${f(y)})"/>` : `<polygon points="${f(x)},${f(y)} ${f(x + s)},${f(y)} ${f(x + s / 2)},${f(y - s)}" fill="${c}" opacity="0.9" transform="rotate(${f(rnd() * 180)} ${f(x)} ${f(y)})"/>`;
      }
      return wrap(sky('#1f9d57', '#3bbf6f', '#a6e36b'), glow(w * 0.3, h * 0.3, h * 0.3, '#fff3a0', 0.6) + o);
    }
    case 'genre-horror':
      return wrap(sky('#07040d', '#2a0c24', '#5a1330'), stars(25, h * 0.4, 0.4) + glow(w * 0.7, h * 0.32, h * 0.3, '#ff5a4a', 0.55) + `<circle cx="${f(w * 0.7)}" cy="${f(h * 0.32)}" r="${f(h * 0.14)}" fill="#ff6b5a"/>` + ridge(h * 0.82, h * 0.15, '#12060f') + `<rect x="${f(w * 0.25)}" y="${f(h * 0.5)}" width="${f(w * 0.16)}" height="${f(h * 0.5)}" fill="#07030a"/><polygon points="${f(w * 0.24)},${f(h * 0.5)} ${f(w * 0.33)},${f(h * 0.3)} ${f(w * 0.42)},${f(h * 0.5)}" fill="#07030a"/><rect x="${f(w * 0.3)}" y="${f(h * 0.62)}" width="9" height="13" fill="#ffb347"/><rect x="${f(w * 0.35)}" y="${f(h * 0.62)}" width="9" height="13" fill="#ffb347"/>` + `<ellipse cx="${f(w * 0.5)}" cy="${f(h * 0.95)}" rx="${f(w * 0.6)}" ry="${f(h * 0.12)}" fill="#d9c4e8" opacity="0.2" filter="url(#bs)"/>`);
    case 'genre-historical':
      return wrap(sky('#40290f', '#c47a2c', '#ffd98a'), glow(w * 0.78, h * 0.35, h * 0.3, '#fff0b8', 0.9) + `<circle cx="${f(w * 0.78)}" cy="${f(h * 0.35)}" r="${f(h * 0.11)}" fill="#fff6d6"/>` + ridge(h * 0.75, h * 0.2, '#7a4a1a', 8) + castle(w * 0.3, h * 0.88, h / 260, '#2a1808') + `<rect y="${f(h * 0.88)}" width="${w}" height="${f(h * 0.2)}" fill="#1a0f05"/>`);
    case 'genre-drama': {
      let rain = '';
      for (let i = 0; i < 90; i++) { const x = rnd() * w, y = rnd() * h; rain += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x - 6)}" y2="${f(y + 22)}" stroke="#bcd0ea" stroke-width="1.2" opacity="${f(0.15 + rnd() * 0.3)}"/>`; }
      let bokeh = '';
      for (let i = 0; i < 16; i++) bokeh += `<circle cx="${f(rnd() * w)}" cy="${f(h * 0.5 + rnd() * h * 0.45)}" r="${f(6 + rnd() * 16)}" fill="${['#ffcf70', '#ff8a7a', '#8ad0ff'][i % 3]}" opacity="${f(0.2 + rnd() * 0.35)}" filter="url(#bs)"/>`;
      return wrap(sky('#0e1624', '#2a3a55', '#58708f'), skyline(h * 0.9, '#0b121d', h * 0.15, h * 0.55, '#ffcf70') + bokeh + rain);
    }
    case 'genre-poetry': {
      let lanterns = '';
      for (let i = 0; i < 14; i++) { const x = rnd() * w, y = h * 0.1 + rnd() * h * 0.7; lanterns += glow(x, y, 16, '#ffcf70', 0.55) + `<rect x="${f(x - 4)}" y="${f(y - 5)}" width="8" height="10" rx="2" fill="#ffe3a0"/>`; }
      return wrap(sky('#0a1a33', '#1f4d6b', '#6fb5c9'), stars(50, h * 0.5, 0.6) + glow(w * 0.3, h * 0.28, h * 0.25, '#e8f4ff', 0.7) + `<circle cx="${f(w * 0.3)}" cy="${f(h * 0.28)}" r="${f(h * 0.1)}" fill="#f4faff"/>` + `<rect y="${f(h * 0.68)}" width="${w}" height="${f(h * 0.32)}" fill="#0b2a44" opacity="0.8"/><rect x="${f(w * 0.26)}" y="${f(h * 0.7)}" width="${f(h * 0.09)}" height="${f(h * 0.25)}" fill="#e8f4ff" opacity="0.18" filter="url(#bs)"/>` + lanterns);
    }
    case 'studio-manuscript': {
      let pages = '';
      for (let i = 0; i < 3; i++) {
        const x = w * (0.2 + i * 0.1), y = h * (0.16 + i * 0.05);
        pages += `<g transform="rotate(${f(-9 + i * 7)} ${f(x + 80)} ${f(y + 100)})"><rect x="${f(x)}" y="${f(y)}" width="${f(w * 0.36)}" height="${f(h * 0.7)}" rx="10" fill="#fff4dc" opacity="${f(0.55 + i * 0.2)}"/>` + Array.from({ length: 7 }, (_, k) => `<rect x="${f(x + 16)}" y="${f(y + 22 + k * h * 0.085)}" width="${f(w * (0.2 + (k % 3) * 0.05))}" height="5" rx="2.5" fill="#b4452f" opacity="0.35"/>`).join('') + '</g>';
      }
      return wrap(sky('#3a1410', '#a8452a', '#f2a65a'), glow(w * 0.75, h * 0.25, h * 0.35, '#ffd58a', 0.7) + pages + `<path d="M${f(w * 0.62)} ${f(h * 0.88)} L${f(w * 0.9)} ${f(h * 0.12)} L${f(w * 0.94)} ${f(h * 0.16)} Z" fill="#fff" opacity="0.92"/>` + stars(25, h, 0.5));
    }
    case 'studio-idea': {
      let rays = '';
      for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; rays += `<line x1="${f(w * 0.5 + Math.cos(a) * h * 0.26)}" y1="${f(h * 0.5 + Math.sin(a) * h * 0.26)}" x2="${f(w * 0.5 + Math.cos(a) * h * (0.4 + (i % 2) * 0.12))}" y2="${f(h * 0.5 + Math.sin(a) * h * (0.4 + (i % 2) * 0.12))}" stroke="#ffe9a8" stroke-width="5" stroke-linecap="round" opacity="0.8"/>`; }
      return wrap(sky('#1a0b3d', '#5a2a9a', '#b86be0'), stars(50, h, 0.8) + glow(w * 0.5, h * 0.5, h * 0.4, '#ffd98a', 0.8) + rays + `<circle cx="${f(w * 0.5)}" cy="${f(h * 0.5)}" r="${f(h * 0.2)}" fill="#fff3c4"/>`);
    }
    case 'studio-characters':
      return wrap(sky('#0b1a4a', '#2a5fc0', '#7fb8f0'), glow(w * 0.5, h * 0.3, h * 0.4, '#bfe0ff', 0.5) + [[0.3, 0.34, '#0e2a6e', 0.8], [0.7, 0.36, '#173f94', 0.9], [0.5, 0.42, '#06163f', 1]].map(([x, s, c, o]) => `<circle cx="${f(w * x)}" cy="${f(h * 0.42)}" r="${f(h * s * 0.42)}" fill="${c}" opacity="${o}"/><ellipse cx="${f(w * x)}" cy="${f(h * 1.02)}" rx="${f(h * s * 0.9)}" ry="${f(h * s * 1.1)}" fill="${c}" opacity="${o}"/>`).join('') + stars(30, h * 0.5, 0.6));
    case 'studio-world':
      return wrap(sky('#031a1c', '#0b5a58', '#2fb5a0'), stars(60, h, 0.8) + glow(w * 0.5, h * 0.55, h * 0.45, '#7ff0d0', 0.45) + `<circle cx="${f(w * 0.5)}" cy="${f(h * 0.55)}" r="${f(h * 0.34)}" fill="#0f7a6c"/><path d="M${f(w * 0.5 - h * 0.3)} ${f(h * 0.62)} L${f(w * 0.5 - h * 0.12)} ${f(h * 0.45)} L${f(w * 0.5)} ${f(h * 0.58)} L${f(w * 0.5 + h * 0.12)} ${f(h * 0.4)} L${f(w * 0.5 + h * 0.3)} ${f(h * 0.62)} Z" fill="#064a44"/><ellipse cx="${f(w * 0.5)}" cy="${f(h * 0.55)}" rx="${f(h * 0.55)}" ry="${f(h * 0.1)}" fill="none" stroke="#c8fff0" stroke-width="3" opacity="0.7" transform="rotate(-16 ${f(w * 0.5)} ${f(h * 0.55)})"/>`);
    case 'studio-plot': {
      const pts = [[0.1, 0.8], [0.3, 0.55], [0.48, 0.7], [0.68, 0.3], [0.9, 0.22]];
      const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(w * x)} ${f(h * y)}`).join(' ');
      return wrap(sky('#141040', '#3a2f8a', '#d9a04a'), stars(40, h * 0.6, 0.6) + ridge(h * 0.85, h * 0.25, '#1b1650', 7, 0.8) + `<path d="${d}" fill="none" stroke="#ffe3a0" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>` + pts.map(([x, y]) => glow(w * x, h * y, 20, '#ffd27a', 0.9) + `<circle cx="${f(w * x)}" cy="${f(h * y)}" r="11" fill="#fff6d8"/>`).join(''));
    }
    case 'studio-assistant':
      return wrap(sky('#2a0a2e', '#8a2f6b', '#f0709a'), stars(40, h, 0.7) + glow(w * 0.3, h * 0.35, h * 0.3, '#ffb3d1', 0.6) + `<rect x="${f(w * 0.12)}" y="${f(h * 0.18)}" width="${f(w * 0.46)}" height="${f(h * 0.3)}" rx="22" fill="#fff" opacity="0.92"/><polygon points="${f(w * 0.2)},${f(h * 0.48)} ${f(w * 0.26)},${f(h * 0.48)} ${f(w * 0.2)},${f(h * 0.58)}" fill="#fff" opacity="0.92"/><rect x="${f(w * 0.42)}" y="${f(h * 0.52)}" width="${f(w * 0.46)}" height="${f(h * 0.3)}" rx="22" fill="#ffd1e1" opacity="0.88"/>` + [0.2, 0.3, 0.4].map((x) => `<circle cx="${f(w * x)}" cy="${f(h * 0.33)}" r="7" fill="#8a2f6b"/>`).join(''));
    case 'hero-discover': {
      let books = '';
      for (let i = 0; i < 14; i++) { const x = rnd() * w, y = h * 0.15 + rnd() * h * 0.6, bw = 36 + rnd() * 26, bh = 50 + rnd() * 30; books += `<g transform="rotate(${f(-25 + rnd() * 50)} ${f(x)} ${f(y)})"><rect x="${f(x)}" y="${f(y)}" width="${f(bw)}" height="${f(bh)}" rx="5" fill="${['#2f5fd0', '#69b4ff', '#8c6cf0', '#ffc066', '#ffffff'][i % 5]}" opacity="${f(0.55 + rnd() * 0.4)}"/><rect x="${f(x + 5)}" y="${f(y + 8)}" width="${f(bw * 0.5)}" height="4" rx="2" fill="#fff" opacity="0.7"/></g>`; }
      return wrap(sky('#0b1a4a', '#1d3d96', '#4c8dd8'), glow(w * 0.5, h * 0.05, h * 0.6, '#9fd0ff', 0.55) + stars(60, h) + books);
    }
    case 'hero-studio':
      return wrap(sky('#120a33', '#3a2a8a', '#7f5af0'), stars(80, h) + glow(w * 0.7, h * 0.3, h * 0.35, '#c8b6ff', 0.6) + Array.from({ length: 9 }, (_, i) => `<g transform="rotate(${f(-20 + i * 9)} ${f(w * 0.2 + i * w * 0.08)} ${f(h * 0.5)})"><rect x="${f(w * 0.2 + i * w * 0.08)}" y="${f(h * (0.2 + (i % 3) * 0.18))}" width="46" height="62" rx="5" fill="#fff" opacity="${f(0.18 + i * 0.05)}"/></g>`).join('') + ridge(h * 0.9, h * 0.1, '#0a0620'));
    case 'hero-comics': {
      let dots = '';
      for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < w; x += 16) dots += `<circle cx="${x}" cy="${y}" r="${f(2 + (x / w) * 4)}" fill="#fff" opacity="0.28"/>`;
      let burst = `<polygon fill="#ffe14d" points="`;
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = (i % 2 ? 0.55 : 0.95) * h * 0.55; burst += `${f(w * 0.68 + Math.cos(a) * r * 1.35)},${f(h * 0.5 + Math.sin(a) * r)} `; }
      burst += '"/>';
      return wrap(sky('#c2285a', '#e8486f', '#ff8a5c'), dots + burst + `<polygon fill="#2b1055" opacity="0.9" points="${f(w * 0.05)},${f(h * 0.9)} ${f(w * 0.3)},${f(h * 0.3)} ${f(w * 0.5)},${f(h * 0.9)}"/>`);
    }
    case 'hero-profile':
      return wrap(sky('#0b1a4a', '#2f5fd0', '#8cc4ff'), stars(70, h * 0.6, 0.9) + glow(w * 0.5, h * 0.2, h * 0.4, '#bfe0ff', 0.55) + Array.from({ length: 7 }, (_, i) => `<ellipse cx="${f(rnd() * w)}" cy="${f(h * 0.65 + rnd() * h * 0.3)}" rx="${f(70 + rnd() * 90)}" ry="${f(18 + rnd() * 20)}" fill="#fff" opacity="${f(0.18 + rnd() * 0.25)}" filter="url(#bs)"/>`).join(''));
    default:
      return wrap(sky('#0b1a4a', '#2f5fd0', '#8cc4ff'), stars(60));
  }
}

async function ai(prompt, w, h, seed) {
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt + ', ' + STYLE)}?width=${w}&height=${h}&nologo=true&model=flux&seed=${seed}`;
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'StoryVerse art generator' } });
      const type = res.headers.get('content-type') || '';
      if (res.ok && type.startsWith('image/')) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length > 8000) return buf;
      }
      console.log('  attempt', i + 1, 'status', res.status, type);
    } catch (e) { console.log('  attempt', i + 1, String(e).slice(0, 100)); }
    await sleep(6000 * (i + 1));
  }
  return null;
}

fs.mkdirSync('assets/art', { recursive: true });
const done = [];
let made = 0, drawn = 0;
for (const [key, w, h, prompt, color] of ITEMS) {
  const file = `assets/art/${key}.jpg`;
  if (!FORCE && fs.existsSync(file) && fs.statSync(file).size > 5000) { done.push(key); continue; }
  console.log('making', key);
  let buf = process.env.AI === '1' ? await ai(prompt, w, h, 11 + done.length) : null;
  if (buf) { const m = await sharp(buf).metadata(); buf = await sharp(buf).extract({ left: 0, top: 0, width: m.width, height: Math.floor(m.height * 0.9) }).toBuffer(); }
  let how = 'ai';
  if (!buf) { buf = Buffer.from(fallbackSvg(key, w, h, color)); how = 'drawn'; }
  try {
    await sharp(buf).resize(w, h, { fit: 'cover' }).jpeg({ quality: 80, mozjpeg: true }).toFile(file);
    how === 'ai' ? made++ : drawn++;
    done.push(key);
  } catch (e) {
    console.log('  could not save', key, String(e).slice(0, 120));
  }
  if (process.env.AI === '1') await sleep(4000);
}
console.log(`AI pictures: ${made}, drawn pictures: ${drawn}, total: ${done.length}`);
const lines = done.map((k) => `  '${k}': require('../../assets/art/${k}.jpg'),`).join('\n');
fs.writeFileSync('src/lib/art.generated.ts', `// Made by scripts/generate-art.mjs (the "Generate artwork" workflow). Do not edit by hand.\nimport { ImageSourcePropType } from 'react-native';\n\nexport const ART: Record<string, ImageSourcePropType> = {\n${lines}\n};\n`);
