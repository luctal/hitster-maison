// Écran « Tri » d'une playlist Deezer (rendu seul ; la logique est dans triLogic.ts). Ne connaît jamais le code admin :
// l'ajout lui est fourni par l'écran admin.
import { useEffect, useMemo, useRef, useState } from 'react'
import { anneesAlbums, lirePlaylist } from './deezer'
import { libelleBouton, estEnCours } from './ecouteLogic'
import { traduireErreur } from './erreursLogic'
import { Fenetre } from './fenetre'
import { arreterTout } from './sonUnique'
import type { Morceau } from './types'
import { useEcoute } from './useEcoute'
import {
  basculer, bilanAjouts, classer, compte, estCoche, idPlaylist, libelleAjout, lireTriSauve, MSG_LIEN_INCONNU, phraseAjoutes, phraseBilan,
  phraseProgression, SELECTION_VIDE, selectionnable, serialiserTri, titrePropre, toutDecocher, trierNouveaux, type PisteTri, type ResultatAjout, type Selection,
} from './triLogic'

export type AjouterUn = (titre: string, artiste: string, annee: number, deezerId: number, aVerifier: boolean, categorie: string) => Promise<unknown>

interface Props {
  morceaux: Morceau[]
  ajouter: AjouterUn
  surChange: () => void
}

export const CLE_TRI = 'hm_tri_en_cours'
const champ = 'w-full rounded-lg border border-sage bg-fond px-3 py-3 text-base'
const bouton = 'rounded-xl px-5 py-3 font-titre font-semibold disabled:opacity-50'

function lireStockage(): string | null {
  try {
    return localStorage.getItem(CLE_TRI)
  } catch {
    return null
  }
}
function ecrireStockage(v: string | null) {
  try {
    if (v === null) localStorage.removeItem(CLE_TRI)
    else localStorage.setItem(CLE_TRI, v)
  } catch {
    /* stockage indisponible */
  }
}

export function Tri({ morceaux, ajouter, surChange }: Props) {
  const [lien, setLien] = useState('')
  const [categorie, setCategorie] = useState('')
  const [nom, setNom] = useState<string | null>(null)
  const [pistes, setPistes] = useState<PisteTri[] | null>(null)
  const [selection, setSelection] = useState<Selection>(SELECTION_VIDE)
  const [message, setMessage] = useState<string | null>(null)
  const [bilan, setBilan] = useState<string | null>(null)
  const [echecs, setEchecs] = useState<Record<number, string>>({})
  const [enEchec, setEnEchec] = useState<number[] | null>(null) // après un échec partiel : seuls ces titres restent
  const [occupe, setOccupe] = useState(false)
  const [progression, setProgression] = useState<string | null>(null)
  const [fenetre, setFenetre] = useState<'ajouter' | 'abandonner' | null>(null)
  const { etat, message: messageEcoute, basculer: ecouter } = useEcoute()
  const restaure = useRef(false)

  const classement = useMemo(() => (pistes ? classer(pistes, morceaux) : null), [pistes, morceaux])
  const nouveaux = useMemo(() => {
    if (!classement) return []
    const l = trierNouveaux(classement.nouveaux)
    return enEchec ? l.filter((p) => enEchec.includes(p.id)) : l
  }, [classement, enEchec])

  // Le tri en cours (lien, cases cochées, catégorie) survit à un rechargement ; effacé par vider().
  useEffect(() => {
    if (pistes !== null) ecrireStockage(serialiserTri(lien, selection, categorie))
  }, [pistes, lien, selection, categorie])

  function vider() {
    arreterTout()
    ecrireStockage(null)
    setLien('')
    setCategorie('')
    setNom(null)
    setPistes(null)
    setSelection(SELECTION_VIDE)
    setEchecs({})
    setEnEchec(null)
    setProgression(null)
    setFenetre(null)
  }

  async function lire(texte: string, sauve: { selection: number[]; categorie: string } | null) {
    setMessage(null)
    setBilan(null)
    const id = idPlaylist(texte)
    if (id === null) return setMessage(MSG_LIEN_INCONNU)
    arreterTout()
    setOccupe(true)
    try {
      const { nom: n, pistes: lues } = await lirePlaylist(id)
      const c = classer(lues, morceaux)
      const annees = await anneesAlbums(c.nouveaux.flatMap((p) => (p.albumId === null ? [] : [p.albumId])))
      const avecAnnees = lues.map((p) => ({ ...p, annee: p.albumId === null ? null : (annees.get(p.albumId) ?? null) }))
      const ok = new Set(classer(avecAnnees, morceaux).nouveaux.filter(selectionnable).map((p) => p.id))
      setNom(n)
      setPistes(avecAnnees)
      setEchecs({})
      setEnEchec(null)
      setSelection(sauve ? sauve.selection.filter((x) => ok.has(x)) : SELECTION_VIDE)
      setCategorie(sauve ? sauve.categorie : n)
    } catch (e) {
      setMessage(traduireErreur(e))
    } finally {
      setOccupe(false)
    }
  }

  // Reprise après rechargement de la page.
  useEffect(() => {
    if (restaure.current) return
    restaure.current = true
    const s = lireTriSauve(lireStockage())
    if (!s) return
    setLien(s.lien)
    void lire(s.lien, { selection: s.selection, categorie: s.categorie })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function lancerAjout() {
    setFenetre(null)
    setMessage(null)
    setBilan(null)
    arreterTout()
    const cibles = nouveaux.filter((p) => selection.includes(p.id) && p.annee !== null)
    const resultats: ResultatAjout[] = []
    setOccupe(true)
    for (const p of cibles) {
      setProgression(phraseProgression(resultats.length, cibles.length))
      try {
        await ajouter(titrePropre(p.titre), p.artiste, p.annee as number, p.id, true, categorie.trim())
        resultats.push({ id: p.id, ok: true })
      } catch (e) {
        resultats.push({ id: p.id, ok: false, message: traduireErreur(e) })
      }
    }
    setOccupe(false)
    setProgression(null)
    const b = bilanAjouts(resultats)
    if (b.ajoutes > 0) surChange()
    if (b.echecs.length === 0) {
      vider()
      setBilan(phraseAjoutes(b.ajoutes))
      return
    }
    const ids = b.echecs.map((x) => x.id)
    setEchecs(Object.fromEntries(b.echecs.map((x) => [x.id, x.message])))
    setEnEchec(ids)
    setSelection(ids)
    setBilan(`${phraseAjoutes(b.ajoutes)}, ${b.echecs.length} en échec.`)
  }

  const reessai = enEchec !== null
  const aEcouter = (p: PisteTri): Morceau => ({ id: p.id, titre: p.titre, artiste: p.artiste, annee: p.annee ?? 0, categorie: null, deezer_id: p.id, a_verifier: false })

  return (
    <section className="space-y-4 rounded-xl border border-sage p-4" aria-label="Tri d'une playlist Deezer" data-testid="tri">
      <h3 className="font-titre text-lg font-extrabold">Trier une playlist Deezer</h3>
      {message && <p className="rounded-lg bg-bordeaux/10 p-3 text-bordeaux" role="alert">{message}</p>}
      {bilan && <p className="rounded-lg bg-ambre/15 p-3 text-ambre" role="status" data-testid="tri-bilan">{bilan}</p>}
      {pistes === null && (
        <div className="space-y-2">
          <label className="font-semibold" htmlFor="tri-lien">Lien de la playlist</label>
          <input id="tri-lien" className={champ} value={lien} onChange={(e) => setLien(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !occupe && void lire(lien, null)} placeholder="https://www.deezer.com/fr/playlist/14060876001" />
          <button type="button" className={`${bouton} w-full bg-vert-sombre text-fond sm:w-auto`} disabled={occupe || lien.trim() === ''} onClick={() => void lire(lien, null)}>
            Lire la playlist
          </button>
          {occupe && <p role="status">Lecture de la playlist…</p>}
        </div>
      )}
      {pistes !== null && classement && (
        <div className="space-y-3">
          <h4 className="font-titre text-base font-extrabold" data-testid="tri-nom">{nom}</h4>
          <p data-testid="tri-phrase">{phraseBilan(pistes.length, classement)}</p>
          <p className="text-sm">Un morceau supprimé du jeu auparavant apparaît ici comme nouveau : l'ajouter le réactive.</p>
          <div>
            <label className="font-semibold" htmlFor="tri-cat">Catégorie</label>
            <input id="tri-cat" className={champ} value={categorie} onChange={(e) => setCategorie(e.target.value)} />
          </div>
          {messageEcoute && <p className="rounded-lg bg-ambre/15 p-3 text-ambre" role="status">{messageEcoute}</p>}
          {Object.keys(echecs).length > 0 && (
            <ul className="space-y-1 rounded-lg bg-bordeaux/10 p-3 text-bordeaux" aria-label="Échecs" data-testid="tri-echecs">
              {nouveaux.filter((p) => echecs[p.id] !== undefined).map((p) => (
                <li key={p.id}>« {titrePropre(p.titre)} » : {echecs[p.id] === '' ? 'ajout impossible' : echecs[p.id]}</li>
              ))}
            </ul>
          )}
          {nouveaux.length === 0 ? (
            <p>Aucun titre à trier dans cette playlist.</p>
          ) : (
            <ul className="space-y-2" aria-label="Titres à trier">
              {nouveaux.map((p) => (
                <li key={p.id} data-testid="tri-ligne" className={`flex flex-col gap-3 rounded-lg p-3 sm:flex-row sm:items-center sm:justify-between ${estEnCours(etat, p.id) ? 'bg-bleu-clair/50' : 'bg-mist'}`}>
                  <label className="flex flex-1 items-center gap-3">
                    <input type="checkbox" data-testid="tri-coche" className="h-7 w-7 shrink-0" checked={estCoche(selection, p.id)} disabled={occupe || !selectionnable(p)} onChange={() => setSelection(basculer(selection, p.id))} />
                    <span>
                      <span className="block font-semibold">{titrePropre(p.titre)}</span>
                      <span className="block text-sm">{p.artiste} · {p.annee ?? 'année introuvable'}</span>
                    </span>
                  </label>
                  <button type="button" data-testid="tri-ecouter" className={`${bouton} bg-bleu-clair text-vert-sombre`} disabled={occupe} onClick={() => void ecouter(aEcouter(p))}>
                    {libelleBouton(etat, p.id)}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {progression && <p role="status" data-testid="tri-progression">{progression}</p>}
          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="button" data-testid="tri-ajouter" className={`${bouton} bg-vert-sombre text-fond`} disabled={occupe || compte(selection) === 0} onClick={() => setFenetre('ajouter')}>
              {libelleAjout(compte(selection), reessai)}
            </button>
            <button type="button" className={`${bouton} bg-sage text-vert-sombre`} disabled={occupe || compte(selection) === 0} onClick={() => setSelection(toutDecocher(selection))}>Tout décocher</button>
            <button type="button" data-testid="tri-abandonner" className={`${bouton} bg-gris text-vert-sombre`} disabled={occupe} onClick={() => setFenetre('abandonner')}>Abandonner ce tri</button>
          </div>
        </div>
      )}
      {fenetre === 'ajouter' && (
        <Fenetre titre={`Ajouter ${compte(selection)} morceau${compte(selection) > 1 ? 'x' : ''} ?`} surFermer={() => setFenetre(null)}>
          <p>Catégorie : « {categorie.trim() === '' ? 'aucune' : categorie.trim()} ». Les années seront marquées « à vérifier ».</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="button" data-focus-initial="" data-testid="tri-confirmer" className={`${bouton} bg-vert-sombre text-fond`} onClick={() => void lancerAjout()}>Confirmer l'ajout</button>
            <button type="button" className={`${bouton} bg-gris text-vert-sombre`} onClick={() => setFenetre(null)}>Annuler</button>
          </div>
        </Fenetre>
      )}
      {fenetre === 'abandonner' && (
        <Fenetre titre="Abandonner ce tri ?" surFermer={() => setFenetre(null)}>
          <p>Les cases cochées sont perdues. Rien n'est ajouté.</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="button" data-focus-initial="" data-testid="tri-confirmer-abandon" className={`${bouton} bg-bordeaux text-fond`} onClick={vider}>Abandonner</button>
            <button type="button" className={`${bouton} bg-gris text-vert-sombre`} onClick={() => setFenetre(null)}>Continuer le tri</button>
          </div>
        </Fenetre>
      )}
    </section>
  )
}
