// Génère l'icône (SVG) et les PNG de l'appli. Les couleurs sont lues dans src/tokens.css (source unique).
// Usage : node scripts/icones/generer.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const tokens = readFileSync(new URL('../../src/tokens.css', import.meta.url), 'utf8')
const couleur = (nom) => {
  const m = new RegExp(`--color-${nom}:\\s*(#[0-9A-Fa-f]{6})`).exec(tokens)
  if (!m) throw new Error(`token absent : ${nom}`)
  return m[1]
}
const FOND_SOMBRE = couleur('vert-sombre')
const CLAIR = couleur('fond')
const SAUGE = couleur('sage')
const MOUSSE = couleur('moss')

// Disque vinyle stylisé. `echelle` réduit le motif (version « maskable » : tout le motif tient dans la zone de sécurité, 80 % centraux).
function svg({ coins, echelle }) {
  const c = 256
  const r = (v) => (v * echelle).toFixed(1)
  const sillons = [150, 128, 106].map((v) => `<circle cx="${c}" cy="${c}" r="${r(v)}" fill="none" stroke="${MOUSSE}" stroke-width="${r(5)}"/>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" rx="${coins}" fill="${FOND_SOMBRE}"/>
  <circle cx="${c}" cy="${c}" r="${r(190)}" fill="${SAUGE}"/>
  ${sillons}
  <path d="M ${c} ${c} m ${r(-170)} 0 a ${r(170)} ${r(170)} 0 0 1 ${r(170)} ${r(-170)}" fill="none" stroke="${CLAIR}" stroke-width="${r(10)}" stroke-linecap="round" opacity="0.85"/>
  <circle cx="${c}" cy="${c}" r="${r(64)}" fill="${CLAIR}"/>
  <circle cx="${c}" cy="${c}" r="${r(10)}" fill="${FOND_SOMBRE}"/>
</svg>
`
}

const normale = svg({ coins: 96, echelle: 1 })
const pleine = svg({ coins: 0, echelle: 1 }) // iOS arrondit lui-même : fond plein
const masquable = svg({ coins: 0, echelle: 0.78 }) // rayon du motif 190 x 0,78 = 148 < 205 (zone de sécurité)

writeFileSync('public/icone.svg', normale)
const png = (source, taille, fichier) => sharp(Buffer.from(source)).resize(taille, taille).png().toFile(`public/${fichier}`)
await Promise.all([
  png(pleine, 180, 'apple-touch-icon.png'),
  png(normale, 192, 'icone-192.png'),
  png(normale, 512, 'icone-512.png'),
  png(masquable, 512, 'icone-512-maskable.png'),
])
console.log('icônes générées : icone.svg, apple-touch-icon.png (180), icone-192.png, icone-512.png, icone-512-maskable.png')
