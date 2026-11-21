// HM1 : mesure JSONP Deezer dans un vrai navigateur (Chromium). Lecture seule.
import http from 'node:http'
import { createRequire } from 'node:module'
const require = createRequire(process.env.PW_DIR + '/')
const { chromium } = require('playwright-core')

const SUPA = 'https://ymzlfericpyccsqmmcps.supabase.co'
const KEY = 'sb_publishable_2rL0V4hDIlau2tBKozIcPQ_5BOI-EUI'
const rows = await (await fetch(`${SUPA}/rest/v1/morceaux?select=id,titre,artiste,deezer_id&deezer_id=not.is.null&order=id&limit=5`, { headers: { apikey: KEY } })).json()

const page = `<!doctype html><meta charset=utf-8><body><audio id=a></audio><script>
let n=0
window.jsonp=(url,ms=8000)=>new Promise((res,rej)=>{const cb='cb'+(n++);const s=document.createElement('script');
 const t=setTimeout(()=>{cleanup();rej(new Error('timeout'))},ms)
 function cleanup(){clearTimeout(t);delete window[cb];s.remove()}
 window[cb]=d=>{cleanup();res(d)};s.onerror=()=>{cleanup();rej(new Error('script error'))}
 s.src=url+(url.includes('?')?'&':'?')+'output=jsonp&callback='+cb;document.head.appendChild(s)})
window.play=(src)=>new Promise((res)=>{const a=document.getElementById('a');a.src=src;
 const t=setTimeout(()=>res({ok:false,raison:'timeout'}),10000)
 a.onerror=()=>{clearTimeout(t);res({ok:false,raison:'erreur media'})}
 a.play().then(()=>{const iv=setInterval(()=>{if(a.currentTime>1){clearInterval(iv);clearTimeout(t);a.pause();res({ok:true,t:a.currentTime})}},200)}).catch(e=>{clearTimeout(t);res({ok:false,raison:String(e)})})})
</script>`
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(page) }).listen(0)
const port = srv.address().port
const b = await chromium.launch({ executablePath: process.env.CHROME_BIN, args: ['--autoplay-policy=no-user-gesture-required'] })
const p = await b.newPage()
await p.goto(`http://localhost:${port}/`)
const out = []
// controle : fetch direct (attendu : echec CORS)
const f = await p.evaluate(() => fetch('https://api.deezer.com/track/3133738').then(() => 'ok', e => 'echec: ' + e.message))
out.push({ test: 'fetch direct (controle CORS)', attendu: 'echec', mesure: f, verdict: f.startsWith('echec') ? 'OK' : 'ECART' })
for (const r of rows) {
  let t
  try { t = await p.evaluate(u => jsonp(u), `https://api.deezer.com/track/${r.deezer_id}`) } catch (e) { out.push({ test: `track ${r.deezer_id}`, attendu: 'JSONP repond', mesure: e.message, verdict: 'KO' }); continue }
  const okT = t && t.id === r.deezer_id
  out.push({ test: `track ${r.deezer_id} (${r.artiste} - ${r.titre})`, attendu: 'repond, id egal', mesure: t.error ? JSON.stringify(t.error) : `id=${t.id} readable=${t.readable}`, verdict: okT ? 'OK' : 'KO' })
  const hasP = !!(t.preview && t.preview.length)
  out.push({ test: `  preview ${r.deezer_id}`, attendu: 'non vide', mesure: hasP ? 'non vide' : 'vide', verdict: hasP ? 'OK' : 'KO' })
  if (hasP) { const pl = await p.evaluate(u => play(u), t.preview); out.push({ test: `  lecture ${r.deezer_id}`, attendu: 'joue > 1 s', mesure: pl.ok ? `joue ${pl.t.toFixed(1)} s` : pl.raison, verdict: pl.ok ? 'OK' : 'KO' }) }
}
for (const r of rows) {
  const variantes = {
    'strict artist+track': `artist:"${r.artiste}" track:"${r.titre}"`,
    'libre titre artiste': `${r.titre} ${r.artiste}`,
  }
  for (const [nom, q] of Object.entries(variantes)) {
    try {
      const s = await p.evaluate(u => jsonp(u), `https://api.deezer.com/search?q=${encodeURIComponent(q)}`)
      const n = s.data ? s.data.length : -1
      const trouve = n > 0 && s.data.some(d => d.id === r.deezer_id)
      out.push({ test: `search ${nom} (${r.titre})`, attendu: '>= 1 resultat', mesure: `${n} resultats, id attendu present: ${trouve}`, verdict: n > 0 ? 'OK' : 'KO' })
    } catch (e) { out.push({ test: `search ${nom}`, attendu: 'repond', mesure: e.message, verdict: 'KO' }) }
  }
}
console.log('| test | attendu | mesure | verdict |\n|---|---|---|---|')
for (const o of out) console.log(`| ${o.test} | ${o.attendu} | ${o.mesure} | ${o.verdict} |`)
await b.close(); srv.close()
process.exit(out.some(o => o.verdict !== 'OK') ? 1 : 0)
