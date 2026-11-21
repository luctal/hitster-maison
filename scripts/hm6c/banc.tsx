// Page d'essai SANS le vrai code admin : liste + fenêtre d'ajout. Le faux code ci-dessous n'est jamais valide et l'enregistrement n'est jamais lancé.
import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import '../../src/index.css'
import { TRI_DEFAUT, trierMorceaux } from '../../src/adminLogic'
import { Ajout } from '../../src/ajout'
import { chargerMorceaux } from '../../src/donnees'
import { FENETRE_AJOUT, FENETRE_FERMEE, type EtatFenetre } from '../../src/fenetreLogic'
import { FenetresListe } from '../../src/fenetresListe'
import { ListeMorceaux } from '../../src/liste'
import type { Morceau } from '../../src/types'

function Banc() {
  const [l, setL] = useState<Morceau[]>([])
  const [f, setF] = useState<EtatFenetre>(FENETRE_FERMEE)
  useEffect(() => {
    chargerMorceaux().then(setL)
  }, [])
  const fermer = () => setF(FENETRE_FERMEE)
  return (
    <main className="mx-auto max-w-5xl p-4">
      <button type="button" className="mb-4 rounded-xl bg-vert-sombre px-5 py-3 font-titre font-semibold text-fond" onClick={() => setF(FENETRE_AJOUT)}>Ajouter un morceau</button>
      <ListeMorceaux lignes={trierMorceaux(l, TRI_DEFAUT)} tri={TRI_DEFAUT} surTri={() => undefined} messageVide="Aucun morceau." surModifier={() => undefined} surSupprimer={() => undefined} />
      <FenetresListe etat={f} surEtat={setF} surFermer={fermer} surEnregistrer={fermer} surConfirmer={fermer} erreursChamps={{}} message={null} occupe={false} rendreAjout={() => <Ajout code="essai-faux-code-hm6c" morceaux={l} surFermer={fermer} surAjoute={fermer} />} />
    </main>
  )
}
createRoot(document.getElementById('racine')!).render(<Banc />)
