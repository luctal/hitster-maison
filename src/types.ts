export interface Morceau {
  id: number
  titre: string
  artiste: string
  annee: number
  bo?: boolean // chanson de BO de film ou de série ; absent = chanson
  zone?: string | null // absente des anciennes lignes et des fixtures
  categorie: string | null
  deezer_id: number | null
  a_verifier: boolean
}
