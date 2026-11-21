import { describe, expect, it } from 'vitest'
import { MSG_CODE_INCORRECT, MSG_RESEAU, traduireErreur } from './erreursLogic'

describe('traduireErreur', () => {
  it('traduit « code invalide »', () => {
    expect(traduireErreur(new Error('code invalide'))).toBe(MSG_CODE_INCORRECT)
    expect(traduireErreur({ message: 'Erreur : code invalide (P0001)' })).toBe('Code incorrect.')
  })
  it.each(['Failed to fetch', 'NetworkError when attempting to fetch resource.', 'timeout', 'script error', 'Load failed'])('réseau : %s', (m) => {
    expect(traduireErreur(new TypeError(m))).toBe('Connexion impossible, réessaie.')
    expect(MSG_RESEAU).toBe('Connexion impossible, réessaie.')
  })
  it('repli sur le code brut si inconnu', () => {
    expect(traduireErreur(new Error('PGRST999'))).toBe('PGRST999')
  })
  it('erreur sans message : message réseau', () => {
    expect(traduireErreur(undefined)).toBe(MSG_RESEAU)
  })
})
