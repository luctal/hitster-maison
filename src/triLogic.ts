// Logique de l'écran « Tri » d'une playlist Deezer : lecture du lien, titres propres, classement, sélection.
// Sans React, sans DOM, sans réseau.
export { anneeDepuisDate } from './deezerLogic'

export interface PisteTri {
  id: number
  titre: string
  artiste: string
  annee: number | null
  albumId: number | null
  lisible: boolean // readable de Deezer
  extrait: boolean // un extrait est annoncé (l'URL elle-même expire : on ne la garde pas)
}

export interface MorceauBase {
  deezer_id: number | null
  titre: string
  artiste: string
}

export interface Classement {
  nouveaux: PisteTri[]
  dejaDansLeJeu: PisteTri[]
  sansExtrait: PisteTri[]
  doublons: PisteTri[]
}

// Identifiant de playlist : lien deezer.com (avec ou sans langue, sans ou avec www), lien api, ou chiffres seuls.
export function idPlaylist(texte: string): string | null {
  const s = texte.trim()
  if (/^\d+$/.test(s)) return /^0+$/.test(s) ? null : s.replace(/^0+/, '')
  const m = /^https?:\/\/(?:[a-z0-9-]+\.)?deezer\.com\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?playlist\/(\d+)(?:[/?#].*)?$/i.exec(s)
  if (!m || /^0+$/.test(m[1])) return null
  return m[1].replace(/^0+/, '')
}

const REMASTER = String.raw`(?:(?:19|20)\d{2}\s+)?(?:digitally\s+)?remaster(?:ed)?(?:\s+(?:19|20)\d{2})?(?:\s+version)?`
const FORMAT = String.raw`album\s+version|single\s+version|mono(?:\s+version)?|stereo(?:\s+version)?|radio\s+edit|bonus\s+track|explicit(?:\s+version)?`
const BRUIT = new RegExp(String.raw`\b(?:${REMASTER}|${FORMAT})\b`, 'gi')
const REMASTER_SEUL = new RegExp(String.raw`\b${REMASTER}\b`, 'gi')

function reste(t: string, re: RegExp): string {
  return t.replace(re, ' ').replace(/[\s,;/&+-]+/g, ' ').trim()
}

// Un fragment (entre parenthèses ou après un tiret) : supprimé s'il n'est que du bruit ; sinon seules les mentions
// de remastérisation en sont retirées (jamais un mot de titre comme « Mono » dans « Mono Lisa »).
function nettoyerFragment(f: string): string | null {
  if (reste(f, BRUIT) === '') return null
  if (!new RegExp(REMASTER_SEUL.source, 'i').test(f)) return f
  return reste(f, REMASTER_SEUL)
}

export function titrePropre(titre: string): string {
  const original = titre.trim()
  const morceaux = original.split(/\s+-\s+/)
  let base = morceaux[0]
  base = base.replace(/\s*([(\[])([^()[\]]*)([)\]])/g, (tout, o: string, dedans: string, f: string) => {
    const n = nettoyerFragment(dedans)
    return n === null ? '' : n === dedans ? tout : ` ${o}${n}${f}`
  })
  const suites: string[] = []
  for (const s of morceaux.slice(1)) {
    const n = nettoyerFragment(s)
    if (n !== null) suites.push(n)
  }
  const r = [base.replace(/\s+/g, ' ').trim(), ...suites].join(' - ')
  return r === '' ? original : r
}

// Casse, accents et apostrophes typographiques écartés, espaces resserrés.
export function normaliser(t: string): string {
  return t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019\u02bc\u00b4`]/g, "'")
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function cleMorceau(titre: string, artiste: string): string {
  return `${normaliser(titrePropre(titre))}|${normaliser(artiste)}`
}

function sansExtrait(p: PisteTri): boolean {
  return !Number.isSafeInteger(p.id) || p.id <= 0 || !p.lisible || !p.extrait
}

// Ordre des tests : sans extrait, puis doublon interne (la première occurrence reste), puis déjà dans le jeu.
export function classer(pistes: readonly PisteTri[], base: readonly MorceauBase[]): Classement {
  const ids = new Set<number>()
  const cles = new Set<string>()
  for (const m of base) {
    if (m.deezer_id !== null) ids.add(m.deezer_id)
    cles.add(cleMorceau(m.titre, m.artiste))
  }
  const vusId = new Set<number>()
  const vusCle = new Set<string>()
  const r: Classement = { nouveaux: [], dejaDansLeJeu: [], sansExtrait: [], doublons: [] }
  for (const p of pistes) {
    if (sansExtrait(p)) {
      r.sansExtrait.push(p)
      continue
    }
    const cle = cleMorceau(p.titre, p.artiste)
    if (vusId.has(p.id) || vusCle.has(cle)) {
      r.doublons.push(p)
      continue
    }
    vusId.add(p.id)
    vusCle.add(cle)
    if (ids.has(p.id) || cles.has(cle)) r.dejaDansLeJeu.push(p)
    else r.nouveaux.push(p)
  }
  return r
}

// Année croissante, puis titre ; les années inconnues en dernier.
export function trierNouveaux(pistes: readonly PisteTri[]): PisteTri[] {
  const c = new Intl.Collator('fr', { sensitivity: 'base' })
  return [...pistes].sort((a, b) => {
    const aa = a.annee ?? Infinity
    const ab = b.annee ?? Infinity
    if (aa !== ab) return aa < ab ? -1 : 1
    return c.compare(titrePropre(a.titre), titrePropre(b.titre))
  })
}

export function phraseBilan(total: number, c: Classement): string {
  const base = `${total} titres, ${c.dejaDansLeJeu.length} déjà dans le jeu, ${c.sansExtrait.length} sans extrait : il reste ${c.nouveaux.length} titres à trier.`
  return c.doublons.length === 0 ? base : `${base} ${c.doublons.length} doublons de la playlist écartés.`
}

// ---- Sélection : vide au départ ----
export type Selection = readonly number[]
export const SELECTION_VIDE: Selection = []
export const cocher = (s: Selection, id: number): Selection => (s.includes(id) ? s : [...s, id])
export const decocher = (s: Selection, id: number): Selection => s.filter((x) => x !== id)
export const basculer = (s: Selection, id: number): Selection => (s.includes(id) ? decocher(s, id) : cocher(s, id))
export const toutDecocher = (_s: Selection): Selection => SELECTION_VIDE
export const compte = (s: Selection): number => s.length
export const estCoche = (s: Selection, id: number): boolean => s.includes(id)

export function libelleAjout(n: number, reessai = false): string {
  return `${reessai ? 'Réessayer' : 'Ajouter la sélection'} (${n})`
}

// ---- Tri en cours, gardé dans le navigateur (lien et cases cochées seulement) ----
export interface TriSauve {
  lien: string
  selection: number[]
  categorie: string
}

export function serialiserTri(lien: string, s: Selection, categorie: string): string {
  return JSON.stringify({ lien, selection: [...s], categorie })
}

export function lireTriSauve(brut: string | null | undefined): TriSauve | null {
  if (!brut) return null
  try {
    const o = JSON.parse(brut) as Partial<TriSauve>
    if (typeof o.lien !== 'string' || o.lien.trim() === '') return null
    const selection = Array.isArray(o.selection) ? o.selection.filter((x): x is number => Number.isSafeInteger(x)) : []
    return { lien: o.lien, selection, categorie: typeof o.categorie === 'string' ? o.categorie : '' }
  } catch {
    return null
  }
}

// ---- Lecture des réponses Deezer ----
export const MSG_LIEN_INCONNU = "Ce lien n'est pas une playlist Deezer."
export const MSG_PLAYLIST_INTROUVABLE = 'Playlist introuvable ou privée.'

interface PisteBrute {
  id?: number
  title?: string
  readable?: boolean
  preview?: string
  artist?: { name?: string }
  album?: { id?: number }
}

export function pisteDepuisDeezer(p: PisteBrute): PisteTri | null {
  if (typeof p.id !== 'number') return null
  return {
    id: p.id,
    titre: p.title ?? '',
    artiste: p.artist?.name ?? '',
    annee: null,
    albumId: typeof p.album?.id === 'number' && p.album.id > 0 ? p.album.id : null,
    lisible: p.readable !== false,
    extrait: typeof p.preview === 'string' && p.preview !== '',
  }
}

// Réponse de /playlist/{id} : le nom, ou le message d'erreur à afficher.
export function lireEnteteDeezer(r: { title?: string; error?: unknown; public?: boolean } | null | undefined): { ok: true; nom: string } | { ok: false; message: string } {
  if (!r || r.error || r.public === false || typeof r.title !== 'string') return { ok: false, message: MSG_PLAYLIST_INTROUVABLE }
  return { ok: true, nom: r.title }
}

// Au plus `limite` appels à la fois, résultats dans l'ordre des entrées.
export async function enParallele<T, R>(items: readonly T[], limite: number, f: (x: T) => Promise<R>): Promise<R[]> {
  const sortie: R[] = new Array(items.length)
  let prochain = 0
  const ouvrier = async () => {
    while (prochain < items.length) {
      const i = prochain++
      sortie[i] = await f(items[i])
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limite, items.length)) }, ouvrier))
  return sortie
}

// Un titre dont l'année n'a pas pu être lue ne peut pas être ajouté (la base exige une année).
export const selectionnable = (p: PisteTri): boolean => p.annee !== null

// ---- Ajout de la sélection ----
export interface ResultatAjout {
  id: number
  ok: boolean
  message?: string
}
export interface BilanAjout {
  ajoutes: number
  echecs: { id: number; message: string }[]
}

export function bilanAjouts(r: readonly ResultatAjout[]): BilanAjout {
  return {
    ajoutes: r.filter((x) => x.ok).length,
    echecs: r.filter((x) => !x.ok).map((x) => ({ id: x.id, message: x.message ?? '' })),
  }
}

export const phraseAjoutes = (n: number): string => (n === 1 ? '1 ajouté' : `${n} ajoutés`)
export const phraseProgression = (fait: number, total: number): string => `Ajout en cours : ${fait} sur ${total}`
