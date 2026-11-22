import { describe, expect, it } from 'vitest'
import { albumsCorrespondants, dateAjout, fmt, note, score } from './calcul.mjs'

// Jeux d'essai fictifs (pas des données Deezer).
describe('score', () => {
  it('6 cœurs sur 10 = 0,951', () => expect(score(6, 10)).toBeCloseTo(0.951, 3))
  it('8 cœurs sur 10 = 1,268', () => expect(score(8, 10)).toBeCloseTo(1.268, 3))
  it('1 sur 1 = 1', () => expect(score(1, 1)).toBe(1))
  it('0 cœur = 0', () => expect(score(0, 12)).toBe(0))
  it('morceaux nul = NaN', () => expect(score(3, 0)).toBeNaN())
  it('favorise les albums longs à ratio égal', () => expect(score(8, 16)).toBeGreaterThan(score(5, 10)))
})
describe('note', () => {
  it('score de 6/10 → 11,74', () => expect(note(score(6, 10))).toBe(11.74))
  it('score de 8/10 → 15,65', () => expect(note(score(8, 10))).toBe(15.65))
  it('meilleur passé en paramètre', () => expect(note(1, 2)).toBe(10))
  it('le meilleur score donne 20', () => expect(note(1.62, 1.62)).toBe(20))
})
describe('dateAjout', () => {
  it('prend la plus ancienne (22/08/2026 12:00 UTC)', () => expect(dateAjout([1787410812, 1787414412]).date).toBe('22/08/2026'))
  it('prend la plus ancienne même dans le désordre', () => expect(dateAjout([1787500000, 1787410812]).date).toBe('22/08/2026'))
  it('écart ≤ 1 jour : pas de remarque', () => expect(dateAjout([1787410812, 1787410812 + 86400]).ecart).toBe(false))
  it('écart > 1 jour : remarque', () => expect(dateAjout([1787410812, 1787410812 + 86401]).ecart).toBe(true))
  it('minuit Paris : 21/08 22:30 UTC = 22/08', () => expect(dateAjout([Date.UTC(2026, 7, 21, 22, 30) / 1000]).date).toBe('22/08/2026'))
  it('liste vide', () => expect(dateAjout([])).toEqual({ date: '', ecart: false }))
})
describe('albumsCorrespondants', () => {
  const t = (id, al, alt, ar) => ({ id, album: { id: al, title: alt }, artist: { name: ar } })
  const titres = [t(1, 10, 'Weezer', 'Weezer'), t(2, 10, 'Weezer', 'Weezer'), t(3, 11, 'Weezer', 'Weezer'), t(4, 12, 'Weezer', 'Autre')]
  it('distingue par album.id', () => expect(albumsCorrespondants(titres, 'weezer').map((g) => g.album_id)).toEqual([10, 11, 12]))
  it('filtre par artiste', () => expect(albumsCorrespondants(titres, 'Weezer', 'autre').map((g) => g.album_id)).toEqual([12]))
  it('insensible aux accents et à la casse', () => expect(albumsCorrespondants([t(1, 5, 'Été', 'X')], 'ete').length).toBe(1))
  it('aucun', () => expect(albumsCorrespondants(titres, 'Zzz')).toEqual([]))
})
describe('fmt', () => {
  it('virgule décimale', () => expect(fmt(1.2679, 3)).toBe('1,268'))
  it('NaN vide', () => expect(fmt(NaN, 2)).toBe(''))
})
