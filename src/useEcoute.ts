import { useCallback, useEffect, useRef, useState } from 'react'
import { analyserPiste } from './deezerLogic'
import { lirePiste } from './deezer'
import { charge, cliquer, ETAT_INITIAL, messageSansExtrait, proprietaireLigne, termine, type EtatEcoute } from './ecouteLogic'
import { traduireErreur } from './erreursLogic'
import { arreterSiProprietaire, arreterTout, debloquer, jouer, surProprietaire } from './sonUnique'
import type { Morceau } from './types'

// Relie l'état d'écoute (logique pure) au son unique de la page. L'URL d'extrait est relue à chaque écoute.
export function useEcoute() {
  const [etat, setEtatReact] = useState<EtatEcoute>(ETAT_INITIAL)
  const [message, setMessage] = useState<string | null>(null)
  const ref = useRef<EtatEcoute>(ETAT_INITIAL)
  const maj = useCallback((e: EtatEcoute) => {
    ref.current = e
    setEtatReact(e)
  }, [])

  useEffect(() => {
    const quitter = surProprietaire((p) => {
      const c = ref.current
      // le son est passé à un autre propriétaire (autre écoute, écran d'ajout) ou s'est terminé
      if (c.ligne !== null && p !== proprietaireLigne(c.ligne)) maj(termine(c, c.ligne))
    })
    return () => {
      quitter()
      if (ref.current.ligne !== null) arreterSiProprietaire(proprietaireLigne(ref.current.ligne))
    }
  }, [maj])

  const basculer = useCallback(
    async (m: Morceau) => {
      setMessage(null)
      if (ref.current.ligne === m.id) {
        maj(cliquer(ref.current, m.id))
        arreterSiProprietaire(proprietaireLigne(m.id))
        return
      }
      arreterTout() // une seule lecture à la fois
      if (m.deezer_id === null) {
        maj(ETAT_INITIAL)
        setMessage(messageSansExtrait(m))
        return
      }
      debloquer()
      maj(cliquer(ref.current, m.id))
      try {
        const a = analyserPiste(await lirePiste(m.deezer_id))
        const c = ref.current
        if (c.ligne !== m.id || c.phase !== 'chargement') return // arrêtée ou remplacée pendant l'attente
        if (!a.ok) {
          maj(termine(c, m.id))
          setMessage(messageSansExtrait(m))
          return
        }
        maj(charge(c, m.id))
        await jouer(a.preview, proprietaireLigne(m.id))
      } catch (e) {
        if (ref.current.ligne === m.id) {
          maj(termine(ref.current, m.id))
          setMessage(traduireErreur(e))
        }
      }
    },
    [maj],
  )

  return { etat, message, basculer }
}
