// Banc navigateur HM20 : écran Tri sur la vraie playlist 14060876001, 390 px et 1100 px (vite sur le port 5199).
// Lecture seule : l'ajout est un bouchon, aucune écriture Supabase. Variables : PW_DIR, CHROME_BIN.
import { createRequire } from 'node:module'
const { chromium } = createRequire(process.env.PW_DIR + '/')('playwright-core')
const b = await chromium.launch({ executablePath: process.env.CHROME_BIN, args: ['--autoplay-policy=no-user-gesture-required'] })
const URL_BANC = 'http://localhost:5199/hitster-maison/scripts/hm20/banc.html'
const LIEN = 'https://www.deezer.com/fr/playlist/14060876001'
const res = []
const noter = (test, attendu, mesure, ok) => res.push(`| ${test} | ${attendu} | ${mesure} | ${ok ? 'OK' : 'KO'} |`)
const T = 90000

for (const [largeur, hauteur] of [[390, 800], [1100, 800]]) {
  const v = `${largeur} px`
  const ctx = await b.newContext({ viewport: { width: largeur, height: hauteur } })
  const p = await ctx.newPage()
  await p.addInitScript(() => {
    window.__els = new Set()
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () { window.__els.add(this); return play.call(this) }
  })
  const lignes = p.getByTestId('tri-ligne')
  const lectures = () => p.evaluate(() => [...window.__els].filter((a) => !a.paused && a.src.startsWith('http')).length)
  const attendreLecture = (n) => p.waitForFunction((n) => [...window.__els].filter((a) => !a.paused && a.src.startsWith('http') && a.currentTime > 0.3).length === n, n, { timeout: 20000 }).then(() => true, () => false)
  const cochees = () => p.getByTestId('tri-coche').evaluateAll((l) => l.filter((c) => c.checked).length)
  const cleLocale = () => p.evaluate(() => localStorage.getItem('hm_tri_en_cours'))
  const lireLigne = async (i) => ({ titre: await lignes.nth(i).locator('span.font-semibold').textContent(), artiste: (await lignes.nth(i).locator('span.text-sm').textContent()).split(' · ')[0] })
  const charger = async () => {
    await p.goto(URL_BANC)
    await p.getByLabel('Lien de la playlist').fill(LIEN)
    await p.getByRole('button', { name: 'Lire la playlist' }).click()
    await p.getByTestId('tri-phrase').waitFor({ timeout: T })
  }

  await p.goto(URL_BANC)
  noter(`${v} avant lecture`, 'champ lien, bouton inactif', `bouton inactif : ${await p.getByRole('button', { name: 'Lire la playlist' }).isDisabled()}`, await p.getByRole('button', { name: 'Lire la playlist' }).isDisabled())
  await p.getByLabel('Lien de la playlist').fill('https://example.com/x')
  await p.getByRole('button', { name: 'Lire la playlist' }).click()
  const m1 = await p.getByRole('alert').textContent()
  noter(`${v} lien non reconnu`, "Ce lien n'est pas une playlist Deezer.", m1, m1 === "Ce lien n'est pas une playlist Deezer.")
  await p.getByLabel('Lien de la playlist').fill('https://www.deezer.com/fr/playlist/1')
  await p.getByRole('button', { name: 'Lire la playlist' }).click()
  await p.getByRole('alert').filter({ hasText: 'introuvable' }).waitFor({ timeout: T })
  const m2 = await p.getByRole('alert').textContent()
  noter(`${v} playlist introuvable`, 'Playlist introuvable ou privée.', m2, m2 === 'Playlist introuvable ou privée.')

  await charger()
  const phrase = await p.getByTestId('tri-phrase').textContent()
  const m = /^(\d+) titres, (\d+) déjà dans le jeu, (\d+) sans extrait : il reste (\d+) titres à trier\./.exec(phrase)
  noter(`${v} titres lus et sans extrait`, '150 titres ; 17 sans extrait', phrase, !!m && m[1] === '150' && m[3] === '17')
  const nLignes = await lignes.count()
  noter(`${v} lignes = titres restants`, m ? m[4] : '?', String(nLignes), !!m && Number(m[4]) === nLignes)
  noter(`${v} nom et catégorie pré-remplie`, '30 ans de top à la magic !', `${await p.getByTestId('tri-nom').textContent()} ; ${await p.getByLabel('Catégorie').inputValue()}`, (await p.getByLabel('Catégorie').inputValue()) === '30 ans de top à la magic !' && (await p.getByTestId('tri-nom').textContent()) === '30 ans de top à la magic !')
  noter(`${v} rien coché au départ`, '0 case, bouton inactif', `${await cochees()} case ; ${await p.getByTestId('tri-ajouter').textContent()} ; inactif : ${await p.getByTestId('tri-ajouter').isDisabled()}`, (await cochees()) === 0 && (await p.getByTestId('tri-ajouter').isDisabled()))
  const tri = await p.getByTestId('tri-ligne').evaluateAll((l) => l.map((x) => x.querySelector('span.text-sm').textContent.split(' · ')[1]))
  const nums = tri.filter((a) => /^\d{4}$/.test(a)).map(Number)
  noter(`${v} tri par année`, 'croissant', `${nums[0]} … ${nums[nums.length - 1]}`, nums.every((a, i) => i === 0 || nums[i - 1] <= a))
  const tailleBtn = await p.getByTestId('tri-ecouter').first().boundingBox()
  const tailleCase = await p.getByTestId('tri-coche').first().boundingBox()
  noter(`${v} gros boutons`, 'bouton >= 44 px de haut, case >= 28 px', `${Math.round(tailleBtn.height)} ; ${Math.round(tailleCase.height)}`, tailleBtn.height >= 44 && tailleCase.height >= 28)
  const debordement = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  noter(`${v} pas de défilement horizontal`, 'oui', String(debordement), debordement)

  const bt = (i) => lignes.nth(i).getByTestId('tri-ecouter')
  await bt(0).click()
  const l1 = await attendreLecture(1)
  noter(`${v} écouter ligne 1`, 'Arrêter, 1 lecture', `${await bt(0).textContent()} ; ${l1 ? 1 : 0}`, (await bt(0).textContent()) === 'Arrêter' && l1)
  await bt(1).click()
  await p.waitForFunction(() => document.querySelectorAll('[data-testid=tri-ecouter]')[0].textContent === 'Écouter')
  const l2 = await attendreLecture(1)
  noter(`${v} écouter ligne 2 : la première s'arrête`, 'ligne 1 Écouter, ligne 2 Arrêter, 1 lecture', `${await bt(0).textContent()} ; ${await bt(1).textContent()} ; ${await lectures()}`, (await bt(0).textContent()) === 'Écouter' && (await bt(1).textContent()) === 'Arrêter' && l2 && (await lectures()) === 1)
  await bt(1).click()
  await p.waitForTimeout(300)
  noter(`${v} arrêt`, '0 lecture', String(await lectures()), (await lectures()) === 0)

  // sélection de 3 titres, rechargement, retrouvée
  const choix = [0, 2, 5]
  const att = []
  for (const i of choix) {
    await lignes.nth(i).getByTestId('tri-coche').check()
    att.push(await lireLigne(i))
  }
  noter(`${v} 3 cochés`, 'Ajouter la sélection (3)', await p.getByTestId('tri-ajouter').textContent(), (await p.getByTestId('tri-ajouter').textContent()) === 'Ajouter la sélection (3)' && (await cochees()) === 3)
  noter(`${v} clé localStorage en cours de tri`, 'présente', String((await cleLocale()) !== null), (await cleLocale()) !== null)
  await p.reload()
  await p.getByTestId('tri-phrase').waitFor({ timeout: T })
  const apres = []
  for (let i = 0; i < (await lignes.count()); i++) if (await lignes.nth(i).getByTestId('tri-coche').isChecked()) apres.push(await lireLigne(i))
  noter(`${v} rechargement : sélection retrouvée`, JSON.stringify(att.map((a) => a.titre)), JSON.stringify(apres.map((a) => a.titre)), JSON.stringify(apres.map((a) => a.titre).sort()) === JSON.stringify(att.map((a) => a.titre).sort()))
  noter(`${v} rechargement : lien et catégorie`, 'lien relu', `${await p.getByTestId('tri-nom').textContent()}`, (await p.getByTestId('tri-nom').textContent()) === '30 ans de top à la magic !')

  // validation
  await p.getByTestId('tri-ajouter').click()
  await p.getByRole('dialog').waitFor()
  noter(`${v} fenêtre de confirmation`, '"Ajouter 3 morceaux ?"', await p.getByRole('dialog').locator('h2').textContent(), (await p.getByRole('dialog').locator('h2').textContent()) === 'Ajouter 3 morceaux ?')
  await p.getByTestId('tri-confirmer').click()
  await p.getByTestId('tri-bilan').waitFor()
  const appels = await p.evaluate(() => window.__appels)
  const bilan = await p.getByTestId('tri-bilan').textContent()
  noter(`${v} bouchon : exactement les 3 titres`, JSON.stringify(att.map((a) => a.titre).sort()), JSON.stringify(appels.map((a) => a.titre).sort()), appels.length === 3 && JSON.stringify(appels.map((a) => a.titre).sort()) === JSON.stringify(att.map((a) => a.titre).sort()))
  noter(`${v} p_a_verifier, année, catégorie`, 'true ; année entière ; catégorie du champ', `${appels.map((a) => a.aVerifier)} ; ${appels.map((a) => a.annee)} ; ${appels[0]?.categorie}`, appels.every((a) => a.aVerifier === true && Number.isInteger(a.annee) && a.categorie === '30 ans de top à la magic !'))
  noter(`${v} bilan`, '3 ajoutés', bilan, bilan === '3 ajoutés')
  noter(`${v} écran vide`, 'champ vide, 0 ligne, clé absente', `lien « ${await p.getByLabel('Lien de la playlist').inputValue()} » ; ${await lignes.count()} ligne ; clé ${await cleLocale()}`, (await p.getByLabel('Lien de la playlist').inputValue()) === '' && (await lignes.count()) === 0 && (await cleLocale()) === null)

  // échec partiel : un titre en panne (réseau), les autres passent ; seuls les échecs restent, cochés ; réessai
  await charger()
  for (const i of [0, 1, 2]) await lignes.nth(i).getByTestId('tri-coche').check()
  const t3 = await lireLigne(2)
  await p.evaluate((t) => window.__panne.add(t), t3.titre)
  await p.getByTestId('tri-ajouter').click()
  await p.getByTestId('tri-confirmer').click()
  await p.getByTestId('tri-bilan').waitFor()
  const b1 = await p.getByTestId('tri-bilan').textContent()
  noter(`${v} échec partiel : bilan`, '2 ajoutés, 1 en échec.', b1, b1 === '2 ajoutés, 1 en échec.')
  const restes = await lignes.count()
  noter(`${v} échec partiel : seul l'échec reste, coché`, '1 ligne, 1 case cochée, Réessayer (1)', `${restes} ligne ; ${await cochees()} cochée ; ${await p.getByTestId('tri-ajouter').textContent()}`, restes === 1 && (await cochees()) === 1 && (await p.getByTestId('tri-ajouter').textContent()) === 'Réessayer (1)')
  const msgEchec = await p.getByTestId('tri-echecs').textContent()
  noter(`${v} échec partiel : message traduit`, '« titre » : Connexion impossible, réessaie.', msgEchec, msgEchec.includes('Connexion impossible, réessaie.') && !/Failed to fetch/i.test(msgEchec))
  await p.evaluate(() => window.__panne.clear())
  await p.getByTestId('tri-ajouter').click()
  await p.getByTestId('tri-confirmer').click()
  await p.waitForFunction(() => document.querySelector('[data-testid=tri-bilan]')?.textContent === '1 ajouté')
  noter(`${v} réessai : écran vide`, '1 ajouté, champ vide, clé absente', `${await p.getByTestId('tri-bilan').textContent()} ; lien « ${await p.getByLabel('Lien de la playlist').inputValue()} » ; clé ${await cleLocale()}`, (await p.getByLabel('Lien de la playlist').inputValue()) === '' && (await cleLocale()) === null)

  await charger()
  await lignes.nth(0).getByTestId('tri-coche').check()
  await p.getByTestId('tri-abandonner').click()
  await p.getByTestId('tri-confirmer-abandon').click()
  await p.getByLabel('Lien de la playlist').waitFor()
  const apps = await p.evaluate(() => window.__appels.length)
  noter(`${v} abandon`, 'champ vide, 0 ligne, clé absente, aucun ajout de plus', `lien « ${await p.getByLabel('Lien de la playlist').inputValue()} » ; ${await lignes.count()} ligne ; clé ${await cleLocale()} ; appels ${apps}`, (await p.getByLabel('Lien de la playlist').inputValue()) === '' && (await lignes.count()) === 0 && (await cleLocale()) === null && apps === 0)
  await ctx.close()
}
console.log('| test | attendu | mesuré | verdict |\n|---|---|---|---|\n' + res.join('\n'))
await b.close()
process.exit(res.some((r) => r.endsWith('KO |')) ? 1 : 0)
