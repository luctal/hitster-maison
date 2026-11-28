// Banc navigateur HM22 : écran Compil sans code admin, 390 px et 1100 px (vite, port PORT_BANC ou 5199).
// Base lue (liste publique), vraies recherches Deezer, aucune écriture. Variables : PW_DIR, CHROME_BIN, PORT_BANC.
import { createRequire } from 'node:module'
const { chromium } = createRequire(process.env.PW_DIR + '/')('playwright-core')
const b = await chromium.launch({ executablePath: process.env.CHROME_BIN, args: ['--autoplay-policy=no-user-gesture-required'] })
const URL_BANC = `http://localhost:${process.env.PORT_BANC ?? 5199}/hitster-maison/scripts/hm22/banc.html`
const res = []
const propositions = []
const noter = (test, attendu, mesure, ok) => res.push(`| ${test} | ${attendu} | ${mesure} | ${ok ? 'OK' : 'KO'} |`)
const T = 60000

for (const [largeur, hauteur] of [[390, 800], [1100, 800]]) {
  const v = `${largeur} px`
  const ctx = await b.newContext({ viewport: { width: largeur, height: hauteur } })
  const p = await ctx.newPage()
  const erreursPage = []
  p.on('pageerror', (e) => erreursPage.push(e.message))
  const rpc = []
  p.on('request', (r) => r.url().includes('/rest/v1/rpc/') && rpc.push(r.url()))
  const departs = []
  p.on('request', (r) => r.url().startsWith('https://api.deezer.com/search') && departs.push(Date.now()))
  await p.addInitScript(() => {
    window.__els = new Set()
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () { window.__els.add(this); return play.call(this) }
  })
  const lignes = p.getByTestId('compil-ligne')
  const ligne = (id) => p.locator(`[data-testid=compil-ligne][data-id="${id}"]`)
  const lectures = () => p.evaluate(() => [...window.__els].filter((a) => !a.paused && a.src.startsWith('http')).length)
  const attendreLecture = (n) => p.waitForFunction((n) => [...window.__els].filter((a) => !a.paused && a.src.startsWith('http') && a.currentTime > 0.3).length === n, n, { timeout: 20000 }).then(() => true, () => false)
  const appelsBouchon = () => p.evaluate(() => window.__appels)
  const ids = () => p.getByTestId('compil-ligne').evaluateAll((l) => l.map((x) => Number(x.dataset.id)))
  const cle = () => p.evaluate(() => localStorage.getItem('hm_compil_en_cours'))
  const debordement = () => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  const deezerDe = async (id) => Number(await ligne(id).getByTestId('compil-version').getAttribute('data-deezer'))
  // fait défiler la ligne jusqu'à l'écran et attend la fin de sa recherche
  const chercherLigne = async (id) => {
    await ligne(id).scrollIntoViewIfNeeded()
    await p.waitForFunction((id) => {
      const t = document.querySelector(`[data-testid=compil-ligne][data-id="${id}"] [data-testid=compil-version]`)?.textContent
      return t && t !== 'Recherche sur Deezer…'
    }, id, { timeout: T })
  }

  // œil
  await p.goto(URL_BANC)
  await p.locator('#code').waitFor({ timeout: T })
  const type = () => p.locator('#code').getAttribute('type')
  noter(`${v} œil : au départ`, 'masqué, « Afficher le code »', `${await type()}`, (await type()) === 'password' && (await p.getByRole('button', { name: 'Afficher le code' }).count()) === 1)
  await p.locator('#code').fill('essai')
  const boite = await p.getByRole('button', { name: 'Afficher le code' }).boundingBox()
  const boiteChamp = await p.locator('#code').boundingBox()
  noter(`${v} œil : à droite du champ, >= 44 px, icône SVG`, 'oui', `x ${Math.round(boite.x)} > ${Math.round(boiteChamp.x + boiteChamp.width)} ; ${Math.round(boite.width)}x${Math.round(boite.height)}`, boite.x >= boiteChamp.x + boiteChamp.width && boite.width >= 44 && boite.height >= 44 && (await p.getByRole('button', { name: 'Afficher le code' }).locator('svg').count()) === 1)
  await p.getByRole('button', { name: 'Afficher le code' }).click()
  noter(`${v} œil : bascule`, 'text, « Masquer le code »', `${await type()}`, (await type()) === 'text' && (await p.getByRole('button', { name: 'Masquer le code' }).count()) === 1 && (await p.locator('#code').inputValue()) === 'essai')
  await p.getByRole('button', { name: 'Masquer le code' }).click()
  noter(`${v} œil : re-bascule`, 'password', `${await type()}`, (await type()) === 'password')
  await p.getByRole('button', { name: 'Afficher le code' }).click()
  await p.getByTestId('banc-rouvrir').click()
  await p.getByTestId('banc-rouvrir').click()
  noter(`${v} œil : réouverture du champ`, 'masqué', `${await type()}`, (await type()) === 'password')
  await p.getByRole('button', { name: 'Afficher le code' }).click()
  await p.reload()
  await p.locator('#code').waitFor({ timeout: T })
  noter(`${v} œil : rechargement`, 'masqué', `${await type()}`, (await type()) === 'password')

  // liste des années
  await p.getByTestId('compil-ouvrir').first().waitFor({ timeout: T })
  const decennies = await p.getByTestId('compil-decennie').allTextContents()
  const boutonsAnnees = await p.getByTestId('compil-ouvrir').allTextContents()
  noter(`${v} années par décennie, sans année en dernier`, 'Années 1960 ; Sans année', `${decennies.join(' ; ')} | ${boutonsAnnees.join(' ; ')}`, decennies.join(';') === 'Années 1960;Sans année' && boutonsAnnees[0] === '19660 / 30 vus · 0 gardé' && boutonsAnnees[1].startsWith('Sans année0 / 3 vus'))
  noter(`${v} compil chargée : pas de bouton de chargement`, '0', String(await p.getByRole('button', { name: 'Charger la compil' }).count()), (await p.getByRole('button', { name: 'Charger la compil' }).count()) === 0)

  departs.length = 0
  await p.getByTestId('compil-ouvrir').first().click()
  await lignes.nth(29).waitFor({ timeout: T })
  await p.waitForTimeout(3000)
  const tot = await lignes.evaluateAll((l) => l.filter((x) => x.querySelector('[data-testid=compil-version]').textContent !== 'Recherche sur Deezer…').length)
  noter(`${v} recherche à la demande`, 'une partie seulement des 30 titres', `${tot} titres cherchés, ${departs.length} requêtes`, tot > 0 && tot < 30)
  const nb = async (t) => p.getByTestId(t).count()
  noter(`${v} 30 titres à voir, deux boutons par titre`, '30 lignes, 30 Garder, 30 Écarter, 0 case, 0 validation globale, 0 appel', `${await lignes.count()} ; ${await nb('compil-garder')} ; ${await nb('compil-ecarter')} ; ${await p.locator('input[type=checkbox]').count()} ; ${await p.getByRole('button', { name: /Valider/ }).count()} ; ${(await appelsBouchon()).length}`, (await lignes.count()) === 30 && (await nb('compil-garder')) === 30 && (await nb('compil-ecarter')) === 30 && (await p.locator('input[type=checkbox]').count()) === 0 && (await p.getByRole('button', { name: /Valider/ }).count()) === 0 && (await appelsBouchon()).length === 0)

  for (let id = 1; id <= 30; id++) await chercherLigne(id)
  const etats = await lignes.evaluateAll((l) => l.map((x) => ({ id: x.dataset.id, titre: x.querySelector('[data-testid=compil-titre]').textContent, version: x.querySelector('[data-testid=compil-version]').textContent, jeu: !!x.querySelector('[data-testid=compil-dans-le-jeu]') })))
  const trouves = etats.filter((e) => e.version.startsWith('Deezer : ')).length
  noter(`${v} propositions Deezer (30 titres réels)`, 'au moins 27 sur 30', `${trouves} sur 30`, trouves >= 27)
  if (largeur === 390) propositions.push(...etats.map((e) => `| ${e.titre} | ${e.version}${e.jeu ? ' (déjà dans le jeu)' : ''} |`))
  const detournes = etats.filter((e) => /karaok|tribute|sped up|slowed|remix|instrumental/i.test(e.version))
  noter(`${v} aucune version détournée proposée`, '0', String(detournes.length), detournes.length === 0)
  const pire = departs.map((d, i) => departs.filter((x, j) => j >= i && x - d < 1000).length)
  noter(`${v} cadence des recherches`, 'au plus 8 sur une seconde', `${Math.max(...pire)} au plus, ${departs.length} requêtes`, Math.max(...pire) <= 8)
  const enJeu = await p.evaluate(() => window.__enJeu)
  noter(`${v} titre déjà dans le jeu marqué`, 'ligne 30', `ligne 30 : ${etats[29].jeu} (${etats[29].titre})`, etats[29].jeu)
  noter(`${v} Beatles (The)`, 'proposition The Beatles', etats[0].version, /· The Beatles ·/.test(etats[0].version))
  noter(`${v} pas de défilement horizontal`, 'oui', String(await debordement()), await debordement())

  // écoute
  const be = (id) => ligne(id).getByTestId('compil-ecouter')
  await be(1).click()
  const l1 = await attendreLecture(1)
  noter(`${v} écouter le titre 1`, 'Arrêter, 1 lecture', `${await be(1).textContent()} ; ${l1 ? 1 : 0}`, (await be(1).textContent()) === 'Arrêter' && l1)
  await be(2).click()
  const l2 = await attendreLecture(1)
  noter(`${v} écouter le titre 2 : le premier s'arrête`, 'Écouter / Arrêter, 1 lecture', `${await be(1).textContent()} / ${await be(2).textContent()} ; ${await lectures()}`, l2 && (await be(1).textContent()) === 'Écouter' && (await be(2).textContent()) === 'Arrêter' && (await lectures()) === 1)
  await be(2).click()
  await p.waitForTimeout(300)
  noter(`${v} arrêter`, '0 lecture', String(await lectures()), (await lectures()) === 0)

  // autre version sur le titre 13 (hors du jeu)
  const avant = await deezerDe(13)
  await be(1).click()
  await attendreLecture(1)
  await ligne(13).getByTestId('compil-autre').click()
  await p.getByRole('dialog').waitFor()
  noter(`${v} « Autre version » arrête le son`, '0 lecture', String(await lectures()), (await lectures()) === 0)
  await p.waitForFunction(() => document.querySelectorAll('[data-testid=compil-candidat]').length > 1 && !document.querySelector('[role=dialog] [role=status]')?.textContent.includes('Recherche'), null, { timeout: T })
  const nc = await p.getByTestId('compil-candidat').count()
  noter(`${v} « Autre version » : liste`, '2 à 5 versions', String(nc), nc >= 2 && nc <= 5)
  await p.getByTestId('candidat-ecouter').nth(1).click()
  const l3 = await attendreLecture(1)
  noter(`${v} « Autre version » : écoute`, 'Arrêter, 1 lecture', `${await p.getByTestId('candidat-ecouter').nth(1).textContent()} ; ${l3 ? 1 : 0}`, l3 && (await p.getByTestId('candidat-ecouter').nth(1).textContent()) === 'Arrêter')
  const texteChoisi = await p.getByTestId('compil-candidat').nth(1).locator('span').first().textContent()
  await p.getByTestId('candidat-choisir').nth(1).click()
  await p.getByRole('dialog').waitFor({ state: 'detached' })
  const choisi = await deezerDe(13)
  noter(`${v} « Autre version » : choix`, 'la ligne prend la version choisie, 0 lecture', `${avant} -> ${choisi} ; ${await lectures()} lecture`, choisi !== avant && (await ligne(13).getByTestId('compil-version').textContent()) === `Deezer : ${texteChoisi}` && (await lectures()) === 0)
  noter(`${v} choisir n'enregistre rien`, '0 appel, 30 à voir', `${(await appelsBouchon()).length} ; ${await lignes.count()}`, (await appelsBouchon()).length === 0 && (await lignes.count()) === 30)

  // garder et écarter, un titre à la fois, enregistrés tout de suite
  const badge = async (id) => (await ligne(id).getByTestId('compil-dans-le-jeu').count()) === 1
  const marques = [await badge(1), await badge(13), await badge(30)]
  noter(`${v} mentions « déjà dans le jeu »`, '1 et 30 oui, 13 non', String(marques), String(marques) === 'true,false,true')
  // une autre version est choisie pour le titre 14, qui reste non traité
  await chercherLigne(14)
  const avant14 = await deezerDe(14)
  await ligne(14).getByTestId('compil-autre').click()
  await p.waitForFunction(() => document.querySelectorAll('[data-testid=compil-candidat]').length > 1 && !document.querySelector('[role=dialog] [role=status]')?.textContent.includes('Recherche'), null, { timeout: T })
  await p.getByTestId('candidat-choisir').nth(1).click()
  await p.getByRole('dialog').waitFor({ state: 'detached' })
  const choisi14 = await deezerDe(14)
  const clic = async (id, bouton) => {
    await ligne(id).getByTestId(bouton).click()
    await ligne(id).waitFor({ state: 'detached', timeout: T })
  }
  await ligne(1).getByTestId('compil-ecouter').click()
  await attendreLecture(1)
  await clic(1, 'compil-garder')
  await p.waitForTimeout(300)
  const a1 = await appelsBouchon()
  const lie = await p.evaluate((id) => window.__base.find((m) => m.id === id), a1[0]?.morceauId)
  noter(`${v} Garder (titre 1, en écoute)`, '1 appel immédiat, morceau « Yellow Submarine » des Beatles, son arrêté, ligne partie', `${JSON.stringify(a1)} -> ${lie?.titre} · ${lie?.artiste} ; ${await lectures()} lecture ; ${await lignes.count()} lignes`, a1.length === 1 && a1[0].statut === 'garde' && a1[0].deezerId === undefined && !!lie && /yellow submarine/i.test(lie.titre) && /beatles/i.test(lie.artiste) && (await lectures()) === 0 && (await lignes.count()) === 29)
  await clic(13, 'compil-garder')
  const g13 = (await appelsBouchon())[1]
  noter(`${v} Garder (titre 13, version choisie)`, `deezerId ${choisi}, sans morceauId ni année`, JSON.stringify(g13), g13?.deezerId === choisi && g13.statut === 'garde' && g13.morceauId === undefined && g13.annee === undefined)
  await clic(30, 'compil-garder')
  const g30 = (await appelsBouchon())[2]
  noter(`${v} Garder (titre 30, pris dans le jeu)`, `morceauId ${enJeu}, sans deezerId`, JSON.stringify(g30), g30?.morceauId === enJeu && g30.deezerId === undefined)
  await ligne(2).getByTestId('compil-ecarter').dblclick()
  await ligne(2).waitFor({ state: 'detached' })
  await p.waitForTimeout(300)
  const a4 = await appelsBouchon()
  noter(`${v} Écarter (double clic)`, "4 appels en tout, le dernier {id 2, 'ecarte'} seul", `${a4.length} ; ${JSON.stringify(a4[3])}`, a4.length === 4 && JSON.stringify(a4[3]) === '{"id":2,"statut":"ecarte"}')
  const attendus = Array.from({ length: 30 }, (_, k) => k + 1).filter((x) => ![1, 2, 13, 30].includes(x))
  noter(`${v} les non traités restent à voir`, '26 titres, « 26 à voir », 4 traités', `${await lignes.count()} ; ${await p.getByTestId('compil-reste').textContent()} ; ${await p.getByTestId('compil-traites').textContent()}`, String(await ids()) === String(attendus) && (await p.getByTestId('compil-reste').textContent()) === '26 à voir' && (await p.getByTestId('compil-traites').textContent()).includes('(4)'))
  noter(`${v} jeu rechargé après chaque Garder seulement`, '3', String(await p.evaluate(() => window.__changes)), (await p.evaluate(() => window.__changes)) === 3)
  await p.reload()
  await lignes.nth(25).waitFor({ timeout: T })
  noter(`${v} rechargement : année rouverte, non traités retrouvés`, '1966 ; 26 titres', `${await p.getByTestId('compil-annee-ouverte').textContent()} ; ${await lignes.count()}`, (await p.getByTestId('compil-annee-ouverte').textContent()) === '1966' && String(await ids()) === String(attendus))
  noter(`${v} rechargement : version choisie retrouvée (titre 14)`, `${choisi14}, différente de ${avant14}`, String(await deezerDe(14)), choisi14 !== avant14 && (await deezerDe(14)) === choisi14)

  // plus tard : liste, puis retour dans l'année
  await p.getByTestId('compil-liste').click()
  await p.getByTestId('compil-ouvrir').first().waitFor()
  const part = await p.getByTestId('compil-ouvrir').first().textContent()
  noter(`${v} liste à jour, année pas encore faite`, '4 / 30 vus, 3 gardés', part, part === '19664 / 30 vus · 3 gardés')
  await p.getByTestId('compil-ouvrir').first().click()
  await lignes.nth(25).waitFor()
  noter(`${v} retour plus tard dans l'année`, '26 à voir', await p.getByTestId('compil-reste').textContent(), (await lignes.count()) === 26)
  noter(`${v} traités repliés`, '0 ligne affichée', String(await p.getByTestId('compil-traite').count()), (await p.getByTestId('compil-traite').count()) === 0)
  await p.getByTestId('compil-traites').click()
  await p.evaluate(() => (window.__appels = []))
  await p.getByTestId('compil-traite').first().getByRole('button', { name: 'Revoir' }).click()
  await lignes.nth(26).waitFor()
  const rv = await appelsBouchon()
  noter(`${v} Revoir`, "un appel 'a_voir', 27 à voir", `${JSON.stringify(rv)} ; ${await lignes.count()}`, rv.length === 1 && rv[0].statut === 'a_voir' && Object.keys(rv[0]).length === 2 && (await lignes.count()) === 27)
  for (const id of await ids()) await clic(id, 'compil-ecarter')
  noter(`${v} tout traité`, 'plus aucun titre à voir', `${await lignes.count()} ; ${await p.getByText('Plus aucun titre à voir.').count()}`, (await lignes.count()) === 0 && (await p.getByText('Plus aucun titre à voir.').count()) === 1)
  await p.getByTestId('compil-liste').click()
  await p.getByTestId('compil-ouvrir').first().waitFor()
  const fait = await p.getByTestId('compil-ouvrir').first().textContent()
  noter(`${v} année faite, rien gardé en mémoire`, '1966 fait, 30 / 30 vus ; clé absente', `${fait} ; ${await cle()}`, fait.startsWith('1966fait30 / 30 vus') && (await cle()) === null)

  // sans année : année obligatoire pour garder, échec réseau, nouvel essai
  await p.getByTestId('compil-ouvrir').nth(1).click()
  await lignes.nth(2).waitFor()
  for (const id of [101, 102, 103]) await chercherLigne(id)
  const sa = await lignes.evaluateAll((l) => l.map((x) => x.querySelector('[data-testid=compil-version]').textContent))
  noter(`${v} « Williams, Hank » et « Edith Piaff »`, 'Hank Williams ; Edith Piaf', sa.slice(0, 2).join(' ; '), /· Hank Williams ·/.test(sa[0]) && /Piaf ·/.test(sa[1]))
  noter(`${v} aucun résultat`, 'Aucune version trouvée, Garder inactif, Écarter actif', `${sa[2]} ; ${await ligne(103).getByTestId('compil-garder').isDisabled()} ; ${await ligne(103).getByTestId('compil-ecarter').isDisabled()}`, sa[2] === 'Aucune version trouvée' && (await ligne(103).getByTestId('compil-garder').isDisabled()) && !(await ligne(103).getByTestId('compil-ecarter').isDisabled()))
  await p.evaluate(() => (window.__appels = []))
  await ligne(101).getByTestId('compil-garder').click()
  const refus = await ligne(101).getByTestId('compil-erreur').textContent()
  noter(`${v} année obligatoire pour garder`, 'message, 0 appel, ligne en place', `${refus} ; ${(await appelsBouchon()).length} ; ${await lignes.count()}`, refus.startsWith("L'année est obligatoire") && (await appelsBouchon()).length === 0 && (await lignes.count()) === 3)
  await ligne(101).getByTestId('compil-annee').fill('1952')
  await p.reload()
  await lignes.nth(2).waitFor({ timeout: T })
  noter(`${v} année tapée retrouvée après rechargement`, '1952', await ligne(101).getByTestId('compil-annee').inputValue(), (await ligne(101).getByTestId('compil-annee').inputValue()) === '1952')
  await chercherLigne(101)
  await p.evaluate(() => { window.__appels = []; window.__panne.add(101) })
  await ligne(101).getByTestId('compil-garder').click()
  await ligne(101).getByTestId('compil-erreur').waitFor()
  const msg = await ligne(101).getByTestId('compil-erreur').textContent()
  noter(`${v} échec réseau`, 'message traduit, titre toujours à voir, saisie gardée', `${msg} ; ${await lignes.count()} ; ${await ligne(101).getByTestId('compil-annee').inputValue()}`, msg === 'Connexion impossible, réessaie.' && (await lignes.count()) === 3 && (await ligne(101).getByTestId('compil-annee').inputValue()) === '1952')
  await p.evaluate(() => window.__panne.clear())
  await clic(101, 'compil-garder')
  const re = await appelsBouchon()
  noter(`${v} nouvel essai`, '1 appel garde avec année 1952, 2 à voir', `${JSON.stringify(re)} ; ${await lignes.count()}`, re.length === 1 && re[0].annee === 1952 && Number.isInteger(re[0].deezerId) && (await lignes.count()) === 2)
  await clic(103, 'compil-ecarter')
  const ec = (await appelsBouchon())[1]
  noter(`${v} écarter sans année ni version`, "{id 103, 'ecarte'}", JSON.stringify(ec), JSON.stringify(ec) === '{"id":103,"statut":"ecarte"}')

  await p.getByTestId('compil-liste').click()
  await p.getByTestId('compil-ouvrir').first().waitFor()

  // chargement du fichier
  await p.goto(`${URL_BANC}?vide`)
  await p.getByRole('button', { name: 'Charger la compil' }).waitFor({ timeout: T })
  const fichier = Array.from({ length: 7568 }, (_, i) => `b|1966|Artiste ${i}|Titre é ${i}`).join('\r\n') + '\r\n\r\n'
  const choix = p.waitForEvent('filechooser')
  await p.getByRole('button', { name: 'Charger la compil' }).click()
  await (await choix).setFiles({ name: 'compil-luc.txt', mimeType: 'text/plain', buffer: Buffer.from(fichier, 'utf8') })
  const compte = (await p.getByTestId('compil-compte').textContent()).replace(/\s/g, ' ')
  noter(`${v} chargement : confirmation`, '7 568 titres vont être chargés', compte, compte === '7 568 titres vont être chargés' && (await p.evaluate(() => window.__charges.length)) === 0)
  await p.getByTestId('compil-confirmer-charge').click()
  await p.getByTestId('compil-bilan').waitFor()
  await p.getByTestId('compil-ouvrir').first().waitFor()
  const envoi = await p.evaluate(() => ({ n: window.__charges.length, lignes: window.__charges[0].split('\n').length, cr: window.__charges[0].includes('\r'), acc: window.__charges[0].includes('Titre é 0') }))
  const bc = (await p.getByTestId('compil-bilan').textContent()).replace(/\s/g, ' ')
  noter(`${v} chargement : envoi`, '1 appel, 7568 lignes, sans retour chariot, accents ; bouton disparu', `${JSON.stringify(envoi)} ; ${bc}`, envoi.n === 1 && envoi.lignes === 7568 && !envoi.cr && envoi.acc && bc === 'Compil chargée : 7 568 titres' && (await p.getByRole('button', { name: 'Charger la compil' }).count()) === 0)
  await p.goto(`${URL_BANC}?deja`)
  await p.getByRole('button', { name: 'Charger la compil' }).waitFor({ timeout: T })
  await p.getByTestId('compil-fichier').setInputFiles({ name: 'c.txt', mimeType: 'text/plain', buffer: Buffer.from('b|1966|A|T\n') })
  await p.getByTestId('compil-confirmer-charge').click()
  await p.getByTestId('compil-ouvrir').first().waitFor()
  const dm = await p.getByTestId('compil-message').textContent()
  noter(`${v} déjà chargée`, 'La compil est déjà chargée.', dm, dm === 'La compil est déjà chargée.')
  noter(`${v} aucune erreur de page, aucune RPC`, '0 ; 0', `${erreursPage.length} ; ${rpc.length}`, erreursPage.length === 0 && rpc.length === 0)
  await ctx.close()
}
console.log('| titre du banc | proposition (390 px) |\n|---|---|\n' + propositions.join('\n') + '\n')
console.log('| test | attendu | mesuré | verdict |\n|---|---|---|---|\n' + res.join('\n'))
await b.close()
process.exit(res.some((r) => r.endsWith('KO |')) ? 1 : 0)
