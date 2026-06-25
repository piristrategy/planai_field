'use strict';
/** GML_5000.gml — tarama / tip / ölçek regresyonu (MPYY katalog olmadan). */
const fs = require('fs');
const path = require('path');

const GML = 'd:/gml/GML_5000.gml';
if (!fs.existsSync(GML)) {
  console.log('SKIP —', GML, 'yok');
  process.exit(0);
}

const text = fs.readFileSync(GML, 'utf8');
const fn = 'GML_5000.gml';

function planGmlTipKeyFromLabel(label) {
  const n = String(label || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/İ/g, 'I').replace(/ı/g, 'i')
    .replace(/[/\\|]+/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  const parts = n.split(' ').filter((w) => w && /^[a-z0-9]/i.test(w));
  return parts.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
}

function inferScale(fileName, raw) {
  const f = String(fileName || '').toUpperCase();
  if (/5000\s*NIP/i.test(f)) return 5000;
  if (/\b5000\b/.test(f) || /(?:^|[_\-.])5000(?:[_\-.]|\.GML|$)/i.test(f)) return 5000;
  if (/nip\.v\.\d/i.test(raw) && /\b5000\b/.test(f)) return 5000;
  return null;
}

const scale = inferScale(fn, text);
const nip = /nip\.v\.\d/i.test(text);
const sporBlock = text.match(/<plan:SosyalKulturelAlan>[\s\S]*?<\/plan:SosyalKulturelAlan>/);
const tipM = sporBlock && sporBlock[0].match(/<plan:SosyalKulturelTip>([^<]+)</);
const adiM = sporBlock && sporBlock[0].match(/<plan:Adi>([^<]+)</);
const tip = tipM ? tipM[1].trim() : '';
const adi = adiM ? adiM[1].trim() : '';
const adiKey = planGmlTipKeyFromLabel(adi);

let fail = 0;
function check(ok, msg) {
  console.log(ok ? 'OK' : 'FAIL', msg);
  if (!ok) fail++;
}

check(scale === 5000, `project scale 5000 (got ${scale})`);
check(nip, 'NIP schema (nip.v)');
check(tip === 'SporAlani', `SosyalKulturelTip SporAlani (got ${tip})`);
check(adiKey === 'SporAlani', `Adi→tip ${adiKey}`);
check((text.match(/gml:Polygon/gi) || []).length >= 2, 'polygon geometry present');
check((text.match(/gml:LineString/gi) || []).length >= 30, 'ada kenarı lines present');

process.exit(fail);
