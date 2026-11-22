import { supabase } from './supabase'
import type { Morceau } from './types'

const TAILLE_PAQUET = 1000

export async function chargerMorceaux(): Promise<Morceau[]> {
  const tous: Morceau[] = []
  for (let debut = 0; ; debut += TAILLE_PAQUET) {
    const { data, error } = await supabase
      .from('morceaux')
      .select('id,titre,artiste,annee,categorie,zone,bo,deezer_id,a_verifier')
      .order('id')
      .range(debut, debut + TAILLE_PAQUET - 1)
    if (error) throw new Error(error.message)
    const paquet = (data ?? []) as Morceau[]
    tous.push(...paquet)
    if (paquet.length < TAILLE_PAQUET) break
  }
  return tous
}
