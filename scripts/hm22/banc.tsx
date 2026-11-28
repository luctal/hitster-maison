// Page d'essai de l'écran Compil SANS code admin : les appels à la base sont des bouchons (window.__appels), les
// recherches Deezer sont réelles. « ?vide » : compil non chargée ; « ?deja » : chargement refusé par la base.
import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import '../../src/index.css'
import { ChampCode } from '../../src/champCode'
import { Compil, type ApiCompil } from '../../src/compil'
import type { Appel, TitreCompil } from '../../src/compilLogic'
import { chargerMorceaux } from '../../src/donnees'
import type { Morceau } from '../../src/types'

declare global {
  interface Window {
    __appels: Appel[]
    __charges: string[]
    __panne: Set<number>
    __enJeu: number
    __base: Morceau[]
    __changes: number
  }
}
window.__appels = []
window.__charges = []
window.__panne = new Set()
window.__changes = 0

// 29 titres de 1966 ; le trentième est pris dans le jeu au chargement.
const TITRES_1966: [string, string][] = [
  ['Beatles (The)', 'Yellow Submarine'], ['Beach Boys (The)', 'Good Vibrations'], ['Rolling Stones (The)', 'Paint It Black'],
  ['Sinatra, Nancy', "These Boots Are Made For Walkin'"], ['Sinatra, Frank', 'Strangers In The Night'], ['Kinks (The)', 'Sunny Afternoon'],
  ['Troggs (The)', 'Wild Thing'], ['Monkees (The)', "I'm A Believer"], ['Four Tops', "Reach Out I'll Be There"],
  ['Sledge, Percy', 'When A Man Loves A Woman'], ['Mamas & The Papas (The)', 'California Dreamin'], ['Simon & Garfunkel', 'The Sound Of Silence'],
  ['Hebb, Bobby', 'Sunny'], ['los bravos', 'black is black'], ['Spencer Davis Group (The)', 'Gimme Some Lovin'],
  ['Dylan, Bob', 'Just Like A Woman'], ['Ike & Tina Turner', 'River Deep Mountain High'], ['Polnareff, Michel', 'La poupee qui fait non'],
  ['Dutronc, Jacques', 'Et moi et moi et moi'], ['Antoine', 'Les elucubrations'], ['Aznavour, Charles', 'La Boheme'],
  ['Adamo', 'Inch Allah'], ['Gall, France', 'Les sucettes'], ['Hardy, Francoise', 'La maison ou j ai grandi'],
  ['Sheila', "L'heure de la sortie"], ['Francois, Claude', "J'attendrai"], ['Hallyday, Johnny', 'Noir c est noir'],
  ['Ferrer, Nino', 'Mirza'], ['Delpech, Michel', 'Inventaire 66'],
]

const titre = (id: number, annee: number | null, artiste: string, nom: string): TitreCompil => ({
  id, dossier: annee === null ? 'reprises' : '1960-69', fichier: null, annee, artiste, titre: nom, album: null, statut: 'a_voir', deezer_id: null, morceau_id: null,
})

function creerApi(base: Morceau[]): ApiCompil {
  const jeu = base.find((m) => m.annee === 1966 && m.deezer_id !== null) ?? base.find((m) => m.deezer_id !== null)!
  window.__enJeu = jeu.id
  window.__base = base
  // les statuts survivent au rechargement de la page, comme dans la vraie base
  const CLE = 'banc_compil_statuts'
  const retenus: TitreCompil[] | null = JSON.parse(sessionStorage.getItem(CLE) ?? 'null')
  let titres: TitreCompil[] = retenus ?? [
    ...TITRES_1966.map(([a, t], i) => titre(i + 1, 1966, a, t)),
    titre(30, 1966, jeu.artiste, jeu.titre),
    titre(101, null, 'Williams, Hank', 'Jambalaya'),
    titre(102, null, 'Edith Piaff', 'Milord'),
    titre(103, null, 'Zzqx Inconnu', 'Qwzzkj introuvable xqzv'),
  ]
  let vide = location.search.includes('vide') || location.search.includes('deja')
  const attendre = () => new Promise((ok) => setTimeout(ok, 15))
  return {
    annees: async () => {
      await attendre()
      if (vide) return []
      return [...new Set(titres.map((t) => t.annee))].map((annee) => {
        const l = titres.filter((t) => t.annee === annee)
        return { annee, total: l.length, a_voir: l.filter((t) => t.statut === 'a_voir').length, gardes: l.filter((t) => t.statut === 'garde').length }
      })
    },
    titres: async (annee) => {
      await attendre()
      return titres.filter((t) => t.annee === annee).map((t) => ({ ...t }))
    },
    charger: async (lignes) => {
      await attendre()
      if (location.search.includes('deja')) {
        vide = false
        throw new Error('compil déjà chargée')
      }
      window.__charges.push(lignes)
      vide = false
      return lignes.split('\n').length
    },
    valider: async (a) => {
      await attendre()
      if (window.__panne.has(a.id)) throw new Error('TypeError: Failed to fetch')
      window.__appels.push(a)
      const morceau = a.statut === 'garde' ? (a.morceauId ?? 9000 + a.id) : null
      titres = titres.map((t) => (t.id === a.id ? { ...t, statut: a.statut, morceau_id: morceau } : t))
      sessionStorage.setItem(CLE, JSON.stringify(titres))
      return morceau
    },
  }
}

function Banc() {
  const [pret, setPret] = useState<{ base: Morceau[]; api: ApiCompil } | null>(null)
  const [saisie, setSaisie] = useState('')
  const [champ, setChamp] = useState(true)
  useEffect(() => {
    chargerMorceaux().then((base) => setPret({ base, api: creerApi(base) }))
  }, [])
  if (!pret) return <p>Chargement…</p>
  return (
    <main className="mx-auto max-w-5xl space-y-4 p-4">
      <div data-testid="banc-code">
        {champ && <ChampCode valeur={saisie} surSaisie={setSaisie} surEntrer={() => undefined} />}
        <button type="button" data-testid="banc-rouvrir" onClick={() => setChamp(!champ)}>Fermer ou rouvrir le champ</button>
      </div>
      <Compil api={pret.api} morceaux={pret.base} surChange={() => window.__changes++} surRetour={() => undefined} />
    </main>
  )
}
createRoot(document.getElementById('racine')!).render(<Banc />)
