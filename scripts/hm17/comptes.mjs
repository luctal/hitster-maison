// Lecture seule : charge les morceaux comme l'appli (paginé) puis compte des combinaisons avec la vraie logique de filtre.
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import { filtrer, selectionComplete } from '../../src/selectionLogic.ts'
const src = readFileSync(new URL('../../src/supabase.ts', import.meta.url), 'utf8')
const sb = createClient(src.match(/URL_SUPABASE = '([^']+)'/)[1], src.match(/CLE_PUBLIQUE = '([^']+)'/)[1])
const tous = []
for (let d = 0; ; d += 1000) {
  const { data, error } = await sb.from('morceaux').select('id,annee,zone,bo').order('id').range(d, d + 999)
  if (error) throw new Error(error.message)
  tous.push(...data)
  if (data.length < 1000) break
}
const c = selectionComplete()
const cas = {
  'Tout': c,
  'BO + Tout': { ...c, types: ['bo'] },
  'BO + Années 80': { ...c, types: ['bo'], periodes: ['80'] },
  'Chansons + Tout': { ...c, types: ['chansons'] },
  'France + BO': { ...c, types: ['bo'], zones: ['France'] },
}
console.log('chargés', tous.length, 'bo=true', tous.filter((m) => m.bo === true).length, 'bo null', tous.filter((m) => m.bo == null).length)
for (const [k, s] of Object.entries(cas)) console.log(k, filtrer(tous, s).length)
