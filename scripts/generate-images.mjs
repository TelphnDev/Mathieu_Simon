/**
 * Génère les images statiques de public/ à partir de SVG :
 *   og.png (1200×630), apple-touch-icon.png (180), icon-512.png, favicon.ico (32).
 * À relancer seulement si le nom, le profil ou les couleurs changent :
 *   node scripts/generate-images.mjs
 * (sharp est déjà installé avec Astro)
 */
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";

const PAPER = "#f5f4f0";
const INK = "#111315";
const MUTED = "#5a5f66";
const RULE = "#111315";
const ACCENT = "#b23d0c";
const FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

const og = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${PAPER}"/>
  <g font-family="${FONT}" fill="${INK}">
    <text x="80" y="250" font-size="132" font-weight="800" letter-spacing="-5">Mathieu</text>
    <text x="80" y="385" font-size="132" font-weight="800" letter-spacing="-5">SIMON</text>
    <rect x="80" y="404" width="520" height="10" fill="${ACCENT}"/>
    <line x1="80" y1="470" x2="1120" y2="470" stroke="${RULE}" stroke-width="3"/>
    <text x="80" y="530" font-size="34" font-weight="500">Développement web et systèmes numériques</text>
    <text x="1120" y="530" font-size="30" fill="${MUTED}" text-anchor="end">Colmar, Alsace</text>
  </g>
</svg>`;

// PNG compressé au maximum (sans perte) ; l'image OG est opaque : pas de canal alpha
const PNG = { compressionLevel: 9, adaptiveFiltering: true };
await sharp(Buffer.from(og)).removeAlpha().png(PNG).toFile("public/og.png");

const icon = readFileSync("public/favicon.svg");
await sharp(icon, { density: 600 }).resize(180, 180).flatten({ background: INK }).png(PNG).toFile("public/apple-touch-icon.png");
await sharp(icon, { density: 600 }).resize(512, 512).png(PNG).toFile("public/icon-512.png");

// favicon.ico : un conteneur ICO qui embarque une image PNG 32×32
const png = await sharp(icon, { density: 300 }).resize(32, 32).png(PNG).toBuffer();
const header = Buffer.alloc(22);
header.writeUInt16LE(0, 0); // réservé
header.writeUInt16LE(1, 2); // type : icône
header.writeUInt16LE(1, 4); // nombre d'images
header.writeUInt8(32, 6); // largeur
header.writeUInt8(32, 7); // hauteur
header.writeUInt16LE(1, 10); // plans de couleur
header.writeUInt16LE(32, 12); // bits par pixel
header.writeUInt32LE(png.length, 14); // taille des données
header.writeUInt32LE(22, 18); // position des données
writeFileSync("public/favicon.ico", Buffer.concat([header, png]));

console.log("Images générées dans public/");
