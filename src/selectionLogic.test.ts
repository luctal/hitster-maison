import { describe, expect, it } from 'vitest'
import type { Morceau } from './types'
import { PERIODES, TYPES, ZONES, basculer, basculerTout, filtrer, libelleMorceaux, resume, restaurerSelection, selectionComplete, serialiserSelection, toutCoche, type Selection } from './selectionLogic'

const m = (id: number, annee: number, zone: string | null, bo?: boolean): Morceau => ({ id, titre: `t${id}`, artiste: 'a', annee, categorie: null, zone, bo, deezer_id: id, a_verifier: false })
const base = [m(1, 1955, 'France'), m(2, 1965, 'UK/USA'), m(3, 1999, 'Monde'), m(4, 2000, 'France'), m(5, 2025, 'UK/USA'), m(6, 1985, null)]
const ids = (l: Morceau[]) => l.map((x) => x.id)
const TOUTES_P = PERIODES.map((p) => p.id)
const TOUS_T = TYPES.map((t) => t.id)
// Sélection complète sauf les axes donnés.
const sel = (o: Partial<Selection> = {}): Selection => ({ ...selectionComplete(), ...o })

describe('filtrer', () => {
  it('Tout/Tout/Tout garde tout, même sans zone', () => expect(filtrer(base, selectionComplete())).toHaveLength(6))
  it('zone ET période', () => {
    expect(ids(filtrer(base, sel({ zones: ['France'], periodes: ['avant1960', '2000'] })))).toEqual([1, 4])
  })
  it('bornes des décennies', () => {
    expect(ids(filtrer(base, sel({ periodes: ['90'] })))).toEqual([3])
    expect(ids(filtrer(base, sel({ periodes: ['2000'] })))).toEqual([4, 5])
  })
  it('zones précises : un morceau sans zone est écarté', () => expect(ids(filtrer(base, sel({ zones: ['France', 'UK/USA'] })))).toEqual([1, 2, 4, 5]))
  it('rien de coché = 0', () => {
    expect(filtrer(base, sel({ zones: [] }))).toHaveLength(0)
    expect(filtrer(base, sel({ periodes: [] }))).toHaveLength(0)
    expect(filtrer(base, sel({ types: [] }))).toHaveLength(0)
  })
})

describe('type (BO)', () => {
  const bo = [m(1, 1985, 'UK/USA', true), m(2, 1985, 'UK/USA', false), m(3, 1985, 'France'), m(4, 1995, 'UK/USA', true), m(5, 1985, 'France', true)]
  it('Chansons = bo faux ou absent ; BO = bo vrai ; les deux = pas de filtre', () => {
    expect(ids(filtrer(bo, sel({ types: ['chansons'] })))).toEqual([2, 3])
    expect(ids(filtrer(bo, sel({ types: ['bo'] })))).toEqual([1, 4, 5])
    expect(ids(filtrer(bo, sel({ types: TOUS_T })))).toEqual([1, 2, 3, 4, 5])
  })
  it('type ET zone ET période', () => {
    expect(ids(filtrer(bo, sel({ types: ['bo'], zones: ['UK/USA'], periodes: ['80'] })))).toEqual([1])
    expect(ids(filtrer(bo, sel({ types: ['bo'], zones: ['France'], periodes: TOUTES_P })))).toEqual([5])
    expect(ids(filtrer(bo, sel({ types: ['chansons'], zones: ['France'], periodes: ['90'] })))).toEqual([])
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
  it('même comportement pour le type', () => {
    expect(toutCoche(basculer(TOUS_T, TOUS_T, 'bo'), TOUS_T)).toBe(false)
    expect(basculerTout(['bo'], TOUS_T)).toEqual(TOUS_T)
  })
})

describe('mémoire', () => {
  it('aller-retour', () => {
    const s = sel({ zones: ['France'], periodes: ['80'], types: ['bo'] })
    expect(restaurerSelection(serialiserSelection(s))).toEqual(s)
  })
  it('ancienne sélection sans type : relue avec le type Tout', () => {
    expect(restaurerSelection('{"zones":["France"],"periodes":["80"]}')).toEqual(sel({ zones: ['France'], periodes: ['80'] }))
  })
  it('type vide explicite reste vide', () => expect(restaurerSelection(serialiserSelection(sel({ types: [] }))).types).toEqual([]))
  it('valeur absente ou abîmée = tout', () => {
    expect(restaurerSelection(null)).toEqual(selectionComplete())
    expect(restaurerSelection('{pas du json')).toEqual(selectionComplete())
    expect(restaurerSelection('{"zones":1}')).toEqual(selectionComplete())
  })
  it('ignore les valeurs inconnues', () => expect(restaurerSelection('{"zones":["France","X"],"periodes":["80","zz"],"types":["bo","y"]}')).toEqual({ zones: ['France'], periodes: ['80'], types: ['bo'] }))
})

describe('résumé', () => {
  it('Tout, une série, plusieurs séries, vide : les séries à « Tout » sont omises', () => {
    expect(resume(selectionComplete())).toBe('Tout')
    expect(resume(sel({ zones: ['France'], periodes: ['80', '90'] }))).toBe('France · 80, 90')
    expect(resume(sel({ periodes: ['avant1960', '2000'] }))).toBe('<1960, 2000+')
    expect(resume(sel({ zones: ['France', 'Monde'] }))).toBe('France, Monde')
    expect(resume(sel({ types: ['bo'], periodes: ['80'] }))).toBe('BO · 80')
    expect(resume(sel({ types: ['chansons'] }))).toBe('Chansons')
    expect(resume({ zones: [], periodes: [], types: [] })).toBe('Aucune zone · Aucun type · Aucune période')
  })
  it('libellé du nombre', () => {
    expect(libelleMorceaux(1)).toBe('1 morceau')
    expect(libelleMorceaux(204)).toBe('204 morceaux')
    expect(libelleMorceaux(2312).replace(/\s/g, ' ')).toBe('2 312 morceaux')
  })
})
