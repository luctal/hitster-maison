// Appels Deezer en JSONP (api.deezer.com n'envoie pas d'en-têtes CORS). Impur : DOM et réseau.
import { anneeDepuisDate, type PisteDeezer } from './deezerLogic'
import { enParallele, lireEnteteDeezer, MSG_PLAYLIST_INTROUVABLE, pisteDepuisDeezer, type PisteTri } from './triLogic'

let compteurCb = 0

export function jsonp<T>(url: string, delaiMs = 8000): Promise<T> {
  return new Promise((resolve, reject) => {
    const nom = `deezerCb${compteurCb++}`
    const w = window as unknown as Record<string, unknown>
    const script = document.createElement('script')
    const fin = () => {
      clearTimeout(minuteur)
      delete w[nom]
      script.remove()
    }
    const minuteur = setTimeout(() => {
      fin()
      reject(new Error('timeout'))
    }, delaiMs)
    w[nom] = (d: T) => {
      fin()
      resolve(d)
    }
    script.onerror = () => {
      fin()
      reject(new Error('script error'))
    }
    script.src = `${url}${url.includes('?') ? '&' : '?'}output=jsonp&callback=${nom}`
    document.head.appendChild(script)
  })
}

export function lirePiste(deezerId: number): Promise<PisteDeezer> {
  return jsonp<PisteDeezer>(`https://api.deezer.com/track/${deezerId}`)
}

// Recherche libre « titre artiste » (la syntaxe stricte renvoie 0 résultat : mesuré en HM1).
export async function rechercher(texte: string): Promise<PisteDeezer[]> {
  const r = await jsonp<{ data?: PisteDeezer[] }>(`https://api.deezer.com/search?q=${encodeURIComponent(texte)}`)
  return r.data ?? []
}

// Playlist publique : nom, puis toutes les pistes en suivant `next` (l'API pagine). L'URL d'extrait n'est pas gardée.
export async function lirePlaylist(id: string): Promise<{ nom: string; pistes: PisteTri[] }> {
  const entete = lireEnteteDeezer(await jsonp(`https://api.deezer.com/playlist/${id}`))
  if (!entete.ok) throw new Error(entete.message)
  const pistes: PisteTri[] = []
  let url: string | undefined = `https://api.deezer.com/playlist/${id}/tracks?limit=100`
  for (let page = 0; url && page < 200; page++) {
    const r: { data?: Parameters<typeof pisteDepuisDeezer>[0][]; next?: string; error?: unknown } = await jsonp(url)
    if (r.error || !Array.isArray(r.data)) throw new Error(MSG_PLAYLIST_INTROUVABLE)
    for (const brute of r.data) {
      const p = pisteDepuisDeezer(brute)
      if (p) pistes.push(p)
    }
    url = r.next
  }
  return { nom: entete.nom, pistes }
}

export const PAUSE_QUOTA_MS = 1200

// Année d'un album (date de sortie). null si introuvable ; le quota de Deezer (code 4) est attendu puis réessayé.
async function anneeAlbum(albumId: number): Promise<number | null> {
  for (let essai = 0; essai < 4; essai++) {
    try {
      const r = await jsonp<{ release_date?: string; error?: { code?: number } }>(`https://api.deezer.com/album/${albumId}`)
      if (r.error?.code === 4) {
        await new Promise((ok) => setTimeout(ok, PAUSE_QUOTA_MS))
        continue
      }
      return r.error ? null : anneeDepuisDate(r.release_date)
    } catch {
      return null
    }
  }
  return null
}

// Au plus 4 appels à la fois.
export async function anneesAlbums(albumIds: readonly number[]): Promise<Map<number, number | null>> {
  const ids = [...new Set(albumIds)]
  const annees = await enParallele(ids, 4, anneeAlbum)
  return new Map(ids.map((id, i) => [id, annees[i]]))
}
