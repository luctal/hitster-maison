import { useRef, useState } from 'react'
import { ajouterMorceau } from './adminApi'
import { preparerAjout, versionsDepuisRecherche, libelleVersion, type BrouillonAjout, type Version } from './ajoutLogic'
import { validerSaisie } from './adminLogic'
import { extraireIdDeezer } from './deezerLogic'
import { lirePiste, rechercher } from './deezer'
import { traduireErreur } from './erreursLogic'
import type { Morceau } from './types'

interface Props {
  code: string
  morceaux: Morceau[]
  surAjoute: () => void
  surFermer: () => void
}

const champ = 'w-full rounded-lg border border-sage bg-fond px-3 py-3 text-base'
const bouton = 'rounded-xl px-5 py-3 font-titre font-semibold disabled:opacity-50'

export function Ajout({ code, morceaux, surAjoute, surFermer }: Props) {
  const [recherche, setRecherche] = useState('')
  const [lien, setLien] = useState('')
  const [versions, setVersions] = useState<Version[]>([])
  const [brouillon, setBrouillon] = useState<BrouillonAjout | null>(null)
  const [erreursChamps, setErreursChamps] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<string | null>(null)
  const [occupe, setOccupe] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)

  async function proteger(f: () => Promise<void>) {
    setOccupe(true)
    setMessage(null)
    try {
      await f()
    } catch (e) {
      setMessage(traduireErreur(e))
    } finally {
      setOccupe(false)
    }
  }

  const chercher = () =>
    proteger(async () => {
      if (recherche.trim() === '') return setMessage('Saisis un titre et un artiste.')
      const v = versionsDepuisRecherche(await rechercher(recherche.trim()))
      setVersions(v)
      if (v.length === 0) setMessage('Aucun résultat : essaie avec moins de mots, ou colle un lien Deezer.')
    })

  const choisir = (deezerId: number) =>
    proteger(async () => {
      const p = preparerAjout(await lirePiste(deezerId), morceaux)
      if (!p.ok) return setMessage(p.message)
      setBrouillon(p.brouillon)
    })

  const depuisLien = () =>
    proteger(async () => {
      const id = extraireIdDeezer(lien)
      if (id === null) return setMessage('Lien ou identifiant Deezer non reconnu.')
      const p = preparerAjout(await lirePiste(id), morceaux)
      if (!p.ok) return setMessage(p.message)
      setBrouillon(p.brouillon)
    })

  const ecouter = (url: string) => {
    const a = audio.current
    if (!a) return
    a.src = url
    void a.play().catch(() => setMessage('Lecture impossible sur cet appareil.'))
  }

  const ajouter = () =>
    proteger(async () => {
      if (!brouillon) return
      const v = validerSaisie(brouillon)
      if (!v.ok) return setErreursChamps(v.erreurs as Record<string, string>)
      setErreursChamps({})
      await ajouterMorceau(code, v.valeur.titre, v.valeur.artiste, v.valeur.annee, brouillon.deezerId, brouillon.aVerifier)
      surAjoute()
    })

  return (
    <section className="space-y-4 rounded-xl border border-sage p-4">
      <audio ref={audio} />
      <div className="flex items-center justify-between">
        <h2 className="font-titre text-xl font-extrabold">Ajouter un morceau</h2>
        <button type="button" className="underline" onClick={surFermer}>Fermer</button>
      </div>
      {message && <p className="rounded-lg bg-ambre/15 p-3 text-ambre" role="status">{message}</p>}
      {!brouillon && (
        <>
          <div className="space-y-2">
            <label className="font-semibold" htmlFor="rech">Titre et artiste</label>
            <input id="rech" className={champ} value={recherche} onChange={(e) => setRecherche(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && chercher()} placeholder="Wannabe Spice Girls" />
            <button type="button" className={`${bouton} w-full bg-vert-sombre text-fond sm:w-auto`} onClick={chercher} disabled={occupe}>Chercher</button>
          </div>
          <div className="space-y-2">
            <label className="font-semibold" htmlFor="lien">Ou un lien Deezer, ou un identifiant</label>
            <input id="lien" className={champ} value={lien} onChange={(e) => setLien(e.target.value)} placeholder="https://www.deezer.com/fr/track/3133738" />
            <button type="button" className={`${bouton} w-full bg-sage text-vert-sombre sm:w-auto`} onClick={depuisLien} disabled={occupe}>Utiliser ce lien</button>
          </div>
          {versions.length > 0 && (
            <ul className="space-y-2" aria-label="Versions trouvées">
              {versions.map((v) => (
                <li key={v.deezerId} className="flex flex-col gap-2 rounded-lg bg-mist p-3 sm:flex-row sm:items-center sm:justify-between">
                  <span>{libelleVersion(v)}</span>
                  <span className="flex gap-2">
                    {v.preview ? (
                      <button type="button" className={`${bouton} bg-bleu-clair text-vert-sombre`} onClick={() => ecouter(v.preview as string)}>Écouter</button>
                    ) : (
                      <span className="self-center text-sm">Pas d'extrait</span>
                    )}
                    <button type="button" className={`${bouton} bg-vert-sombre text-fond`} onClick={() => choisir(v.deezerId)} disabled={occupe}>Choisir</button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {brouillon && (
        <div className="space-y-3">
          {(['titre', 'artiste', 'annee'] as const).map((k) => (
            <div key={k}>
              <label className="font-semibold" htmlFor={`aj-${k}`}>{k === 'titre' ? 'Titre' : k === 'artiste' ? 'Artiste ou groupe' : 'Année'}</label>
              <input id={`aj-${k}`} className={champ} value={brouillon[k]} inputMode={k === 'annee' ? 'numeric' : undefined} onChange={(e) => setBrouillon({ ...brouillon, [k]: e.target.value })} />
              {erreursChamps[k] && <p className="text-bordeaux">{erreursChamps[k]}</p>}
            </div>
          ))}
          <label className="flex items-center gap-3">
            <input type="checkbox" className="h-6 w-6" checked={brouillon.aVerifier} onChange={(e) => setBrouillon({ ...brouillon, aVerifier: e.target.checked })} />
            Année à vérifier (l'année affichée est celle de l'album)
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="button" className={`${bouton} bg-vert-sombre text-fond`} onClick={ajouter} disabled={occupe}>Ajouter à la liste</button>
            <button type="button" className={`${bouton} bg-gris text-vert-sombre`} onClick={() => setBrouillon(null)}>Retour à la recherche</button>
          </div>
        </div>
      )}
    </section>
  )
}
