// Banc navigateur HM5a : écoute dans le tableau, sans le code admin (vite sur le port 5199). Lecture seule.
import { createRequire } from 'node:module'
const { chromium } = createRequire(process.env.PW_DIR + '/')('playwright-core')
const b = await chromium.launch({ executablePath: process.env.CHROME_BIN, args: ['--autoplay-policy=no-user-gesture-required'] })
const p = await b.newPage({ viewport: { width: 1100, height: 800 } })
await p.addInitScript(() => {
  window.__els = new Set()
  const play = HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play = function () { window.__els.add(this); return play.call(this) }
})
await p.goto('http://localhost:5199/hitster-maison/scripts/hm5a/banc.html')
const res = []
const noter = (test, attendu, mesure, ok) => res.push(`| ${test} | ${attendu} | ${mesure} | ${ok ? 'OK' : 'KO'} |`)
const lignes = p.locator('tbody tr')
await lignes.nth(5).waitFor()
const lectures = () => p.evaluate(() => [...window.__els].filter((a) => !a.paused && a.src.startsWith('http')).length)
const attendreLecture = (n) => p.waitForFunction((n) => [...window.__els].filter((a) => !a.paused && a.src.startsWith('http') && a.currentTime > 0.3).length === n, n, { timeout: 15000 }).then(() => true, () => false)
const titres = (await lignes.locator('td:first-child').allTextContents()).map((t) => t.trim())
const titre1 = titres.find((t) => !['Wannabe', 'Sans identifiant', 'Identifiant inconnu'].includes(t)) // un autre morceau de la base (HM20 : plus de titre figé)
const rang = { 0: 'Wannabe', 1: titre1, 4: 'Sans identifiant', 5: 'Identifiant inconnu' }
const bouton = (i) => lignes.filter({ hasText: rang[i] }).getByRole('button').first()

await bouton(0).click()
noter('ligne 1 : bouton pendant la lecture', 'Arrêter', await bouton(0).textContent(), (await bouton(0).textContent()) === 'Arrêter')
noter('ligne 1 : extrait joué', '1 lecture', String(await attendreLecture(1) ? 1 : 0), await attendreLecture(1))
noter('ligne 1 : indication visible', '1 repère', String(await p.getByTestId('en-lecture').count()), (await p.getByTestId('en-lecture').count()) === 1)
await bouton(1).click()
await p.waitForFunction(() => document.querySelectorAll('[data-testid=en-lecture]').length === 1)
const ok2 = await attendreLecture(1)
noter('ligne 2 : une seule lecture à la fois', '1 lecture', String(await lectures()), ok2 && (await lectures()) === 1)
noter('ligne 1 revient à « Écouter »', 'Écouter', await bouton(0).textContent(), (await bouton(0).textContent()) === 'Écouter')
noter('ligne 2 : bouton', 'Arrêter', await bouton(1).textContent(), (await bouton(1).textContent()) === 'Arrêter')
await bouton(1).click()
await p.waitForTimeout(300)
noter('arrêt', '0 lecture, 0 repère', `${await lectures()} lecture, ${await p.getByTestId('en-lecture').count()} repère`, (await lectures()) === 0 && (await p.getByTestId('en-lecture').count()) === 0)
noter('arrêt : bouton', 'Écouter', await bouton(1).textContent(), (await bouton(1).textContent()) === 'Écouter')
await bouton(4).click()
await p.getByRole('status').waitFor()
const m1 = await p.getByRole('status').textContent()
noter('sans deezer_id', 'message clair, 0 lecture', `${m1} ; ${await lectures()} lecture`, m1 === "« Sans identifiant » : Pas d'extrait disponible pour ce morceau." && (await lectures()) === 0)
noter('sans deezer_id : bouton', 'Écouter (pas muet)', await bouton(4).textContent(), (await bouton(4).textContent()) === 'Écouter')
await bouton(5).click()
await p.waitForFunction(() => document.querySelector('[role=status]')?.textContent.includes('Identifiant inconnu'), null, { timeout: 15000 }).catch(() => {})
const m2 = (await p.getByRole('status').textContent()) ?? ''
noter('identifiant inconnu de Deezer', 'message clair, 0 lecture, bouton Écouter', `${m2} ; ${await lectures()} lecture ; ${await bouton(5).textContent()}`, m2.includes("Pas d'extrait disponible") && (await lectures()) === 0 && (await bouton(5).textContent()) === 'Écouter')
console.log('| test | attendu | mesuré | verdict |\n|---|---|---|---|\n' + res.join('\n'))
await b.close()
process.exit(res.some((r) => r.endsWith('KO |')) ? 1 : 0)
