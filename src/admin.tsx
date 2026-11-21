import { useEffect, useMemo, useState } from 'react'
import { codeRetenu, modifierMorceau, oublierCode, retenirCode, supprimerMorceau, verifierCode } from './adminApi'
import { basculerTri, filtrerMorceaux, TRI_DEFAUT, trierMorceaux, validerSaisie, type Colonne, type Tri } from './adminLogic'
import { Ajout } from './ajout'
import { MSG_CODE_INCORRECT, traduireErreur } from './erreursLogic'
import { Tableau, type ColonneTableau } from './tableau'
import type { Morceau } from './types'

interface Props {
  morceaux: Morceau[]
  surChange: () => void // recharge la liste
  surQuitter: () => void
}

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
        <label className="font-semibold" htmlFor="code">Code admin</label>
        <input id="code" type="password" autoComplete="off" className={champ} value={saisie} onChange={(e) => setSaisie(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && entrer()} />
        <button type="button" className={`${bouton} w-full bg-vert-sombre text-fond sm:w-auto`} onClick={entrer} disabled={occupe || saisie === ''}>Entrer</button>
      </section>
    )
  }

  return <Gestion code={code} morceaux={morceaux} surChange={surChange} surQuitter={quitter} />
}

function Gestion({ code, morceaux, surChange, surQuitter }: { code: string } & Props) {
  const [tri, setTri] = useState<Tri>(TRI_DEFAUT)
  const [filtre, setFiltre] = useState('')
  const [edition, setEdition] = useState<{ id: number; titre: string; artiste: string; annee: string } | null>(null)
  const [erreursChamps, setErreursChamps] = useState<Record<string, string>>({})
  const [aSupprimer, setASupprimer] = useState<Morceau | null>(null)
  const [ajoutOuvert, setAjoutOuvert] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [occupe, setOccupe] = useState(false)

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

  const enregistrer = () =>
    proteger(async () => {
      if (!edition) return
      const v = validerSaisie(edition)
      if (!v.ok) return setErreursChamps(v.erreurs as Record<string, string>)
      setErreursChamps({})
      await modifierMorceau(code, edition.id, v.valeur.titre, v.valeur.artiste, v.valeur.annee)
      setEdition(null)
      surChange()
    })

  const supprimer = () =>
    proteger(async () => {
      if (!aSupprimer) return
      await supprimerMorceau(code, aSupprimer.id)
      setASupprimer(null)
      surChange()
    })

  const colonnes: ColonneTableau<Morceau>[] = [
    { titre: 'Titre', cle: 'titre', rendu: (m) => m.titre },
    { titre: 'Artiste', cle: 'artiste', rendu: (m) => m.artiste },
    { titre: 'Année', cle: 'annee', rendu: (m) => m.annee },
    { titre: 'Catégorie', cle: 'categorie', rendu: (m) => m.categorie ?? '—' },
    {
      titre: 'Statut',
      cle: 'statut',
      rendu: (m) =>
        m.a_verifier ? (
          <span className="rounded-full bg-ambre px-3 py-1 text-sm font-semibold text-fond">à vérifier</span>
        ) : (
          <span className="rounded-full bg-preuve-robuste px-3 py-1 text-sm font-semibold text-fond">vérifié</span>
        ),
    },
    {
      titre: 'Actions',
      rendu: (m) => (
        <span className="flex gap-2">
          <button type="button" className="underline" onClick={() => { setEdition({ id: m.id, titre: m.titre, artiste: m.artiste, annee: String(m.annee) }); setErreursChamps({}) }}>Modifier</button>
          <button type="button" className="text-bordeaux underline" onClick={() => setASupprimer(m)}>Supprimer</button>
        </span>
      ),
    },
  ]

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-titre text-xl font-extrabold">Mode admin ({morceaux.length} morceaux)</h2>
        <button type="button" className={`${bouton} bg-gris text-vert-sombre`} onClick={surQuitter}>Quitter le mode admin</button>
      </div>
      {message && <p className="rounded-lg bg-bordeaux/10 p-3 text-bordeaux" role="alert">{message}</p>}
      <div className="flex flex-col gap-3 sm:flex-row">
        <input className={champ} placeholder="Filtrer par titre ou artiste" aria-label="Filtrer" value={filtre} onChange={(e) => setFiltre(e.target.value)} />
        <button type="button" className={`${bouton} bg-vert-sombre text-fond`} onClick={() => setAjoutOuvert(true)}>Ajouter un morceau</button>
      </div>
      {ajoutOuvert && <Ajout code={code} morceaux={morceaux} surFermer={() => setAjoutOuvert(false)} surAjoute={() => { setAjoutOuvert(false); surChange() }} />}
      {edition && (
        <div className="space-y-3 rounded-xl border border-sage p-4">
          <h3 className="font-titre text-lg font-extrabold">Modifier le morceau</h3>
          {(['titre', 'artiste', 'annee'] as const).map((k) => (
            <div key={k}>
              <label className="font-semibold" htmlFor={`ed-${k}`}>{k === 'titre' ? 'Titre' : k === 'artiste' ? 'Artiste ou groupe' : 'Année'}</label>
              <input id={`ed-${k}`} className={champ} value={edition[k]} inputMode={k === 'annee' ? 'numeric' : undefined} onChange={(e) => setEdition({ ...edition, [k]: e.target.value })} />
              {erreursChamps[k] && <p className="text-bordeaux">{erreursChamps[k]}</p>}
            </div>
          ))}
          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="button" className={`${bouton} bg-vert-sombre text-fond`} onClick={enregistrer} disabled={occupe}>Enregistrer</button>
            <button type="button" className={`${bouton} bg-gris text-vert-sombre`} onClick={() => setEdition(null)}>Annuler</button>
          </div>
        </div>
      )}
      {aSupprimer && (
        <div className="space-y-3 rounded-xl border border-bordeaux p-4" role="alertdialog" aria-label="Confirmer la suppression">
          <p>Supprimer « {aSupprimer.titre} » de {aSupprimer.artiste} ? Il sera masqué de la liste et récupérable par le chat.</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="button" className={`${bouton} bg-bordeaux text-fond`} onClick={supprimer} disabled={occupe}>Confirmer la suppression</button>
            <button type="button" className={`${bouton} bg-gris text-vert-sombre`} onClick={() => setASupprimer(null)}>Annuler</button>
          </div>
        </div>
      )}
      <Tableau
        colonnes={colonnes}
        lignes={lignes}
        cleLigne={(m) => m.id}
        tri={tri}
        surTri={(c: Colonne) => setTri(basculerTri(tri, c))}
        messageVide={filtre.trim() === '' ? 'Aucun morceau actif : la liste est vide.' : 'Aucun morceau ne correspond au filtre.'}
      />
    </section>
  )
}
