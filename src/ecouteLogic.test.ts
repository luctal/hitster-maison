import { describe, expect, it } from 'vitest'
import { charge, cliquer, estEnCours, ETAT_INITIAL, libelleBouton, messageSansExtrait, proprietaireLigne, termine } from './ecouteLogic'

describe('écoute dans le tableau', () => {
  it('au départ rien ne joue', () => {
    expect(estEnCours(ETAT_INITIAL, 1)).toBe(false)
    expect(libelleBouton(ETAT_INITIAL, 1)).toBe('Écouter')
  })
  it('clic : la ligne passe en chargement, son bouton devient « Arrêter »', () => {
    const e = cliquer(ETAT_INITIAL, 1)
    expect(e).toEqual({ ligne: 1, phase: 'chargement' })
    expect(libelleBouton(e, 1)).toBe('Arrêter')
    expect(libelleBouton(e, 2)).toBe('Écouter')
  })
  it('une seule ligne à la fois : un clic sur une autre remplace la première', () => {
    const e = cliquer(cliquer(ETAT_INITIAL, 1), 2)
    expect(e.ligne).toBe(2)
    expect(estEnCours(e, 1)).toBe(false)
  })
  it('second clic sur la même ligne : arrêt, aussi pendant le chargement', () => {
    expect(cliquer(cliquer(ETAT_INITIAL, 1), 1)).toEqual(ETAT_INITIAL)
    expect(cliquer(charge(cliquer(ETAT_INITIAL, 1), 1), 1)).toEqual(ETAT_INITIAL)
  })
  it('chargement terminé : lecture', () => {
    expect(charge(cliquer(ETAT_INITIAL, 1), 1)).toEqual({ ligne: 1, phase: 'lecture' })
  })
  it('réponse tardive d’une ligne remplacée ou arrêtée : ignorée', () => {
    const remplace = cliquer(cliquer(ETAT_INITIAL, 1), 2)
    expect(charge(remplace, 1)).toBe(remplace)
    expect(charge(ETAT_INITIAL, 1)).toBe(ETAT_INITIAL)
  })
  it('fin d’extrait : seule la ligne concernée est retirée', () => {
    const e = charge(cliquer(ETAT_INITIAL, 2), 2)
    expect(termine(e, 1)).toBe(e)
    expect(termine(e, 2)).toEqual(ETAT_INITIAL)
  })
  it('propriétaire du son distinct par ligne', () => {
    expect(proprietaireLigne(3)).toBe('ligne:3')
    expect(proprietaireLigne(3)).not.toBe(proprietaireLigne(4))
  })
  it('message sans extrait', () => {
    const m = { id: 1, titre: 'Wannabe', artiste: 'x', annee: 1996, categorie: null, deezer_id: null, a_verifier: false }
    expect(messageSansExtrait(m)).toBe("« Wannabe » : Pas d'extrait disponible pour ce morceau.")
  })
})
