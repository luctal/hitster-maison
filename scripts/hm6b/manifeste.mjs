// Banc HM6b : manifeste et icônes servis par `vite preview` (port 5198, après `npm run build`), lus par Chromium. Lecture seule.
import { createRequire } from 'node:module'
const { chromium } = createRequire(process.env.PW_DIR + '/')('playwright-core')
import { readFileSync } from 'node:fs'
const THEME = /--color-vert-sombre:\s*(#[0-9A-Fa-f]{6})/.exec(readFileSync(new URL('../../src/tokens.css', import.meta.url), 'utf8'))[1]
const BASE = 'http://localhost:5198/hitster-maison/'
const res = []
const noter = (test, attendu, mesure, ok) => res.push(`| ${test} | ${attendu} | ${mesure} | ${ok ? 'OK' : 'KO'} |`)
for (const [f, type] of [['manifest.webmanifest', ''], ['icone.svg', 'image/svg+xml'], ['apple-touch-icon.png', 'image/png'], ['icone-192.png', 'image/png'], ['icone-512.png', 'image/png'], ['icone-512-maskable.png', 'image/png']]) {
  const r = await fetch(BASE + f)
  noter(`GET ${f}`, '200', `${r.status} ${r.headers.get('content-type')}, ${(await r.arrayBuffer()).byteLength} octets`, r.status === 200)
}
// contexte persistant : le contexte éphémère de Playwright est vu comme une navigation privée (erreur in-incognito, sans lien avec l'appli)
const b = await chromium.launchPersistentContext(process.env.PROFIL_TMP, { executablePath: process.env.CHROME_BIN })
const p = await b.newPage()
await p.goto(BASE)
const cdp = await p.context().newCDPSession(p)
const m = await cdp.send('Page.getAppManifest')
const j = JSON.parse(m.data)
noter('manifeste lu par le navigateur : erreurs', 'aucune', m.errors.length ? JSON.stringify(m.errors) : 'aucune', m.errors.length === 0)
noter('nom, nom court', 'Hitster maison, Hitster', `${j.name}, ${j.short_name}`, j.name === 'Hitster maison' && j.short_name === 'Hitster')
noter('start_url, scope', 'http://localhost:5198/hitster-maison/ (les deux)', `${m.url.replace(/manifest.*/, '')} ; start_url ${j.start_url} ; scope ${j.scope}`, j.start_url === '/hitster-maison/' && j.scope === '/hitster-maison/')
noter('icônes', '3 (192, 512, 512 maskable)', j.icons.map((i) => `${i.sizes} ${i.purpose}`).join(', '), j.icons.length === 3 && j.icons.some((i) => i.purpose === 'maskable'))
const inst = await cdp.send('Page.getInstallabilityErrors')
noter('installabilité Chrome (Page.getInstallabilityErrors)', 'aucune erreur', inst.installabilityErrors.length ? JSON.stringify(inst.installabilityErrors.map((e) => e.errorId)) : 'aucune erreur', inst.installabilityErrors.length === 0)
const liens = await p.evaluate(() => ({ apple: document.querySelector('link[rel=apple-touch-icon]')?.href, theme: document.querySelector('meta[name=theme-color]')?.content }))
noter('index.html servi : apple-touch-icon et theme-color', 'URL sous /hitster-maison/, couleur du token', `${liens.apple} ; ${liens.theme}`, liens.apple === BASE + 'apple-touch-icon.png' && liens.theme.toUpperCase() === THEME.toUpperCase())
console.log('| test | attendu | mesuré | verdict |\n|---|---|---|---|\n' + res.join('\n'))
await b.close()
process.exit(res.some((r) => r.endsWith('KO |')) ? 1 : 0)
