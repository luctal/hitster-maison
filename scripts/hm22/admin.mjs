// Banc navigateur HM22 : la vraie appli, mode admin, avec TOUTES les fonctions de la base interceptées dans le
// navigateur (aucune ne part, saisie factice). Vérifie l'œil, le bouton « Compil Luc » et les paramètres envoyés.
// Variables : PW_DIR, CHROME_BIN, PORT_BANC.
import { createRequire } from 'node:module'
const { chromium } = createRequire(process.env.PW_DIR + '/')('playwright-core')
const b = await chromium.launch({ executablePath: process.env.CHROME_BIN })
const APPLI = `http://localhost:${process.env.PORT_BANC ?? 5199}/hitster-maison/`
const FAUSSE = 'saisie-factice'
const res = []
const noter = (test, attendu, mesure, ok) => res.push(`| ${test} | ${attendu} | ${mesure} | ${ok ? 'OK' : 'KO'} |`)

for (const [largeur, hauteur] of [[390, 800], [1100, 800]]) {
  const v = `${largeur} px`
  const ctx = await b.newContext({ viewport: { width: largeur, height: hauteur } })
  const p = await ctx.newPage()
  const appels = []
  let sorties = 0
  const titre = { id: 7, dossier: 'reprises', fichier: null, annee: null, artiste: 'Zzqx Inconnu', titre: 'Qwzzkj introuvable xqzv', album: null, statut: 'a_voir', deezer_id: null, morceau_id: null }
  let statut = 'a_voir'
  await ctx.route('**/rest/v1/rpc/**', async (route) => {
    const r = route.request()
    const entetes = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: entetes })
    const url = new URL(r.url())
    const nom = url.pathname.split('/').pop()
    const corps = r.postDataJSON()
    appels.push({ nom, corps, ordre: url.searchParams.get('order'), plage: `${url.searchParams.get('offset')}/${url.searchParams.get('limit')}` })
    let rep = null
    if (nom === 'verifier_code') rep = true
    if (nom === 'compil_annees') rep = [{ annee: null, total: 1, a_voir: statut === 'a_voir' ? 1 : 0, gardes: 0 }]
    if (nom === 'compil_titres') rep = [{ ...titre, statut }]
    if (nom === 'compil_valider') statut = corps.p_statut
    return route.fulfill({ status: 200, headers: entetes, contentType: 'application/json', body: JSON.stringify(rep) })
  })
  ctx.on('response', (r) => r.url().includes('/rest/v1/rpc/') && !r.fromServiceWorker() && r.headers()['server'] && sorties++)
  await p.goto(APPLI)
  await p.getByRole('button', { name: 'Admin', exact: true }).click()
  await p.locator('#code').waitFor()
  await p.getByLabel('Code admin', { exact: true }).fill(FAUSSE)
  await p.getByRole('button', { name: 'Afficher le code' }).click()
  const t = await p.locator('#code').getAttribute('type')
  noter(`${v} œil sur l'écran admin`, 'text', t, t === 'text')
  await p.getByRole('button', { name: 'Quitter le mode admin' }).count()
  await p.getByRole('button', { name: 'Retour au jeu' }).click()
  await p.getByRole('button', { name: 'Admin', exact: true }).click()
  const t2 = await p.locator('#code').getAttribute('type')
  noter(`${v} œil : écran rouvert`, 'password', t2, t2 === 'password')
  await p.getByLabel('Code admin', { exact: true }).fill(FAUSSE)
  await p.getByRole('button', { name: 'Entrer' }).click()
  const bouton = p.getByTestId('ouvrir-compil')
  await bouton.waitFor()
  const bb = await bouton.boundingBox()
  const tb = await p.getByTestId('tri').boundingBox()
  noter(`${v} bouton « Compil Luc » juste au-dessus du bloc « Trier une playlist Deezer »`, 'écart de 0 à 24 px, >= 44 px', `écart ${Math.round(tb.y - bb.y - bb.height)} ; hauteur ${Math.round(bb.height)}`, tb.y - bb.y - bb.height >= 0 && tb.y - bb.y - bb.height <= 24 && bb.height >= 44)
  noter(`${v} aucun appel compil avant le clic`, '0', String(appels.filter((a) => a.nom.startsWith('compil')).length), appels.every((a) => !a.nom.startsWith('compil')))
  await p.getByLabel('Lien de la playlist').fill('en cours')
  await bouton.click()
  await p.getByTestId('compil-ouvrir').first().waitFor()
  noter(`${v} écran ouvert, reste de l'admin caché`, 'tri caché', String(await p.getByTestId('tri').isVisible()), !(await p.getByTestId('tri').isVisible()))
  await p.getByTestId('compil-ouvrir').first().click()
  await p.getByTestId('compil-ligne').first().waitFor()
  const lu = appels.find((a) => a.nom === 'compil_titres')
  noter(`${v} compil_titres sans année`, 'p_annee null, plage 0/1000', `${Object.keys(lu.corps)} ; ${lu.corps.p_annee} ; ${lu.plage}`, lu.corps.p_annee === null && 'p_annee' in lu.corps && lu.plage === '0/1000')
  noter(`${v} compil_titres : ordre total demandé`, 'artiste, titre, id', lu.ordre, lu.ordre === 'artiste.asc,titre.asc,id.asc')
  await p.getByTestId('compil-ecarter').click()
  await p.getByText('Plus aucun titre à voir.').waitFor()
  const val = appels.find((a) => a.nom === 'compil_valider')
  const cles = Object.keys(val.corps).sort().join(',')
  noter(`${v} compil_valider écarté`, 'p_code,p_id,p_statut', cles, cles === 'p_code,p_id,p_statut' && val.corps.p_statut === 'ecarte' && val.corps.p_id === 7)
  await p.getByRole('button', { name: 'Retour au mode admin' }).click()
  noter(`${v} retour : tri en place`, 'visible, saisie gardée', `${await p.getByTestId('tri').isVisible()} ; ${await p.getByLabel('Lien de la playlist').inputValue()}`, (await p.getByTestId('tri').isVisible()) && (await p.getByLabel('Lien de la playlist').inputValue()) === 'en cours')
  const texte = await p.locator('body').innerText()
  noter(`${v} saisie jamais affichée`, 'absente du texte de la page', String(texte.includes(FAUSSE)), !texte.includes(FAUSSE))
  noter(`${v} fonctions de la base parties vers le serveur`, '0', String(sorties), sorties === 0)
  await ctx.close()
}
console.log('| test | attendu | mesuré | verdict |\n|---|---|---|---|\n' + res.join('\n'))
await b.close()
process.exit(res.some((r) => r.endsWith('KO |')) ? 1 : 0)
