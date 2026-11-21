// Banc HM3c : refus avec un FAUX code (jamais le vrai code), côté base puis dans la page. Aucun appel avec un code valide.
import { createRequire } from 'node:module'
const SUPA = 'https://ymzlfericpyccsqmmcps.supabase.co'
const KEY = 'sb_publishable_2rL0V4hDIlau2tBKozIcPQ_5BOI-EUI'
const FAUX = 'essai-faux-code-hm3c'
const res = []
const noter = (test, attendu, mesure, ok) => res.push(`| ${test} | ${attendu} | ${mesure} | ${ok ? 'OK' : 'KO'} |`)
async function rpc(nom, corps) {
  const r = await fetch(`${SUPA}/rest/v1/rpc/${nom}`, { method: 'POST', headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify(corps) })
  return { statut: r.status, texte: await r.text() }
}
const v = await rpc('verifier_code', { p_code: FAUX })
noter('verifier_code(faux)', 'false', v.texte, v.texte.trim() === 'false')
for (const [nom, corps] of [
  ['modifier_morceau', { p_code: FAUX, p_id: -1, p_titre: 'x', p_artiste: 'x', p_annee: 2000 }],
  ['ajouter_morceau', { p_code: FAUX, p_titre: 'x', p_artiste: 'x', p_annee: 2000, p_deezer_id: -1, p_a_verifier: true }],
  ['supprimer_morceau', { p_code: FAUX, p_id: -1 }],
]) {
  const r = await rpc(nom, corps)
  noter(`${nom}(faux)`, 'erreur « code invalide »', `${r.statut} ${r.texte.slice(0, 80)}`, r.statut >= 400 && r.texte.includes('code invalide'))
}
// dans la page : message traduit
const { chromium } = createRequire(process.env.PW_DIR + '/')('playwright-core')
const b = await chromium.launch({ executablePath: process.env.CHROME_BIN })
const p = await b.newPage()
await p.goto('http://localhost:5199/hitster-maison/')
await p.getByRole('button', { name: 'Admin' }).click()
await p.getByLabel('Code admin').fill(FAUX)
await p.getByRole('button', { name: 'Entrer' }).click()
const alerte = await p.getByRole('alert').textContent()
noter('page : faux code', 'Code incorrect.', alerte, alerte === 'Code incorrect.')
const stocke = await p.evaluate(() => localStorage.getItem('hm_code_admin'))
noter('page : faux code non retenu', 'rien dans localStorage', String(stocke), stocke === null)
await b.close()
console.log('| test | attendu | mesuré | verdict |\n|---|---|---|---|\n' + res.join('\n'))
process.exit(res.some((r) => r.endsWith('KO |')) ? 1 : 0)
