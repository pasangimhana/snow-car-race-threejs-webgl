// GitHub takes no file above 100 MB, so the big ones lie here in pieces (name.0, name.1, ...) and are joined while loading
const PIECES = {"data/cockpit.bin": 2, "data/peaks.bin": 2, "data/plants.bin": 3, "data/plants_full.bin": 4}
export const pull = async f => { const n = PIECES[f]; if (!n) return fetch(f); const r = await Promise.all(Array.from({ length: n }, (_, i) => fetch(`${f}.${i}`))); for (const q of r) if (!q.ok) throw new Error('file missing: ' + q.url); return new Response(new Blob(await Promise.all(r.map(q => q.blob())))) }
