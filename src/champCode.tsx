// Champ « Code admin » avec le bouton œil. Masqué à chaque ouverture : l'état vit ici et disparaît avec l'écran.
import { useState } from 'react'
import { affichageCode } from './adminLogic'

interface Props {
  valeur: string
  surSaisie: (v: string) => void
  surEntrer: () => void
}

function Oeil({ barre }: { barre: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {barre && <path d="M4 4l16 16" />}
    </svg>
  )
}

export function ChampCode({ valeur, surSaisie, surEntrer }: Props) {
  const [visible, setVisible] = useState(false)
  const a = affichageCode(visible)
  return (
    <div className="space-y-1">
      <label className="font-semibold" htmlFor="code">Code admin</label>
      <div className="flex gap-2">
        <input id="code" type={a.type} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} className="min-w-0 flex-1 rounded-lg border border-sage bg-fond px-3 py-3 text-base" value={valeur} onChange={(e) => surSaisie(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && surEntrer()} />
        <button type="button" className="flex w-12 shrink-0 items-center justify-center rounded-xl bg-mist text-vert-sombre" aria-label={a.libelle} title={a.libelle} onClick={() => setVisible(!visible)}>
          <Oeil barre={visible} />
        </button>
      </div>
    </div>
  )
}
