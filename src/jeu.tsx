import { useEffect, useMemo, useRef, useState } from 'react'
import type { Morceau } from './types'
import { compteur, nouvellePartie, partieTerminee, restaurerPartie, serialiserPartie, tirerJouable, type Partie } from './jeuLogic'
import { lirePiste } from './deezer'
import { MSG_PAS_EXTRAIT, traduireErreur } from './erreursLogic'

const CLE_PARTIE = 'hm_partie'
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

export function Jeu({ morceaux, surChanger }: { morceaux: Morceau[]; surChanger: () => void }) {
  const parId = useMemo(() => new Map(morceaux.map((m) => [m.id, m])), [morceaux])
  const ids = useMemo(() => morceaux.map((m) => m.id), [morceaux])
  const [partie, setPartie] = useState<Partie>(() => restaurerPartie(lire(), ids) ?? nouvellePartie(ids))
  const [courant, setCourant] = useState<Morceau | null>(null)
  const [revele, setRevele] = useState(false)
  const [occupe, setOccupe] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [joue, setJoue] = useState(false) // vrai tant qu'un extrait (pas le petit silence) est en lecture
  const audio = useRef<HTMLAudioElement | null>(null)

  useEffect(() => ecrire(partie), [partie])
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
    setPartie(nouvellePartie(ids))
    setCourant(null)
    setRevele(false)
    setMessage(null)
  }

  const fini = partieTerminee(partie)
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
      <p className="font-titre text-xl font-semibold" aria-live="polite">{compteur(partie)}</p>
      {message && <p className="rounded-lg bg-ambre/15 p-3 text-ambre" role="status">{message}</p>}
      {courant === null && !fini && (
        <p>{partie.tires === 0 ? 'Prêt ? Appuie sur le bouton pour entendre un extrait.' : 'Appuie sur « Suivant » pour continuer.'}</p>
      )}
      {fini && <p className="font-titre text-lg">Partie terminée : tous les morceaux ont été joués.</p>}
      {courant && (
        <div className="rounded-xl bg-mist p-4">
          {revele ? (
            <div data-testid="reponse">
              <p className="font-titre text-2xl font-extrabold">{courant.titre}</p>
              <p className="text-lg">{courant.artiste}</p>
              <p className="text-lg">{courant.annee}</p>
            </div>
          ) : (
            <p>Écoute, puis trouve le titre, l'artiste et l'année.</p>
          )}
        </div>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        {!fini && (
          <button className={`${gros} bg-vert-sombre text-fond`} onClick={tirer} disabled={occupe}>
            {occupe ? 'Chargement…' : courant ? 'Suivant' : 'Tirer un morceau'}
          </button>
        )}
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
        <button className={`${gros} bg-mist text-vert-sombre`} onClick={() => { audio.current?.pause(); surChanger() }}>
          Changer la sélection
        </button>
      </div>
    </section>
  )
}
