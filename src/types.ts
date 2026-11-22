export interface Morceau {
  id: number
  titre: string
  artiste: string
  annee: number
  zone?: string | null // absente des anciennes lignes et des fixtures
  categorie: string | null
  deezer_id: number | null
  a_verifier: boolean
}
