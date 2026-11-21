// Page d'essai SANS le code admin : liste complète (lecture publique) et fenêtres Modifier / Supprimer ; aucune écriture.
import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import '../../src/index.css'
import { TRI_DEFAUT, trierMorceaux } from '../../src/adminLogic'
import { chargerMorceaux } from '../../src/donnees'
import { FENETRE_FERMEE, ouvrirModification, ouvrirSuppression, type EtatFenetre } from '../../src/fenetreLogic'
import { FenetresListe } from '../../src/fenetresListe'
import { ListeMorceaux } from '../../src/liste'
import type { Morceau } from '../../src/types'

function Banc() {
  const [l, setL] = useState<Morceau[]>([])
  const [f, setF] = useState<EtatFenetre>(FENETRE_FERMEE)
  useEffect(() => {
    chargerMorceaux().then(setL)
  }, [])
  return (
    <main className="mx-auto max-w-5xl p-4">
      <h1 className="mb-4 font-titre text-2xl font-extrabold">Banc fenêtres</h1>
      <ListeMorceaux lignes={trierMorceaux(l, TRI_DEFAUT)} tri={TRI_DEFAUT} surTri={() => undefined} messageVide="Aucun morceau." surModifier={(m) => setF(ouvrirModification(m))} surSupprimer={(m) => setF(ouvrirSuppression(m))} />
      <FenetresListe etat={f} surEtat={setF} surFermer={() => setF(FENETRE_FERMEE)} surEnregistrer={() => setF(FENETRE_FERMEE)} surConfirmer={() => setF(FENETRE_FERMEE)} erreursChamps={{}} message={null} occupe={false} />
    </main>
  )
}
createRoot(document.getElementById('racine')!).render(<Banc />)
