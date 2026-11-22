import { useEffect, useMemo, useRef, useState } from 'react'
import type { Morceau } from './types'
import { appliquerSelection, compteur, nouvellePartie, partieTerminee, restaurerPartie, serialiserPartie, tirerJouable, type Partie } from './jeuLogic'
import { Bandeau } from './bandeau'
import { filtrer, restaurerSelection, selectionCompleteDe, serialiserSelection, type Selection } from './selectionLogic'
import { lirePiste } from './deezer'
import { lienDeezer } from './deezerLogic'
import { MSG_PAS_EXTRAIT, traduireErreur } from './erreursLogic'

const CLE_PARTIE = 'hm_partie'
const CLE_SELECTION = 'hm_selection'
// Petit son silencieux joué dans le clic : sur téléphone, il autorise ensuite la lecture asynchrone.
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='

function lire(): string | null {
  try {
    return localStorage.getItem(CLE_PARTIE)
  } catch {
    return null
  }
}
function ecrire(p: Partie) {
  try {
    localStorage.setItem(CLE_PARTIE, serialiserPartie(p))
  } catch {
    /* stockage indisponible : la partie reste en mémoire */
  }
}

function lireSelection(): string | null {
  try {
    return localStorage.getItem(CLE_SELECTION)
  } catch {
    return null
  }
}
function ecrireSelection(s: Selection) {
  try {
    localStorage.setItem(CLE_SELECTION, serialiserSelection(s))
  } catch {
    /* stockage indisponible : le choix reste en mémoire */
  }
}

export function Jeu({ morceaux }: { morceaux: Morceau[] }) {
  const parId = useMemo(() => new Map(morceaux.map((m) => [m.id, m])), [morceaux])
  const ids = useMemo(() => morceaux.map((m) => m.id), [morceaux])
  const [selection, setSelection] = useState<Selection>(() => restaurerSelection(lireSelection()))
  const idsSelection = useMemo(() => filtrer(morceaux, selection).map((m) => m.id), [morceaux, selection])
  // Une partie gardée est reprise telle quelle (tirés conservés) ; sa pioche est alignée sur la sélection courante.
  const [partie, setPartie] = useState<Partie>(() => {
    const gardee = restaurerPartie(lire(), ids)
    const sel = filtrer(morceaux, restaurerSelection(lireSelection())).map((m) => m.id)
    return gardee ? appliquerSelection(gardee, sel) : nouvellePartie(sel)
  })
  const [courant, setCourant] = useState<Morceau | null>(null)
  const [revele, setRevele] = useState(false)
  const [occupe, setOccupe] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [joue, setJoue] = useState(false) // vrai tant qu'un extrait (pas le petit silence) est en lecture
  const audio = useRef<HTMLAudioElement | null>(null)

  useEffect(() => ecrire(partie), [partie])
  useEffect(() => ecrireSelection(selection), [selection])

  // Changer la sélection en cours de partie : le morceau en cours n'est pas interrompu, les tirés restent exclus.
  function changerSelection(s: Selection) {
    setSelection(s)
    setPartie(appliquerSelection(partie, filtrer(morceaux, s).map((m) => m.id)))
    setMessage(null)
  }
  // Quitter l'écran de jeu coupe le son.
  useEffect(() => {
    const a = audio.current
    return () => a?.pause()
  }, [])

  function stop() {
    const a = audio.current
    if (!a) return
    a.pause()
    a.currentTime = 0
    setJoue(false)
  }

  async function tirer() {
    const a = audio.current
    if (!a || occupe) return
    // Geste de l'utilisateur : on débloque la lecture tout de suite, avant l'attente réseau.
    a.pause()
    a.src = SILENCE
    void a.play().catch(() => undefined)
    setOccupe(true)
    setMessage(null)
    setRevele(false)
    try {
      const t = await tirerJouable(partie, parId, lirePiste)
      setPartie(t.partie)
      if (t.sautes.length > 0) setMessage(MSG_PAS_EXTRAIT)
      setCourant(t.morceau)
      if (t.morceau && t.preview) {
        a.src = t.preview
        await a.play().catch(() => setMessage('Appuie de nouveau sur « Suivant » pour lancer le son.'))
      }
    } catch (e) {
      setMessage(traduireErreur(e))
    } finally {
      setOccupe(false)
    }
  }

  function nouvelle() {
    audio.current?.pause()
    setPartie(nouvellePartie(idsSelection))
    setCourant(null)
    setRevele(false)
    setMessage(null)
  }

  const fini = partieTerminee(partie)
  const complete = selectionCompleteDe(selection)
  const gros = 'w-full rounded-xl px-6 py-4 font-titre text-lg font-semibold sm:w-auto disabled:opacity-50'

  return (
    <section className="space-y-4">
      <audio
        ref={audio}
        onPlaying={() => setJoue(!audio.current?.src.startsWith('data:'))}
        onPause={() => setJoue(false)}
        onEnded={() => {
          setJoue(false)
          if (!audio.current?.src.startsWith('data:')) setRevele(true)
        }}
      />
      <Bandeau selection={selection} nombre={idsSelection.length} desactive={occupe} surChange={changerSelection} />
      <p className="font-titre text-xl font-semibold" aria-live="polite">{compteur(partie)}</p>
      {message && <p className="rounded-lg bg-ambre/15 p-3 text-ambre" role="status">{message}</p>}
      {courant === null && !fini && (
        <p>{partie.tires === 0 ? 'Prêt ? Appuie sur le bouton pour entendre un extrait.' : 'Appuie sur « Suivant » pour continuer.'}</p>
      )}
      {fini && (
        <p className="rounded-lg bg-ambre/15 p-3 font-titre text-lg text-ambre" role="status" data-testid="plus-de-morceau">
          {complete ? 'Partie terminée : tous les morceaux ont été joués.' : 'Plus aucun morceau à tirer avec cette sélection. Élargis-la ou lance une nouvelle partie : la partie en cours est conservée.'}
        </p>
      )}
      {courant && (
        <div className="rounded-xl bg-mist p-4">
          {revele ? (
            <div data-testid="reponse">
              <p className="font-titre text-2xl font-extrabold">{courant.titre}</p>
              <p className="text-lg">{courant.artiste}</p>
              <p className="text-lg">{courant.annee}</p>
              {lienDeezer(courant.deezer_id) && (
                <a
                  href={lienDeezer(courant.deezer_id)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="lien-deezer"
                  className={`${gros} mt-3 inline-flex items-center justify-center bg-bleu text-fond`}
                  onClick={stop}
                >
                  Écouter sur Deezer
                </a>
              )}
            </div>
          ) : (
            <p>Écoute, puis trouve le titre, l'artiste et l'année.</p>
          )}
        </div>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <button className={`${gros} bg-vert-sombre text-fond`} onClick={tirer} disabled={occupe || fini}>
          {occupe ? 'Chargement…' : courant ? 'Suivant' : 'Tirer un morceau'}
        </button>
        {joue && (
          <button className={`${gros} bg-bordeaux text-fond`} onClick={stop}>
            Stop
          </button>
        )}
        {courant && !revele && (
          <button className={`${gros} bg-sage text-vert-sombre`} onClick={() => setRevele(true)}>
            Voir la réponse
          </button>
        )}
        <button className={`${gros} bg-gris text-vert-sombre`} onClick={nouvelle}>
          Nouvelle partie
        </button>
      </div>
    </section>
  )
}
