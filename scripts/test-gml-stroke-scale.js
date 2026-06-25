'use strict';
/** MPYY çizgi kalınlığı zoom'dan bağımsız kalmalı (kağıt mm → sabit ekran px). */
const SCREEN_DPI = 96;
function paperMmToScreenPx(mm) {
  return Math.max(0.75, mm * (SCREEN_DPI / 25.4));
}
function ctxLineWidth(screenPx, scale) {
  return screenPx / Math.max(0.05, scale);
}

let fail = 0;
for (const scale of [0.75, 6.81, 23.2]) {
  const screenPx = paperMmToScreenPx(0.18);
  const onScreen = ctxLineWidth(screenPx, scale) * scale;
  const ok = Math.abs(onScreen - screenPx) < 0.01;
  console.log((ok ? 'OK' : 'FAIL'), `scale=${scale}`, `screen=${onScreen.toFixed(2)}px (want ${screenPx.toFixed(2)})`);
  if (!ok) fail++;
}
process.exit(fail);
