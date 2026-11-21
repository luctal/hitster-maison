import { supabase } from './supabase'
import type { Morceau } from './types'

export async function chargerMorceaux(): Promise<Morceau[]> {
  const { data, error } = await supabase
    .from('morceaux')
    .select('id,titre,artiste,annee,categorie,deezer_id,a_verifier')
    .order('id')
  if (error) throw new Error(error.message)
  return (data ?? []) as Morceau[]
}
