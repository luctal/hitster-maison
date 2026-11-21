// Contenu des fenêtres Modifier et Supprimer (rendu seul ; la logique est dans fenetreLogic.ts).
import type { ReactNode } from 'react'
import { changerChamp, questionSuppression, titreFenetre, type EtatFenetre } from './fenetreLogic'
import { Fenetre } from './fenetre'

interface Props {
  etat: EtatFenetre
  surEtat: (e: EtatFenetre) => void
  surFermer: () => void
  surEnregistrer: () => void
  surConfirmer: () => void
  erreursChamps: Record<string, string>
  message: string | null
  occupe: boolean
  rendreAjout?: () => ReactNode // contenu de la fenêtre d'ajout (fourni par l'écran, qui détient le code)
}

const champ = 'w-full rounded-lg border border-sage bg-fond px-3 py-3 text-base'
const bouton = 'rounded-xl px-5 py-3 font-titre font-semibold disabled:opacity-50'
const LIBELLES = { titre: 'Titre', artiste: 'Artiste ou groupe', annee: 'Année' } as const

export function FenetresListe({ etat, surEtat, surFermer, surEnregistrer, surConfirmer, erreursChamps, message, occupe, rendreAjout }: Props) {
  if (etat.genre === 'fermee') return null
  return (
    <Fenetre titre={titreFenetre(etat)} surFermer={surFermer}>
      {message && <p className="rounded-lg bg-bordeaux/10 p-3 text-bordeaux" role="alert">{message}</p>}
      {etat.genre === 'modifier' && (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); surEnregistrer() }}>
          {(['titre', 'artiste', 'annee'] as const).map((k, i) => (
            <div key={k}>
              <label className="font-semibold" htmlFor={`ed-${k}`}>{LIBELLES[k]}</label>
              <input id={`ed-${k}`} className={champ} value={etat[k]} inputMode={k === 'annee' ? 'numeric' : undefined} data-focus-initial={i === 0 ? '' : undefined} onChange={(e) => surEtat(changerChamp(etat, k, e.target.value))} />
              {erreursChamps[k] && <p className="text-bordeaux">{erreursChamps[k]}</p>}
            </div>
          ))}
          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="submit" className={`${bouton} bg-vert-sombre text-fond`} disabled={occupe}>Enregistrer</button>
            <button type="button" className={`${bouton} bg-gris text-vert-sombre`} onClick={surFermer}>Annuler</button>
          </div>
        </form>
      )}
      {etat.genre === 'ajouter' && rendreAjout?.()}
      {etat.genre === 'supprimer' && (
        <div className="space-y-4">
          <p>{questionSuppression(etat.morceau)}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="button" className={`${bouton} bg-bordeaux text-fond`} onClick={surConfirmer} disabled={occupe}>Confirmer la suppression</button>
            <button type="button" className={`${bouton} bg-gris text-vert-sombre`} onClick={surFermer} data-focus-initial="">Annuler</button>
          </div>
        </div>
      )}
    </Fenetre>
  )
}
