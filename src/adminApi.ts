// Appels aux fonctions Supabase du mode admin. Le code est vérifié par la base, jamais écrit dans la page.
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
