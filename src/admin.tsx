import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { ajouterMorceau, codeRetenu, compilAnnees, compilCharger, compilTitres, compilValider, modifierMorceau, oublierCode, retenirCode, supprimerMorceau, verifierCode } from './adminApi'
import { basculerTri, filtrerMorceaux, TRI_DEFAUT, trierMorceaux, validerSaisie, type Colonne, type Tri } from './adminLogic'
import { Ajout } from './ajout'
import { ChampCode } from './champCode'
import type { ApiCompil } from './compil'
import { MSG_CODE_INCORRECT, traduireErreur } from './erreursLogic'
import { estOuverte, FENETRE_AJOUT, FENETRE_FERMEE, ouvrirModification, ouvrirSuppression, type EtatFenetre } from './fenetreLogic'
import { FenetresListe } from './fenetresListe'
import { ListeMorceaux } from './liste'
import { arreterTout } from './sonUnique'
import { Tri as EcranTri } from './tri'
import type { Morceau } from './types'

interface Props {
  morceaux: Morceau[]
  surChange: () => void // recharge la liste
  surQuitter: () => void
}

// Écran chargé à la demande : le jeu n'a pas à le télécharger.
const Compil = lazy(() =>
  import('./compil').then(
    (m) => ({ default: m.Compil }),
    () => ({ default: () => <p className="rounded-lg bg-bordeaux/10 p-3 text-bordeaux" role="alert">Connexion impossible, recharge la page.</p> }),
  ),
)

const champ = 'w-full rounded-lg border border-sage bg-fond px-3 py-3 text-base'
const bouton = 'rounded-xl px-5 py-3 font-titre font-semibold disabled:opacity-50'

export function Admin({ morceaux, surChange, surQuitter }: Props) {
  const [code, setCode] = useState<string | null>(null) // code vérifié par la base
  const [verification, setVerification] = useState(() => codeRetenu() !== null)
  const [saisie, setSaisie] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [occupe, setOccupe] = useState(false)

  // Code retenu sur l'appareil : revérifié par la base à l'ouverture.
  useEffect(() => {
    const c = codeRetenu()
    if (c === null) return
    verifierCode(c).then(
      (ok) => {
        if (ok) setCode(c)
        else {
          oublierCode()
          setMessage(MSG_CODE_INCORRECT)
        }
        setVerification(false)
      },
      (e) => {
        setMessage(traduireErreur(e))
        setVerification(false)
      },
    )
  }, [])

  async function entrer() {
    setOccupe(true)
    setMessage(null)
    try {
      if (await verifierCode(saisie)) {
        retenirCode(saisie)
        setCode(saisie)
        setSaisie('')
      } else setMessage(MSG_CODE_INCORRECT)
    } catch (e) {
      setMessage(traduireErreur(e))
    } finally {
      setOccupe(false)
    }
  }

  function quitter() {
    oublierCode()
    setCode(null)
    surQuitter()
  }

  if (verification) return <p>Vérification du code…</p>

  if (code === null) {
    return (
      <section className="space-y-3">
        <h2 className="font-titre text-xl font-extrabold">Mode admin</h2>
        {message && <p className="rounded-lg bg-bordeaux/10 p-3 text-bordeaux" role="alert">{message}</p>}
        <ChampCode valeur={saisie} surSaisie={setSaisie} surEntrer={entrer} />
        <button type="button" className={`${bouton} w-full bg-vert-sombre text-fond sm:w-auto`} onClick={entrer} disabled={occupe || saisie === ''}>Entrer</button>
      </section>
    )
  }

  return <Gestion code={code} morceaux={morceaux} surChange={surChange} surQuitter={quitter} />
}

function Gestion({ code, morceaux, surChange, surQuitter }: { code: string } & Props) {
  const [tri, setTri] = useState<Tri>(TRI_DEFAUT)
  const [filtre, setFiltre] = useState('')
  const [fenetre, setFenetre] = useState<EtatFenetre>(FENETRE_FERMEE)
  const [erreursChamps, setErreursChamps] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<string | null>(null)
  const [occupe, setOccupe] = useState(false)
  const [compil, setCompil] = useState(false)
  const apiCompil = useMemo<ApiCompil>(
    () => ({
      annees: () => compilAnnees(code),
      titres: (annee) => compilTitres(code, annee),
      charger: (lignes) => compilCharger(code, lignes),
      valider: (appel) => compilValider(code, appel),
    }),
    [code],
  )

  const lignes = useMemo(() => trierMorceaux(filtrerMorceaux(morceaux, filtre), tri), [morceaux, filtre, tri])

  async function proteger(f: () => Promise<void>) {
    setOccupe(true)
    setMessage(null)
    try {
      await f()
    } catch (e) {
      const t = traduireErreur(e)
      setMessage(t)
    } finally {
      setOccupe(false)
    }
  }

  function ouvrir(e: EtatFenetre) {
    setMessage(null)
    setErreursChamps({})
    setFenetre(e)
  }
  function fermerFenetre() {
    setMessage(null)
    setErreursChamps({})
    setFenetre(FENETRE_FERMEE)
  }

  const enregistrer = () =>
    proteger(async () => {
      if (fenetre.genre !== 'modifier') return
      const v = validerSaisie(fenetre)
      if (!v.ok) return setErreursChamps(v.erreurs as Record<string, string>)
      setErreursChamps({})
      await modifierMorceau(code, fenetre.id, v.valeur.titre, v.valeur.artiste, v.valeur.annee)
      setFenetre(FENETRE_FERMEE)
      surChange()
    })

  const supprimer = () =>
    proteger(async () => {
      if (fenetre.genre !== 'supprimer') return
      await supprimerMorceau(code, fenetre.morceau.id)
      setFenetre(FENETRE_FERMEE)
      surChange()
    })

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-titre text-xl font-extrabold">Mode admin ({morceaux.length} morceaux)</h2>
        <button type="button" className={`${bouton} bg-gris text-vert-sombre`} onClick={surQuitter}>Quitter le mode admin</button>
      </div>
      {compil && (
        <Suspense fallback={<p>Chargement…</p>}>
          <Compil api={apiCompil} morceaux={morceaux} surChange={surChange} surRetour={() => setCompil(false)} />
        </Suspense>
      )}
      {/* caché plutôt que retiré : le tri en cours et le filtre restent en place pendant la compil */}
      <div className="space-y-4" hidden={compil}>
        {message && !estOuverte(fenetre) && <p className="rounded-lg bg-bordeaux/10 p-3 text-bordeaux" role="alert">{message}</p>}
        <div className="flex flex-col gap-3 sm:flex-row">
          <input className={champ} placeholder="Filtrer par titre ou artiste" aria-label="Filtrer" value={filtre} onChange={(e) => setFiltre(e.target.value)} />
          <button type="button" className={`${bouton} bg-vert-sombre text-fond`} onClick={() => ouvrir(FENETRE_AJOUT)}>Ajouter un morceau</button>
        </div>
        <FenetresListe etat={fenetre} surEtat={setFenetre} surFermer={fermerFenetre} surEnregistrer={enregistrer} surConfirmer={supprimer} erreursChamps={erreursChamps} message={message} occupe={occupe} rendreAjout={() => <Ajout code={code} morceaux={morceaux} surFermer={fermerFenetre} surAjoute={() => { fermerFenetre(); surChange() }} />} />
        <button type="button" data-testid="ouvrir-compil" className={`${bouton} w-full bg-vert-sombre text-fond sm:w-auto`} onClick={() => { arreterTout(); setCompil(true) }}>Compil Luc</button>
        <EcranTri morceaux={morceaux} surChange={surChange} ajouter={(titre, artiste, annee, deezerId, aVerifier, categorie) => ajouterMorceau(code, titre, artiste, annee, deezerId, aVerifier, categorie)} />
        <ListeMorceaux
          lignes={lignes}
          tri={tri}
          surTri={(c: Colonne) => setTri(basculerTri(tri, c))}
          messageVide={filtre.trim() === '' ? 'Aucun morceau actif : la liste est vide.' : 'Aucun morceau ne correspond au filtre.'}
          surModifier={(m) => ouvrir(ouvrirModification(m))}
          surSupprimer={(m) => ouvrir(ouvrirSuppression(m))}
        />
      </div>
    </section>
  )
}
