// Un seul son à la fois dans la page. Impur (DOM). Chaque écoute porte un propriétaire ; en prendre le son
// prévient l'ancien propriétaire. Le son silencieux joué dans le clic débloque la lecture asynchrone sur téléphone.
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='

let lecteur: HTMLAudioElement | null = null
let proprietaire: string | null = null
let silencieux = false
const ecouteurs = new Set<(p: string | null) => void>()

function definir(p: string | null) {
  proprietaire = p
  ecouteurs.forEach((f) => f(p))
}

function el(): HTMLAudioElement {
  if (!lecteur) {
    lecteur = new Audio()
    // la fin du son silencieux de déblocage ne compte pas comme une fin d'extrait
    lecteur.addEventListener('ended', () => {
      if (!silencieux) definir(null)
    })
  }
  return lecteur
}

// À appeler de façon synchrone dans le gestionnaire de clic, avant toute attente réseau.
export function debloquer() {
  const e = el()
  silencieux = true
  e.src = SILENCE
  void e.play().catch(() => undefined)
}

export async function jouer(url: string, nouveauProprietaire: string): Promise<void> {
  const e = el()
  silencieux = false
  e.src = url
  definir(nouveauProprietaire)
  try {
    await e.play()
  } catch (err) {
    if (proprietaire === nouveauProprietaire) definir(null)
    throw err
  }
}

export function arreterTout() {
  const e = el()
  silencieux = false
  e.pause()
  if (proprietaire !== null) definir(null)
}

export function arreterSiProprietaire(p: string) {
  if (proprietaire === p) arreterTout()
}

export function surProprietaire(f: (p: string | null) => void): () => void {
  ecouteurs.add(f)
  return () => {
    ecouteurs.delete(f)
  }
}
