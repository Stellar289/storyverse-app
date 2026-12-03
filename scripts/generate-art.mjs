// Makes the picture banners used in the app (genre tiles, page headers) and saves them in assets/art.
// 1. It asks the free Pollinations image service for a digital painting of each theme.
// 2. If that fails, it draws a soft abstract picture instead, so the app always has artwork.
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
  ['hero-discover', 900, 420, 'a magical library with floating glowing books and warm light beams, blue tones', '#2F5FD0'],
  ['hero-studio', 900, 420, 'a writer desk at night with a glowing feather pen, floating pages turning into stars, blue and violet', '#5A3FC0'],
  ['hero-comics', 900, 420, 'bold pop-art comic book panels with bright halftone dots and action lines, vivid colors', '#C2285A'],
  ['hero-profile', 900, 420, 'a dreamy sky of soft blue clouds and stars with an open book glowing, peaceful', '#3563D8'],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FORCE = process.env.FORCE === '1';

function fallbackSvg(key, w, h, base) {
  let seed = [...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const n = parseInt(base.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const mix = (k) => `rgb(${Math.min(255, Math.round(r * k))},${Math.min(255, Math.round(g * k))},${Math.min(255, Math.round(b * k))})`;
  let shapes = '';
  for (let i = 0; i < 9; i++) {
    const cx = rnd() * w, cy = rnd() * h, rad = (0.18 + rnd() * 0.4) * h;
    shapes += `<circle cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" r="${rad.toFixed(0)}" fill="${mix(0.6 + rnd() * 1.1)}" opacity="${(0.25 + rnd() * 0.4).toFixed(2)}"/>`;
  }
  for (let i = 0; i < 40; i++) {
    shapes += `<circle cx="${(rnd() * w).toFixed(0)}" cy="${(rnd() * h).toFixed(0)}" r="${(1 + rnd() * 2.2).toFixed(1)}" fill="#fff" opacity="${(0.15 + rnd() * 0.5).toFixed(2)}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mix(1.35)}"/><stop offset="1" stop-color="${mix(0.35)}"/></linearGradient>
  <filter id="b"><feGaussianBlur stdDeviation="${Math.round(h / 9)}"/></filter></defs>
  <rect width="${w}" height="${h}" fill="url(#g)"/><g filter="url(#b)">${shapes.split('<circle cx').slice(0, 10).join('<circle cx')}</g>
  ${shapes.split('<circle cx').slice(10).map((s) => '<circle cx' + s).join('')}
  </svg>`;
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
  let buf = await ai(prompt, w, h, 11 + done.length);
  let how = 'ai';
  if (!buf) { buf = Buffer.from(fallbackSvg(key, w, h, color)); how = 'drawn'; }
  try {
    await sharp(buf).resize(w, h, { fit: 'cover' }).jpeg({ quality: 80, mozjpeg: true }).toFile(file);
    how === 'ai' ? made++ : drawn++;
    done.push(key);
  } catch (e) {
    console.log('  could not save', key, String(e).slice(0, 120));
  }
  await sleep(4000);
}
console.log(`AI pictures: ${made}, drawn pictures: ${drawn}, total: ${done.length}`);
const lines = done.map((k) => `  '${k}': require('../../assets/art/${k}.jpg'),`).join('\n');
fs.writeFileSync('src/lib/art.generated.ts', `// Made by scripts/generate-art.mjs (the "Generate artwork" workflow). Do not edit by hand.\nimport { ImageSourcePropType } from 'react-native';\n\nexport const ART: Record<string, ImageSourcePropType> = {\n${lines}\n};\n`);
