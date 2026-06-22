#!/usr/bin/env node
/**
 * Estimate exported interactive replay HTML sizes (mobile replay audit).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');

const ctx = {
  window: {},
  ExportSafety: { safeJsonInHtml: (o) => JSON.stringify(o).replace(/</g, '\\u003c') },
};
ctx.window = ctx;
vm.runInNewContext(fs.readFileSync(path.join(root, 'js/replay/FieldSafeReplay.js'), 'utf8'), ctx);
vm.runInNewContext(fs.readFileSync(path.join(root, 'js/replay/FieldCinematicReport.js'), 'utf8'), ctx);
const { FieldSafeReplay, FieldCinematicReport } = ctx;

function mockPayload(photoCount) {
  const track = {
    kind: 'track',
    label: 'GPS Route',
    path: Array.from({ length: 80 }, (_, i) => ({
      lat: 41.0 + i * 0.0001,
      lon: 29.0 + i * 0.0001,
      ts: new Date(Date.now() + i * 60000).toISOString(),
    })),
  };
  const events = [track];
  for (let i = 0; i < photoCount; i++) {
    events.push({
      kind: 'audio',
      id: 'p' + i,
      label: 'F' + (i + 1),
      lat: 41.0 + i * 0.0002,
      lon: 29.0 + i * 0.0002,
      ts: new Date(Date.now() + i * 120000).toISOString(),
      text: 'Field observation ' + i,
      imageDataUrl: 'data:image/jpeg;base64,' + 'A'.repeat(48 * 1024),
      audioDataUrl: 'data:audio/webm;base64,' + 'B'.repeat(12 * 1024),
      hasVoice: true,
      voiceDuration: 8,
    });
  }
  return {
    lang: 'en',
    projectName: 'Size audit — ' + photoCount + ' photos',
    generatedAt: new Date().toISOString(),
    inspectorName: 'Audit',
    basemapUrl: 'data:image/jpeg;base64,' + 'C'.repeat(120 * 1024),
    brandLogoUrl: '',
    bounds: { minLat: 41, maxLat: 41.01, minLon: 29, maxLon: 29.01 },
    events,
    track,
    stats: { routeKm: 1.2, durationMin: 45, photoCount, noteCount: 2, audioCount: photoCount },
  };
}

function mb(n) {
  return (n / 1048576).toFixed(2) + ' MB';
}

const assetsPath = path.join(root, 'js/replay/FieldReplayAssets.js');
const assetsRaw = fs.readFileSync(assetsPath, 'utf8');
const cinematicJsMatch = assetsRaw.match(/js:\s*"([\s\S]*)"\s*,\s*css:/);
const cinematicJsLen = cinematicJsMatch ? cinematicJsMatch[1].length : 0;

console.log('=== PlanAI Field replay export size audit ===\n');
console.log('Cinematic bundle (not embedded in portable export):', mb(cinematicJsLen));
console.log('FieldSafeReplay.js:', mb(fs.statSync(path.join(root, 'js/replay/FieldSafeReplay.js')).size));
console.log('');

for (const n of [10, 25, 50]) {
  const payload = mockPayload(n);
  const prepared = FieldCinematicReport.prepareReplayPayload(payload);
  const safePayload = JSON.stringify(prepared).replace(/</g, '\\u003c');
  const html = FieldSafeReplay.buildSafeReplayHtml(prepared, safePayload);
  console.log('--- ' + n + ' photos (mock 48KB photo + 12KB audio each) ---');
  console.log('  Total HTML:', mb(html.length));
  console.log('  Payload JSON (approx):', mb(safePayload.length));
  console.log('  Mock media embedded:', mb(n * (48 + 12) * 1024));
  console.log('');
}

console.log('Note: real exports vary with GPS point count, basemap JPEG, and voice length.');
