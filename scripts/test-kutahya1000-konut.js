'use strict';
/** KUTAHYA1000_gml.gml — UIP plan:Konut + KonutTip eşlemesi regresyonu. */
const fs = require('fs');
const path = require('path');

const GML = 'd:/gml/KUTAHYA1000_gml.gml';
const BUNDLE = path.join(__dirname, '../mpyy/mpyy_catalog_bundle.json');
if (!fs.existsSync(GML)) {
  console.log('SKIP —', GML, 'yok');
  process.exit(0);
}

const text = fs.readFileSync(GML, 'utf8');
const fn = 'KUTAHYA1000_gml.gml';

function inferScale(fileName, raw) {
  const f = String(fileName || '').toUpperCase();
  if (/uip\.v\.\d/i.test(raw)) return 1000;
  if (/\b1000\b/.test(f) || /1000\s*UIP/i.test(f) || /(?:^|[_\-.])1000(?:[_\-.]|\.GML|$)/i.test(f)) return 1000;
  if (/[A-Z]1000(?:[_\-.]|\.GML|$)/i.test(f)) return 1000;
  return null;
}

function subClassToTipKey(sub) {
  const n = String(sub || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/İ/g, 'I').replace(/ı/g, 'i')
    .replace(/[/\\|]+/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  const parts = n.split(' ').filter((w) => w && /^[a-z0-9]/i.test(w));
  return parts.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
}

const TIP_ALIASES = {
  GelismeKonut: 'GelismeKonutAlani',
  YerlesikKonut: 'YerlesikKonutAlani',
};

function catalogLookup(bundle, featureType, tip, planLevel) {
  const byKey = new Map();
  const put = (k, rec) => { if (!byKey.has(k)) byKey.set(k, rec); };
  for (const [plan, slice] of Object.entries(bundle.byPlanLevel || {})) {
    (slice.landUses || []).forEach((rec) => {
      const tipKey = subClassToTipKey(rec.detailSubClass || rec.sketchLayerName || '');
      if (tipKey) put(`${plan}|tip:${tipKey}`, rec);
    });
  }
  const ft = String(featureType || '').replace(/^.*:/, '');
  const t = String(tip || '').trim();
  const alias = TIP_ALIASES[t] || t;
  const keys = [
    `${planLevel}|${ft}|${alias}`,
    `${planLevel}|${ft}|${t}`,
    `${planLevel}|tip:${alias}`,
    `${planLevel}|tip:${t}`,
  ];
  for (let i = 0; i < keys.length; i++) {
    const hit = byKey.get(keys[i]);
    if (hit) return hit;
  }
  return null;
}

const scale = inferScale(fn, text);
const uip = /uip\.v\.\d/i.test(text);
const konutN = (text.match(/<plan:Konut\b/g) || []).length;
const gelismeN = (text.match(/<plan:KonutTip>GelismeKonut<\/plan:KonutTip>/g) || []).length;
const yerlesikN = (text.match(/<plan:KonutTip>YerlesikKonut<\/plan:KonutTip>/g) || []).length;
const turizmN = (text.match(/<plan:TurizmAlani\b/g) || []).length;

const bundle = JSON.parse(fs.readFileSync(BUNDLE, 'utf8'));
const gelismeRec = catalogLookup(bundle, 'Konut', 'GelismeKonut', 'UIP');
const yerlesikRec = catalogLookup(bundle, 'Konut', 'YerlesikKonut', 'UIP');

let fail = 0;
function check(ok, msg) {
  console.log(ok ? 'OK' : 'FAIL', msg);
  if (!ok) fail++;
}

check(scale === 1000, `project scale 1000 (got ${scale})`);
check(uip, 'UIP schema (uip.v)');
check(konutN >= 50, `plan:Konut features >= 50 (got ${konutN})`);
check(gelismeN >= 20, `GelismeKonut tips >= 20 (got ${gelismeN})`);
check(yerlesikN >= 5, `YerlesikKonut tips >= 5 (got ${yerlesikN})`);
check(turizmN >= 10, `TurizmAlani present (got ${turizmN})`);
check(gelismeRec && /GELIŞME KONUT/i.test(gelismeRec.detailSubClass || ''), 'catalog GelismeKonut → GELIŞME KONUT ALANI');
check(yerlesikRec && /YERLEŞIK KONUT/i.test(yerlesikRec.detailSubClass || ''), 'catalog YerlesikKonut → YERLEŞIK KONUT ALANI');
check(gelismeRec?.fillHex === '#fffa26', `Gelişme konut fill #fffa26 (got ${gelismeRec?.fillHex})`);
check(yerlesikRec?.fillHex === '#8c541a', `Yerleşik konut fill #8c541a (got ${yerlesikRec?.fillHex})`);

process.exit(fail);
