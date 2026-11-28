// Appels aux fonctions Supabase du mode admin. Le code est vérifié par la base, jamais écrit dans la page.
import type { AnneeCompil, Appel, TitreCompil } from './compilLogic'
import { supabase } from './supabase'

async function appeler<T>(nom: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(nom, args)
  if (error) throw new Error(error.message)
  return data as T
}

export const verifierCode = (code: string) => appeler<boolean>('verifier_code', { p_code: code })

export const modifierMorceau = (code: string, id: number, titre: string, artiste: string, annee: number) =>
  appeler<unknown>('modifier_morceau', { p_code: code, p_id: id, p_titre: titre, p_artiste: artiste, p_annee: annee })

// p_categorie n'est envoyé que s'il est fourni : l'écran d'ajout, qui n'en donne pas, appelle la fonction comme avant.
export const ajouterMorceau = (code: string, titre: string, artiste: string, annee: number, deezerId: number, aVerifier: boolean, categorie?: string) =>
  appeler<number>('ajouter_morceau', {
    p_code: code,
    p_titre: titre,
    p_artiste: artiste,
    p_annee: annee,
    p_deezer_id: deezerId,
    p_a_verifier: aVerifier,
    ...(categorie === undefined ? {} : { p_categorie: categorie }),
  })

export const supprimerMorceau = (code: string, id: number) => appeler<unknown>('supprimer_morceau', { p_code: code, p_id: id })

// ---- Compil Luc ----
export const compilCharger = (code: string, lignes: string) => appeler<number>('compil_charger', { p_code: code, p_lignes: lignes })
export const compilAnnees = (code: string) => appeler<AnneeCompil[]>('compil_annees', { p_code: code })

// La base rend au plus 1000 lignes par appel : les titres d'une année (ou sans année) sont lus par paquets.
export async function compilTitres(code: string, annee: number | null): Promise<TitreCompil[]> {
  const tous: TitreCompil[] = []
  for (let debut = 0; ; debut += 1000) {
    // l'identifiant départage les égalités d'artiste et de titre : les paquets ne se recouvrent pas
    const { data, error } = await supabase.rpc('compil_titres', { p_code: code, p_annee: annee }).order('artiste').order('titre').order('id').range(debut, debut + 999)
    if (error) throw new Error(error.message)
    const paquet = (data ?? []) as TitreCompil[]
    tous.push(...paquet)
    if (paquet.length < 1000) return tous
  }
}

// Seuls les paramètres utiles sont envoyés ; les autres gardent leur valeur par défaut dans la base.
export const compilValider = (code: string, a: Appel) =>
  appeler<number | null>('compil_valider', {
    p_code: code,
    p_id: a.id,
    p_statut: a.statut,
    ...(a.deezerId === undefined ? {} : { p_deezer_id: a.deezerId }),
    ...(a.morceauId === undefined ? {} : { p_morceau_id: a.morceauId }),
    ...(a.annee === undefined ? {} : { p_annee: a.annee }),
  })

// Code retenu dans le navigateur (localStorage) : à saisir une fois par appareil.
const CLE_CODE = 'hm_code_admin'
export function codeRetenu(): string | null {
  try {
    return localStorage.getItem(CLE_CODE)
  } catch {
    return null
  }
}
export function retenirCode(code: string) {
  try {
    localStorage.setItem(CLE_CODE, code)
  } catch {
    /* stockage indisponible */
  }
}
export function oublierCode() {
  try {
    localStorage.removeItem(CLE_CODE)
  } catch {
    /* stockage indisponible */
  }
}
