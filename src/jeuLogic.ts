// Logique du jeu : tirage sans répétition, compteur, sauts des morceaux sans extrait. Sans React ni DOM.
import type { Morceau } from './types'
import { analyserPiste, type PisteDeezer } from './deezerLogic'

export interface Partie {
  ordre: number[] // identifiants dans l'ordre mélangé
  tires: number // nombre de morceaux déjà tirés
}

export function melanger<T>(liste: readonly T[], alea: () => number = Math.random): T[] {
  const r = [...liste]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

export function nouvellePartie(ids: readonly number[], alea: () => number = Math.random): Partie {
  return { ordre: melanger(ids, alea), tires: 0 }
}

export function tirerSuivant(p: Partie): { partie: Partie; id: number | null } {
  if (p.tires >= p.ordre.length) return { partie: p, id: null }
  return { partie: { ordre: p.ordre, tires: p.tires + 1 }, id: p.ordre[p.tires] }
}

export function compteur(p: Partie): string {
  return `${p.tires} / ${p.ordre.length}`
}

export function partieTerminee(p: Partie): boolean {
  return p.tires >= p.ordre.length
}

// Une partie gardée dans le navigateur est reprise si tous ses morceaux existent encore (elle peut en porter
// moins que la base : la sélection a pu la restreindre) et si l'ordre est cohérent.
export function restaurerPartie(brut: string | null, ids: readonly number[]): Partie | null {
  if (!brut) return null
  try {
    const o = JSON.parse(brut) as Partie
    if (!Array.isArray(o.ordre) || !Number.isInteger(o.tires) || o.tires < 0 || o.tires > o.ordre.length) return null
    const attendus = new Set(ids)
    if (new Set(o.ordre).size !== o.ordre.length || !o.ordre.every((i) => attendus.has(i))) return null
    return { ordre: o.ordre, tires: o.tires }
  } catch {
    return null
  }
}

// Changement de sélection en cours de partie : les morceaux déjà tirés restent en tête (donc exclus),
// la pioche restante = morceaux de la sélection non encore tirés, remélangés.
export function appliquerSelection(p: Partie, idsSelection: readonly number[], alea: () => number = Math.random): Partie {
  const tires = p.ordre.slice(0, p.tires)
  const dejaTires = new Set(tires)
  const restants = melanger(idsSelection.filter((id) => !dejaTires.has(id)), alea)
  return { ordre: [...tires, ...restants], tires: p.tires }
}

export function restants(p: Partie): number {
  return p.ordre.length - p.tires
}

export function serialiserPartie(p: Partie): string {
  return JSON.stringify(p)
}

export interface Tirage {
  partie: Partie
  morceau: Morceau | null
  preview: string | null
  sautes: Morceau[] // morceaux passés faute d'extrait, dans l'ordre
}

// Tire jusqu'à trouver un morceau jouable. `charger` relit /track/{deezer_id} (l'URL d'extrait expire : jamais stockée).
export async function tirerJouable(
  depart: Partie,
  parId: ReadonlyMap<number, Morceau>,
  charger: (deezerId: number) => Promise<PisteDeezer | null>,
): Promise<Tirage> {
  let partie = depart
  const sautes: Morceau[] = []
  for (;;) {
    const t = tirerSuivant(partie)
    partie = t.partie
    if (t.id === null) return { partie, morceau: null, preview: null, sautes }
    const m = parId.get(t.id)
    if (!m) continue
    if (m.deezer_id === null) {
      sautes.push(m)
      continue
    }
    // une erreur réseau remonte telle quelle : la partie de l'appelant n'est pas modifiée
    const piste = await charger(m.deezer_id)
    const a = analyserPiste(piste)
    if (a.ok) return { partie, morceau: m, preview: a.preview, sautes }
    sautes.push(m)
  }
}
