// Lecture seule : plus anciennes sorties d'un même titre (recherche libre) + ISRC (les chiffres 6-7 = année d'enregistrement/attribution).
const cas = [['Great Expectation','SIENNA SPIRO'],['Nicole Kidman','ADÉLA'],['Talk To You','ANOTR'],['Jamaican (Bam Bam)','HUGEL'],['Man I Need','Olivia Dean'],['BbY WOW','KAROL G'],['Choosin\' Texas','Ella Langley'],['Te Estoy Correteando','Latin Mafia'],['Babydoll','Jamie Miller'],['Flower In A Hurricane','Justice'],['Patient Zero','Taylor Swift']]
for (const [t,a] of cas) {
  const r = await (await fetch(`https://api.deezer.com/search?q=${encodeURIComponent(t.replace(/\(.*\)/,'')+' '+a)}&limit=25`)).json()
  console.log('\n##',t,';',a)
  for (const x of r.data ?? []) { const d = await (await fetch(`https://api.deezer.com/track/${x.id}`)).json(); if (d.artist?.name?.toLowerCase()===a.toLowerCase() && d.title.toLowerCase().startsWith(t.toLowerCase().slice(0,8))) console.log(x.id,'|',d.title,'|',d.album?.title,'|',d.release_date,'|',d.isrc); await new Promise(r=>setTimeout(r,100)) }
}
