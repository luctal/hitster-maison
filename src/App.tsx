import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export function App() {
  const [nombre, setNombre] = useState<number | null>(null)
  const [erreur, setErreur] = useState(false)

  useEffect(() => {
    supabase
      .from('morceaux')
      .select('id', { count: 'exact', head: true })
      .then(({ count, error }) => {
        if (error || count === null) setErreur(true)
        else setNombre(count)
      })
  }, [])

  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="font-titre text-3xl font-extrabold">Hitster maison</h1>
      <p className="mt-4" data-testid="compteur">
        {erreur
          ? 'Connexion impossible, réessaie.'
          : nombre === null
            ? 'Chargement…'
            : `${nombre} morceaux actifs`}
      </p>
    </main>
  )
}
