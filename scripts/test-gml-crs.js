const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ctx = { console };
ctx.self = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('js/spatial/TurkeyPlaceIndex.js', 'utf8'), ctx);
vm.runInContext(fs.readFileSync('js/spatial/TurkeyCrs.js', 'utf8'), ctx);
vm.runInContext(fs.readFileSync('js/spatial/PlanGmlCrs.js', 'utf8'), ctx);
eval('var module={exports:{}};' + fs.readFileSync('libs/proj4.js', 'utf8'));
ctx.proj4 = module.exports;

function srsVotes(text) {
  const votes = {};
  const re = /srsName="EPSG:(\d+)"/gi;
  let m;
  while ((m = re.exec(text))) {
    const c = +m[1];
    votes[c] = (votes[c] || 0) + 1;
  }
  return votes;
}

const CASES = [
  ['çanakkale.gml', 25.5, 27.5],
  ['1000 (1).gml', 27.5, 29.5],
  ['MUGLA1000gml.gml', 27.5, 29.5],
  ['HİRFANLI1000 (2).gml', 33, 34.5],
  ['KUTAHYA1000_gml.gml', 29, 31],
  ['KARS25000_GML.gml', 42, 44],
  ['SANLİURFA1000 (2).gml', 38, 40],
];

let fail = 0;
for (const [file, minLon, maxLon] of CASES) {
  const fp = path.join('d:/gml', file);
  if (!fs.existsSync(fp)) { console.log('SKIP', file); continue; }
  const text = fs.readFileSync(fp, 'utf8');
  const cm = text.match(/<gml:coordinates[^>]*>([^<]+)</i);
  const tagM = text.match(/srsName="EPSG:(\d+)"/i);
  const tag = tagM ? +tagM[1] : null;
  const nums = cm[1].trim().split(/[\s,]+/).map(Number);
  const coord = { e: nums[0], n: nums[1] };
  const votes = srsVotes(text);
  const epsg = ctx.PlanGmlCrs.resolvePlanGmlEpsg([coord], tag, text, null, votes);
  const g = ctx.TurkeyCrs.reprojectToWgs84(coord.e, coord.n, epsg);
  const ok = g && g.lon >= minLon && g.lon <= maxLon;
  console.log((ok ? 'OK' : 'FAIL'), file, 'tag', tag, '->', epsg, 'lon', g?.lon?.toFixed(3));
  if (!ok) fail++;
  if (file.includes('SANL')) {
    const nameHint = ctx.TurkeyPlaceIndex.geoHintFromFileName(file);
    const epsgGps = ctx.PlanGmlCrs.resolvePlanGmlEpsg(
      [coord], tag, text, { lat: 37.18, lon: 33.22 }, votes, nameHint);
    const gGps = ctx.TurkeyCrs.reprojectToWgs84(coord.e, coord.n, epsgGps);
    const okGps = gGps && gGps.lon >= minLon && gGps.lon <= maxLon;
    console.log((okGps ? 'OK' : 'FAIL'), file + ' (Karaman GPS + name hint)', '->', epsgGps, 'lon', gGps?.lon?.toFixed(3));
    if (!okGps) fail++;
  }
}
process.exit(fail);
