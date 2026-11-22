// Lecture seule : charge les morceaux comme l'appli (paginé) puis compte 3 combinaisons avec la vraie logique de filtre.
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import { filtrer, selectionComplete, PERIODES } from '../../src/selectionLogic.ts'
const src = readFileSync(new URL('../../src/supabase.ts', import.meta.url), 'utf8')
const url = src.match(/URL_SUPABASE = '([^']+)'/)[1]
const cle = src.match(/CLE_PUBLIQUE = '([^']+)'/)[1]
const sb = createClient(url, cle)
const tous = []
for (let d = 0; ; d += 1000) {
  const { data, error } = await sb.from('morceaux').select('id,annee,zone').order('id').range(d, d + 999)
  if (error) throw new Error(error.message)
  tous.push(...data)
  if (data.length < 1000) break
}
const tout = PERIODES.map((p) => p.id)
const cas = {
  'Tout/Tout': selectionComplete(),
  'France + Années 80/90': { zones: ['France'], periodes: ['80', '90'] },
  'UK/USA + 2000 à aujourd’hui': { zones: ['UK/USA'], periodes: ['2000'] },
  'Monde + Tout': { zones: ['Monde'], periodes: tout },
}
console.log('chargés', tous.length, 'sans zone', tous.filter((m) => m.zone == null).length)
for (const [k, s] of Object.entries(cas)) console.log(k, filtrer(tous, s).length)
