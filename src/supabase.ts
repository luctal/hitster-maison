import { createClient } from '@supabase/supabase-js'

// Clé publique (publishable), faite pour être dans la page : lecture des lignes actives seulement.
const URL_SUPABASE = 'https://ymzlfericpyccsqmmcps.supabase.co'
const CLE_PUBLIQUE = 'sb_publishable_2rL0V4hDIlau2tBKozIcPQ_5BOI-EUI'

export const supabase = createClient(URL_SUPABASE, CLE_PUBLIQUE)
