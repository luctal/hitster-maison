// Modèle de tableau unique de l'appli : en-têtes triables avec sens visible, jamais de cellule vide muette.
import type { ReactNode } from 'react'
import { indicateurTri, type Colonne, type Tri } from './adminLogic'

export interface ColonneTableau<T> {
  titre: string
  cle?: Colonne // absente : colonne non triable
  rendu: (ligne: T) => ReactNode
}

interface Props<T> {
  colonnes: ColonneTableau<T>[]
  lignes: T[]
  cleLigne: (ligne: T) => string | number
  tri: Tri
  surTri: (c: Colonne) => void
  messageVide: string
  classeLigne?: (ligne: T) => string
}

export function Tableau<T>({ colonnes, lignes, cleLigne, tri, surTri, messageVide, classeLigne }: Props<T>) {
  if (lignes.length === 0) return <p className="rounded-lg bg-gris/40 p-3">{messageVide}</p>
  return (
    <div className="overflow-x-auto rounded-xl border border-sage">
      <table className="w-full border-collapse text-left">
        <thead className="bg-mist font-titre text-sm">
          <tr>
            {colonnes.map((c) => (
              <th key={c.titre} className="px-3 py-2" aria-sort={c.cle && tri.colonne === c.cle ? (tri.sens === 'asc' ? 'ascending' : 'descending') : undefined}>
                {c.cle ? (
                  <button type="button" className="font-semibold" onClick={() => surTri(c.cle as Colonne)}>
                    {c.titre} <span aria-hidden="true">{indicateurTri(tri, c.cle)}</span>
                  </button>
                ) : (
                  c.titre
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lignes.map((l) => (
            <tr key={cleLigne(l)} className={`border-t border-sage/50 hover:bg-fond-2 ${classeLigne ? classeLigne(l) : ''}`}>
              {colonnes.map((c) => (
                <td key={c.titre} className="px-3 py-2 align-top">
                  {c.rendu(l)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
