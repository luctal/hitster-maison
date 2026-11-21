// Page d'essai du tableau admin SANS le code : liste en lecture seule, actions modifier/supprimer sans effet.
import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import '../../src/index.css'
import { TRI_DEFAUT, trierMorceaux } from '../../src/adminLogic'
import { chargerMorceaux } from '../../src/donnees'
import { ListeMorceaux } from '../../src/liste'
import type { Morceau } from '../../src/types'

function Banc() {
  const [l, setL] = useState<Morceau[]>([])
  useEffect(() => {
    chargerMorceaux().then((m) => {
      const sans: Morceau = { id: -1, titre: 'Sans identifiant', artiste: 'Essai', annee: 2000, categorie: null, deezer_id: null, a_verifier: false }
      const inconnu: Morceau = { id: -2, titre: 'Identifiant inconnu', artiste: 'Essai', annee: 2000, categorie: null, deezer_id: 1, a_verifier: false }
      setL([...m.slice(0, 4), sans, inconnu])
    })
  }, [])
  return (
    <main className="mx-auto max-w-5xl p-4">
      <ListeMorceaux lignes={trierMorceaux(l, TRI_DEFAUT)} tri={TRI_DEFAUT} surTri={() => undefined} messageVide="Aucun morceau." surModifier={() => undefined} surSupprimer={() => undefined} />
    </main>
  )
}
createRoot(document.getElementById('racine')!).render(<Banc />)
