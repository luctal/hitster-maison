// Logique de l'écran de sélection (zones et périodes). Sans React ni DOM.
import type { Morceau } from './types'

export const ZONES = ['France', 'UK/USA', 'Monde'] as const
export interface Periode {
  id: string
  libelle: string
  contient: (annee: number) => boolean
}
export const PERIODES: readonly Periode[] = [
  { id: 'avant1960', libelle: 'Avant 1960', contient: (a) => a < 1960 },
  { id: '60', libelle: 'Années 60', contient: (a) => a >= 1960 && a < 1970 },
  { id: '70', libelle: 'Années 70', contient: (a) => a >= 1970 && a < 1980 },
  { id: '80', libelle: 'Années 80', contient: (a) => a >= 1980 && a < 1990 },
  { id: '90', libelle: 'Années 90', contient: (a) => a >= 1990 && a < 2000 },
  { id: '2000', libelle: '2000 à aujourd’hui', contient: (a) => a >= 2000 },
]

export interface TypeMorceau {
  id: string
  libelle: string
  contient: (bo: boolean) => boolean
}
export const TYPES: readonly TypeMorceau[] = [
  { id: 'chansons', libelle: 'Chansons', contient: (bo) => !bo },
  { id: 'bo', libelle: 'BO films et séries', contient: (bo) => bo },
]
const IDS_TYPES = TYPES.map((t) => t.id)

export interface Selection {
  zones: string[]
  periodes: string[]
  types: string[]
}

export function selectionComplete(): Selection {
  return { zones: [...ZONES], periodes: PERIODES.map((p) => p.id), types: [...IDS_TYPES] }
}

export function selectionCompleteDe(s: Selection): boolean {
  return toutCoche(s.zones, ZONES) && toutCoche(s.periodes, PERIODES.map((p) => p.id)) && toutCoche(s.types, IDS_TYPES)
}

export function toutCoche(coches: readonly string[], toutes: readonly string[]): boolean {
  return toutes.every((t) => coches.includes(t))
}

// Coche ou décoche une case précise ; « Tout » se déduit : il est coché quand toutes les cases le sont.
export function basculer(coches: readonly string[], toutes: readonly string[], cle: string): string[] {
  return toutes.filter((t) => (t === cle ? !coches.includes(t) : coches.includes(t)))
}

export function basculerTout(coches: readonly string[], toutes: readonly string[]): string[] {
  return toutCoche(coches, toutes) ? [] : [...toutes]
}

// (une des zones cochées) ET (une des périodes cochées) ET (un des types cochés). Toutes cochées = pas de filtre sur cet axe.
// Un morceau sans valeur bo est une chanson.
export function filtrer(morceaux: readonly Morceau[], s: Selection): Morceau[] {
  const toutesZones = toutCoche(s.zones, ZONES)
  const toutesPeriodes = toutCoche(s.periodes, PERIODES.map((p) => p.id))
  const actives = PERIODES.filter((p) => s.periodes.includes(p.id))
  const toutsTypes = toutCoche(s.types, IDS_TYPES)
  const typesActifs = TYPES.filter((t) => s.types.includes(t.id))
  return morceaux.filter(
    (m) =>
      (toutesZones || (m.zone != null && s.zones.includes(m.zone))) &&
      (toutesPeriodes || actives.some((p) => p.contient(m.annee))) &&
      (toutsTypes || typesActifs.some((t) => t.contient(m.bo === true))),
  )
}

export function restaurerSelection(brut: string | null): Selection {
  if (!brut) return selectionComplete()
  try {
    const o = JSON.parse(brut) as Partial<Selection>
    if (!Array.isArray(o.zones) || !Array.isArray(o.periodes)) return selectionComplete()
    const idsP = PERIODES.map((p) => p.id)
    return {
      zones: ZONES.filter((z) => o.zones!.includes(z)),
      periodes: idsP.filter((p) => o.periodes!.includes(p)),
      // ancienne sélection sans type (avant HM17) : type « Tout »
      types: Array.isArray(o.types) ? IDS_TYPES.filter((t) => o.types!.includes(t)) : [...IDS_TYPES],
    }
  } catch {
    return selectionComplete()
  }
}

export function serialiserSelection(s: Selection): string {
  return JSON.stringify(s)
}

// Résumé d'une ligne pour le bandeau replié, ex. « France · 80, 90 » ou « BO · 80 » : les séries à « Tout » sont omises.
const COURT: Record<string, string> = { avant1960: '<1960', '60': '60', '70': '70', '80': '80', '90': '90', '2000': '2000+' }
const COURT_TYPE: Record<string, string> = { chansons: 'Chansons', bo: 'BO' }
export function resume(s: Selection): string {
  const parts: string[] = []
  if (!toutCoche(s.zones, ZONES)) parts.push(s.zones.length === 0 ? 'Aucune zone' : s.zones.join(', '))
  if (!toutCoche(s.types, IDS_TYPES)) parts.push(s.types.length === 0 ? 'Aucun type' : s.types.map((t) => COURT_TYPE[t]).join(', '))
  if (!toutCoche(s.periodes, PERIODES.map((p) => p.id))) parts.push(s.periodes.length === 0 ? 'Aucune période' : s.periodes.map((id) => COURT[id]).join(', '))
  return parts.length === 0 ? 'Tout' : parts.join(' · ')
}

export function libelleMorceaux(n: number): string {
  return `${n.toLocaleString('fr-FR')} morceau${n > 1 ? 'x' : ''}`
}
