// Lecture seule : API publique Deezer, aucune écriture. Sortie brute pour revue.
import { readFileSync } from 'node:fs'
const dir = new URL('.', import.meta.url)
const lignes = readFileSync(new URL('candidats.txt', dir), 'utf8').split('\n').filter(Boolean)
const j = async (u) => { for (let i=0;i<3;i++){ const r = await fetch(u); const d = await r.json(); if(!d.error) return d; await new Promise(r=>setTimeout(r,1500)) } return {data:[]} }
for (const l of lignes) {
  const [titre, artiste] = l.split(' ; ')
  const q = encodeURIComponent(`artist:"${artiste}" track:"${titre}"`)
  let res = (await j(`https://api.deezer.com/search?q=${q}&limit=8`)).data ?? []
  if (!res.length) res = (await j(`https://api.deezer.com/search?q=${encodeURIComponent(titre+' '+artiste)}&limit=8`)).data ?? []
  console.log(`\n## ${titre} ; ${artiste}`)
  for (const t of res.slice(0,6)) {
    const d = await j(`https://api.deezer.com/track/${t.id}`)
    console.log([t.id, d.title, d.artist?.name, d.album?.title, d.release_date, d.preview ? 'P' : '-'].join(' | '))
    await new Promise(r=>setTimeout(r,120))
  }
  await new Promise(r=>setTimeout(r,200))
}
