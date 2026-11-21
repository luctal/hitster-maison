import { useEffect, useState } from 'react'
import { chargerMorceaux } from './donnees'
import { traduireErreur } from './erreursLogic'
import { Jeu } from './jeu'
import type { Morceau } from './types'

export function App() {
  const [morceaux, setMorceaux] = useState<Morceau[] | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    chargerMorceaux().then(setMorceaux, (e) => setErreur(traduireErreur(e)))
  }, [])

  return (
    <main className="mx-auto max-w-xl p-4 sm:p-6">
      <h1 className="mb-4 font-titre text-3xl font-extrabold">Hitster maison</h1>
      {erreur && <p className="rounded-lg bg-bordeaux/10 p-3 text-bordeaux" role="alert">{erreur}</p>}
      {!erreur && morceaux === null && <p>Chargement…</p>}
      {morceaux && morceaux.length === 0 && <p>Aucun morceau actif : la liste est vide.</p>}
      {morceaux && morceaux.length > 0 && <Jeu morceaux={morceaux} />}
      {morceaux && <p className="mt-6 text-sm" data-testid="compteur">{morceaux.length} morceaux actifs</p>}
    </main>
  )
}
