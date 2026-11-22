import { useState } from 'react'
import {
  PERIODES,
  TYPES,
  ZONES,
  basculer,
  basculerTout,
  libelleMorceaux,
  resume,
  toutCoche,
  type Selection,
} from './selectionLogic'

function Case({ libelle, coche, surChange, desactive, fort }: { libelle: string; coche: boolean; surChange: () => void; desactive: boolean; fort?: boolean }) {
  return (
    <label className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-lg ${coche ? 'bg-mist' : 'bg-gris/40'} ${fort ? 'font-titre font-semibold' : ''}`}>
      <input type="checkbox" className="h-6 w-6 accent-moss" checked={coche} onChange={surChange} disabled={desactive} />
      {libelle}
    </label>
  )
}

// Bandeau repliable en haut du jeu : résumé de la sélection, cases une fois déplié.
export function Bandeau({ selection: s, nombre, desactive, surChange }: { selection: Selection; nombre: number; desactive: boolean; surChange: (s: Selection) => void }) {
  const [ouvert, setOuvert] = useState(false)
  const idsPeriodes = PERIODES.map((p) => p.id)
  const idsTypes = TYPES.map((t) => t.id)
  const titre = `${resume(s)} — ${libelleMorceaux(nombre)}`

  if (!ouvert) {
    return (
      <button
        type="button"
        className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl bg-mist px-4 py-3 text-left font-titre font-semibold"
        onClick={() => setOuvert(true)}
        aria-expanded={false}
        data-testid="bandeau-resume"
      >
        <span>{titre}</span>
        <span aria-hidden="true">▾</span>
      </button>
    )
  }
  return (
    <section className="space-y-4 rounded-xl bg-fond-2 p-4" aria-label="Sélection des morceaux">
      <fieldset className="space-y-2">
        <legend className="mb-2 font-titre text-xl font-semibold">Zones</legend>
        <Case fort desactive={desactive} libelle="Tout" coche={toutCoche(s.zones, ZONES)} surChange={() => surChange({ ...s, zones: basculerTout(s.zones, ZONES) })} />
        {ZONES.map((z) => (
          <Case key={z} desactive={desactive} libelle={z} coche={s.zones.includes(z)} surChange={() => surChange({ ...s, zones: basculer(s.zones, ZONES, z) })} />
        ))}
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="mb-2 font-titre text-xl font-semibold">Périodes</legend>
        <Case fort desactive={desactive} libelle="Tout" coche={toutCoche(s.periodes, idsPeriodes)} surChange={() => surChange({ ...s, periodes: basculerTout(s.periodes, idsPeriodes) })} />
        {PERIODES.map((p) => (
          <Case key={p.id} desactive={desactive} libelle={p.libelle} coche={s.periodes.includes(p.id)} surChange={() => surChange({ ...s, periodes: basculer(s.periodes, idsPeriodes, p.id) })} />
        ))}
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="mb-2 font-titre text-xl font-semibold">Type</legend>
        <Case fort desactive={desactive} libelle="Tout" coche={toutCoche(s.types, idsTypes)} surChange={() => surChange({ ...s, types: basculerTout(s.types, idsTypes) })} />
        {TYPES.map((t) => (
          <Case key={t.id} desactive={desactive} libelle={t.libelle} coche={s.types.includes(t.id)} surChange={() => surChange({ ...s, types: basculer(s.types, idsTypes, t.id) })} />
        ))}
      </fieldset>
      <p className="font-titre text-xl font-semibold" aria-live="polite" data-testid="compteur-selection">
        {libelleMorceaux(nombre)}
      </p>
      {desactive && <p className="text-sm">Sélection figée pendant le chargement du morceau.</p>}
      <button type="button" className="w-full rounded-xl bg-vert-sombre px-6 py-4 font-titre text-lg font-semibold text-fond" onClick={() => setOuvert(false)}>
        Fermer
      </button>
    </section>
  )
}
