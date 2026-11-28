// Logique du mode admin : tri, filtre, validation de saisie. Sans React ni DOM.
import type { Morceau } from './types'

export type Colonne = 'titre' | 'artiste' | 'annee' | 'categorie' | 'statut'
export type Sens = 'asc' | 'desc'
export interface Tri {
  colonne: Colonne
  sens: Sens
}

// Tri par défaut documenté : artiste de A à Z.
export const TRI_DEFAUT: Tri = { colonne: 'artiste', sens: 'asc' }

export function normaliser(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

const collateur = new Intl.Collator('fr', { sensitivity: 'base', numeric: true })

function comparerColonne(a: Morceau, b: Morceau, c: Colonne): number {
  switch (c) {
    case 'annee':
      return a.annee - b.annee
    case 'statut':
      return Number(a.a_verifier) - Number(b.a_verifier)
    case 'categorie':
      return collateur.compare(a.categorie ?? '', b.categorie ?? '')
    default:
      return collateur.compare(a[c], b[c])
  }
}

export function trierMorceaux(liste: readonly Morceau[], tri: Tri): Morceau[] {
  const dir = tri.sens === 'asc' ? 1 : -1
  return [...liste].sort((a, b) => {
    if (tri.colonne === 'categorie') {
      // catégorie absente toujours en fin de liste, quel que soit le sens
      const va = a.categorie === null || a.categorie === ''
      const vb = b.categorie === null || b.categorie === ''
      if (va !== vb) return va ? 1 : -1
    }
    const r = comparerColonne(a, b, tri.colonne) * dir
    if (r !== 0) return r
    return collateur.compare(a.titre, b.titre) || collateur.compare(a.artiste, b.artiste) || a.id - b.id
  })
}

export function basculerTri(tri: Tri, colonne: Colonne): Tri {
  if (tri.colonne === colonne) return { colonne, sens: tri.sens === 'asc' ? 'desc' : 'asc' }
  return { colonne, sens: 'asc' }
}

export function indicateurTri(tri: Tri, colonne: Colonne): '▲' | '▼' | '' {
  if (tri.colonne !== colonne) return ''
  return tri.sens === 'asc' ? '▲' : '▼'
}

export function filtrerMorceaux(liste: readonly Morceau[], texte: string): Morceau[] {
  const t = normaliser(texte)
  if (t === '') return [...liste]
  return liste.filter((m) => normaliser(`${m.titre} ${m.artiste}`).includes(t))
}

export interface SaisieMorceau {
  titre: string
  artiste: string
  annee: string
}
export type ResultatSaisie =
  | { ok: true; valeur: { titre: string; artiste: string; annee: number } }
  | { ok: false; erreurs: Partial<Record<keyof SaisieMorceau, string>> }

export function validerSaisie(s: SaisieMorceau): ResultatSaisie {
  const erreurs: Partial<Record<keyof SaisieMorceau, string>> = {}
  const titre = s.titre.trim()
  const artiste = s.artiste.trim()
  const a = s.annee.trim()
  if (titre === '') erreurs.titre = 'Le titre est obligatoire.'
  if (artiste === '') erreurs.artiste = "L'artiste est obligatoire."
  const annee = /^\d{4}$/.test(a) ? Number(a) : NaN
  if (!(annee >= 1900 && annee <= 2100)) erreurs.annee = "L'année doit être comprise entre 1900 et 2100."
  if (Object.keys(erreurs).length > 0) return { ok: false, erreurs }
  return { ok: true, valeur: { titre, artiste, annee } }
}

// Champ du code admin : masqué ou visible, avec le libellé du bouton œil.
export function affichageCode(visible: boolean): { type: 'text' | 'password'; libelle: 'Afficher le code' | 'Masquer le code' } {
  return visible ? { type: 'text', libelle: 'Masquer le code' } : { type: 'password', libelle: 'Afficher le code' }
}
