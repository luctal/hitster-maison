// État d'écoute du tableau admin : quelle ligne joue, transitions écouter / arrêter / fin. Sans React ni DOM.
import type { Morceau } from './types'

export type Phase = 'chargement' | 'lecture'
export interface EtatEcoute {
  ligne: number | null // identifiant du morceau en cours d'écoute
  phase: Phase | null
}

export const ETAT_INITIAL: EtatEcoute = { ligne: null, phase: null }

// Clic sur le bouton d'une ligne : sur la ligne en cours, il arrête ; sur une autre, il la remplace.
export function cliquer(e: EtatEcoute, id: number): EtatEcoute {
  if (e.ligne === id) return ETAT_INITIAL
  return { ligne: id, phase: 'chargement' }
}

// Réponse de /track reçue : sans effet si l'écoute a été arrêtée ou remplacée entre-temps.
export function charge(e: EtatEcoute, id: number): EtatEcoute {
  if (e.ligne === id && e.phase === 'chargement') return { ligne: id, phase: 'lecture' }
  return e
}

// Fin de l'extrait ou échec : ne retire que la ligne concernée.
export function termine(e: EtatEcoute, id: number): EtatEcoute {
  return e.ligne === id ? ETAT_INITIAL : e
}

export function estEnCours(e: EtatEcoute, id: number): boolean {
  return e.ligne === id
}

export function libelleBouton(e: EtatEcoute, id: number): 'Écouter' | 'Arrêter' {
  return e.ligne === id ? 'Arrêter' : 'Écouter'
}

export function proprietaireLigne(id: number): string {
  return `ligne:${id}`
}

export const MSG_PAS_EXTRAIT_LISTE = "Pas d'extrait disponible pour ce morceau."

export function messageSansExtrait(m: Morceau): string {
  return `« ${m.titre} » : ${MSG_PAS_EXTRAIT_LISTE}`
}
