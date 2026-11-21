// Banc navigateur HM6a : fenêtres Modifier / Supprimer visibles depuis une ligne basse, 1100 px et 390 px. Sans code, sans écriture.
import { createRequire } from 'node:module'
const { chromium } = createRequire(process.env.PW_DIR + '/')('playwright-core')
const b = await chromium.launch({ executablePath: process.env.CHROME_BIN })
const res = []
const noter = (test, attendu, mesure, ok) => res.push(`| ${test} | ${attendu} | ${mesure} | ${ok ? 'OK' : 'KO'} |`)
for (const [largeur, hauteur] of [[1100, 800], [390, 700]]) {
  const p = await b.newPage({ viewport: { width: largeur, height: hauteur } })
  await p.goto('http://localhost:5199/hitster-maison/scripts/hm6a/banc.html')
  const lignes = p.locator('tbody tr')
  await lignes.nth(200).waitFor()
  const n = await lignes.count()
  const v = `${largeur} px`
  for (const action of ['Modifier', 'Supprimer']) {
    const derniere = lignes.nth(n - 1)
    await derniere.scrollIntoViewIfNeeded()
    const y0 = await p.evaluate(() => window.scrollY)
    await derniere.getByRole('button', { name: action, exact: true }).click()
    const d = p.getByRole('dialog')
    await d.waitFor()
    const r = await d.evaluate((el) => { const r = el.getBoundingClientRect(); return { h: r.height, w: r.width, haut: r.top, bas: r.bottom, gauche: r.left, droite: r.right, iw: window.innerWidth, ih: window.innerHeight } })
    const dedans = r.haut >= 0 && r.bas <= r.ih && r.gauche >= 0 && r.droite <= r.iw
    noter(`${v} ${action} : fenêtre dans la zone d'affichage (ligne ${n}/${n})`, '0 <= haut, bas <= hauteur, 0 <= gauche, droite <= largeur', `haut ${r.haut | 0}, bas ${r.bas | 0}/${r.ih}, gauche ${r.gauche | 0}, droite ${r.droite | 0}/${r.iw}`, dedans)
    const centre = Math.abs((r.gauche + r.droite) / 2 - r.iw / 2) < 2
    noter(`${v} ${action} : centrée horizontalement`, 'écart < 2 px', `${Math.abs((r.gauche + r.droite) / 2 - r.iw / 2).toFixed(1)} px`, centre)
    const nom = await d.getAttribute('aria-labelledby').then((id) => p.locator(`[id="${id}"]`).textContent())
    noter(`${v} ${action} : rôle, aria-modal, titre relié`, 'dialog, true, titre', `${await d.getAttribute('aria-modal')}, « ${nom} »`, (await d.getAttribute('aria-modal')) === 'true' && !!nom)
    const focus = await p.evaluate(() => { const a = document.activeElement; return a.id || a.textContent })
    const attendu = action === 'Modifier' ? 'ed-titre' : 'Annuler'
    noter(`${v} ${action} : focus initial`, attendu, focus, focus === attendu)
    const blocage = await p.evaluate(() => document.body.style.overflow)
    noter(`${v} ${action} : fond bloqué, pas de défilement`, 'overflow hidden, scrollY inchangé', `${blocage}, ${(await p.evaluate(() => window.scrollY)) === y0 ? 'inchangé' : 'changé'}`, blocage === 'hidden' && (await p.evaluate(() => window.scrollY)) === y0)
    if (action === 'Modifier') {
      const bt = await d.getByRole('button', { name: 'Enregistrer' }).evaluate((el) => { const r = el.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0 })
      noter(`${v} Modifier : « Enregistrer » visible`, 'dans la zone d\'affichage', String(bt), bt)
    }
    await p.keyboard.press('Escape')
    noter(`${v} ${action} : Échap ferme`, '0 fenêtre', String(await p.getByRole('dialog').count()), (await p.getByRole('dialog').count()) === 0)
    await derniere.getByRole('button', { name: action, exact: true }).click()
    await p.getByRole('dialog').waitFor()
    await p.getByRole('dialog').getByRole('button', { name: 'Annuler' }).click()
    noter(`${v} ${action} : « Annuler » ferme`, '0 fenêtre', String(await p.getByRole('dialog').count()), (await p.getByRole('dialog').count()) === 0)
    await derniere.getByRole('button', { name: action, exact: true }).click()
    await p.getByRole('dialog').waitFor()
    await p.mouse.click(3, 3)
    noter(`${v} ${action} : clic sur le fond ferme`, '0 fenêtre', String(await p.getByRole('dialog').count()), (await p.getByRole('dialog').count()) === 0)
    const apres = await p.evaluate(() => document.body.style.overflow)
    noter(`${v} ${action} : défilement rendu après fermeture`, 'overflow vide', `« ${apres} »`, apres === '')
  }
  await p.close()
}
console.log('| test | attendu | mesuré | verdict |\n|---|---|---|---|\n' + res.join('\n'))
await b.close()
process.exit(res.some((r) => r.endsWith('KO |')) ? 1 : 0)
