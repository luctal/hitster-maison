import { useCallback, useEffect, useState } from 'react'
import { Admin } from './admin'
import { chargerMorceaux } from './donnees'
import { traduireErreur } from './erreursLogic'
import { Jeu } from './jeu'
import { Selection_ } from './selection'
import type { Morceau } from './types'

export function App() {
  const [morceaux, setMorceaux] = useState<Morceau[] | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [vue, setVue] = useState<'jeu' | 'admin'>('jeu')
  const [pioche, setPioche] = useState<Morceau[] | null>(null) // morceaux de la partie en cours ; null = écran de sélection

  const recharger = useCallback(() => {
    chargerMorceaux().then(
      (l) => {
        setErreur(null)
        setMorceaux(l)
      },
      (e) => setErreur(traduireErreur(e)),
    )
  }, [])

  useEffect(recharger, [recharger])

  return (
    <main className="mx-auto max-w-5xl p-4 sm:p-6">
      <header className="mb-4 flex items-center justify-between gap-3">
        <h1 className="font-titre text-3xl font-extrabold">Hitster maison</h1>
        {vue === 'jeu' && (
          <button type="button" className="rounded-xl bg-mist px-4 py-2 font-titre font-semibold" onClick={() => setVue('admin')}>
            Admin
          </button>
        )}
        {vue === 'admin' && (
          <button type="button" className="rounded-xl bg-mist px-4 py-2 font-titre font-semibold" onClick={() => setVue('jeu')}>
            Retour au jeu
          </button>
        )}
      </header>
      {erreur && <p className="rounded-lg bg-bordeaux/10 p-3 text-bordeaux" role="alert">{erreur}</p>}
      {!erreur && morceaux === null && <p>Chargement…</p>}
      {morceaux && vue === 'jeu' && (morceaux.length === 0 ? <p>Aucun morceau actif : la liste est vide.</p> : <div className="mx-auto max-w-xl">{pioche ? <Jeu morceaux={pioche} surChanger={() => setPioche(null)} /> : <Selection_ morceaux={morceaux} surJouer={setPioche} />}</div>)}
      {morceaux && vue === 'admin' && <Admin morceaux={morceaux} surChange={recharger} surQuitter={() => setVue('jeu')} />}
      {morceaux && <p className="mt-6 text-sm" data-testid="compteur">{morceaux.length} morceaux actifs</p>}
    </main>
  )
}
