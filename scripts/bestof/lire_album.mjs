// Lecture seule : API publique Deezer, aucun jeton. Écrit scripts/bestof/lignes.csv
// Usage : node scripts/bestof/lire_album.mjs <liste.txt> [--meilleur 1.62] [--sortie fichier.csv]
// liste.txt : une ligne par album : « album » ou « album;artiste » (artiste si ambigu). # = commentaire.
import { readFileSync, writeFileSync } from 'node:fs'
import { MEILLEUR_DEFAUT, albumsCorrespondants, dateAjout, fmt, note, score } from './calcul.mjs'

const PLAYLIST = 10292262522
const PROFIL = 2365945224
const args = process.argv.slice(2)
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d }
const liste = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--meilleur' && args[i - 1] !== '--sortie')
if (!liste) { console.error('Usage : node scripts/bestof/lire_album.mjs <liste.txt> [--meilleur 1.62] [--sortie f.csv]'); process.exit(2) }
const meilleur = Number(String(opt('--meilleur', MEILLEUR_DEFAUT)).replace(',', '.'))
const sortie = opt('--sortie', new URL('./lignes.csv', import.meta.url).pathname)

const dort = (ms) => new Promise((r) => setTimeout(r, ms))
async function j(url) {
  for (let i = 0; i < 4; i++) {
    await dort(120)
    const d = await (await fetch(url)).json()
    if (!d.error) return d
    if (d.error.code === 200 || d.error.type === 'OAuthException') { console.error('ARRÊT : appel refusé (' + d.error.message + ') : ' + url); process.exit(3) }
    await dort(2000)
  }
  console.error('ARRÊT : appel en échec après 4 essais : ' + url); process.exit(4)
}
async function pages(url0) {
  const out = []
  let url = url0
  while (url) { const d = await j(url); out.push(...(d.data ?? [])); url = d.next ?? null }
  return out
}

const titres = await pages(`https://api.deezer.com/playlist/${PLAYLIST}/tracks?limit=100`)
const aimes = await pages(`https://api.deezer.com/user/${PROFIL}/tracks?limit=1000`)
if (aimes.length === 0) { console.error('ARRÊT : aucun cœur lu (profil vide ou privé).'); process.exit(3) }
const idsAimes = new Set(aimes.map((t) => t.id))
console.error(`lu : ${titres.length} titres en playlist, ${aimes.length} cœurs`)

const nettoyer = (s) => String(s ?? '').replace(/;/g, ',').replace(/\s+/g, ' ').trim()
const lignes = ['artiste;album;album_id;coeurs;morceaux;nb_tracks_deezer;score;date_ajout;note;remarque']
for (const brut of readFileSync(liste, 'utf8').split('\n')) {
  const l = brut.trim()
  if (!l || l.startsWith('#')) continue
  const [nom, artiste] = l.split(';').map((s) => s.trim())
  const groupes = albumsCorrespondants(titres, nom, artiste)
  if (groupes.length === 0) { lignes.push(`${nettoyer(artiste)};${nettoyer(nom)};;;;;;;;introuvable dans la playlist`); continue }
  for (const g of groupes) {
    const rem = []
    if (groupes.length > 1) rem.push(`${groupes.length} albums de ce nom : préciser l'artiste`)
    const morceaux = g.titres.length
    const coeurs = g.titres.filter((t) => idsAimes.has(t.id)).length
    const fiche = await j(`https://api.deezer.com/album/${g.album_id}`)
    const nb = fiche.nb_tracks ?? ''
    if (nb !== '' && nb !== morceaux) rem.push(`écart : ${morceaux} en playlist, ${nb} sur Deezer`)
    const da = dateAjout(g.titres.map((t) => t.time_add))
    if (da.ecart) rem.push('time_add différents de plus d\'un jour')
    const s = score(coeurs, morceaux)
    lignes.push([nettoyer(g.artiste), nettoyer(g.album), g.album_id, coeurs, morceaux, nb, fmt(s, 3), da.date, fmt(note(s, meilleur), 2), rem.join(' ; ')].join(';'))
  }
}
writeFileSync(sortie, lignes.join('\n') + '\n')
console.error(`écrit : ${sortie} (${lignes.length - 1} lignes, meilleur = ${meilleur})`)
