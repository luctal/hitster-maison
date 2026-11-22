import { useEffect, useMemo, useState } from 'react'
import type { Morceau } from './types'
import {
  PERIODES,
  ZONES,
  basculer,
  basculerTout,
  filtrer,
  restaurerSelection,
  serialiserSelection,
  toutCoche,
  type Selection,
} from './selectionLogic'

const CLE_SELECTION = 'hm_selection'

function lire(): string | null {
  try {
    return localStorage.getItem(CLE_SELECTION)
  } catch {
    return null
  }
}
function ecrire(s: Selection) {
  try {
    localStorage.setItem(CLE_SELECTION, serialiserSelection(s))
  } catch {
    /* stockage indisponible : le choix reste en mémoire */
  }
}

function Case({ libelle, coche, surChange, fort }: { libelle: string; coche: boolean; surChange: () => void; fort?: boolean }) {
  return (
    <label className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-lg ${coche ? 'bg-mist' : 'bg-gris/40'} ${fort ? 'font-titre font-semibold' : ''}`}>
      <input type="checkbox" className="h-6 w-6 accent-moss" checked={coche} onChange={surChange} />
      {libelle}
    </label>
  )
}

export function Selection_({ morceaux, surJouer }: { morceaux: Morceau[]; surJouer: (liste: Morceau[]) => void }) {
  const [s, setS] = useState<Selection>(() => restaurerSelection(lire()))
  useEffect(() => ecrire(s), [s])
  const liste = useMemo(() => filtrer(morceaux, s), [morceaux, s])
  const idsPeriodes = PERIODES.map((p) => p.id)

  return (
    <section className="space-y-6">
      <fieldset className="space-y-2">
        <legend className="mb-2 font-titre text-xl font-semibold">Zones</legend>
        <Case fort libelle="Tout" coche={toutCoche(s.zones, ZONES)} surChange={() => setS({ ...s, zones: basculerTout(s.zones, ZONES) })} />
        {ZONES.map((z) => (
          <Case key={z} libelle={z} coche={s.zones.includes(z)} surChange={() => setS({ ...s, zones: basculer(s.zones, ZONES, z) })} />
        ))}
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="mb-2 font-titre text-xl font-semibold">Périodes</legend>
        <Case fort libelle="Tout" coche={toutCoche(s.periodes, idsPeriodes)} surChange={() => setS({ ...s, periodes: basculerTout(s.periodes, idsPeriodes) })} />
        {PERIODES.map((p) => (
          <Case key={p.id} libelle={p.libelle} coche={s.periodes.includes(p.id)} surChange={() => setS({ ...s, periodes: basculer(s.periodes, idsPeriodes, p.id) })} />
        ))}
      </fieldset>
      <p className="font-titre text-xl font-semibold" aria-live="polite" data-testid="compteur-selection">
        {liste.length} morceaux
      </p>
      <button
        type="button"
        className="w-full rounded-xl bg-vert-sombre px-6 py-4 font-titre text-lg font-semibold text-fond disabled:opacity-40 sm:w-auto"
        disabled={liste.length === 0}
        onClick={() => surJouer(liste)}
      >
        Jouer
      </button>
    </section>
  )
}
