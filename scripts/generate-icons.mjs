import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
await mkdir('public/icons', { recursive: true });
await mkdir('public/branding', { recursive: true });
const mascot = await sharp('assets/branding/mascota-jet.png').trim().toBuffer();
await sharp(mascot)
  .resize(512, 512, { fit: 'contain', background: '#00000000' })
  .webp({ quality: 90 })
  .toFile('public/branding/jet-mascot.webp');
for (const [name, size, mask] of [
  ['jet-192', 192, false],
  ['jet-512', 512, false],
  ['jet-maskable-512', 512, true],
  ['jet-apple-touch-icon', 180, false],
]) {
  // The maskable square fits entirely inside the 80% safe circle.
  const inner = Math.floor(size * (mask ? 0.56 : 0.86));
  const image = await sharp(mascot)
    .resize(inner, inner, { fit: 'contain', background: '#00000000' })
    .png()
    .toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: '#0b121c' } })
    .composite([{ input: image, gravity: 'centre' }])
    .png()
    .toFile(`public/icons/${name}.png`);
}
console.log('Jet mascot and PWA icons generated from the supplied original.');
