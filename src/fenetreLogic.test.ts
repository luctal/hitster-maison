import { describe, expect, it } from 'vitest'
import { changerChamp, estEchap, FENETRE_AJOUT, estOuverte, FENETRE_FERMEE, ouvrirModification, ouvrirSuppression, questionSuppression, titreFenetre } from './fenetreLogic'
import type { Morceau } from './types'

const m: Morceau = { id: 7, titre: 'Wannabe', artiste: 'Spice Girls', annee: 1996, categorie: null, deezer_id: 3133738, a_verifier: false }

describe('fenêtres Modifier / Supprimer', () => {
  it('fermée au départ', () => {
    expect(estOuverte(FENETRE_FERMEE)).toBe(false)
    expect(titreFenetre(FENETRE_FERMEE)).toBe('')
  })
  it('ouvrir la modification reprend les champs du morceau choisi', () => {
    const e = ouvrirModification(m)
    expect(e).toEqual({ genre: 'modifier', id: 7, titre: 'Wannabe', artiste: 'Spice Girls', annee: '1996' })
    expect(estOuverte(e)).toBe(true)
    expect(titreFenetre(e)).toBe('Modifier le morceau')
  })
  it('ouvrir la suppression garde le morceau visé', () => {
    const e = ouvrirSuppression(m)
    expect(e).toEqual({ genre: 'supprimer', morceau: m })
    expect(titreFenetre(e)).toBe('Confirmer la suppression')
  })
  it('ouvrir une fenêtre remplace l’autre (une seule à la fois)', () => {
    expect(ouvrirSuppression({ ...m, id: 9 })).toEqual({ genre: 'supprimer', morceau: { ...m, id: 9 } })
  })
  it('changer un champ ne touche que ce champ et ne modifie pas l’état reçu', () => {
    const e = ouvrirModification(m)
    const f = changerChamp(e, 'artiste', 'Autre')
    expect(f).toEqual({ ...e, artiste: 'Autre' })
    expect(e).toMatchObject({ artiste: 'Spice Girls' })
  })
  it('changer un champ sans fenêtre de modification : sans effet', () => {
    expect(changerChamp(FENETRE_FERMEE, 'titre', 'x')).toBe(FENETRE_FERMEE)
    const s = ouvrirSuppression(m)
    expect(changerChamp(s, 'titre', 'x')).toBe(s)
  })
  it('ouvrir l’ajout : fenêtre ouverte, titre dédié, remplace une autre fenêtre', () => {
    expect(estOuverte(FENETRE_AJOUT)).toBe(true)
    expect(titreFenetre(FENETRE_AJOUT)).toBe('Ajouter un morceau')
    expect(changerChamp(FENETRE_AJOUT, 'titre', 'x')).toBe(FENETRE_AJOUT)
  })
  it('question de suppression nomme le morceau', () => {
    expect(questionSuppression(m)).toBe('Supprimer « Wannabe » de Spice Girls ? Il sera masqué de la liste et récupérable par le chat.')
  })
  it('touche Échap', () => {
    expect(estEchap('Escape')).toBe(true)
    expect(estEchap('Esc')).toBe(true)
    expect(estEchap('Enter')).toBe(false)
  })
})
