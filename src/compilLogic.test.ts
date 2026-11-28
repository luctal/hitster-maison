import { describe, expect, it } from 'vitest'
import {
  accordArtiste, accordTitre, anneeDeCle, anneeSaisie, appliquerStatut, artisteALEndroit, avecEtat, aVoir, basculerCoche, candidatDepuisDeezer,
  chercherVersions, choisirVersion, classerCandidats, cleAnnee, distance, estFaite, ETAT_ANNEE_VIDE, etatDe, fusionnerCandidats, indexerJeu,
  libelleAnnee, lignesNonVides, lireCompilSauve, meilleurCandidat, messageCompil, morceauDansLeJeu, oublierTitre, parDecennie,
  phraseAvantChargement, phraseChargee, phraseGardes, phraseValidation, phraseVus, planValidation, proposable, rangAlbum, requetesRecherche,
  reserverDepart, saisirAnnee, sansEtat, SAUVE_VIDE, serialiserCompil, traites, versionDetournee, type Candidat, type TitreCompil,
} from './compilLogic'

const c = (deezerId: number, titre: string, artiste: string, extra: Partial<Candidat> = {}): Candidat => ({ deezerId, titre, artiste, album: 'Album', rang: 100, jouable: true, ...extra })
const t = (id: number, artiste: string, titre: string, extra: Partial<TitreCompil> = {}): TitreCompil => ({ id, dossier: '1960-69', fichier: null, annee: 1966, artiste, titre, album: null, statut: 'a_voir', deezer_id: null, morceau_id: null, ...extra })

describe('artisteALEndroit', () => {
  it.each([
    ['Beatles (The)', 'The Beatles'],
    ['beatles (the)', 'the beatles'],
    ['Compagnons De La Chanson (Les)', 'Les Compagnons De La Chanson'],
    ['Williams, Hank', 'Hank Williams'],
    ['Beatles, The', 'The Beatles'],
    ['King, Ben E.', 'Ben E. King'],
    ['  Williams ,  Hank ', 'Hank Williams'],
    ['Hank_Williams', 'Hank Williams'],
  ])('%s -> %s', (a, b) => expect(artisteALEndroit(a)).toBe(b))
  it.each(['Crosby, Stills & Nash', 'Peter, Paul and Mary', 'Emerson, Lake, Palmer', 'Hank Williams, Jr.', 'Christophe', 'Dave Dee (Group)', 'Williams,'])('laisse « %s »', (a) => expect(artisteALEndroit(a)).toBe(a))
  it('absent', () => expect(artisteALEndroit(null)).toBe(''))
})

describe('requetesRecherche', () => {
  it('stricte, puis libre, puis titre seul, artiste remis à l’endroit', () =>
    expect(requetesRecherche('Beatles (The)', 'Yellow Submarine (Mono)')).toEqual(['artist:"The Beatles" track:"Yellow Submarine"', 'The Beatles Yellow Submarine', 'Yellow Submarine']))
  it('sans artiste : titre seul', () => expect(requetesRecherche('', 'Michelle')).toEqual(['Michelle']))
  it('sans titre : rien', () => expect(requetesRecherche('Adamo', '  ')).toEqual([]))
  it('guillemets retirés', () => expect(requetesRecherche('A', 'Le "B"')[0]).toBe('artist:"A" track:"Le B"'))
})

describe('candidatDepuisDeezer', () => {
  const p = { id: 5, title: 'T', readable: true, preview: 'u', rank: 7, artist: { name: 'A' }, album: { title: 'Al' } }
  it('lit une piste', () => expect(candidatDepuisDeezer(p)).toEqual({ deezerId: 5, titre: 'T', artiste: 'A', album: 'Al', rang: 7, jouable: true }))
  it('sans extrait ou illisible : non jouable', () => {
    expect(candidatDepuisDeezer({ ...p, preview: '' })?.jouable).toBe(false)
    expect(candidatDepuisDeezer({ ...p, readable: false })?.jouable).toBe(false)
  })
  it('sans identifiant : null', () => expect(candidatDepuisDeezer({ title: 'T' })).toBeNull())
  it('fusion sans doublon, premier gardé', () => expect(fusionnerCandidats([c(1, 'a', 'x')], [c(1, 'b', 'x'), c(2, 'c', 'x')]).map((x) => x.titre)).toEqual(['a', 'c']))
})

describe('comparaison', () => {
  it('distance', () => expect(distance('piaff', 'piaf')).toBe(1))
  it('artiste identique, article et casse écartés', () => expect(accordArtiste('beatles (the)', 'The Beatles')).toBe(2))
  it('faute tolérée', () => expect(accordArtiste('Edith Piaff', 'Édith Piaf')).toBe(1))
  it('nom partiel', () => expect(accordArtiste('Jimi Hendrix', 'The Jimi Hendrix Experience')).toBe(1))
  it('autre artiste', () => expect(accordArtiste('The Beatles', 'The Rolling Stones')).toBe(0))
  it('noms courts : aucune faute tolérée', () => expect(accordArtiste('Cher', 'Cheb')).toBe(0))
  it('titre : parenthèses et suite ignorées', () => {
    expect(accordTitre('Satisfaction', "(I Can't Get No) Satisfaction - Mono Version")).toBe(2)
    expect(accordTitre('Michelle', 'Michelle (Remastered 2009)')).toBe(2)
  })
  it('autre titre', () => expect(accordTitre('Michelle', 'Yesterday')).toBe(0))
  it('un seul mot commun ne suffit pas', () => expect(accordTitre('Girl', 'Girl From The North Country')).toBe(0))
})

describe('versions détournées', () => {
  const cible = { artiste: 'Adamo', titre: 'Inch Allah' }
  it.each([
    c(1, 'Inch Allah (Karaoke Version)', 'Adamo'),
    c(1, 'Inch Allah', 'Adamo', { album: 'Karaoké Hits' }),
    c(1, 'Inch Allah (Originally Performed By Adamo)', 'Adamo'),
    c(1, 'Inch Allah - Sped Up', 'Adamo'),
    c(1, 'Inch Allah (Slowed)', 'Adamo'),
    c(1, 'Inch Allah (Remix)', 'Adamo'),
    c(1, 'Inch Allah (Club Mix)', 'Adamo'),
  ])('écarte $titre / $album', (x) => {
    expect(versionDetournee(cible, x)).toBe(true)
    expect(meilleurCandidat(cible, [x])).toBeNull()
  })
  it('un remix demandé reste proposable', () => expect(proposable({ artiste: 'Adamo', titre: 'Inch Allah (Remix)' }, c(1, 'Inch Allah (Remix)', 'Adamo'))).toBe(true))
  it('un mixage officiel n’est pas un remix', () => expect(versionDetournee(cible, c(1, 'Inch Allah (2015 Mix)', 'Adamo'))).toBe(false))
  it('une reprise par un autre artiste n’est pas proposée', () => expect(meilleurCandidat(cible, [c(1, 'Inch Allah', 'Orchestre X')])).toBeNull())
  it('un autre titre du même artiste n’est pas proposé', () => expect(meilleurCandidat(cible, [c(1, 'Tombe la neige', 'Adamo')])).toBeNull())
})

describe('choix du meilleur candidat', () => {
  const cible = { artiste: 'Beatles (The)', titre: 'Michelle' }
  const base = (id: number, extra: Partial<Candidat> = {}) => c(id, 'Michelle', 'The Beatles', extra)
  it('lisible avec extrait avant la popularité', () => expect(meilleurCandidat(cible, [base(1, { jouable: false, rang: 900 }), base(2, { rang: 1 })])?.deezerId).toBe(2))
  it('album ordinaire avant compilation, même moins populaire', () => expect(meilleurCandidat(cible, [base(1, { album: 'Greatest Hits', rang: 900 }), base(2, { album: 'Rubber Soul', rang: 1 })])?.deezerId).toBe(2))
  it('album du fichier d’abord', () => expect(meilleurCandidat({ ...cible, album: 'Greatest Hits' }, [base(1, { album: 'Rubber Soul', rang: 900 }), base(2, { album: 'Greatest Hits', rang: 1 })])?.deezerId).toBe(2))
  it('à égalité, le plus populaire', () => expect(meilleurCandidat(cible, [base(1, { rang: 1 }), base(2, { rang: 900 })])?.deezerId).toBe(2))
  it('artiste exact avant artiste approchant', () => expect(meilleurCandidat(cible, [c(1, 'Michelle', 'Beatles Revival Band', { rang: 900 }), base(2)])?.deezerId).toBe(2))
  it('titre exact avant titre approchant', () => expect(meilleurCandidat({ artiste: 'X', titre: 'La poupée qui fait' }, [c(1, 'La poupée qui fait non', 'X', { rang: 900 }), c(2, 'La poupée qui fait', 'X')])?.deezerId).toBe(2))
  it('classement : proposables d’abord, détournées en dernier', () =>
    expect(classerCandidats(cible, [c(1, 'Michelle (Karaoke)', 'The Beatles', { rang: 999 }), c(2, 'Michelle', 'Autre', { rang: 500 }), base(3)]).map((x) => x.deezerId)).toEqual([3, 2, 1]))
  it('rang d’album', () => expect([rangAlbum('Revolver', 'revolver'), rangAlbum(null, 'Revolver'), rangAlbum(null, '1962-1966'), rangAlbum('', 'Best Of')]).toEqual([0, 1, 2, 2]))
  it('rien : null', () => expect(meilleurCandidat(cible, [])).toBeNull())
})

describe('chercherVersions', () => {
  const cible = { artiste: 'Adamo', titre: 'Inch Allah' }
  const faux = (reponses: Candidat[][]) => {
    const appels: string[] = []
    return { appels, f: async (q: string) => (appels.push(q), reponses[appels.length - 1] ?? []) }
  }
  it('s’arrête à la première requête qui propose', async () => {
    const x = faux([[], [c(1, 'Inch Allah', 'Adamo')]])
    expect((await chercherVersions(cible, x.f)).map((v) => v.deezerId)).toEqual([1])
    expect(x.appels).toEqual(['artist:"Adamo" track:"Inch Allah"', 'Adamo Inch Allah'])
  })
  it('continue tant que rien n’est proposable', async () => {
    const x = faux([[c(2, 'Inch Allah', 'Autre')], [], [c(1, 'Inch Allah', 'Adamo')]])
    expect((await chercherVersions(cible, x.f)).map((v) => v.deezerId)).toEqual([1, 2])
    expect(x.appels).toHaveLength(3)
  })
  it('complet : toutes les requêtes', async () => {
    const x = faux([[c(1, 'Inch Allah', 'Adamo')]])
    await chercherVersions(cible, x.f, true)
    expect(x.appels).toHaveLength(3)
  })
})

describe('cadence', () => {
  it('libre : part tout de suite', () => expect(reserverDepart(0, 1000, 130)).toEqual({ attente: 0, libre: 1130 }))
  it('occupé : attend son tour', () => expect(reserverDepart(1130, 1000, 130)).toEqual({ attente: 130, libre: 1260 }))
})

describe('déjà dans le jeu', () => {
  const index = indexerJeu([
    { id: 10, titre: 'Michelle', artiste: 'The Beatles', deezer_id: 111 },
    { id: 11, titre: 'Aline', artiste: 'Christophe', deezer_id: null },
  ])
  it('même deezer_id', () => expect(morceauDansLeJeu({ artiste: 'x', titre: 'y' }, c(111, 'z', 'w'), index)).toBe(10))
  it('même titre et artiste remis à l’endroit', () => expect(morceauDansLeJeu({ artiste: 'Beatles (The)', titre: 'michelle (Mono)' }, null, index)).toBe(10))
  it('titre et artiste de la version', () => expect(morceauDansLeJeu({ artiste: 'christof', titre: 'aline' }, c(9, 'Aline', 'Christophe'), index)).toBe(11))
  it('nouveau', () => expect(morceauDansLeJeu({ artiste: 'Adamo', titre: 'Inch Allah' }, c(9, 'Inch Allah', 'Adamo'), index)).toBeNull())
})

describe('années', () => {
  const a = (annee: number | null, total = 3, a_voir = 1) => ({ annee, total, a_voir, gardes: 1 })
  it('groupées par décennie, croissant, sans année en dernier', () => {
    const r = parDecennie([a(null), a(1971), a(1966), a(1960), a(1959)])
    expect(r.map((d) => d.libelle)).toEqual(['Années 1950', 'Années 1960', 'Années 1970', 'Sans année'])
    expect(r[1].annees.map((x) => x.annee)).toEqual([1960, 1966])
  })
  it('libellés', () => {
    expect([libelleAnnee(1966), libelleAnnee(null)]).toEqual(['1966', 'Sans année'])
    expect(phraseVus(a(1966, 30, 4))).toBe('26 / 30 vus')
    expect([phraseGardes(0), phraseGardes(1), phraseGardes(2)]).toEqual(['0 gardé', '1 gardé', '2 gardés'])
  })
  it('fait quand il ne reste rien à voir', () => expect([estFaite(a(1, 3, 0)), estFaite(a(1, 3, 1)), estFaite(a(1, 0, 0))]).toEqual([true, false, false]))
})

describe('chargement', () => {
  it('compte les lignes non vides, sans retour chariot', () => expect(lignesNonVides('a|1|x|y\r\n\r\n  \nb|2|x|z\n')).toEqual(['a|1|x|y', 'b|2|x|z']))
  it('phrases', () => {
    expect(phraseAvantChargement(7568).replace(/\s/g, ' ')).toBe('7 568 titres vont être chargés')
    expect(phraseAvantChargement(1)).toBe('1 titre va être chargé')
    expect(phraseChargee(30)).toBe('Compil chargée : 30 titres')
    expect(phraseChargee(1)).toBe('Compil chargée : 1 titre')
  })
})

describe('sélection', () => {
  const v = c(1, 'T', 'A')
  it('cocher retient la version, décocher la garde', () => {
    const e = basculerCoche(ETAT_ANNEE_VIDE, 5, v)
    expect(e).toEqual({ coches: [5], choix: { 5: v }, saisies: {} })
    expect(basculerCoche(e, 5, v)).toEqual({ coches: [], choix: { 5: v }, saisies: {} })
    expect(basculerCoche(ETAT_ANNEE_VIDE, 6, null).choix).toEqual({})
  })
  it('choisir, saisir, oublier', () => {
    let e = saisirAnnee(choisirVersion(basculerCoche(ETAT_ANNEE_VIDE, 5, v), 5, c(2, 'U', 'A')), 5, '1966')
    expect([e.choix[5].deezerId, e.saisies[5]]).toEqual([2, '1966'])
    e = oublierTitre(basculerCoche(e, 6, v), 5)
    expect(e).toEqual({ coches: [6], choix: { 6: v }, saisies: {} })
  })
  it('par année, aller-retour', () => {
    const s = avecEtat({ ouverte: '1966', annees: {} }, '1966', basculerCoche(ETAT_ANNEE_VIDE, 5, v))
    expect(lireCompilSauve(serialiserCompil(s))).toEqual(s)
    expect(etatDe(s, '1967')).toEqual(ETAT_ANNEE_VIDE)
    expect(etatDe(s, '1966').coches).toEqual([5])
    const remplace = avecEtat(s, '1966', ETAT_ANNEE_VIDE)
    expect([remplace.ouverte, remplace.annees['1966']]).toEqual(['1966', ETAT_ANNEE_VIDE])
  })
  it('effacée à la validation', () => {
    const s = { ouverte: '1966', annees: { 1966: ETAT_ANNEE_VIDE, sans: ETAT_ANNEE_VIDE } }
    expect(sansEtat(s, '1966')).toEqual({ ouverte: null, annees: { sans: ETAT_ANNEE_VIDE } })
    expect(sansEtat(s, 'sans').ouverte).toBe('1966')
    expect(serialiserCompil(SAUVE_VIDE)).toBeNull()
  })
  it('stockage abîmé', () => {
    for (const b of [null, '', 'x', '[]', '3']) expect(lireCompilSauve(b)).toEqual(SAUVE_VIDE)
    const r = lireCompilSauve(JSON.stringify({ ouverte: 'zz', annees: { zz: {}, 1966: { coches: [1, 'a'], choix: { 1: { deezerId: 'x' } }, saisies: { 1: 3 } } } }))
    expect(r).toEqual({ ouverte: null, annees: { 1966: { coches: [1], choix: {}, saisies: {} } } })
  })
  it('clés d’année', () => expect([cleAnnee(null), cleAnnee(1966), anneeDeCle('sans'), anneeDeCle('1966'), anneeDeCle('x')]).toEqual(['sans', '1966', null, 1966, undefined]))
})

describe('validation', () => {
  const index = indexerJeu([{ id: 10, titre: 'Michelle', artiste: 'The Beatles', deezer_id: 111 }])
  const titres = [t(1, 'Beatles (The)', 'Michelle'), t(2, 'Adamo', 'Inch Allah'), t(3, 'X', 'Y'), t(4, 'Z', 'W', { statut: 'garde' })]
  const versions = (id: number) => (id === 2 ? c(222, 'Inch Allah', 'Adamo') : null)
  it('à voir et traités', () => expect([aVoir(titres).map((x) => x.id), traites(titres).map((x) => x.id)]).toEqual([[1, 2, 3], [4]]))
  it('cochés gardés (morceau relié ou deezer_id), les autres écartés, les traités ignorés', () =>
    expect(planValidation(titres, { ...ETAT_ANNEE_VIDE, coches: [1, 2, 4] }, versions, index)).toEqual({ ok: true, appels: [{ id: 1, statut: 'garde', morceauId: 10 }, { id: 2, statut: 'garde', deezerId: 222 }, { id: 3, statut: 'ecarte' }] }))
  it('déjà dans le jeu avec une autre version choisie : on relie le morceau, sans créer', () =>
    expect(planValidation([titres[0]], { ...ETAT_ANNEE_VIDE, coches: [1] }, () => c(999, 'Michelle', 'The Beatles'), index)).toEqual({ ok: true, appels: [{ id: 1, statut: 'garde', morceauId: 10 }] }))
  it('coché sans version ni morceau : refusé', () => expect(planValidation(titres, { ...ETAT_ANNEE_VIDE, coches: [3] }, versions, index)).toEqual({ ok: false, sansAnnee: [], sansVersion: [3] }))
  it('titre sans année : année obligatoire s’il est coché', () => {
    const l = [t(2, 'Adamo', 'Inch Allah', { annee: null }), t(3, 'X', 'Y', { annee: null })]
    expect(planValidation(l, { ...ETAT_ANNEE_VIDE, coches: [2] }, versions, index)).toEqual({ ok: false, sansAnnee: [2], sansVersion: [] })
    expect(planValidation(l, { coches: [2], choix: {}, saisies: { 2: ' 1966 ' } }, versions, index)).toEqual({ ok: true, appels: [{ id: 2, statut: 'garde', deezerId: 222, annee: 1966 }, { id: 3, statut: 'ecarte' }] })
  })
  it('année tapée', () => expect(['1966', '66', '1899', '2101', 'abcd', undefined].map(anneeSaisie)).toEqual([1966, null, null, null, null, null]))
  it('phrase', () => {
    expect(phraseValidation([{ statut: 'garde' }, { statut: 'ecarte' }, { statut: 'ecarte' }])).toBe('1 gardé, 2 écartés')
    expect(phraseValidation([{ statut: 'garde' }, { statut: 'garde' }])).toBe('2 gardés, 0 écarté')
  })
  it('statut appliqué à un seul titre', () => {
    const r = appliquerStatut(titres, 2, 'garde', 77)
    expect(r.map((x) => [x.statut, x.morceau_id])).toEqual([['a_voir', null], ['garde', 77], ['a_voir', null], ['garde', null]])
  })
})

describe('messageCompil', () => {
  it.each([
    ['compil déjà chargée', 'La compil est déjà chargée.'],
    ['année manquante', "Année manquante : saisis l'année du titre."],
    ['TypeError: Failed to fetch', 'Connexion impossible, réessaie.'],
    ['code invalide', 'Code incorrect.'],
    ['duplicate key value violates unique constraint', 'Une erreur est survenue, réessaie.'],
    ['PGRST202', 'Une erreur est survenue, réessaie.'],
  ])('%s', (e, a) => expect(messageCompil(new Error(e))).toBe(a))
})
