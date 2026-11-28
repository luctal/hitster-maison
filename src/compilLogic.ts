// Logique de l'écran « Compil Luc » : artiste remis à l'endroit, recherche et choix de la version Deezer,
// morceaux déjà dans le jeu, années, sélection et validation. Sans React, sans DOM, sans réseau.
import type { PisteDeezer } from './deezerLogic'
import { MSG_CODE_INCORRECT, MSG_RESEAU, traduireErreur } from './erreursLogic'
import { cleMorceau, normaliser, titrePropre } from './triLogic'

export type Statut = 'a_voir' | 'garde' | 'ecarte'

export interface TitreCompil {
  id: number
  dossier: string | null
  fichier: string | null
  annee: number | null
  artiste: string | null
  titre: string | null
  album: string | null
  statut: Statut
  deezer_id: number | null
  morceau_id: number | null
}

export interface AnneeCompil {
  annee: number | null
  total: number
  a_voir: number
  gardes: number
}

export interface Candidat {
  deezerId: number
  titre: string
  artiste: string
  album: string
  rang: number
  jouable: boolean
}

export interface Cible {
  artiste: string | null
  titre: string | null
  album?: string | null
}

const net = (s: string | null | undefined): string => (s ?? '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim()

// ---- Artiste tiré d'un nom de fichier ----
// « Beatles (The) » donne « The Beatles » ; « Williams, Hank » donne « Hank Williams ». On ne retourne autour d'une
// virgule que s'il y en a une seule, suivie de deux mots au plus (« Crosby, Stills & Nash » reste tel quel).
export function artisteALEndroit(artiste: string | null | undefined): string {
  let s = net(artiste)
  const article = /^(.*\S)\s*\(\s*(the|les|le|la|los|las)\s*\)$/i.exec(s)
  if (article) s = `${article[2]} ${article[1]}`
  const parts = s.split(',').map((x) => x.trim())
  if (parts.length !== 2) return s
  const [nom, prenom] = parts
  if (nom === '' || prenom === '' || prenom.split(/\s+/).length > 2 || /^(jr|sr)\.?$/i.test(prenom)) return s
  return `${prenom} ${nom}`
}

// ---- Recherche : stricte, puis libre, puis titre seul ----
export function requetesRecherche(artiste: string | null | undefined, titre: string | null | undefined): string[] {
  const a = artisteALEndroit(artiste).replace(/"/g, ' ').replace(/\s+/g, ' ').trim()
  const t = titrePropre(net(titre)).replace(/"/g, ' ').replace(/\s+/g, ' ').trim()
  if (t === '') return []
  const r = a === '' ? [t] : [`artist:"${a}" track:"${t}"`, `${a} ${t}`, t]
  return [...new Set(r)]
}

export function candidatDepuisDeezer(p: PisteDeezer & { rank?: number }): Candidat | null {
  if (typeof p.id !== 'number' || p.id <= 0 || p.error) return null
  return {
    deezerId: p.id,
    titre: p.title ?? '',
    artiste: p.artist?.name ?? '',
    album: p.album?.title ?? '',
    rang: typeof p.rank === 'number' ? p.rank : 0,
    jouable: p.readable !== false && typeof p.preview === 'string' && p.preview !== '',
  }
}

export function fusionnerCandidats(a: readonly Candidat[], b: readonly Candidat[]): Candidat[] {
  const vus = new Set<number>()
  return [...a, ...b].filter((c) => (vus.has(c.deezerId) ? false : (vus.add(c.deezerId), true)))
}

// ---- Comparaison tolérante ----
const ARTICLES = new Set(['the', 'les', 'le', 'la', 'l', 'and', 'et'])

function mots(s: string): string[] {
  const tous = normaliser(s).replace(/&/g, ' and ').replace(/'/g, '').split(/[^a-z0-9]+/).filter(Boolean)
  const utiles = tous.filter((m) => !ARTICLES.has(m))
  return utiles.length > 0 ? utiles : tous
}

export function distance(a: string, b: string): number {
  let prec = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const ligne = [i]
    for (let j = 1; j <= b.length; j++) ligne[j] = Math.min(prec[j] + 1, ligne[j - 1] + 1, prec[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prec = ligne
  }
  return prec[b.length]
}

// Égalité à une faute près (deux pour les noms longs).
function presqueEgal(a: string[], b: string[]): boolean {
  const x = a.join('')
  const y = b.join('')
  if (x === '' || y === '') return false
  if (x === y) return true
  const n = Math.min(x.length, y.length)
  const tolerance = n >= 10 ? 2 : n >= 5 ? 1 : 0
  return distance(x, y) <= tolerance
}

const inclus = (petit: string[], grand: string[]): boolean => petit.every((m) => grand.includes(m))
const memesMots = (a: string[], b: string[]): boolean => a.length === b.length && inclus(a, b)

export type Accord = 0 | 1 | 2 // 0 : différent ; 1 : proche ; 2 : identique

export function accordArtiste(cible: string | null | undefined, candidat: string): Accord {
  const a = mots(artisteALEndroit(cible))
  const b = mots(candidat)
  if (a.length === 0) return 1
  if (b.length === 0) return 0
  if (a.join('') === b.join('') || memesMots(a, b)) return 2
  return presqueEgal(a, b) || inclus(a, b) || inclus(b, a) ? 1 : 0
}

// Le titre avec et sans ses parenthèses ou sa suite après un tiret.
function formesTitre(t: string): string[][] {
  const propre = titrePropre(t)
  const coeur = propre.replace(/\([^()]*\)|\[[^[\]]*\]/g, ' ').split(/\s+-\s+/)[0]
  return [mots(coeur), mots(propre)].filter((f) => f.length > 0)
}

export function accordTitre(cible: string | null | undefined, candidat: string): Accord {
  const a = formesTitre(net(cible))
  const b = formesTitre(candidat)
  if (a.some((x) => b.some((y) => x.join('') === y.join('')))) return 2
  const proche = a.some((x) =>
    b.some((y) => {
      const [petit, grand] = x.length <= y.length ? [x, y] : [y, x]
      return presqueEgal(x, y) || (petit.length >= 2 && petit.length >= grand.length * 0.6 && inclus(petit, grand))
    }),
  )
  return proche ? 1 : 0
}

// ---- Versions à ne pas proposer d'office ----
const KARAOKE = /karaoke|made (popular|famous) by|made famous|in the style of|originally performed|backing track|instrumental|tribute|cover version/
const VITESSE = /sped[\s-]?up|speed[\s-]?up|slowed|nightcore/
const REMIX = /re-?mix|\b(club|dance|extended) mix\b/

// Vrai si la version est un karaoké, un hommage, une version accélérée ou un remix alors que le titre cherché n'en est pas un.
export function versionDetournee(cible: Cible, c: Candidat): boolean {
  const voulu = normaliser(`${cible.titre ?? ''} ${cible.artiste ?? ''}`)
  const partout = normaliser(`${c.titre} | ${c.artiste} | ${c.album}`)
  const titreEtArtiste = normaliser(`${c.titre} | ${c.artiste}`)
  return (
    (KARAOKE.test(partout) && !KARAOKE.test(voulu)) ||
    (VITESSE.test(partout) && !VITESSE.test(voulu)) ||
    (REMIX.test(titreEtArtiste) && !REMIX.test(voulu))
  )
}

export function proposable(cible: Cible, c: Candidat): boolean {
  return !versionDetournee(cible, c) && accordArtiste(cible.artiste, c.artiste) > 0 && accordTitre(cible.titre, c.titre) > 0
}

const COMPILATION = /best of|very best|greatest|\bhits\b|anthology|collection|essential|compilation|\bgold\b|platinum|ultimate|number ones|\bannees\b|sixties|seventies|\b(19|20)\d\d ?- ?(19|20)?\d\d\b|\b[5-9]0'?s\b/

// 0 : l'album du fichier ; 1 : un album ordinaire ; 2 : une compilation.
export function rangAlbum(albumCible: string | null | undefined, album: string): 0 | 1 | 2 {
  const voulu = mots(net(albumCible))
  if (voulu.length > 0 && voulu.join('') === mots(album).join('')) return 0
  return COMPILATION.test(normaliser(album)) ? 2 : 1
}

// Les versions proposables d'abord ; puis lisible avec extrait, accord d'artiste et de titre, album d'origine, popularité.
export function classerCandidats(cible: Cible, candidats: readonly Candidat[]): Candidat[] {
  const note = (c: Candidat): number[] => [
    proposable(cible, c) ? 0 : 1,
    versionDetournee(cible, c) ? 1 : 0,
    accordArtiste(cible.artiste, c.artiste) > 0 ? 0 : 1,
    accordTitre(cible.titre, c.titre) > 0 ? 0 : 1,
    c.jouable ? 0 : 1,
    -accordArtiste(cible.artiste, c.artiste),
    -accordTitre(cible.titre, c.titre),
    rangAlbum(cible.album, c.album),
    -c.rang,
  ]
  return candidats
    .map((c) => ({ c, n: note(c) }))
    .sort((x, y) => {
      for (let i = 0; i < x.n.length; i++) if (x.n[i] !== y.n[i]) return x.n[i] - y.n[i]
      return 0
    })
    .map((x) => x.c)
}

export function meilleurCandidat(cible: Cible, candidats: readonly Candidat[]): Candidat | null {
  const premier = classerCandidats(cible, candidats)[0]
  return premier && proposable(cible, premier) ? premier : null
}

// Joue les requêtes dans l'ordre ; sans `complet`, s'arrête dès qu'une version est proposable.
export async function chercherVersions(cible: Cible, chercher: (q: string) => Promise<Candidat[]>, complet = false): Promise<Candidat[]> {
  let tous: Candidat[] = []
  for (const q of requetesRecherche(cible.artiste, cible.titre)) {
    tous = fusionnerCandidats(tous, await chercher(q))
    if (!complet && meilleurCandidat(cible, tous)) break
  }
  return classerCandidats(cible, tous)
}

export const NB_AUTRES_VERSIONS = 5

// Cadence des appels : au moins `ecart` ms entre deux départs.
export const ECART_RECHERCHE_MS = 130
export function reserverDepart(libre: number, maintenant: number, ecart: number): { attente: number; libre: number } {
  const depart = Math.max(libre, maintenant)
  return { attente: depart - maintenant, libre: depart + ecart }
}

// ---- Morceaux déjà dans le jeu ----
export interface MorceauJeu {
  id: number
  titre: string
  artiste: string
  deezer_id: number | null
}
export interface IndexJeu {
  parDeezer: Map<number, number>
  parCle: Map<string, number>
}

export function indexerJeu(morceaux: readonly MorceauJeu[]): IndexJeu {
  const r: IndexJeu = { parDeezer: new Map(), parCle: new Map() }
  for (const m of morceaux) {
    if (m.deezer_id !== null) r.parDeezer.set(m.deezer_id, m.id)
    const cle = cleMorceau(m.titre, artisteALEndroit(m.artiste))
    if (!r.parCle.has(cle)) r.parCle.set(cle, m.id)
  }
  return r
}

// Identifiant du morceau du jeu : même deezer_id que la version, sinon même titre et artiste. null s'il est nouveau.
export function morceauDansLeJeu(t: Cible, version: Candidat | null, index: IndexJeu): number | null {
  if (version) {
    const m = index.parDeezer.get(version.deezerId)
    if (m !== undefined) return m
  }
  const cles = [cleMorceau(net(t.titre), artisteALEndroit(t.artiste))]
  if (version) cles.push(cleMorceau(version.titre, version.artiste))
  for (const c of cles) {
    const m = index.parCle.get(c)
    if (m !== undefined) return m
  }
  return null
}

// ---- Années ----
export interface Decennie {
  libelle: string
  annees: AnneeCompil[]
}

export const SANS_ANNEE = 'Sans année'

export function parDecennie(annees: readonly AnneeCompil[]): Decennie[] {
  const triees = [...annees].sort((a, b) => (a.annee ?? Infinity) - (b.annee ?? Infinity) || 0)
  const r: Decennie[] = []
  for (const a of triees) {
    const libelle = a.annee === null ? SANS_ANNEE : `Années ${Math.floor(a.annee / 10) * 10}`
    const dernier = r[r.length - 1]
    if (dernier && dernier.libelle === libelle) dernier.annees.push(a)
    else r.push({ libelle, annees: [a] })
  }
  return r
}

export const libelleAnnee = (annee: number | null): string => (annee === null ? SANS_ANNEE : String(annee))
export const estFaite = (a: AnneeCompil): boolean => a.total > 0 && a.a_voir === 0
const accorde = (n: number, mot: string): string => `${n} ${mot}${n > 1 ? 's' : ''}`
export const phraseVus = (a: AnneeCompil): string => `${a.total - a.a_voir} / ${a.total} vus`
export const phraseGardes = (n: number): string => accorde(n, 'gardé')

// ---- Chargement du fichier ----
export function lignesNonVides(texte: string): string[] {
  return texte.split(/\r\n|\r|\n/).filter((l) => l.trim() !== '')
}
const nombre = (n: number): string => n.toLocaleString('fr-FR')
export const phraseAvantChargement = (n: number): string => (n === 1 ? '1 titre va être chargé' : `${nombre(n)} titres vont être chargés`)
export const phraseChargee = (n: number): string => `Compil chargée : ${nombre(n)} titre${n > 1 ? 's' : ''}`

// ---- Sélection en cours, gardée dans le navigateur ----
export interface EtatAnnee {
  coches: number[]
  choix: Record<number, Candidat> // version retenue pour un titre (choisie à la main, ou proposée au moment de cocher)
  saisies: Record<number, string> // année tapée pour un titre sans année
}
export interface CompilSauve {
  ouverte: string | null
  annees: Record<string, EtatAnnee>
}

export const CLE_COMPIL = 'hm_compil_en_cours'
export const ETAT_ANNEE_VIDE: EtatAnnee = { coches: [], choix: {}, saisies: {} }
export const SAUVE_VIDE: CompilSauve = { ouverte: null, annees: {} }

export const cleAnnee = (annee: number | null): string => (annee === null ? 'sans' : String(annee))
export function anneeDeCle(cle: string): number | null | undefined {
  if (cle === 'sans') return null
  return /^\d+$/.test(cle) ? Number(cle) : undefined
}

export const etatDe = (s: CompilSauve, cle: string): EtatAnnee => s.annees[cle] ?? ETAT_ANNEE_VIDE
export const avecEtat = (s: CompilSauve, cle: string, e: EtatAnnee): CompilSauve => ({ ...s, annees: { ...s.annees, [cle]: e } })
export function sansEtat(s: CompilSauve, cle: string): CompilSauve {
  const annees = { ...s.annees }
  delete annees[cle]
  return { ouverte: s.ouverte === cle ? null : s.ouverte, annees }
}

export function basculerCoche(e: EtatAnnee, id: number, version: Candidat | null): EtatAnnee {
  if (e.coches.includes(id)) return { ...e, coches: e.coches.filter((x) => x !== id) }
  return { ...e, coches: [...e.coches, id], choix: version ? { ...e.choix, [id]: version } : e.choix }
}
export const choisirVersion = (e: EtatAnnee, id: number, version: Candidat): EtatAnnee => ({ ...e, choix: { ...e.choix, [id]: version } })
export const saisirAnnee = (e: EtatAnnee, id: number, texte: string): EtatAnnee => ({ ...e, saisies: { ...e.saisies, [id]: texte } })
export function oublierTitre(e: EtatAnnee, id: number): EtatAnnee {
  const choix = { ...e.choix }
  const saisies = { ...e.saisies }
  delete choix[id]
  delete saisies[id]
  return { coches: e.coches.filter((x) => x !== id), choix, saisies }
}

export const serialiserCompil = (s: CompilSauve): string | null => (s.ouverte === null && Object.keys(s.annees).length === 0 ? null : JSON.stringify(s))

function estCandidat(c: unknown): c is Candidat {
  const x = c as Partial<Candidat> | null
  return !!x && Number.isSafeInteger(x.deezerId) && typeof x.titre === 'string' && typeof x.artiste === 'string' && typeof x.album === 'string'
}
const objet = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {})

export function lireCompilSauve(brut: string | null | undefined): CompilSauve {
  if (!brut) return SAUVE_VIDE
  try {
    const o = objet(JSON.parse(brut))
    const annees: Record<string, EtatAnnee> = {}
    for (const [cle, v] of Object.entries(objet(o.annees))) {
      if (anneeDeCle(cle) === undefined) continue
      const e = objet(v)
      annees[cle] = {
        coches: Array.isArray(e.coches) ? e.coches.filter((x): x is number => Number.isSafeInteger(x)) : [],
        choix: Object.fromEntries(Object.entries(objet(e.choix)).filter(([, c]) => estCandidat(c))) as Record<number, Candidat>,
        saisies: Object.fromEntries(Object.entries(objet(e.saisies)).filter(([, t]) => typeof t === 'string')) as Record<number, string>,
      }
    }
    const ouverte = typeof o.ouverte === 'string' && anneeDeCle(o.ouverte) !== undefined ? o.ouverte : null
    return { ouverte, annees }
  } catch {
    return SAUVE_VIDE
  }
}

// ---- Validation d'une année ----
export function anneeSaisie(texte: string | undefined): number | null {
  const s = (texte ?? '').trim()
  if (!/^\d{4}$/.test(s)) return null
  const a = Number(s)
  return a >= 1900 && a <= 2100 ? a : null
}

export interface Appel {
  id: number
  statut: Statut
  deezerId?: number
  morceauId?: number
  annee?: number
}
export type Plan = { ok: true; appels: Appel[] } | { ok: false; sansAnnee: number[]; sansVersion: number[] }

export const aVoir = (titres: readonly TitreCompil[]): TitreCompil[] => titres.filter((t) => t.statut === 'a_voir')
export const traites = (titres: readonly TitreCompil[]): TitreCompil[] => titres.filter((t) => t.statut !== 'a_voir')

// Les titres à voir cochés sont gardés (morceau du jeu relié, sinon version Deezer), tous les autres écartés.
export function planValidation(titres: readonly TitreCompil[], etat: EtatAnnee, versions: (id: number) => Candidat | null, index: IndexJeu): Plan {
  const appels: Appel[] = []
  const sansAnnee: number[] = []
  const sansVersion: number[] = []
  for (const t of aVoir(titres)) {
    if (!etat.coches.includes(t.id)) {
      appels.push({ id: t.id, statut: 'ecarte' })
      continue
    }
    const version = versions(t.id)
    const morceau = morceauDansLeJeu(t, version, index)
    const appel: Appel = { id: t.id, statut: 'garde' }
    if (morceau !== null) appel.morceauId = morceau
    else if (version) appel.deezerId = version.deezerId
    else sansVersion.push(t.id)
    if (t.annee === null) {
      const a = anneeSaisie(etat.saisies[t.id])
      if (a === null) sansAnnee.push(t.id)
      else appel.annee = a
    }
    appels.push(appel)
  }
  return sansAnnee.length > 0 || sansVersion.length > 0 ? { ok: false, sansAnnee, sansVersion } : { ok: true, appels }
}

export function phraseValidation(appels: readonly { statut: Statut }[]): string {
  const g = appels.filter((a) => a.statut === 'garde').length
  const e = appels.filter((a) => a.statut === 'ecarte').length
  return `${accorde(g, 'gardé')}, ${accorde(e, 'écarté')}`
}

export function appliquerStatut(titres: readonly TitreCompil[], id: number, statut: Statut, morceauId: number | null = null): TitreCompil[] {
  return titres.map((t) => (t.id === id ? { ...t, statut, morceau_id: statut === 'garde' ? morceauId : t.morceau_id } : t))
}

export const MSG_DEJA_CHARGEE = 'La compil est déjà chargée.'
export const MSG_ANNEE_MANQUANTE = "Année manquante : saisis l'année du titre."
export const MSG_ERREUR = 'Une erreur est survenue, réessaie.'

// Jamais de message technique brut à l'écran.
export function messageCompil(e: unknown): string {
  const t = traduireErreur(e)
  const bas = t.toLowerCase()
  if (bas.includes('compil déjà chargée')) return MSG_DEJA_CHARGEE
  if (bas.includes('année manquante')) return MSG_ANNEE_MANQUANTE
  return t === MSG_RESEAU || t === MSG_CODE_INCORRECT ? t : MSG_ERREUR
}
