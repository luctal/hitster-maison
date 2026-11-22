// Page d'essai de l'écran Tri SANS le code admin : l'ajout est un bouchon qui note ses appels (window.__appels).
import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import '../../src/index.css'
import { chargerMorceaux } from '../../src/donnees'
import { Tri } from '../../src/tri'
import type { Morceau } from '../../src/types'

declare global {
  interface Window {
    __appels: { titre: string; artiste: string; annee: number; deezerId: number; aVerifier: boolean; categorie: string }[]
    __panne: Set<string>
  }
}
window.__appels = []
window.__panne = new Set()

function Banc() {
  const [base, setBase] = useState<Morceau[] | null>(null)
  useEffect(() => {
    chargerMorceaux().then(setBase)
  }, [])
  if (base === null) return <p>Chargement…</p>
  return (
    <main className="mx-auto max-w-5xl p-4">
      <Tri
        morceaux={base}
        surChange={() => undefined}
        ajouter={async (titre, artiste, annee, deezerId, aVerifier, categorie) => {
          await new Promise((ok) => setTimeout(ok, 20))
          if (window.__panne.has(titre)) throw new Error('Failed to fetch')
          window.__appels.push({ titre, artiste, annee, deezerId, aVerifier, categorie })
          return 1
        }}
      />
    </main>
  )
}
createRoot(document.getElementById('racine')!).render(<Banc />)
