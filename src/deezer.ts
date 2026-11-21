// Appels Deezer en JSONP (api.deezer.com n'envoie pas d'en-têtes CORS). Impur : DOM et réseau.
import type { PisteDeezer } from './deezerLogic'

let compteurCb = 0

function jsonp<T>(url: string, delaiMs = 8000): Promise<T> {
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
