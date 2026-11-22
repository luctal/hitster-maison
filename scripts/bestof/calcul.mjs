// Fonctions pures du best of : score, note, date, regroupement. Aucun appel réseau.
export const MEILLEUR_DEFAUT = 1.62

export function score(coeurs, morceaux) {
  if (!(morceaux > 0) || coeurs < 0) return NaN
  return (coeurs / morceaux) * Math.pow(morceaux, 0.2)
}

export function note(scoreAlbum, meilleur = MEILLEUR_DEFAUT) {
  if (!(meilleur > 0)) return NaN
  return Math.round(((scoreAlbum * 20) / meilleur) * 100) / 100
}

// Date jj/mm/aaaa (heure de Paris) d'un horodatage Unix en secondes.
export function dateParis(unix) {
  const p = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(unix * 1000))
  return p
}

// Plus ancienne time_add ; écart = true si plus d'un jour entre la plus ancienne et la plus récente.
export function dateAjout(times) {
  const t = times.filter((x) => Number.isFinite(x))
  if (t.length === 0) return { date: '', ecart: false }
  const min = Math.min(...t)
  const max = Math.max(...t)
  return { date: dateParis(min), ecart: max - min > 86400 }
}

export function normaliser(s) {
  return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

// Regroupe les titres de la playlist par album.id, filtre par nom (et artiste si donné).
export function albumsCorrespondants(titres, nomAlbum, artiste) {
  const na = normaliser(nomAlbum)
  const nr = artiste ? normaliser(artiste) : ''
  const groupes = new Map()
  for (const t of titres) {
    if (!t.album || normaliser(t.album.title) !== na) continue
    if (nr && normaliser(t.artist?.name) !== nr) continue
    if (!groupes.has(t.album.id)) groupes.set(t.album.id, { album_id: t.album.id, album: t.album.title, artiste: t.artist?.name ?? '', titres: [] })
    groupes.get(t.album.id).titres.push(t)
  }
  return [...groupes.values()]
}

export function fmt(x, d) {
  return Number.isFinite(x) ? x.toFixed(d).replace('.', ',') : ''
}
