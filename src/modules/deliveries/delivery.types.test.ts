import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ALLOWED_TRANSITIONS, DELIVERY_STATUSES, canTransition } from './delivery.types'

/** Matrice de référence — toute paire absente d'ici doit être refusée. */
const EXPECTED_ALLOWED = new Set([
  'PENDING>ACCEPTED',
  'PENDING>CANCELLED',
  'ACCEPTED>IN_PROGRESS',
  'ACCEPTED>CANCELLED',
  'IN_PROGRESS>DELIVERED',
  'IN_PROGRESS>CANCELLED',
])

describe('workflow livraison', () => {
  it('couvre les 25 combinaisons de statuts sans surprise', () => {
    for (const from of DELIVERY_STATUSES) {
      for (const to of DELIVERY_STATUSES) {
        const expected = EXPECTED_ALLOWED.has(`${from}>${to}`)
        assert.equal(
          canTransition(from, to),
          expected,
          `${from} → ${to} devrait être ${expected ? 'autorisé' : 'refusé'}`,
        )
      }
    }
  })

  it('interdit explicitement les cas cités par le cahier des charges', () => {
    assert.equal(canTransition('DELIVERED', 'ACCEPTED'), false)
    assert.equal(canTransition('DELIVERED', 'IN_PROGRESS'), false)
    assert.equal(canTransition('CANCELLED', 'ACCEPTED'), false)
  })

  it('rend DELIVERED et CANCELLED terminaux', () => {
    assert.deepEqual(ALLOWED_TRANSITIONS.DELIVERED, [])
    assert.deepEqual(ALLOWED_TRANSITIONS.CANCELLED, [])
  })

  it('ne laisse aucun statut hors de la table', () => {
    for (const status of DELIVERY_STATUSES) {
      assert.ok(Array.isArray(ALLOWED_TRANSITIONS[status]), `${status} absent de la table`)
    }
  })
})
