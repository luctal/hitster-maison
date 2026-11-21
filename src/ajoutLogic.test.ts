import { describe, expect, it } from 'vitest'
import { libelleVersion, preparerAjout, versionsDepuisRecherche } from './ajoutLogic'
import { MSG_PAS_EXTRAIT_AJOUT } from './erreursLogic'
import type { Morceau } from './types'

const piste = { id: 5, title: 'Wannabe', readable: true, preview: 'u', release_date: '1996-07-08', artist: { name: 'Spice Girls' }, album: { title: 'Spice' } }

describe('versionsDepuisRecherche', () => {
  it('écarte les doublons et les entrées sans id, limite le nombre', () => {
    const r = versionsDepuisRecherche([{ id: 1 }, { id: 1 }, {}, { id: 2 }, { id: 3 }], 2)
    expect(r.map((v) => v.deezerId)).toEqual([1, 2])
  })
  it('preview absente si illisible ou vide', () => {
    const r = versionsDepuisRecherche([{ id: 1, preview: 'u', readable: false }, { id: 2, preview: '' }, { id: 3, preview: 'u', readable: true }])
    expect(r.map((v) => v.preview)).toEqual([null, null, 'u'])
  })
  it('libellé avec repli « — »', () => {
    expect(libelleVersion(versionsDepuisRecherche([{ id: 1 }])[0])).toBe('— — — (—)')
    expect(libelleVersion(versionsDepuisRecherche([piste])[0])).toBe('Wannabe — Spice Girls (Spice)')
  })
})

describe('preparerAjout', () => {
  it('pré-remplit titre, artiste, année d’album ; « à vérifier » coché par défaut', () => {
    expect(preparerAjout(piste, [])).toEqual({ ok: true, brouillon: { deezerId: 5, titre: 'Wannabe', artiste: 'Spice Girls', annee: '1996', aVerifier: true } })
  })
  it('année vide si la date est inconnue (à saisir)', () => {
    const r = preparerAjout({ ...piste, release_date: '0000-00-00' }, [])
    expect(r.ok && r.brouillon.annee).toBe('')
  })
  it.each([[null], [{ error: {} }], [{ ...piste, preview: '' }], [{ ...piste, readable: false }]])('refus clair sans extrait (%#)', (p) => {
    expect(preparerAjout(p as never, [])).toEqual({ ok: false, message: MSG_PAS_EXTRAIT_AJOUT })
  })
  it('refuse un morceau déjà listé', () => {
    const l: Morceau[] = [{ id: 1, titre: 'x', artiste: 'y', annee: 2000, categorie: null, deezer_id: 5, a_verifier: false }]
    expect(preparerAjout(piste, l)).toEqual({ ok: false, message: 'Ce morceau est déjà dans la liste.' })
  })
})
