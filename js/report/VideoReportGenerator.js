'use strict';
/**
 * PlanAI Field — MP4/WebM video report (route replay + photos + video notes).
 * Universal playback on phones/tablets; compact 720p export.
 */
const VideoReportGenerator = (function () {
  const W = 1280;
  const H = 720;
  const FPS = 24;
  const VIDEO_BPS = 2200000;
  const MAX_TOTAL_SEC = 180;
  const MAX_VIDEO_CLIP_SEC = 8;
  const MAX_PHOTO_EVENTS = 12;
  const MAX_VIDEO_EVENTS = 6;

  function pickVideoMime() {
    const types = [
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    for (let i = 0; i < types.length; i++) {
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(types[i])) return types[i];
    }
    return '';
  }

  function videoExtFromMime(mime) {
    return mime && mime.indexOf('mp4') >= 0 ? '.mp4' : '.webm';
  }

  function waitMs(ms) {
    return new Promise(r => setTimeout(r, ms));
  }

  function loadImage(src) {
    return new Promise(resolve => {
      if (!src) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function projPt(lat, lon, bounds) {
    return {
      x: ((lon - bounds.minLon) / (bounds.maxLon - bounds.minLon || 1)) * W,
      y: ((bounds.maxLat - lat) / (bounds.maxLat - bounds.minLat || 1)) * H,
    };
  }

  function drawBasemapCover(ctx, img, bounds) {
    if (!img) return;
    ctx.drawImage(img, 0, 0, W, H);
  }

  function drawPath(ctx, path, bounds, upto) {
    if (!path || path.length < 2) return;
    const end = Math.max(1, Math.min(path.length, Math.ceil(upto)));
    ctx.beginPath();
    for (let i = 0; i < end; i++) {
      const p = projPt(path[i].lat, path[i].lon, bounds);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = 'rgba(21, 101, 192, 0.92)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function drawMarker(ctx, lat, lon, bounds) {
    const p = projPt(lat, lon, bounds);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#40c057';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function wrapLines(ctx, text, maxW) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    words.forEach(w => {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = w;
      } else line = test;
    });
    if (line) lines.push(line);
    return lines.slice(0, 6);
  }

  function drawTopBar(ctx, title, sub, tr) {
    ctx.fillStyle = 'rgba(12, 18, 26, 0.88)';
    ctx.fillRect(0, 0, W, 56);
    ctx.fillStyle = '#e8eef4';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(title || 'PlanAI Field', 18, 34);
    if (sub) {
      ctx.fillStyle = '#8a96a6';
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillText(sub, W - ctx.measureText(sub).width - 18, 34);
    }
    ctx.fillStyle = 'rgba(64, 192, 87, 0.85)';
    ctx.fillRect(0, 54, W, 2);
  }

  function drawIntro(ctx, seg, logo, tr) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0f1a28');
    g.addColorStop(1, '#1a3358');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (logo) {
      const sz = 88;
      ctx.drawImage(logo, (W - sz) / 2, H * 0.18, sz, sz);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8eef4';
    ctx.font = 'bold 42px system-ui, sans-serif';
    const title = seg.title || (tr ? 'Saha İncelemesi' : 'Field Inspection');
    ctx.fillText(title.length > 42 ? title.slice(0, 40) + '…' : title, W / 2, H * 0.42);
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillStyle = '#9ab0c8';
    const s = seg.stats || {};
    const line1 = tr
      ? `${(s.routeKm || 0).toFixed(1)} km · ${s.photoCount || 0} foto · ${s.videoNoteCount || 0} video not`
      : `${(s.routeKm || 0).toFixed(1)} km · ${s.photoCount || 0} photos · ${s.videoNoteCount || 0} video notes`;
    ctx.fillText(line1, W / 2, H * 0.5);
    ctx.font = '500 16px system-ui, sans-serif';
    ctx.fillStyle = '#40c057';
    ctx.fillText(tr ? 'PlanAI Field — Video Rapor' : 'PlanAI Field — Video Report', W / 2, H * 0.58);
    ctx.textAlign = 'left';
  }

  function drawOutro(ctx, tr) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1a3358');
    g.addColorStop(1, '#0f1a28');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#40c057';
    ctx.font = 'bold 32px system-ui, sans-serif';
    ctx.fillText(tr ? 'İnceleme Özeti' : 'Inspection Summary', W / 2, H * 0.46);
    ctx.fillStyle = '#9ab0c8';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('PlanAI Field · PiriStrategy', W / 2, H * 0.54);
    ctx.textAlign = 'left';
  }

  function drawPhotoSlide(ctx, seg, img, tr) {
    ctx.fillStyle = '#0f1a28';
    ctx.fillRect(0, 0, W, H);
    drawTopBar(ctx, seg.event?.label || (tr ? 'Fotoğraf' : 'Photo'), '', tr);
    if (img) {
      const pad = 24;
      const top = 72;
      const boxW = W - pad * 2;
      const boxH = H - top - pad - 60;
      const scale = Math.min(boxW / img.width, boxH / img.height, 1);
      const dw = img.width * scale;
      const dh = img.height * scale;
      const dx = (W - dw) / 2;
      const dy = top + (boxH - dh) / 2;
      ctx.fillStyle = '#1a2838';
      ctx.fillRect(dx - 4, dy - 4, dw + 8, dh + 8);
      ctx.drawImage(img, dx, dy, dw, dh);
    }
    const cap = seg.event?.text || '';
    if (cap) {
      ctx.fillStyle = 'rgba(12, 18, 26, 0.9)';
      ctx.fillRect(0, H - 56, W, 56);
      ctx.fillStyle = '#e8eef4';
      ctx.font = '600 16px system-ui, sans-serif';
      const lines = wrapLines(ctx, cap, W - 36);
      lines.slice(0, 2).forEach((ln, i) => ctx.fillText(ln, 18, H - 28 + i * 18));
    }
  }

  function drawNoteSlide(ctx, seg, tr) {
    ctx.fillStyle = '#0f1a28';
    ctx.fillRect(0, 0, W, H);
    drawTopBar(ctx, seg.event?.label || (tr ? 'Not' : 'Note'), '', tr);
    ctx.fillStyle = '#e8eef4';
    ctx.font = '600 24px system-ui, sans-serif';
    const lines = wrapLines(ctx, seg.event?.text || '—', W - 80);
    lines.forEach((ln, i) => ctx.fillText(ln, 40, 120 + i * 34));
  }

  function drawRouteFrame(ctx, seg, t, basemap, bounds) {
    const path = seg.path || [];
    if (path.length < 2) {
      ctx.fillStyle = '#1a2838';
      ctx.fillRect(0, 0, W, H);
      return;
    }
    const prog = t * (path.length - 1);
    const i0 = Math.floor(prog);
    const frac = prog - i0;
    const i1 = Math.min(path.length - 1, i0 + 1);
    const lat = path[i0].lat + (path[i1].lat - path[i0].lat) * frac;
    const lon = path[i0].lon + (path[i1].lon - path[i0].lon) * frac;
    const span = 0.0016;
    const view = {
      minLat: lat - span,
      maxLat: lat + span,
      minLon: lon - span * 1.2,
      maxLon: lon + span * 1.2,
    };
    ctx.fillStyle = '#1a2838';
    ctx.fillRect(0, 0, W, H);
    if (basemap && bounds) {
      const sx = ((view.minLon - bounds.minLon) / (bounds.maxLon - bounds.minLon || 1)) * W;
      const sy = ((bounds.maxLat - view.maxLat) / (bounds.maxLat - bounds.minLat || 1)) * H;
      const sw = ((view.maxLon - view.minLon) / (bounds.maxLon - bounds.minLon || 1)) * W;
      const sh = ((view.maxLat - view.minLat) / (bounds.maxLat - bounds.minLat || 1)) * H;
      ctx.drawImage(basemap, sx, sy, sw, sh, 0, 0, W, H);
    }
    drawPath(ctx, path, view, prog + 1);
    drawMarker(ctx, lat, lon, view);
    drawTopBar(ctx, seg.label || 'GPS', seg.kmLabel || '', seg.tr);
  }

  function buildSegments(payload) {
    const tr = payload.lang === 'tr';
    const stats = payload.stats || {};
    const segments = [];
    let total = 0;
    const add = seg => {
      if (total + seg.duration > MAX_TOTAL_SEC) return false;
      segments.push(seg);
      total += seg.duration;
      return true;
    };

    add({
      type: 'intro',
      duration: 3.5,
      title: payload.projectName,
      stats,
      tr,
    });

    const path = payload.track?.path || [];
    if (path.length >= 2) {
      const km = stats.routeKm || 0;
      const dur = Math.min(42, Math.max(14, path.length * 0.06 + km * 8));
      add({
        type: 'route',
        duration: dur,
        path,
        bounds: payload.bounds || payload.geoBounds,
        label: tr ? 'GPS Rotası' : 'GPS Route',
        kmLabel: km.toFixed(1) + ' km',
        tr,
      });
    }

    const events = (payload.events || []).filter(e =>
      e && ['photo', 'videoNote', 'note'].includes(e.kind),
    );
    let photoN = 0;
    let videoN = 0;
    events.forEach(ev => {
      if (ev.kind === 'photo' && ev.imageDataUrl && photoN < MAX_PHOTO_EVENTS) {
        if (add({ type: 'photo', duration: 2.8, event: ev, tr })) photoN++;
      } else if (ev.kind === 'videoNote' && ev.videoDataUrl && videoN < MAX_VIDEO_EVENTS) {
        const d = Math.min(MAX_VIDEO_CLIP_SEC, Math.max(3, ev.duration || 5));
        if (add({ type: 'videoClip', duration: d, event: ev, tr })) videoN++;
      } else if (ev.kind === 'note' && ev.text) {
        add({ type: 'note', duration: 3.2, event: ev, tr });
      }
    });

    add({ type: 'outro', duration: 2.5, tr });
    return segments;
  }

  async function prepareAssets(payload) {
    const basemap = await loadImage(payload.basemapUrl || '');
    const logo = await loadImage(payload.brandLogoUrl || '');
    const photoCache = new Map();
    const events = (payload.events || []);
    for (const ev of events) {
      if (ev.kind === 'photo' && ev.imageDataUrl && !photoCache.has(ev.id)) {
        photoCache.set(ev.id, await loadImage(ev.imageDataUrl));
      }
    }
    return { basemap, logo, photoCache };
  }

  async function renderVideoClipFrame(ctx, video, seg, localT, tr) {
    ctx.fillStyle = '#0f1a28';
    ctx.fillRect(0, 0, W, H);
    drawTopBar(ctx, seg.event?.label || (tr ? 'Video Not' : 'Video Note'), '', tr);
    const pad = 20;
    const top = 68;
    const boxW = W - pad * 2;
    const boxH = H - top - pad - 48;
    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 360;
    const scale = Math.min(boxW / vw, boxH / vh);
    const dw = vw * scale;
    const dh = vh * scale;
    const dx = (W - dw) / 2;
    const dy = top + (boxH - dh) / 2;
    try {
      ctx.drawImage(video, dx, dy, dw, dh);
    } catch (_) {}
    const cap = seg.event?.text || '';
    if (cap) {
      ctx.fillStyle = 'rgba(12, 18, 26, 0.92)';
      ctx.fillRect(0, H - 44, W, 44);
      ctx.fillStyle = '#e8eef4';
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillText(cap.length > 80 ? cap.slice(0, 78) + '…' : cap, 18, H - 16);
    }
  }

  async function renderSegmentFrames(ctx, seg, assets, renderFrame) {
    const frames = Math.max(1, Math.ceil(seg.duration * FPS));
    if (seg.type === 'videoClip' && seg.event?.videoDataUrl) {
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.preload = 'auto';
      video.src = seg.event.videoDataUrl;
      await new Promise((res, rej) => {
        video.onloadeddata = res;
        video.onerror = () => res();
        setTimeout(res, 12000);
      });
      const clipDur = Math.min(seg.duration, video.duration || seg.duration, MAX_VIDEO_CLIP_SEC);
      for (let f = 0; f < frames; f++) {
        const localT = (f / frames) * clipDur;
        try {
          video.currentTime = localT;
          await new Promise(r => {
            const done = () => r();
            video.onseeked = done;
            setTimeout(done, 400);
          });
        } catch (_) {}
        await renderVideoClipFrame(ctx, video, seg, localT, seg.tr);
        await renderFrame();
      }
      video.removeAttribute('src');
      video.load();
      return;
    }

    for (let f = 0; f < frames; f++) {
      const t = f / Math.max(1, frames - 1);
      if (seg.type === 'intro') drawIntro(ctx, seg, assets.logo, seg.tr);
      else if (seg.type === 'outro') drawOutro(ctx, seg.tr);
      else if (seg.type === 'route') drawRouteFrame(ctx, seg, t, assets.basemap, seg.bounds);
      else if (seg.type === 'photo') {
        const img = assets.photoCache.get(seg.event?.id) || null;
        drawPhotoSlide(ctx, seg, img, seg.tr);
      } else if (seg.type === 'note') drawNoteSlide(ctx, seg, seg.tr);
      await renderFrame();
    }
  }

  async function generateFromPayload(payload, onProgress) {
    if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) {
      throw new Error(typeof PA_LANG !== 'undefined' && PA_LANG === 'tr'
        ? 'Bu cihaz video raporu kaydını desteklemiyor'
        : 'Video report recording is not supported on this device');
    }
    const mime = pickVideoMime();
    if (!mime) {
      throw new Error(typeof PA_LANG !== 'undefined' && PA_LANG === 'tr'
        ? 'MP4/WebM kayıt formatı desteklenmiyor'
        : 'No supported video recording format');
    }

    const segments = buildSegments(payload);
    if (!segments.length) {
      throw new Error(typeof PA_LANG !== 'undefined' && PA_LANG === 'tr'
        ? 'Video raporu için yeterli veri yok'
        : 'Not enough data for video report');
    }

    const assets = await prepareAssets(payload);
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const stream = canvas.captureStream(FPS);
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: VIDEO_BPS });
    const chunks = [];
    recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    const blobDone = new Promise(resolve => {
      recorder.onstop = () => {
        const type = mime.split(';')[0];
        resolve(new Blob(chunks, { type }));
      };
    });

    recorder.start(250);
    const totalFrames = segments.reduce((s, seg) => s + Math.ceil(seg.duration * FPS), 0);
    let doneFrames = 0;
    const frameInterval = 1000 / FPS;

    for (const seg of segments) {
      await renderSegmentFrames(ctx, seg, assets, async () => {
        doneFrames++;
        if (onProgress && totalFrames > 0) {
          const pct = 12 + Math.round((doneFrames / totalFrames) * 82);
          const msg = typeof PA_LANG !== 'undefined' && PA_LANG === 'tr'
            ? 'Video kareleri işleniyor…'
            : 'Rendering video frames…';
          onProgress(pct, msg);
        }
        await waitMs(frameInterval);
      });
    }

    recorder.stop();
    const blob = await blobDone;
    return { blob, mime, ext: videoExtFromMime(mime) };
  }

  async function generateFromProjectData(data, onProgress) {
    const build = typeof buildInspectionPlaybackPayload === 'function'
      ? buildInspectionPlaybackPayload
      : null;
    if (!build) throw new Error('buildInspectionPlaybackPayload unavailable');
    const payload = build(data);
    if (!payload.basemapUrl) {
      payload.basemapUrl = data.interactiveBasemapUrl || data.mapDataUrl || '';
    }
    if (!payload.brandLogoUrl && data.brandLogoUrl) payload.brandLogoUrl = data.brandLogoUrl;
    return generateFromPayload(payload, onProgress);
  }

  return {
    pickVideoMime,
    videoExtFromMime,
    generateFromPayload,
    generateFromProjectData,
  };
})();

window.VideoReportGenerator = VideoReportGenerator;
