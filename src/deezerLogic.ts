// Lecture des réponses Deezer (logique pure, sans réseau ni DOM).
export interface PisteDeezer {
  id?: number
  title?: string
  readable?: boolean
  preview?: string
  release_date?: string
  artist?: { name?: string }
  album?: { id?: number; title?: string }
  error?: unknown
}

export type AnalysePiste = { ok: true; preview: string } | { ok: false; raison: 'absent' | 'illisible' | 'sans_extrait' }

export function analyserPiste(p: PisteDeezer | null | undefined): AnalysePiste {
  if (!p || p.error || p.id === undefined) return { ok: false, raison: 'absent' }
  if (p.readable === false) return { ok: false, raison: 'illisible' }
  if (!p.preview) return { ok: false, raison: 'sans_extrait' }
  return { ok: true, preview: p.preview }
}

export function anneeDepuisDate(date: string | undefined | null): number | null {
  if (!date) return null
  const m = /^(\d{4})-\d{2}-\d{2}$/.exec(date)
  if (!m) return null
  const a = Number(m[1])
  return a >= 1900 && a <= 2100 ? a : null
}

// Accepte un lien Deezer (https://www.deezer.com/fr/track/123) ou un identifiant nu.
export function extraireIdDeezer(saisie: string): number | null {
  const s = saisie.trim()
  if (/^\d+$/.test(s)) return Number(s)
  const m = /^https?:\/\/(?:[a-z0-9-]+\.)?deezer\.com\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?track\/(\d+)(?:[/?#].*)?$/i.exec(s)
  return m ? Number(m[1]) : null
}

// Lien d'écoute complète sur Deezer (ouvre l'appli sur téléphone). null si l'identifiant est absent ou invalide.
export function lienDeezer(deezerId: number | string | null | undefined): string | null {
  const n = typeof deezerId === 'string' ? (/^\d+$/.test(deezerId.trim()) ? Number(deezerId.trim()) : NaN) : deezerId
  if (n === null || n === undefined || !Number.isSafeInteger(n) || n <= 0) return null
  return `https://www.deezer.com/track/${n}`
}
