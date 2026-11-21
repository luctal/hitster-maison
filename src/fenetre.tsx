// Fenêtre unique de l'appli : fixe, centrée, fond assombri, visible où que l'on soit dans la page.
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { estEchap } from './fenetreLogic'

interface Props {
  titre: string
  surFermer: () => void
  children: ReactNode
}

const FOCALISABLES = 'button:not([disabled]), input:not([disabled]), [href], select, textarea, [tabindex]:not([tabindex="-1"])'

export function Fenetre({ titre, surFermer, children }: Props) {
  const idTitre = useId()
  const panneau = useRef<HTMLDivElement | null>(null)
  const fermer = useRef(surFermer)
  fermer.current = surFermer

  useEffect(() => {
    const precedent = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden' // le fond ne défile pas derrière la fenêtre
    const p = panneau.current
    const cible = p?.querySelector<HTMLElement>('[data-focus-initial]') ?? p
    cible?.focus({ preventScroll: true })

    const surTouche = (e: KeyboardEvent) => {
      if (estEchap(e.key)) {
        e.preventDefault()
        fermer.current()
        return
      }
      if (e.key === 'Tab' && p) {
        const el = [...p.querySelectorAll<HTMLElement>(FOCALISABLES)]
        if (el.length === 0) return
        const premier = el[0]
        const dernier = el[el.length - 1]
        if (e.shiftKey && document.activeElement === premier) {
          e.preventDefault()
          dernier.focus()
        } else if (!e.shiftKey && document.activeElement === dernier) {
          e.preventDefault()
          premier.focus()
        }
      }
    }
    document.addEventListener('keydown', surTouche)
    return () => {
      document.removeEventListener('keydown', surTouche)
      document.body.style.overflow = overflow
      precedent?.focus?.({ preventScroll: true })
    }
  }, [])

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-vert-sombre/60" data-testid="fond-fenetre">
      <div className="flex min-h-full items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && surFermer()}>
        <div ref={panneau} role="dialog" aria-modal="true" aria-labelledby={idTitre} tabIndex={-1} className="w-full max-w-lg space-y-4 rounded-xl bg-fond p-5 shadow-xl outline-none">
          <h2 id={idTitre} className="font-titre text-xl font-extrabold">{titre}</h2>
          {children}
        </div>
      </div>
    </div>
  )
}
