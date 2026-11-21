export interface Morceau {
  id: number
  titre: string
  artiste: string
  annee: number
  categorie: string | null
  deezer_id: number | null
  a_verifier: boolean
}
