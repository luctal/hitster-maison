// Traduction des erreurs en messages français. Aucun code machine brut affiché, repli sur le code.
export const MSG_CODE_INCORRECT = 'Code incorrect.'
export const MSG_RESEAU = 'Connexion impossible, réessaie.'
export const MSG_PAS_EXTRAIT = "Pas d'extrait disponible pour ce morceau, on passe au suivant."
export const MSG_PAS_EXTRAIT_AJOUT = "Pas d'extrait disponible pour ce morceau : impossible de l'ajouter."

const MOTIFS_RESEAU = ['failed to fetch', 'networkerror', 'load failed', 'network request failed', 'timeout', 'script error', 'fetch failed']

export function texteErreur(e: unknown): string {
  if (typeof e === 'string') return e
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message)
  return ''
}

export function traduireErreur(e: unknown): string {
  const brut = texteErreur(e).trim()
  const bas = brut.toLowerCase()
  if (bas.includes('code invalide')) return MSG_CODE_INCORRECT
  if (MOTIFS_RESEAU.some((m) => bas.includes(m))) return MSG_RESEAU
  return brut === '' ? MSG_RESEAU : brut
}
