import { describe, expect, it } from 'vitest'
import type { Morceau } from './types'
import { libelleMorceaux, resume, PERIODES, ZONES, basculer, basculerTout, filtrer, restaurerSelection, selectionComplete, serialiserSelection, toutCoche } from './selectionLogic'

const m = (id: number, annee: number, zone: string | null): Morceau => ({ id, titre: `t${id}`, artiste: 'a', annee, categorie: null, zone, deezer_id: id, a_verifier: false })
const base = [m(1, 1955, 'France'), m(2, 1965, 'UK/USA'), m(3, 1999, 'Monde'), m(4, 2000, 'France'), m(5, 2025, 'UK/USA'), m(6, 1985, null)]
const ids = (l: Morceau[]) => l.map((x) => x.id)

describe('filtrer', () => {
  it('Tout/Tout garde tout, même sans zone', () => expect(filtrer(base, selectionComplete())).toHaveLength(6))
  it('zone ET période', () => {
    const s = { zones: ['France'], periodes: ['avant1960', '2000'] }
    expect(ids(filtrer(base, s))).toEqual([1, 4])
  })
  it('bornes des décennies', () => {
    expect(ids(filtrer(base, { zones: [...ZONES], periodes: ['90'] }))).toEqual([3])
    expect(ids(filtrer(base, { zones: [...ZONES], periodes: ['2000'] }))).toEqual([4, 5])
  })
  it('zones précises : un morceau sans zone est écarté', () => expect(ids(filtrer(base, { zones: ['France', 'UK/USA'], periodes: PERIODES.map((p) => p.id) }))).toEqual([1, 2, 4, 5]))
  it('rien de coché = 0', () => {
    expect(filtrer(base, { zones: [], periodes: PERIODES.map((p) => p.id) })).toHaveLength(0)
    expect(filtrer(base, { zones: [...ZONES], periodes: [] })).toHaveLength(0)
  })
})

describe('cases', () => {
  it('décocher une case décoche Tout, tout recocher le rétablit', () => {
    const sans = basculer([...ZONES], ZONES, 'Monde')
    expect(toutCoche(sans, ZONES)).toBe(false)
    expect(toutCoche(basculer(sans, ZONES, 'Monde'), ZONES)).toBe(true)
  })
  it('Tout bascule tout', () => {
    expect(basculerTout([...ZONES], ZONES)).toEqual([])
    expect(basculerTout(['France'], ZONES)).toEqual([...ZONES])
  })
})

describe('mémoire', () => {
  it('aller-retour', () => {
    const s = { zones: ['France'], periodes: ['80'] }
    expect(restaurerSelection(serialiserSelection(s))).toEqual(s)
  })
  it('valeur absente ou abîmée = tout', () => {
    expect(restaurerSelection(null)).toEqual(selectionComplete())
    expect(restaurerSelection('{pas du json')).toEqual(selectionComplete())
    expect(restaurerSelection('{"zones":1}')).toEqual(selectionComplete())
  })
  it('ignore les valeurs inconnues', () => expect(restaurerSelection('{"zones":["France","X"],"periodes":["80","zz"]}')).toEqual({ zones: ['France'], periodes: ['80'] }))
})

describe('résumé', () => {
  it('Tout, zones seules, périodes seules, mélange, vide', () => {
    expect(resume(selectionComplete())).toBe('Tout')
    expect(resume({ zones: ['France'], periodes: ['80', '90'] })).toBe('France · 80, 90')
    expect(resume({ zones: [...ZONES], periodes: ['avant1960', '2000'] })).toBe('Toutes zones · <1960, 2000+')
    expect(resume({ zones: ['France', 'Monde'], periodes: PERIODES.map((p) => p.id) })).toBe('France, Monde · toutes périodes')
    expect(resume({ zones: [], periodes: [] })).toBe('Aucune zone · aucune période')
  })
  it('libellé du nombre', () => {
    expect(libelleMorceaux(1)).toBe('1 morceau')
    expect(libelleMorceaux(204)).toBe('204 morceaux')
    expect(libelleMorceaux(2312).replace(/\s/g, ' ')).toBe('2 312 morceaux')
  })
})
