import { describe, expect, it, vi } from 'vitest'
import { appliquerSelection, compteur, restants, melanger, nouvellePartie, partieTerminee, restaurerPartie, serialiserPartie, tirerJouable, tirerSuivant } from './jeuLogic'
import type { Morceau } from './types'

const alea = (() => {
  let s = 42
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)
})()

const mk = (id: number, deezer: number | null = id * 10): Morceau => ({ id, titre: `T${id}`, artiste: `A${id}`, annee: 1990, categorie: null, deezer_id: deezer, a_verifier: false })

describe('melanger', () => {
  it('garde exactement les mêmes éléments et ne modifie pas l’entrée', () => {
    const e = [1, 2, 3, 4, 5, 6, 7, 8]
    const r = melanger(e, alea)
    expect([...r].sort()).toEqual(e)
    expect(e).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })
  it('change réellement l’ordre', () => {
    const e = Array.from({ length: 30 }, (_, i) => i)
    expect(melanger(e, alea)).not.toEqual(e)
  })
})

describe('tirage sans répétition', () => {
  it('tire chaque identifiant une seule fois puis rend null', () => {
    let p = nouvellePartie([1, 2, 3, 4, 5], alea)
    const vus: number[] = []
    for (let i = 0; i < 5; i++) {
      const t = tirerSuivant(p)
      expect(t.id).not.toBeNull()
      vus.push(t.id as number)
      p = t.partie
    }
    expect(new Set(vus).size).toBe(5)
    expect(tirerSuivant(p).id).toBeNull()
    expect(partieTerminee(p)).toBe(true)
  })
  it('ne modifie pas la partie reçue', () => {
    const p = nouvellePartie([1, 2, 3], alea)
    tirerSuivant(p)
    expect(p.tires).toBe(0)
  })
  it('compteur « n / total »', () => {
    let p = nouvellePartie([1, 2, 3], alea)
    expect(compteur(p)).toBe('0 / 3')
    p = tirerSuivant(p).partie
    expect(compteur(p)).toBe('1 / 3')
  })
})

describe('restaurerPartie', () => {
  const ids = [1, 2, 3]
  it('reprend une partie valide', () => {
    const p = { ordre: [3, 1, 2], tires: 1 }
    expect(restaurerPartie(serialiserPartie(p), ids)).toEqual(p)
  })
  it('reprend une partie qui ne porte qu’une partie des morceaux (sélection restreinte)', () => {
    const p = { ordre: [3, 1], tires: 1 }
    expect(restaurerPartie(serialiserPartie(p), ids)).toEqual(p)
  })
  it.each([
    ['null', null],
    ['json cassé', '{'],
    ['doublon', JSON.stringify({ ordre: [1, 1, 2], tires: 0 })],
    ['identifiant inconnu', JSON.stringify({ ordre: [1, 2, 9], tires: 0 })],
    ['tires hors bornes', JSON.stringify({ ordre: [1, 2, 3], tires: 4 })],
  ])('refuse : %s', (_n, brut) => {
    expect(restaurerPartie(brut, ids)).toBeNull()
  })
})

describe('tirerJouable', () => {
  const morceaux = [mk(1), mk(2), mk(3, null), mk(4)]
  const parId = new Map(morceaux.map((m) => [m.id, m]))
  const partie = { ordre: [1, 2, 3, 4], tires: 0 }

  it('rend le premier morceau jouable et la preview relue', async () => {
    const charger = vi.fn(async (id: number) => ({ id, readable: true, preview: `https://x/${id}.mp3` }))
    const t = await tirerJouable(partie, parId, charger)
    expect(t.morceau?.id).toBe(1)
    expect(t.preview).toBe('https://x/10.mp3')
    expect(t.partie.tires).toBe(1)
    expect(t.sautes).toEqual([])
    expect(charger).toHaveBeenCalledWith(10)
  })
  it('saute les morceaux sans extrait, illisibles ou sans deezer_id, et le signale', async () => {
    const charger = async (id: number) => (id === 10 ? { id, readable: true, preview: '' } : id === 20 ? { id, readable: false, preview: 'u' } : { id, readable: true, preview: 'ok' })
    const t = await tirerJouable(partie, parId, charger)
    expect(t.sautes.map((m) => m.id)).toEqual([1, 2, 3])
    expect(t.morceau?.id).toBe(4)
    expect(t.partie.tires).toBe(4)
  })
  it('rend null quand plus rien n’est jouable', async () => {
    const t = await tirerJouable(partie, parId, async () => null)
    expect(t.morceau).toBeNull()
    expect(t.sautes.map((m) => m.id)).toEqual([1, 2, 3, 4])
    expect(partieTerminee(t.partie)).toBe(true)
  })
  it('remonte une erreur réseau sans consommer la partie', async () => {
    await expect(tirerJouable(partie, parId, async () => { throw new Error('timeout') })).rejects.toThrow('timeout')
    expect(partie.tires).toBe(0)
  })
})

describe('appliquerSelection (changement en cours de partie)', () => {
  const partie = { ordre: [5, 4, 3, 2, 1], tires: 2 } // 5 et 4 déjà tirés

  it('garde les tirés en tête, sans répétition, et remélange le reste', () => {
    const p = appliquerSelection(partie, [1, 2, 3, 4, 5, 6, 7], alea)
    expect(p.ordre.slice(0, 2)).toEqual([5, 4])
    expect(p.tires).toBe(2)
    expect(new Set(p.ordre).size).toBe(p.ordre.length)
    expect([...p.ordre.slice(2)].sort()).toEqual([1, 2, 3, 6, 7])
  })
  it('compteur = tirés / (tirés + restants), un tiré hors sélection compte quand même', () => {
    const p = appliquerSelection(partie, [1, 2, 9], alea) // 4 et 5 ne sont pas dans la sélection
    expect(compteur(p)).toBe('2 / 5')
    expect(restants(p)).toBe(3)
    expect(p.ordre.slice(2).includes(4)).toBe(false)
  })
  it('jamais de morceau tiré dans la pioche, même si la sélection le contient', () => {
    const p = appliquerSelection(partie, [4, 5], alea)
    expect(p.ordre).toEqual([5, 4])
    expect(restants(p)).toBe(0)
  })
  it('0 restant : la partie n’est pas perdue, et ré-élargir la reprend', () => {
    const vide = appliquerSelection(partie, [], alea)
    expect(vide).toEqual({ ordre: [5, 4], tires: 2 })
    expect(partieTerminee(vide)).toBe(true)
    const large = appliquerSelection(vide, [1, 2, 3, 4, 5], alea)
    expect(compteur(large)).toBe('2 / 5')
    expect(partieTerminee(large)).toBe(false)
  })
  it('ne modifie pas la partie d’origine ; une partie neuve prend toute la sélection', () => {
    const copie = JSON.stringify(partie)
    appliquerSelection(partie, [1, 2], alea)
    expect(JSON.stringify(partie)).toBe(copie)
    expect(compteur(appliquerSelection({ ordre: [], tires: 0 }, [1, 2, 3], alea))).toBe('0 / 3')
  })
})
