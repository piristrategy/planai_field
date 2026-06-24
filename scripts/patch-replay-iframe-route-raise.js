/**
 * Patch FieldReplayAssets.js — raise route layers above satellite raster in iframe preview.
 */
const fs = require('fs');
const path = require('path');

const assetsPath = path.join(__dirname, '../js/replay/FieldReplayAssets.js');
let s = fs.readFileSync(assetsPath, 'utf8');
const before = s;

const raiseFn = 'window.__PLANAI_RAISE_ROUTE__=function(m){if(!m)return;try{var ids=["route-progress-line","route-line","route-glow"];for(var ri=0;ri<ids.length;ri++){if(m.getLayer(ids[ri]))m.moveLayer(ids[ri]);}}catch(e){}},';
const raiseCall = 'try{window.__PLANAI_RAISE_ROUTE__&&window.__PLANAI_RAISE_ROUTE__(Y);}catch(e){}';

if (!s.includes('__PLANAI_RAISE_ROUTE__')) {
  s = s.replace(
    'return P.current=Y,Y.on(\\"load\\",()=>{',
    `return P.current=Y,${raiseFn}Y.on(\\"load\\",()=>{`,
  );
}

const routeLineEnd = 'paint:{\\"line-color\\":\\"#27ae60\\",\\"line-width\\":4,\\"line-opacity\\":.95}})';
if (s.includes(routeLineEnd) && !s.includes(raiseCall)) {
  s = s.replace(routeLineEnd, routeLineEnd + raiseCall);
}

const progressLayer = 'Z.addLayer({id:\\"route-progress-line\\",type:\\"line\\",source:\\"route-progress\\",paint:{\\"line-color\\":\\"#f9d71c\\",\\"line-width\\":5,\\"line-opacity\\":1}})';
if (s.includes(progressLayer) && !s.includes('__PLANAI_RAISE_ROUTE__(Z)')) {
  s = s.replace(
    progressLayer,
    progressLayer + 'try{window.__PLANAI_RAISE_ROUTE__&&window.__PLANAI_RAISE_ROUTE__(Z);}catch(e){}',
  );
}

if (s === before) {
  console.warn('FieldReplayAssets: iframe route raise patch — no changes applied');
} else {
  fs.writeFileSync(assetsPath, s);
  console.log('Patched FieldReplayAssets.js for iframe route layer raise');
}
