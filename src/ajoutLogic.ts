// Logique de l'écran d'ajout : versions proposées, année pré-remplie, contrôles. Sans React ni DOM.
import { analyserPiste, anneeDepuisDate, type PisteDeezer } from './deezerLogic'
import { MSG_PAS_EXTRAIT_AJOUT } from './erreursLogic'
import type { Morceau } from './types'

export interface Version {
  deezerId: number
  titre: string
  artiste: string
  album: string
  preview: string | null
}

export function versionsDepuisRecherche(resultats: readonly PisteDeezer[], max = 15): Version[] {
  const vues = new Set<number>()
  const r: Version[] = []
  for (const p of resultats) {
    if (p.id === undefined || vues.has(p.id)) continue
    vues.add(p.id)
    r.push({
      deezerId: p.id,
      titre: p.title ?? '—',
      artiste: p.artist?.name ?? '—',
      album: p.album?.title ?? '—',
      preview: p.readable === false || !p.preview ? null : p.preview,
    })
    if (r.length >= max) break
  }
  return r
}

export function libelleVersion(v: Version): string {
  return `${v.titre} — ${v.artiste} (${v.album})`
}

export interface BrouillonAjout {
  deezerId: number
  titre: string
  artiste: string
  annee: string // texte : l'admin peut le corriger
  aVerifier: boolean
}

export type PreparationAjout = { ok: true; brouillon: BrouillonAjout } | { ok: false; message: string }

// À partir de /track/{id} relu au moment du choix : refus clair sans extrait, année pré-remplie depuis l'album.
export function preparerAjout(piste: PisteDeezer | null, dejaListes: readonly Morceau[]): PreparationAjout {
  const a = analyserPiste(piste)
  if (!a.ok || !piste || piste.id === undefined) return { ok: false, message: MSG_PAS_EXTRAIT_AJOUT }
  if (dejaListes.some((m) => m.deezer_id === piste.id)) return { ok: false, message: 'Ce morceau est déjà dans la liste.' }
  const annee = anneeDepuisDate(piste.release_date)
  return {
    ok: true,
    brouillon: {
      deezerId: piste.id,
      titre: piste.title ?? '',
      artiste: piste.artist?.name ?? '',
      annee: annee === null ? '' : String(annee),
      aVerifier: true, // cochée par défaut : l'année d'album n'est pas l'année d'origine
    },
  }
}
