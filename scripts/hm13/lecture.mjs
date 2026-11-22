// Lecture seule : API publique Deezer, aucune écriture. Produit lecture.csv
import { writeFileSync } from 'node:fs'
const PLAYLISTS = [1163842311,1913763402,1743878062,1251125011,878989033,751764391,1977689462,14917741483,14914668463,715215865,11915740641,13650203641]
const ARTISTES = ['Miossec','The Auteurs','Teenage Fanclub','The Divine Comedy','Fauve','Vampire Weekend','Albin de la Simone','Julien Clerc','Boris Vian']
const EXCLU = /remix|\blive\b|karaok|en direct|instrumental|sped up/i
const dort = (ms) => new Promise((r) => setTimeout(r, ms))
async function j(u) {
  for (let i = 0; i < 5; i++) {
    const d = await (await fetch(u)).json()
    if (!d.error) return d
    await dort(2000)
  }
  return null
}
const dates = new Map()
async function dateAlbum(id) {
  if (dates.has(id)) return dates.get(id)
  await dort(110)
  const d = await j(`https://api.deezer.com/track/${id}`)
  const v = d?.release_date ?? ''
  dates.set(id, v)
  return v
}
const lignes = []
const ecartes = {}
const nets = (s) => String(s ?? '').replace(/;/g, ',').replace(/\s+/g, ' ').trim()
async function ajouter(source, t) {
  if (EXCLU.test(t.title) || EXCLU.test(t.title_version ?? '')) { ecartes[source] = (ecartes[source] ?? 0) + 1; return }
  lignes.push([source, t.id, nets(t.title), nets(t.artist?.name), await dateAlbum(t.id), t.preview ? 'oui' : 'non'])
}
for (const p of PLAYLISTS) {
  for (let index = 0; ; index += 25) {
    await dort(110)
    const d = await j(`https://api.deezer.com/playlist/${p}/tracks?index=${index}&limit=25`)
    for (const t of d?.data ?? []) await ajouter(`playlist:${p}`, t)
    if (!d?.next) break
  }
}
for (const nom of ARTISTES) {
  const s = await j(`https://api.deezer.com/search/artist?q=${encodeURIComponent(nom)}&limit=10`)
  const exacts = (s?.data ?? []).filter((x) => x.name.toLowerCase() === nom.toLowerCase())
  const a = exacts.sort((x, y) => y.nb_fan - x.nb_fan)[0] ?? s?.data?.[0]
  console.error(nom, '->', a?.id, a?.name)
  if (!a) continue
  await dort(110)
  const top = await j(`https://api.deezer.com/artist/${a.id}/top?limit=5`)
  for (const t of top?.data ?? []) await ajouter(`artiste:${nom}`, t)
}
writeFileSync(new URL('lecture.csv', import.meta.url), ['source;deezer_id;titre;artiste;date_album;preview', ...lignes.map((l) => l.join(';'))].join('\n') + '\n')
const par = {}
for (const l of lignes) { par[l[0]] ??= { n: 0, sans: 0 }; par[l[0]].n++; if (l[5] === 'non') par[l[0]].sans++ }
console.log(JSON.stringify({ par, ecartes }, null, 1))
