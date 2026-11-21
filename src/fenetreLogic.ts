// État des fenêtres Modifier / Supprimer de la liste admin : laquelle est ouverte, pour quel morceau. Sans React ni DOM.
import type { Morceau } from './types'

export interface ChampsModification {
  id: number
  titre: string
  artiste: string
  annee: string // texte saisi : validé à l'enregistrement
}

export type EtatFenetre =
  | { genre: 'fermee' }
  | ({ genre: 'modifier' } & ChampsModification)
  | { genre: 'supprimer'; morceau: Morceau }
  | { genre: 'ajouter' }

export const FENETRE_FERMEE: EtatFenetre = { genre: 'fermee' }

export function ouvrirModification(m: Morceau): EtatFenetre {
  return { genre: 'modifier', id: m.id, titre: m.titre, artiste: m.artiste, annee: String(m.annee) }
}

export function ouvrirSuppression(m: Morceau): EtatFenetre {
  return { genre: 'supprimer', morceau: m }
}

export const FENETRE_AJOUT: EtatFenetre = { genre: 'ajouter' }

export function estOuverte(e: EtatFenetre): boolean {
  return e.genre !== 'fermee'
}

export function changerChamp(e: EtatFenetre, champ: 'titre' | 'artiste' | 'annee', valeur: string): EtatFenetre {
  return e.genre === 'modifier' ? { ...e, [champ]: valeur } : e
}

export function titreFenetre(e: EtatFenetre): string {
  if (e.genre === 'modifier') return 'Modifier le morceau'
  if (e.genre === 'supprimer') return 'Confirmer la suppression'
  if (e.genre === 'ajouter') return 'Ajouter un morceau'
  return ''
}

export function questionSuppression(m: Morceau): string {
  return `Supprimer « ${m.titre} » de ${m.artiste} ? Il sera masqué de la liste et récupérable par le chat.`
}

export function estEchap(touche: string): boolean {
  return touche === 'Escape' || touche === 'Esc'
}
