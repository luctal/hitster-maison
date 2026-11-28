// Écran « Compil Luc » (rendu seul ; la logique est dans compilLogic.ts). Ne connaît jamais le code admin :
// les appels à la base lui sont fournis par l'écran admin.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  anneeDeCle, appelEcarter, appliquerStatut, aVoir, avecEtat, chercherVersions, choisirVersion, classerCandidats, cleAnnee, CLE_COMPIL, estFaite,
  etatDe, indexerJeu, libelleAnnee, lignesNonVides, lireCompilSauve, meilleurCandidat, messageCompil, morceauDansLeJeu, NB_AUTRES_VERSIONS,
  oublierTitre, parDecennie, peutGarder, phraseAvantChargement, phraseChargee, phraseGardes, phraseVus, planGarder, saisirAnnee,
  serialiserCompil, traites, type AnneeCompil, type Appel, type Candidat, type CompilSauve, type TitreCompil,
} from './compilLogic'
import { rechercherCompil } from './deezerCompil'
import { estEnCours, libelleBouton } from './ecouteLogic'
import { Fenetre } from './fenetre'
import { arreterTout } from './sonUnique'
import type { Morceau } from './types'
import { useEcoute } from './useEcoute'

export interface ApiCompil {
  annees: () => Promise<AnneeCompil[]>
  titres: (annee: number | null) => Promise<TitreCompil[]>
  charger: (lignes: string) => Promise<number>
  valider: (appel: Appel) => Promise<number | null>
}

interface Props {
  api: ApiCompil
  morceaux: Morceau[]
  surChange: () => void
  surRetour: () => void
}

interface Recherche {
  etat: 'encours' | 'ok' | 'echec'
  versions: Candidat[]
  complet: boolean
  message?: string
}

const champ = 'rounded-lg border border-sage bg-fond px-3 py-3 text-base'
const bouton = 'rounded-xl px-5 py-3 font-titre font-semibold disabled:opacity-50'
const alerte = 'rounded-lg bg-bordeaux/10 p-3 text-bordeaux'

function lireStockage(): string | null {
  try {
    return localStorage.getItem(CLE_COMPIL)
  } catch {
    return null
  }
}
function ecrireStockage(v: string | null) {
  try {
    if (v === null) localStorage.removeItem(CLE_COMPIL)
    else localStorage.setItem(CLE_COMPIL, v)
  } catch {
    /* stockage indisponible */
  }
}

const libelleDeezer = (v: Candidat) => `${v.titre} · ${v.artiste} · ${v.album}`
// Identifiant d'écoute : le titre pour la version de sa ligne, l'opposé du numéro Deezer dans « Autre version ».
const aEcouter = (id: number, v: Candidat): Morceau => ({ id, titre: v.titre, artiste: v.artiste, annee: 0, categorie: null, deezer_id: v.deezerId, a_verifier: false })

// Appelle `faire` quand l'élément reste visible un instant : Deezer n'est interrogé que pour les titres regardés.
function useVisible(actif: boolean, faire: () => void) {
  const ref = useRef<HTMLLIElement | null>(null)
  const dernier = useRef(faire)
  dernier.current = faire
  useEffect(() => {
    const el = ref.current
    if (!actif || !el) return
    let minuteur: ReturnType<typeof setTimeout> | undefined
    const guetteur = new IntersectionObserver((vues) => {
      clearTimeout(minuteur)
      if (vues[vues.length - 1].isIntersecting) minuteur = setTimeout(() => dernier.current(), 250)
    }, { rootMargin: '100px' })
    guetteur.observe(el)
    return () => {
      clearTimeout(minuteur)
      guetteur.disconnect()
    }
  }, [actif])
  return ref
}

interface PropsLigne {
  titre: TitreCompil
  version: Candidat | null
  recherche: Recherche | undefined
  dansLeJeu: boolean
  gardable: boolean
  saisie: string
  erreur: string | undefined
  messageEcoute: string | null
  enEcoute: boolean
  libelleEcoute: string
  envoi: boolean
  surGarder: () => void
  surEcarter: () => void
  surSaisie: (t: string) => void
  surChercher: () => void
  surEcouter: () => void
  surAutre: () => void
}

function Ligne(p: PropsLigne) {
  const { titre: t, version, recherche } = p
  const ref = useVisible(version === null && recherche === undefined, p.surChercher)
  const rienTrouve = recherche?.etat === 'ok' && recherche.versions.length === 0
  return (
    <li ref={ref} data-testid="compil-ligne" data-id={t.id} className={`space-y-2 rounded-lg p-3 ${p.enEcoute ? 'bg-bleu-clair/50' : 'bg-mist'}`}>
      <div className="min-w-0 break-words">
        <span className="block font-semibold" data-testid="compil-titre">{t.artiste} · {t.titre}</span>
        <span className="block text-sm">Dossier : {t.dossier}</span>
        <span className="block text-sm" data-testid="compil-version" data-deezer={version?.deezerId}>
          {version ? `Deezer : ${libelleDeezer(version)}` : rienTrouve ? 'Aucune version trouvée' : recherche?.etat === 'ok' ? 'Aucune version proposée : voir « Autre version »' : recherche?.etat === 'echec' ? recherche.message : 'Recherche sur Deezer…'}
        </span>
        {p.dansLeJeu && <span className="mt-1 inline-block rounded-md bg-ambre/15 px-2 text-sm font-semibold text-ambre" data-testid="compil-dans-le-jeu">déjà dans le jeu</span>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {version && version.jouable && (
          <button type="button" data-testid="compil-ecouter" className={`${bouton} bg-bleu-clair text-vert-sombre`} onClick={p.surEcouter}>{p.libelleEcoute}</button>
        )}
        {version && !version.jouable && <span className="text-sm">Pas d'extrait</span>}
        {!version && recherche?.etat === 'echec' && (
          <button type="button" className={`${bouton} bg-sage text-vert-sombre`} onClick={p.surChercher}>Relancer la recherche</button>
        )}
        {!rienTrouve && (
          <button type="button" data-testid="compil-autre" className="py-3 font-semibold text-bleu underline disabled:opacity-50" disabled={p.envoi} onClick={p.surAutre}>Autre version</button>
        )}
      </div>
      {t.annee === null && (
        <label className="flex items-center gap-3 font-semibold">
          Année
          <input data-testid="compil-annee" className={`${champ} w-28`} inputMode="numeric" maxLength={4} value={p.saisie} disabled={p.envoi} onChange={(e) => p.surSaisie(e.target.value)} />
        </label>
      )}
      <div className="grid grid-cols-2 gap-3 sm:flex">
        <button type="button" data-testid="compil-garder" className={`${bouton} bg-vert-sombre text-fond`} disabled={p.envoi || !p.gardable} onClick={p.surGarder}>Garder</button>
        <button type="button" data-testid="compil-ecarter" className={`${bouton} bg-rose text-vert-sombre`} disabled={p.envoi} onClick={p.surEcarter}>Écarter</button>
      </div>
      {p.erreur && <p className={alerte} role="alert" data-testid="compil-erreur">{p.erreur}</p>}
      {p.messageEcoute && <p className="rounded-lg bg-ambre/15 p-3 text-ambre" role="status">{p.messageEcoute}</p>}
    </li>
  )
}

export function Compil({ api, morceaux, surChange, surRetour }: Props) {
  const [annees, setAnnees] = useState<AnneeCompil[] | null>(null)
  const [sauve, setSauve] = useState<CompilSauve>(() => lireCompilSauve(lireStockage()))
  const [lus, setLus] = useState<{ cle: string; titres: TitreCompil[] } | null>(null)
  const [recherches, setRecherches] = useState<Record<number, Recherche>>({})
  const [message, setMessage] = useState<string | null>(null)
  const [bilan, setBilan] = useState<string | null>(null)
  const [erreurs, setErreurs] = useState<Record<number, string>>({})
  const [occupe, setOccupe] = useState(false)
  const [envois, setEnvois] = useState<ReadonlySet<number>>(new Set())
  const [progression, setProgression] = useState<string | null>(null)
  const [fichier, setFichier] = useState<string[] | null>(null)
  const [autre, setAutre] = useState<TitreCompil | null>(null)
  const [voirTraites, setVoirTraites] = useState(false)
  const [ligneEcoutee, setLigneEcoutee] = useState<number | null>(null)
  const { etat: ecoute, message: messageEcoute, basculer: ecouter } = useEcoute()
  const enCours = useRef(new Set<number>())
  const enEnvoi = useRef(new Set<number>())
  const choixFichier = useRef<HTMLInputElement | null>(null)

  const index = useMemo(() => indexerJeu(morceaux), [morceaux])
  const ouverte = sauve.ouverte
  const titres = lus && lus.cle === ouverte ? lus.titres : null
  const etat = ouverte === null ? null : etatDe(sauve, ouverte)

  // Le travail en cours (année ouverte, versions choisies, années tapées) survit à un rechargement de la page.
  useEffect(() => ecrireStockage(serialiserCompil(sauve)), [sauve])

  const lireAnnees = useCallback(async () => {
    try {
      setAnnees(await api.annees())
    } catch (e) {
      setMessage(messageCompil(e))
    }
  }, [api])
  useEffect(() => void lireAnnees(), [lireAnnees])

  const lireTitres = useCallback(
    async (cle: string) => {
      const annee = anneeDeCle(cle)
      if (annee === undefined) return
      try {
        setLus({ cle, titres: await api.titres(annee) })
      } catch (e) {
        setMessage(messageCompil(e))
      }
    },
    [api],
  )
  useEffect(() => {
    if (ouverte !== null) void lireTitres(ouverte)
  }, [ouverte, lireTitres])

  const versionDe = (t: TitreCompil): Candidat | null => etat?.choix[t.id] ?? meilleurCandidat(t, recherches[t.id]?.versions ?? [])

  async function chercher(t: TitreCompil, complet = false) {
    if (enCours.current.has(t.id)) return
    enCours.current.add(t.id)
    const avant = recherches[t.id]?.versions ?? []
    setRecherches((r) => ({ ...r, [t.id]: { etat: 'encours', versions: avant, complet: false } }))
    try {
      const versions = await chercherVersions(t, rechercherCompil, complet)
      setRecherches((r) => ({ ...r, [t.id]: { etat: 'ok', versions, complet } }))
    } catch (e) {
      setRecherches((r) => ({ ...r, [t.id]: { etat: 'echec', versions: avant, complet: false, message: messageCompil(e) } }))
    } finally {
      enCours.current.delete(t.id)
    }
  }

  // « Autre version » : toutes les recherches sont jouées, une fois la recherche en cours terminée.
  useEffect(() => {
    if (!autre) return
    const r = recherches[autre.id]
    if (r === undefined || (r.etat === 'ok' && !r.complet)) void chercher(autre, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autre, recherches])

  function effacerMessages() {
    setMessage(null)
    setBilan(null)
    setErreurs({})
  }

  function ouvrir(cle: string | null) {
    arreterTout()
    effacerMessages()
    setVoirTraites(false)
    setLigneEcoutee(null)
    setLus(null)
    setSauve((s) => ({ ...s, ouverte: cle }))
    if (cle === null) void lireAnnees()
  }

  async function choisirFichier(f: File | undefined) {
    if (!f) return
    effacerMessages()
    try {
      const lignes = lignesNonVides(await f.text())
      if (lignes.length === 0) setMessage('Ce fichier est vide.')
      else setFichier(lignes)
    } catch {
      setMessage('Impossible de lire ce fichier.')
    }
  }

  async function charger() {
    if (!fichier) return
    const lignes = fichier.join('\n')
    setFichier(null)
    setOccupe(true)
    setProgression('Chargement en cours…')
    try {
      setBilan(phraseChargee(await api.charger(lignes)))
    } catch (e) {
      setMessage(messageCompil(e))
    }
    await lireAnnees()
    setProgression(null)
    setOccupe(false)
  }

  // Enregistre un titre tout de suite. Un second clic pendant l'envoi est ignoré.
  async function enregistrer(appel: Appel, cle: string) {
    const id = appel.id
    if (enEnvoi.current.has(id)) return
    enEnvoi.current.add(id)
    setEnvois(new Set(enEnvoi.current))
    setBilan(null)
    setMessage(null)
    setErreurs(({ [id]: _, ...reste }) => reste)
    try {
      const morceau = await api.valider(appel)
      setLus((l) => l && { ...l, titres: appliquerStatut(l.titres, id, appel.statut, morceau) })
      setSauve((s) => oublierTitre(s, cle, id))
      if (appel.statut === 'garde') surChange()
    } catch (e) {
      setErreurs((r) => ({ ...r, [id]: messageCompil(e) }))
    }
    enEnvoi.current.delete(id)
    setEnvois(new Set(enEnvoi.current))
  }

  function traiter(t: TitreCompil, appel: Appel, cle: string) {
    if (ecoute.ligne === t.id) arreterTout() // le titre quitte la liste : son extrait s'arrête
    void enregistrer(appel, cle)
  }

  function garder(t: TitreCompil, cle: string) {
    const plan = planGarder(t, versionDe(t), etat?.saisies[t.id], index)
    if (!plan.ok) return setErreurs((r) => ({ ...r, [t.id]: plan.message }))
    traiter(t, plan.appel, cle)
  }

  function modifier(f: (e: NonNullable<typeof etat>) => NonNullable<typeof etat>) {
    setSauve((s) => (s.ouverte === null ? s : avecEtat(s, s.ouverte, f(etatDe(s, s.ouverte)))))
  }

  const restants = titres ? aVoir(titres) : []
  const finis = titres ? traites(titres) : []
  const annee = ouverte === null ? null : (anneeDeCle(ouverte) ?? null)
  const versionsAutres = autre ? classerCandidats(autre, recherches[autre.id]?.versions ?? []).slice(0, NB_AUTRES_VERSIONS) : []

  return (
    <section className="space-y-4 rounded-xl border border-sage p-4" aria-label="Compil Luc" data-testid="compil">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-titre text-lg font-extrabold">Compil Luc</h3>
        <button type="button" className={`${bouton} bg-gris text-vert-sombre`} disabled={occupe || envois.size > 0} onClick={() => { arreterTout(); surRetour() }}>Retour au mode admin</button>
      </div>
      {message && <p className={alerte} role="alert" data-testid="compil-message">{message}</p>}
      {bilan && <p className="rounded-lg bg-ambre/15 p-3 text-ambre" role="status" data-testid="compil-bilan">{bilan}</p>}
      {progression && <p role="status">{progression}</p>}

      {ouverte === null && (
        <>
          {annees === null && !message && <p>Chargement de la compil…</p>}
          {annees === null && message && (
            <button type="button" className={`${bouton} bg-sage text-vert-sombre`} onClick={() => { setMessage(null); void lireAnnees() }}>Réessayer</button>
          )}
          {annees?.length === 0 && (
            <div className="space-y-3">
              <p>La compil n'est pas encore chargée.</p>
              <input ref={choixFichier} data-testid="compil-fichier" type="file" accept=".txt,text/plain" className="hidden" onChange={(e) => { void choisirFichier(e.target.files?.[0]); e.target.value = '' }} />
              <button type="button" className={`${bouton} w-full bg-vert-sombre text-fond sm:w-auto`} disabled={occupe} onClick={() => choixFichier.current?.click()}>Charger la compil</button>
            </div>
          )}
          {parDecennie(annees ?? []).map((d) => (
            <div key={d.libelle} className="space-y-2">
              <h4 className="font-titre text-base font-extrabold" data-testid="compil-decennie">{d.libelle}</h4>
              <ul className="grid gap-2 sm:grid-cols-3">
                {d.annees.map((a) => (
                  <li key={cleAnnee(a.annee)}>
                    <button type="button" data-testid="compil-ouvrir" className="w-full rounded-lg bg-mist px-4 py-3 text-left" onClick={() => ouvrir(cleAnnee(a.annee))}>
                      <span className="block font-titre font-semibold">{libelleAnnee(a.annee)}{estFaite(a) && <span className="ml-2 rounded-md bg-vert-sombre px-2 text-sm text-fond">fait</span>}</span>
                      <span className="block text-sm">{phraseVus(a)} · {phraseGardes(a.gardes)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </>
      )}

      {ouverte !== null && etat && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-titre text-base font-extrabold" data-testid="compil-annee-ouverte">{libelleAnnee(annee)}</h4>
            <button type="button" data-testid="compil-liste" className={`${bouton} bg-sage text-vert-sombre`} disabled={envois.size > 0} onClick={() => ouvrir(null)}>Liste des années</button>
          </div>
          {titres === null && !message && <p>Chargement des titres…</p>}
          {titres === null && message && (
            <button type="button" className={`${bouton} bg-sage text-vert-sombre`} onClick={() => { setMessage(null); void lireTitres(ouverte) }}>Réessayer</button>
          )}
          {titres !== null && (
            <>
              <p data-testid="compil-reste">{restants.length} à voir</p>
              {restants.length === 0 ? (
                <p>Plus aucun titre à voir.</p>
              ) : (
                <ul className="space-y-2" aria-label="Titres à voir">
                  {restants.map((t) => {
                    const version = versionDe(t)
                    return (
                      <Ligne
                        key={t.id}
                        titre={t}
                        version={version}
                        recherche={recherches[t.id]}
                        dansLeJeu={morceauDansLeJeu(t, version, index) !== null}
                        gardable={peutGarder(t, version, index)}
                        saisie={etat.saisies[t.id] ?? ''}
                        erreur={erreurs[t.id]}
                        messageEcoute={!autre && ligneEcoutee === t.id ? messageEcoute : null}
                        enEcoute={estEnCours(ecoute, t.id)}
                        libelleEcoute={libelleBouton(ecoute, t.id)}
                        envoi={envois.has(t.id)}
                        surGarder={() => garder(t, ouverte)}
                        surEcarter={() => traiter(t, appelEcarter(t.id), ouverte)}
                        surSaisie={(v) => modifier((e) => saisirAnnee(e, t.id, v))}
                        surChercher={() => void chercher(t)}
                        surEcouter={() => { if (version) { setLigneEcoutee(t.id); void ecouter(aEcouter(t.id, version)) } }}
                        surAutre={() => { arreterTout(); setLigneEcoutee(null); if (recherches[t.id]?.etat === 'echec') void chercher(t, true); setAutre(t) }}
                      />
                    )
                  })}
                </ul>
              )}
              {finis.length > 0 && (
                <div className="space-y-2">
                  <button type="button" data-testid="compil-traites" aria-expanded={voirTraites} className={`${bouton} w-full bg-gris text-vert-sombre sm:w-auto`} onClick={() => setVoirTraites(!voirTraites)}>
                    {voirTraites ? 'Masquer' : 'Afficher'} les titres déjà traités ({finis.length})
                  </button>
                  {voirTraites && (
                    <ul className="space-y-2" aria-label="Titres déjà traités">
                      {finis.map((t) => (
                        <li key={t.id} data-testid="compil-traite" className="space-y-2 rounded-lg border border-sage p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="min-w-0 break-words">
                              <span className="block font-semibold">{t.artiste} · {t.titre}</span>
                              <span className="block text-sm">Dossier : {t.dossier} · {t.statut === 'garde' ? 'gardé' : 'écarté'}</span>
                            </span>
                            <button type="button" className={`${bouton} bg-sage text-vert-sombre`} disabled={envois.has(t.id)} onClick={() => void enregistrer({ id: t.id, statut: 'a_voir' }, ouverte)}>Revoir</button>
                          </div>
                          {erreurs[t.id] && <p className={alerte} role="alert">{erreurs[t.id]}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {fichier && (
        <Fenetre titre="Charger la compil ?" surFermer={() => setFichier(null)}>
          <p data-testid="compil-compte">{phraseAvantChargement(fichier.length)}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="button" data-focus-initial="" data-testid="compil-confirmer-charge" className={`${bouton} bg-vert-sombre text-fond`} onClick={() => void charger()}>Charger</button>
            <button type="button" className={`${bouton} bg-gris text-vert-sombre`} onClick={() => setFichier(null)}>Annuler</button>
          </div>
        </Fenetre>
      )}
      {autre && (
        <Fenetre titre="Autre version" surFermer={() => { arreterTout(); setAutre(null) }}>
          <p className="break-words">{autre.artiste} · {autre.titre}</p>
          {recherches[autre.id]?.etat === 'encours' && <p role="status">Recherche sur Deezer…</p>}
          {recherches[autre.id]?.etat === 'echec' && (
            <div className="space-y-2">
              <p className={alerte} role="alert">{recherches[autre.id].message}</p>
              <button type="button" className={`${bouton} bg-sage text-vert-sombre`} onClick={() => void chercher(autre, true)}>Relancer la recherche</button>
            </div>
          )}
          {recherches[autre.id]?.etat === 'ok' && versionsAutres.length === 0 && <p>Aucune version trouvée</p>}
          {messageEcoute && <p className="rounded-lg bg-ambre/15 p-3 text-ambre" role="status">{messageEcoute}</p>}
          <ul className="space-y-2" aria-label="Versions trouvées">
            {versionsAutres.map((v) => (
              <li key={v.deezerId} data-testid="compil-candidat" className="space-y-2 rounded-lg bg-mist p-3">
                <span className="block break-words">{libelleDeezer(v)}</span>
                <span className="flex flex-wrap items-center gap-3">
                  {v.jouable ? (
                    <button type="button" data-testid="candidat-ecouter" className={`${bouton} bg-bleu-clair text-vert-sombre`} onClick={() => void ecouter(aEcouter(-v.deezerId, v))}>{libelleBouton(ecoute, -v.deezerId)}</button>
                  ) : (
                    <span className="text-sm">Pas d'extrait</span>
                  )}
                  <button type="button" data-testid="candidat-choisir" className={`${bouton} bg-vert-sombre text-fond`} onClick={() => { arreterTout(); modifier((e) => choisirVersion(e, autre.id, v)); setAutre(null) }}>Choisir</button>
                </span>
              </li>
            ))}
          </ul>
          <button type="button" className={`${bouton} w-full bg-gris text-vert-sombre sm:w-auto`} onClick={() => { arreterTout(); setAutre(null) }}>Fermer</button>
        </Fenetre>
      )}
    </section>
  )
}
