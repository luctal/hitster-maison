import { describe, expect, it } from 'vitest'
import { analyserPiste, anneeDepuisDate, extraireIdDeezer, lienDeezer } from './deezerLogic'

describe('analyserPiste', () => {
  it('ok avec preview', () => expect(analyserPiste({ id: 1, readable: true, preview: 'u' })).toEqual({ ok: true, preview: 'u' }))
  it('absent si null, erreur ou sans id', () => {
    expect(analyserPiste(null)).toEqual({ ok: false, raison: 'absent' })
    expect(analyserPiste({ error: { code: 800 } })).toEqual({ ok: false, raison: 'absent' })
    expect(analyserPiste({})).toEqual({ ok: false, raison: 'absent' })
  })
  it('illisible si readable=false même avec preview', () => expect(analyserPiste({ id: 1, readable: false, preview: 'u' })).toEqual({ ok: false, raison: 'illisible' }))
  it('sans extrait si preview vide ou absente', () => {
    expect(analyserPiste({ id: 1, readable: true, preview: '' })).toEqual({ ok: false, raison: 'sans_extrait' })
    expect(analyserPiste({ id: 1, readable: true })).toEqual({ ok: false, raison: 'sans_extrait' })
  })
})

describe('anneeDepuisDate', () => {
  it('lit l’année', () => expect(anneeDepuisDate('1996-07-08')).toBe(1996))
  it.each([undefined, null, '', '0000-00-00', '96-07-08', '1996', '3000-01-01'])('null pour %s', (d) => expect(anneeDepuisDate(d)).toBeNull())
})

describe('extraireIdDeezer', () => {
  it('identifiant nu', () => {
    expect(extraireIdDeezer('3133738')).toBe(3133738)
    expect(extraireIdDeezer('  3133738 ')).toBe(3133738)
  })
  it.each([
    ['https://www.deezer.com/fr/track/3133738', 3133738],
    ['https://www.deezer.com/track/3133738', 3133738],
    ['https://deezer.com/en/track/12?utm_source=x', 12],
    ['http://www.deezer.com/fr/track/99/', 99],
  ])('lien : %s', (l, id) => expect(extraireIdDeezer(l)).toBe(id))
  it.each(['', 'abc', 'https://www.deezer.com/fr/album/123', 'https://exemple.com/track/123', '12a', '-5'])('refuse : %s', (s) => expect(extraireIdDeezer(s)).toBeNull())
})

describe('lienDeezer', () => {
  it('identifiant normal', () => expect(lienDeezer(3135556)).toBe('https://www.deezer.com/track/3135556'))
  it('grand identifiant (> 2^31)', () => expect(lienDeezer(4343840832)).toBe('https://www.deezer.com/track/4343840832'))
  it('identifiant en chaîne de chiffres', () => expect(lienDeezer('123')).toBe('https://www.deezer.com/track/123'))
  it.each([[null], [undefined], [0], [''], ['  '], ['abc'], [-5], [1.5], [NaN], [Infinity]])('invalide ou absent : %s', (v) => expect(lienDeezer(v as never)).toBeNull())
})
