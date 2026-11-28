// Recherche de l'écran Compil : départs espacés (au plus ~8 par seconde), quota Deezer (code 4) attendu puis réessayé.
// Fichier à part pour rester dans le paquet chargé à la demande avec l'écran. Impur : réseau.
import { candidatDepuisDeezer, ECART_RECHERCHE_MS, reserverDepart, type Candidat } from './compilLogic'
import { jsonp, PAUSE_QUOTA_MS } from './deezer'
import type { PisteDeezer } from './deezerLogic'

let departLibre = 0

export async function rechercherCompil(texte: string): Promise<Candidat[]> {
  for (let essai = 0; essai < 4; essai++) {
    const tour = reserverDepart(departLibre, Date.now(), ECART_RECHERCHE_MS)
    departLibre = tour.libre
    await new Promise((ok) => setTimeout(ok, tour.attente))
    const r = await jsonp<{ data?: PisteDeezer[]; error?: { code?: number } }>(`https://api.deezer.com/search?q=${encodeURIComponent(texte)}`)
    if (r.error?.code === 4) {
      await new Promise((ok) => setTimeout(ok, PAUSE_QUOTA_MS))
      continue
    }
    if (r.error || !Array.isArray(r.data)) throw new Error('recherche Deezer impossible')
    return r.data.flatMap((p) => candidatDepuisDeezer(p) ?? [])
  }
  throw new Error('timeout')
}
