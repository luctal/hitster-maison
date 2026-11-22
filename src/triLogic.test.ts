import { describe, expect, it } from 'vitest'
import {
  basculer, classer, cleMorceau, cocher, compte, decocher, enParallele, estCoche, idPlaylist, lireEnteteDeezer, lireTriSauve, normaliser,
  phraseBilan, pisteDepuisDeezer, SELECTION_VIDE, serialiserTri, titrePropre, toutDecocher, trierNouveaux, anneeDepuisDate, bilanAjouts, libelleAjout, phraseAjoutes, phraseProgression, selectionnable, type PisteTri,
} from './triLogic'

const piste = (id: number, titre: string, artiste = 'A', extra: Partial<PisteTri> = {}): PisteTri => ({ id, titre, artiste, annee: null, albumId: null, lisible: true, extrait: true, ...extra })

describe('idPlaylist', () => {
  it.each([
    ['https://www.deezer.com/fr/playlist/14060876001', '14060876001'],
    ['https://www.deezer.com/playlist/14060876001', '14060876001'],
    ['https://deezer.com/en/playlist/123?utm_source=x', '123'],
    ['https://www.deezer.com/fr/playlist/123/', '123'],
    ['http://www.deezer.com/pt-br/playlist/77#a', '77'],
    ['  14060876001 ', '14060876001'],
    ['42', '42'],
  ])('%s -> %s', (t, a) => expect(idPlaylist(t)).toBe(a))
  it.each(['', 'abc', 'https://www.deezer.com/fr/track/123', 'https://www.deezer.com/fr/playlist/', 'https://example.com/playlist/123', 'https://www.deezer.com/fr/123', 'https://www.deezer.com/123', 'https://www.deezer.com/fr/playlist/12ab', '0', '-5', '12 34', 'https://evildeezer.com/playlist/123'])('null pour « %s »', (t) => expect(idPlaylist(t)).toBeNull())
})

describe('titrePropre', () => {
  it.each([
    ['Song (2009 Remaster)', 'Song'],
    ['Song (Remastered 2011)', 'Song'],
    ['The Curse of Millhaven (2011 Remastered Version)', 'The Curse of Millhaven'],
    ['Song - 2011 Remaster', 'Song'],
    ['Song - Remastered', 'Song'],
    ['Song (Album Version)', 'Song'],
    ['Auto Bio (Album Version Explicit)', 'Auto Bio'],
    ['Song (Single Version)', 'Song'],
    ['Song (Mono)', 'Song'],
    ['Song - Mono', 'Song'],
    ['Song (Stereo)', 'Song'],
    ['Song (Radio Edit)', 'Song'],
    ['Song [Bonus Track]', 'Song'],
    ['Song (Explicit)', 'Song'],
    ['Song (Remastered) (Explicit)', 'Song'],
    ['  Song   (Mono)  ', 'Song'],
  ])('retire la mention : %s', (t, a) => expect(titrePropre(t)).toBe(a))
  it.each([
    ['Song (feat. Bob)', 'Song (feat. Bob)'],
    ['Song (Live)', 'Song (Live)'],
    ['Song - Live', 'Song - Live'],
    ['Song (Hidden Chambers Remix)', 'Song (Hidden Chambers Remix)'],
    ['Pride (In The Name Of Love)', 'Pride (In The Name Of Love)'],
    ['Mono Lisa (Mono)', 'Mono Lisa'],
    ['Song (Mono Lisa)', 'Song (Mono Lisa)'],
    ['Stereo Love', 'Stereo Love'],
    ['Explicit', 'Explicit'],
    ['Song (feat. Bob) (2009 Remaster)', 'Song (feat. Bob)'],
    ['Song (Live 2009 Remaster)', 'Song (Live)'],
    ['Song - Remix', 'Song - Remix'],
  ])('garde le reste : %s', (t, a) => expect(titrePropre(t)).toBe(a))
})

describe('normaliser', () => {
  it('casse, accents, apostrophes, espaces', () => {
    expect(normaliser('  L’Été  À Paris ')).toBe("l'ete a paris")
    expect(normaliser('Don`t ´Stop‘')).toBe("don't 'stop'")
  })
  it('clé : mention et casse écartées', () => expect(cleMorceau('Hôtel (Remastered)', 'ÉLO')).toBe(cleMorceau('hotel', 'elo')))
})

describe('classer', () => {
  const base = [
    { deezer_id: 10, titre: 'Autre titre', artiste: 'Autre' },
    { deezer_id: null, titre: "L’été indien (2009 Remaster)", artiste: 'Joe Dassin' },
  ]
  it('répartit les quatre classes', () => {
    const pistes = [
      piste(1, 'Nouveau', 'N'),
      piste(10, 'Titre renommé', 'X'), // même deezer_id
      piste(2, "L'ete indien", 'JOE DASSIN'), // même titre propre et artiste, autre id
      piste(3, 'Muet', 'M', { extrait: false }),
      piste(4, 'Interdit', 'M', { lisible: false }),
      piste(-5, 'Négatif', 'M'),
      piste(0, 'Zéro', 'M'),
      piste(1, 'Nouveau', 'N'), // doublon (id)
      piste(6, 'Nouveau (Mono)', 'n'), // doublon (titre propre + artiste)
    ]
    const c = classer(pistes, base)
    expect(c.nouveaux.map((p) => p.id)).toEqual([1])
    expect(c.dejaDansLeJeu.map((p) => p.id)).toEqual([10, 2])
    expect(c.sansExtrait.map((p) => p.id)).toEqual([3, 4, -5, 0])
    expect(c.doublons.map((p) => p.id)).toEqual([1, 6])
  })
  it('garde la première occurrence ; une copie sans extrait ne la supplante pas', () => {
    const c = classer([piste(1, 'Z', 'A', { extrait: false }), piste(2, 'Z', 'A')], [])
    expect(c.sansExtrait.map((p) => p.id)).toEqual([1])
    expect(c.nouveaux.map((p) => p.id)).toEqual([2])
  })
  it('même titre, autre artiste : nouveau', () => expect(classer([piste(1, 'Hello', 'Adele')], [{ deezer_id: null, titre: 'Hello', artiste: 'Lionel Richie' }]).nouveaux).toHaveLength(1))
  it('base sans deezer_id : pas de faux « déjà »', () => expect(classer([piste(1, 'a', 'b')], [{ deezer_id: null, titre: 'x', artiste: 'y' }]).dejaDansLeJeu).toHaveLength(0))
  it('une piste déjà dans le jeu deux fois : la seconde est un doublon', () => {
    const c = classer([piste(10, 'Q', 'R'), piste(10, 'Q', 'R')], base)
    expect([c.dejaDansLeJeu.length, c.doublons.length]).toEqual([1, 1])
  })
  it('somme des classes = total', () => {
    const ps = [piste(1, 'a'), piste(1, 'a'), piste(2, 'b', 'B', { extrait: false }), piste(10, 'c', 'C')]
    const c = classer(ps, base)
    expect(c.nouveaux.length + c.dejaDansLeJeu.length + c.sansExtrait.length + c.doublons.length).toBe(ps.length)
  })
})

describe('trierNouveaux et phraseBilan', () => {
  it('année puis titre, années inconnues à la fin, entrée intacte', () => {
    const e = [piste(1, 'b', 'x', { annee: 1990 }), piste(2, 'z', 'x'), piste(3, 'a', 'x', { annee: 1990 }), piste(4, 'c', 'x', { annee: 1980 }), piste(5, 'É', 'x', { annee: 1990 })]
    expect(trierNouveaux(e).map((p) => p.id)).toEqual([4, 3, 1, 5, 2])
    expect(e[0].id).toBe(1)
  })
  it('phrase', () => {
    const c = classer([piste(1, 'a'), piste(2, 'b', 'B', { extrait: false })], [{ deezer_id: null, titre: 'a', artiste: 'zz' }, { deezer_id: 9, titre: 'q', artiste: 'q' }])
    expect(phraseBilan(150, { nouveaux: new Array(120).fill(piste(1, 'a')), dejaDansLeJeu: new Array(13).fill(piste(1, 'a')), sansExtrait: new Array(17).fill(piste(1, 'a')), doublons: [] })).toBe('150 titres, 13 déjà dans le jeu, 17 sans extrait : il reste 120 titres à trier.')
    expect(phraseBilan(2, c)).toContain('il reste 1 titres')
    expect(phraseBilan(3, { ...c, doublons: [piste(1, 'a')] })).toMatch(/1 doublons de la playlist écartés\.$/)
  })
})

describe('sélection', () => {
  it('vide au départ', () => {
    expect(SELECTION_VIDE).toEqual([])
    expect(compte(SELECTION_VIDE)).toBe(0)
  })
  it('cocher, décocher, basculer, tout décocher', () => {
    let s = cocher(SELECTION_VIDE, 5)
    s = cocher(s, 7)
    s = cocher(s, 5) // pas de double
    expect(compte(s)).toBe(2)
    expect(estCoche(s, 5)).toBe(true)
    expect(estCoche(s, 6)).toBe(false)
    expect(decocher(s, 5)).toEqual([7])
    expect(decocher(s, 99)).toEqual([5, 7])
    expect(basculer(s, 7)).toEqual([5])
    expect(basculer(s, 8)).toEqual([5, 7, 8])
    expect(toutDecocher(s)).toEqual([])
    expect(s).toEqual([5, 7]) // jamais modifiée sur place
  })
})

describe('tri sauvé', () => {
  it('aller-retour', () => expect(lireTriSauve(serialiserTri('https://x/playlist/1', [3, 4], 'Cat'))).toEqual({ lien: 'https://x/playlist/1', selection: [3, 4], categorie: 'Cat' }))
  it.each([null, undefined, '', 'pas du json', '{"lien":""}', '{"lien":3}', '[]'])('null pour %s', (b) => expect(lireTriSauve(b)).toBeNull())
  it('tolère une sélection ou une catégorie abîmée', () => expect(lireTriSauve('{"lien":"l","selection":[1,"a",2.5,null,3],"categorie":4}')).toEqual({ lien: 'l', selection: [1, 3], categorie: '' }))
})

describe('lecture Deezer', () => {
  it('pisteDepuisDeezer', () => {
    expect(pisteDepuisDeezer({ id: 5, title: 'T', readable: true, preview: 'u', artist: { name: 'A' }, album: { id: 9 } })).toEqual({ id: 5, titre: 'T', artiste: 'A', annee: null, albumId: 9, lisible: true, extrait: true })
    expect(pisteDepuisDeezer({ id: 5, readable: false, preview: '' })).toMatchObject({ lisible: false, extrait: false, albumId: null, titre: '', artiste: '' })
    expect(pisteDepuisDeezer({ id: 5 })).toMatchObject({ lisible: true, extrait: false })
    expect(pisteDepuisDeezer({ id: 5, album: { id: 0 } })?.albumId).toBeNull()
    expect(pisteDepuisDeezer({ title: 'sans id' })).toBeNull()
  })
  it('lireEnteteDeezer', () => {
    expect(lireEnteteDeezer({ title: 'Ma liste' })).toEqual({ ok: true, nom: 'Ma liste' })
    expect(lireEnteteDeezer({ error: { code: 800 } })).toEqual({ ok: false, message: 'Playlist introuvable ou privée.' })
    expect(lireEnteteDeezer({})).toEqual({ ok: false, message: 'Playlist introuvable ou privée.' })
    expect(lireEnteteDeezer({ title: 'Ma liste', error: { code: 800 } })).toMatchObject({ ok: false })
    expect(lireEnteteDeezer({ title: 'Privée', public: false })).toMatchObject({ ok: false })
    expect(lireEnteteDeezer({ title: 'Publique', public: true })).toEqual({ ok: true, nom: 'Publique' })
    expect(lireEnteteDeezer(null)).toMatchObject({ ok: false })
  })
  it('anneeDepuisDate (reprise de deezerLogic)', () => expect(anneeDepuisDate('1996-07-08')).toBe(1996))
})

describe('enParallele', () => {
  it('résultats dans l’ordre, jamais plus de n à la fois', async () => {
    let actifs = 0
    let max = 0
    const r = await enParallele([1, 2, 3, 4, 5, 6, 7], 3, async (x) => {
      actifs++
      max = Math.max(max, actifs)
      await new Promise((ok) => setTimeout(ok, 5 * (8 - x)))
      actifs--
      return x * 2
    })
    expect(r).toEqual([2, 4, 6, 8, 10, 12, 14])
    expect(max).toBe(3)
  })
  it('liste vide', async () => expect(await enParallele([], 3, async (x: number) => x)).toEqual([]))
})

describe('ajout de la sélection', () => {
  it('bilan : réussites comptées, échecs gardés avec leur message', () => {
    expect(bilanAjouts([{ id: 1, ok: true }, { id: 2, ok: false, message: 'Code incorrect.' }, { id: 3, ok: true }, { id: 4, ok: false }, { id: 5, ok: true }])).toEqual({
      ajoutes: 3,
      echecs: [{ id: 2, message: 'Code incorrect.' }, { id: 4, message: '' }],
    })
    expect(bilanAjouts([])).toEqual({ ajoutes: 0, echecs: [] })
  })
  it('phrases', () => {
    expect(phraseAjoutes(0)).toBe('0 ajoutés')
    expect(phraseAjoutes(1)).toBe('1 ajouté')
    expect(phraseAjoutes(3)).toBe('3 ajoutés')
    expect(phraseProgression(2, 5)).toBe('Ajout en cours : 2 sur 5')
  })
  it('selectionnable : année connue seulement', () => {
    expect(selectionnable(piste(1, 'a', 'b', { annee: 1999 }))).toBe(true)
    expect(selectionnable(piste(1, 'a', 'b'))).toBe(false)
  })
})

describe('libelleAjout', () => {
  it('ajout et réessai', () => {
    expect(libelleAjout(3)).toBe('Ajouter la sélection (3)')
    expect(libelleAjout(0)).toBe('Ajouter la sélection (0)')
    expect(libelleAjout(2, true)).toBe('Réessayer (2)')
  })
})
