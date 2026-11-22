// Lecture seule : API publique Deezer (sans clé). Entrée titres.txt (liste ; titre ; artiste ; année ; zone), sortie rap.csv.
import { readFileSync, writeFileSync } from 'node:fs'
const dir = new URL('.', import.meta.url)
const dort = (ms) => new Promise((r) => setTimeout(r, ms))
async function j(u) {
  for (let i = 0; i < 5; i++) {
    await dort(110)
    try { const d = await (await fetch(u)).json(); if (!d.error) return d } catch { /* nouvel essai */ }
    await dort(2000)
  }
  return null
}
const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim()
const EXCLU = /remix|\blive\b|instrumental|a cappella|acapella|sped up|karaok|tribute|cover|version originale de/i
const SUFFIXE_OK = /^(\s*(remaster(ed)?( \d{4})?|\d{4} remaster(ed)?|single version|album version|explicit|radio edit|original|feat .*|ft .*|with .*|stereo|mono|deluxe.*|clean|dirty|bonus track))*$/
function titreOk(demande, dz) {
  const d = norm(demande.replace(/\s*\(remix\)\s*$/i, ''))
  const t = norm(dz)
  if (t === d) return true
  if (!t.startsWith(d)) return false
  return SUFFIXE_OK.test(t.slice(d.length).replace(/^\s*[-(\[]?\s*/, ' ').replace(/[)\]]/g, ''))
}
function artisteOk(demande, dz) {
  const d = norm(demande.split(/ & | feat\.? | ft\.? /i)[0])
  const a = norm(dz)
  // mots entiers : « nas » ne doit pas valider « Queen Yonasda »
  return ` ${a} `.includes(` ${d} `) || ` ${d} `.includes(` ${a} `)
}
const lignes = readFileSync(new URL('titres.txt', dir), 'utf8').split('\n').filter(Boolean)
const nets = (s) => String(s ?? '').replace(/;/g, ',').replace(/\s+/g, ' ').trim()
const manuels = new Map(
  readFileSync(new URL('choix_manuels.txt', dir), 'utf8').split('\n').filter(Boolean).map((l) => {
    const [t, id, ...note] = l.split(' ; ')
    return [t, { id: Number(id), note: note.join(' ; ') }]
  }),
)
const absents = new Map(readFileSync(new URL('absents.txt', dir), 'utf8').split('\n').filter(Boolean).map((l) => l.split(' ; ')))
const albums = new Map()
async function typeAlbum(id) {
  if (!albums.has(id)) albums.set(id, (await j(`https://api.deezer.com/album/${id}`))?.record_type ?? '')
  return albums.get(id)
}
const sortie = ['liste;titre;artiste;annee;zone;deezer_id;titre_deezer;artiste_deezer;album_deezer;rank;note']
let trouves = 0
const manquants = []
for (const l of lignes) {
  const [liste, titre, artiste, annee, zone] = l.split(' ; ')
  const vus = new Map()
  const requetes = [
    `artist:"${artiste.split(/ & /)[0]}" track:"${titre}"`,
    `${titre} ${artiste.split(/ & /)[0]}`,
    `${titre} ${artiste}`,
  ]
  let raisons = new Set()
  for (const q of requetes) {
    const r = await j(`https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=25`)
    for (const t of r?.data ?? []) vus.set(t.id, t)
    const valides = [...vus.values()].filter((t) => titreOk(titre, t.title) && artisteOk(artiste, t.artist?.name ?? '') && t.preview)
    if (valides.length) break
  }
  const demandeRemix = /remix/i.test(titre)
  const cand = []
  for (const t of vus.values()) {
    if (!titreOk(titre, t.title)) continue
    if (!artisteOk(artiste, t.artist?.name ?? '')) { raisons.add('artiste différent'); continue }
    if (!demandeRemix && (EXCLU.test(t.title) || EXCLU.test(t.title_version ?? '') || EXCLU.test(t.album?.title ?? ''))) { raisons.add('version écartée (remix/live/etc.)'); continue }
    if (!t.preview) { raisons.add('sans extrait'); continue }
    cand.push(t)
  }
  cand.sort((a, b) => b.rank - a.rank)
  let choix = null
  const man = manuels.get(titre)
  if (man) {
    const t = await j(`https://api.deezer.com/track/${man.id}`)
    if (t?.preview) {
      trouves++
      sortie.push([liste, titre, artiste, annee, zone, t.id, nets(t.title), nets(t.artist.name), nets(t.album.title), t.rank, `choix manuel : ${man.note}`].map(nets).join(';'))
      continue
    }
  }
  const tops = cand.slice(0, 6)
  for (const t of tops) t._type = await typeAlbum(t.album.id)
  choix = tops.find((t) => t._type === 'album' || t._type === 'single') ?? tops[0] ?? null
  if (choix) {
    trouves++
    const note = tops.length > 1 ? `${tops.length} candidats ; type album ${choix._type || 'inconnu'}` : `type album ${choix._type || 'inconnu'}`
    sortie.push([liste, titre, artiste, annee, zone, choix.id, nets(choix.title), nets(choix.artist.name), nets(choix.album.title), choix.rank, note].map(nets).join(';'))
  } else {
    const motif = absents.get(titre) ?? (vus.size === 0 ? 'aucun résultat Deezer' : [...raisons].join(', ') || 'aucun titre correspondant')
    manquants.push(`${titre} — ${artiste} (${motif})`)
    sortie.push([liste, titre, artiste, annee, zone, '', '', '', '', '', motif].map(nets).join(';'))
  }
}
writeFileSync(new URL('rap.csv', dir), sortie.join('\n') + '\n')
console.log(JSON.stringify({ lignes: lignes.length, trouves, manquants }, null, 1))
