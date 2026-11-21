// Liste des morceaux de l'admin : tableau, écoute, actions. Séparée pour pouvoir être essayée sans le code admin.
import { useMemo } from 'react'
import type { Colonne, Tri } from './adminLogic'
import { estEnCours, libelleBouton } from './ecouteLogic'
import { Tableau, type ColonneTableau } from './tableau'
import type { Morceau } from './types'
import { useEcoute } from './useEcoute'

interface Props {
  lignes: Morceau[]
  tri: Tri
  surTri: (c: Colonne) => void
  messageVide: string
  surModifier: (m: Morceau) => void
  surSupprimer: (m: Morceau) => void
}

export function ListeMorceaux({ lignes, tri, surTri, messageVide, surModifier, surSupprimer }: Props) {
  const { etat, message, basculer } = useEcoute()

  const colonnes = useMemo<ColonneTableau<Morceau>[]>(
    () => [
      { titre: 'Titre', cle: 'titre', rendu: (m) => m.titre },
      { titre: 'Artiste', cle: 'artiste', rendu: (m) => m.artiste },
      { titre: 'Année', cle: 'annee', rendu: (m) => m.annee },
      { titre: 'Catégorie', cle: 'categorie', rendu: (m) => m.categorie ?? '—' },
      {
        titre: 'Statut',
        cle: 'statut',
        rendu: (m) =>
          m.a_verifier ? (
            <span className="rounded-full bg-ambre px-3 py-1 text-sm font-semibold text-fond">à vérifier</span>
          ) : (
            <span className="rounded-full bg-preuve-robuste px-3 py-1 text-sm font-semibold text-fond">vérifié</span>
          ),
      },
      {
        titre: 'Actions',
        rendu: (m) => (
          <span className="flex flex-wrap items-center gap-3">
            <button type="button" className="rounded-lg bg-bleu-clair px-3 py-1 font-semibold" onClick={() => void basculer(m)}>
              {libelleBouton(etat, m.id)}
            </button>
            {estEnCours(etat, m.id) && (
              <span className="rounded-full bg-bleu px-3 py-1 text-sm font-semibold text-fond" data-testid="en-lecture">
                {etat.phase === 'lecture' ? 'en lecture' : 'chargement'}
              </span>
            )}
            <button type="button" className="underline" onClick={() => surModifier(m)}>Modifier</button>
            <button type="button" className="text-bordeaux underline" onClick={() => surSupprimer(m)}>Supprimer</button>
          </span>
        ),
      },
    ],
    [etat, basculer, surModifier, surSupprimer],
  )

  return (
    <div className="space-y-3">
      {message && <p className="rounded-lg bg-ambre/15 p-3 text-ambre" role="status">{message}</p>}
      <Tableau colonnes={colonnes} lignes={lignes} cleLigne={(m) => m.id} tri={tri} surTri={surTri} messageVide={messageVide} classeLigne={(m) => (estEnCours(etat, m.id) ? 'bg-bleu-clair/50' : '')} />
    </div>
  )
}
