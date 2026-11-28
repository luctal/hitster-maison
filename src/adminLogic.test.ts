import { describe, expect, it } from 'vitest'
import { basculerTri, filtrerMorceaux, indicateurTri, normaliser, trierMorceaux, TRI_DEFAUT, validerSaisie, affichageCode } from './adminLogic'
import type { Morceau } from './types'

const m = (id: number, titre: string, artiste: string, annee: number, categorie: string | null = null, a_verifier = false): Morceau => ({ id, titre, artiste, annee, categorie, deezer_id: id, a_verifier })
const liste = [m(1, 'Wannabe', 'Spice Girls', 1996, 'années 90'), m(2, 'Émotion', 'Étienne', 1985, null, true), m(3, 'Zéro', 'abba', 1979, 'années 70'), m(4, 'Alpha', 'Abba', 1979)]
const ids = (l: Morceau[]) => l.map((x) => x.id)

describe('tri', () => {
  it('défaut : artiste A→Z, sans tenir compte de la casse ni des accents', () => {
    expect(TRI_DEFAUT).toEqual({ colonne: 'artiste', sens: 'asc' })
    expect(ids(trierMorceaux(liste, TRI_DEFAUT))).toEqual([4, 3, 2, 1]) // Abba(Alpha) Abba(Zéro) Étienne Spice
  })
  it('descendant', () => expect(ids(trierMorceaux(liste, { colonne: 'artiste', sens: 'desc' }))).toEqual([1, 2, 4, 3])) // égalité d'artiste : titre croissant
  it('année numérique, départage stable par titre', () => {
    expect(ids(trierMorceaux(liste, { colonne: 'annee', sens: 'asc' }))).toEqual([4, 3, 2, 1])
    expect(ids(trierMorceaux(liste, { colonne: 'annee', sens: 'desc' }))).toEqual([1, 2, 4, 3])
  })
  it('statut : à vérifier après les vérifiés en croissant', () => {
    expect(ids(trierMorceaux(liste, { colonne: 'statut', sens: 'asc' })).at(-1)).toBe(2)
  })
  it('catégorie absente toujours en fin, dans les deux sens', () => {
    expect(ids(trierMorceaux(liste, { colonne: 'categorie', sens: 'asc' })).slice(-2).sort()).toEqual([2, 4])
    expect(ids(trierMorceaux(liste, { colonne: 'categorie', sens: 'desc' })).slice(-2).sort()).toEqual([2, 4])
  })
  it('ne modifie pas l’entrée', () => {
    const copie = [...liste]
    trierMorceaux(liste, TRI_DEFAUT)
    expect(liste).toEqual(copie)
  })
  it('basculer : même colonne inverse le sens, autre colonne repart en croissant', () => {
    expect(basculerTri({ colonne: 'artiste', sens: 'asc' }, 'artiste')).toEqual({ colonne: 'artiste', sens: 'desc' })
    expect(basculerTri({ colonne: 'artiste', sens: 'desc' }, 'artiste')).toEqual({ colonne: 'artiste', sens: 'asc' })
    expect(basculerTri({ colonne: 'artiste', sens: 'desc' }, 'annee')).toEqual({ colonne: 'annee', sens: 'asc' })
  })
  it('indicateur de sens visible sur la colonne triée seulement', () => {
    expect(indicateurTri({ colonne: 'titre', sens: 'asc' }, 'titre')).toBe('▲')
    expect(indicateurTri({ colonne: 'titre', sens: 'desc' }, 'titre')).toBe('▼')
    expect(indicateurTri({ colonne: 'titre', sens: 'asc' }, 'annee')).toBe('')
  })
})

describe('filtre', () => {
  it('normaliser', () => expect(normaliser('  Étienne ')).toBe('etienne'))
  it('insensible aux accents et à la casse, sur titre et artiste', () => {
    expect(ids(filtrerMorceaux(liste, 'etienne'))).toEqual([2])
    expect(ids(filtrerMorceaux(liste, 'WANNA'))).toEqual([1])
    expect(ids(filtrerMorceaux(liste, 'abba'))).toEqual([3, 4])
  })
  it('texte vide : tout', () => expect(filtrerMorceaux(liste, '  ')).toHaveLength(4))
  it('aucun résultat : liste vide', () => expect(filtrerMorceaux(liste, 'zzzz')).toEqual([]))
})

describe('validerSaisie', () => {
  it('valide et nettoie', () => expect(validerSaisie({ titre: ' A ', artiste: ' B ', annee: ' 1999 ' })).toEqual({ ok: true, valeur: { titre: 'A', artiste: 'B', annee: 1999 } }))
  it('erreurs en français, champ par champ', () => {
    const r = validerSaisie({ titre: ' ', artiste: '', annee: 'abc' })
    expect(r).toEqual({ ok: false, erreurs: { titre: 'Le titre est obligatoire.', artiste: "L'artiste est obligatoire.", annee: "L'année doit être comprise entre 1900 et 2100." } })
  })
  it.each(['1899', '2101', '19999', '99', '19.5', '-1990'])('année refusée : %s', (a) => {
    expect(validerSaisie({ titre: 'a', artiste: 'b', annee: a }).ok).toBe(false)
  })
  it.each(['1900', '2100'])('bornes acceptées : %s', (a) => expect(validerSaisie({ titre: 'a', artiste: 'b', annee: a }).ok).toBe(true))
})

describe('affichageCode', () => {
  it('masqué : saisie cachée, bouton pour afficher', () => expect(affichageCode(false)).toEqual({ type: 'password', libelle: 'Afficher le code' }))
  it('visible : saisie en clair, bouton pour masquer', () => expect(affichageCode(true)).toEqual({ type: 'text', libelle: 'Masquer le code' }))
})
