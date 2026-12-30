// Writes src/scene/land.json from Natural Earth 1:110m (public domain). Run: node scripts/land.mjs
import fs from 'node:fs';
import { feature } from 'topojson-client';
const atlas = JSON.parse(fs.readFileSync(new URL('../node_modules/world-atlas/land-110m.json', import.meta.url)));
const f = feature(atlas, atlas.objects.land), polys = (f.features ?? [f]).flatMap(x => x.geometry.type === 'Polygon' ? [x.geometry.coordinates] : x.geometry.coordinates);

const round = r => r.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
/** Make longitudes continuous where a ring jumps across the date line. */
const unwrap = r => { let off = 0; return r.map(([x, y], i) => { if (i) { const d = x - r[i - 1][0]; if (d > 180) off -= 360; if (d < -180) off += 360; } return [x + off, y]; }); };
/** Keep the part of a ring with lo <= longitude <= hi. */
function clip(r, lo, hi) {
  for (const [edge, keep] of [[lo, x => x >= lo], [hi, x => x <= hi]]) {
    const out = [];
    r.forEach((b, i) => {
      const a = r[(i || r.length) - 1];
      if (keep(a[0]) !== keep(b[0])) out.push([edge, a[1] + (b[1] - a[1]) * (edge - a[0]) / (b[0] - a[0])]);
      if (keep(b[0])) out.push(b);
    });
    r = out;
  }
  return r;
}
const land = polys.filter(p => Math.max(...p[0].map(c => c[1])) > -58).flatMap(p => { // no Antarctica
  const rings = p.map(unwrap);
  return [-360, 0, 360].map(s => rings.map(r => round(clip(r.map(([x, y]) => [x + s, y]), -180, 180))).filter(r => r.length > 3)).filter(q => q.length);
});
fs.writeFileSync(new URL('../src/scene/land.json', import.meta.url), JSON.stringify(land));
const jump = land.flat().filter(r => r.some(([x], i) => i && Math.abs(x - r[i - 1][0]) > 90)).length;
console.log(land.length, 'polygons', land.flat(2).length, 'points', jump, 'rings with a jump');
