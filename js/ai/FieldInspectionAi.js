'use strict';
/**
 * PlanAI Field — trial AI saha sentezi (yerel, çevrimdışı öncelikli).
 * index-trial.html + FIELD_TRIAL_AI_ENABLED ile yüklenir.
 */
const FieldInspectionAi = (function () {
  const THEME_RULES = [
    { id: 'drainage', tr: 'Drenaj / su', en: 'Drainage / water', re: /drenaj|su birik|birikinti|rutubet|moisture|drain|flood|sel/i },
    { id: 'structural', tr: 'Yapısal', en: 'Structural', re: /çatlak|hasar|çök|collapse|crack|damage|struct/i },
    { id: 'access', tr: 'Erişim', en: 'Access', re: /yol|erişim|kapı|geçiş|access|road|path/i },
    { id: 'vegetation', tr: 'Vejetasyon', en: 'Vegetation', re: /bitki|ağaç|çalı|ot|vegetation|tree|weed/i },
    { id: 'safety', tr: 'İş güvenliği', en: 'Safety', re: /güvenlik|tehlike|risk|safety|hazard/i },
  ];

  function tr() {
    return (typeof PA_LANG !== 'undefined' && PA_LANG === 'tr');
  }

  function noteSeverity(text) {
    const t = String(text || '');
    if (/kritik|acil|hasar|çök|collapse|tehlike/i.test(t)) return 'critical';
    if (/rutubet|drenaj|sorun|temizle|warning|moisture|drain|uyar/i.test(t)) return 'warning';
    return 'info';
  }

  function classifyThemes(text) {
    const hits = [];
    THEME_RULES.forEach(rule => {
      if (rule.re.test(String(text || ''))) hits.push(rule);
    });
    return hits;
  }

  function coordLon(v) {
    if (!v) return null;
    const lon = v.lon != null ? v.lon : v.lng;
    return Number.isFinite(lon) ? lon : null;
  }

  function collectEvents(data) {
    const photos = (data.allPhotos || data.photos || []).filter(p => !p.isPanorama);
    const notes = data.notes || [];
    const videos = data.videoNotes || data.videos || [];
    const voice = data.voiceNotes || [];
    const events = [];
    notes.forEach(n => {
      events.push({
        kind: 'note', text: n.text || n.textNote || '', ts: n.timestamp,
        lat: n.lat, lon: n.lon, severity: noteSeverity(n.text || n.textNote),
      });
    });
    photos.forEach(p => {
      events.push({
        kind: 'photo', text: p.caption || '', ts: p.timestamp,
        lat: p.lat, lon: p.lon, severity: 'info',
      });
    });
    voice.forEach(v => {
      events.push({
        kind: 'audio', text: v.caption || '', ts: v.timestamp,
        lat: v.lat, lon: v.lon, severity: noteSeverity(v.caption),
      });
    });
    videos.forEach(v => {
      events.push({
        kind: 'videoNote', text: v.description || v.title || '', ts: v.timestamp,
        lat: v.lat, lon: v.lon, severity: 'info',
      });
    });
    return events.sort((a, b) => String(a.ts || '').localeCompare(String(b.ts || '')));
  }

  function routeKmFromData(data) {
    const track = data.gpsTrack || data.track;
    const path = track?.path || track?.vertices || [];
    if (path.length < 2) return data.stats?.routeKm || 0;
    let km = 0;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1];
      const b = path[i];
      if (typeof haversineM === 'function') {
        km += haversineM(a.lat, coordLon(a), b.lat, coordLon(b)) / 1000;
      }
    }
    return km || data.stats?.routeKm || 0;
  }

  function themeSummary(events) {
    const counts = new Map();
    events.forEach(ev => {
      classifyThemes(ev.text).forEach(rule => {
        counts.set(rule.id, (counts.get(rule.id) || 0) + 1);
      });
    });
    return [...counts.entries()]
      .map(([id, count]) => {
        const rule = THEME_RULES.find(r => r.id === id);
        return { id, label: tr() ? rule?.tr : rule?.en, count };
      })
      .sort((a, b) => b.count - a.count);
  }

  function coverageGaps(events, routeKm) {
    const gaps = [];
    const photos = events.filter(e => e.kind === 'photo').length;
    const notes = events.filter(e => e.kind === 'note' || e.kind === 'audio').length;
    if (routeKm > 0.3 && photos < 2) {
      gaps.push(tr()
        ? 'Rota uzun ancak az fotoğraf var — görsel belgeleme artırılabilir.'
        : 'Route is long but photo coverage is thin — add more visual documentation.');
    }
    if (routeKm > 0.15 && notes === 0) {
      gaps.push(tr()
        ? 'Metin veya sesli saha notu yok — kritik gözlemler kayda geçmemiş olabilir.'
        : 'No text or voice field notes — critical observations may be missing.');
    }
    const crit = events.filter(e => e.severity === 'critical');
    if (crit.length && photos < crit.length) {
      gaps.push(tr()
        ? 'Kritik gözlem sayısından az fotoğraf var — bulguları görselle destekleyin.'
        : 'Fewer photos than critical observations — add photos to support findings.');
    }
    return gaps.slice(0, 3);
  }

  function recommendedActions(events, themes) {
    const actions = [];
    const crit = events.filter(e => e.severity === 'critical');
    const warn = events.filter(e => e.severity === 'warning');
    if (crit.length) {
      actions.push(tr()
        ? crit.length + ' kritik bulgu için acil takip ve fotoğraflı doğrulama planlayın.'
        : 'Schedule urgent follow-up and photo verification for ' + crit.length + ' critical finding(s).');
    }
    if (warn.length) {
      actions.push(tr()
        ? warn.length + ' uyarı seviyesi gözlem için bakım veya teknik inceleme önerilir.'
        : 'Recommend maintenance or technical review for ' + warn.length + ' warning-level observation(s).');
    }
    themes.slice(0, 2).forEach(th => {
      if (th.id === 'drainage') {
        actions.push(tr() ? 'Drenaj hattı temizliği ve eğim kontrolü yapılmalı.' : 'Inspect drainage lines and surface grading.');
      } else if (th.id === 'structural') {
        actions.push(tr() ? 'Yapısal hasar için detaylı ölçüm ve fotoğraflı rapor tamamlanmalı.' : 'Complete detailed measurement and photo report for structural issues.');
      }
    });
    if (!actions.length) {
      actions.push(tr()
        ? 'İnceleme düzenli görünüyor — bir sonraki ziyaret için aynı rota referans alınabilir.'
        : 'Inspection looks routine — reuse this route as baseline for the next visit.');
    }
    return actions.slice(0, 4);
  }

  function buildNarrative(data, events, routeKm, themes) {
    const project = data.project || data.snap;
    const name = project?.name || (tr() ? 'Saha çalışması' : 'Field project');
    const mins = Math.round(data.stats?.durationMin
      || data.meta?.durationMin
      || Math.max(8, events.length * 3));
    const photoN = (data.allPhotos || data.photos || []).filter(p => !p.isPanorama).length;
    const videoN = (data.videoNotes || []).length;
    const voiceN = (data.voiceNotes || []).length;
    const loc = data.meta?.inspectionContext?.locationLine1
      || project?.metadata?.location
      || (tr() ? 'belirlenen saha' : 'the site');
    const crit = events.filter(e => e.severity === 'critical').length;
    const warn = events.filter(e => e.severity === 'warning').length;
    const themeLine = themes.length
      ? (tr() ? 'Öne çıkan temalar: ' : 'Dominant themes: ')
        + themes.slice(0, 3).map(t => t.label + ' (' + t.count + ')').join(', ') + '.'
      : '';
    if (tr()) {
      return name + ' kapsamında ' + loc + ' bölgesinde yaklaşık ' + mins + ' dakikalık saha incelemesi tamamlandı. '
        + routeKm.toFixed(1) + ' km GPS rotası, ' + photoN + ' fotoğraf'
        + (videoN ? ', ' + videoN + ' video not' : '')
        + (voiceN ? ', ' + voiceN + ' sesli kayıt' : '')
        + ' üretildi. '
        + (crit ? crit + ' kritik ve ' : '')
        + (warn ? warn + ' uyarı seviyesi gözlem kaydedildi. ' : (events.length ? 'Gözlemler rota boyunca dağıldı. ' : ''))
        + themeLine;
    }
    return 'Field work "' + name + '" at ' + loc + ' completed in about ' + mins + ' minutes. '
      + 'GPS route ' + routeKm.toFixed(1) + ' km with ' + photoN + ' photo(s)'
      + (videoN ? ', ' + videoN + ' video note(s)' : '')
      + (voiceN ? ', ' + voiceN + ' voice clip(s)' : '') + '. '
      + (crit ? crit + ' critical and ' : '')
      + (warn ? warn + ' warning-level observation(s) logged. ' : '')
      + themeLine;
  }

  function buildFindings(events) {
    const ranked = events
      .filter(e => e.text && (e.severity !== 'info' || e.kind === 'note' || e.kind === 'audio'))
      .sort((a, b) => {
        const w = { critical: 3, warning: 2, info: 1 };
        return (w[b.severity] || 0) - (w[a.severity] || 0);
      });
    return ranked.slice(0, 6).map((ev, i) => ({
      id: 'f' + i,
      severity: ev.severity,
      title: (tr()
        ? { note: 'Saha notu', photo: 'Fotoğraf', audio: 'Sesli not', videoNote: 'Video not' }[ev.kind]
        : { note: 'Field note', photo: 'Photo', audio: 'Voice note', videoNote: 'Video note' }[ev.kind]) || 'Kayıt',
      detail: String(ev.text).slice(0, 180),
      location: ev.lat != null && ev.lon != null
        ? ev.lat.toFixed(5) + ', ' + Number(coordLon(ev)).toFixed(5)
        : '—',
    }));
  }

  function generateSummary(data) {
    const events = collectEvents(data);
    const routeKm = routeKmFromData(data);
    const themes = themeSummary(events);
    const findings = buildFindings(events);
    const gaps = coverageGaps(events, routeKm);
    const actions = recommendedActions(events, themes);
    const narrative = buildNarrative(data, events, routeKm, themes);
    const headline = tr()
      ? (findings.find(f => f.severity === 'critical')
        ? 'Kritik bulgular içeren saha incelemesi özeti'
        : 'Saha incelemesi AI özeti')
      : (findings.find(f => f.severity === 'critical')
        ? 'Field inspection summary with critical findings'
        : 'AI field inspection summary');
    const insights = [narrative];
    themes.slice(0, 2).forEach(t => {
      insights.push((tr() ? 'Tema: ' : 'Theme: ') + t.label + ' · ' + t.count);
    });
    gaps.forEach(g => insights.push(g));
    actions.slice(0, 2).forEach(a => insights.push(a));
    return { headline, narrative, findings, gaps, actions, insights, themes, stats: { routeKm, eventCount: events.length } };
  }

  function enhancePayload(payload) {
    if (!payload) return payload;
    const summary = generateSummary({
      project: payload.project,
      photos: payload.sections?.photos,
      allPhotos: payload.sections?.photos,
      notes: payload.sections?.notes,
      videoNotes: payload.sections?.videoNotes,
      voiceNotes: payload.sections?.voiceNotes,
      gpsTrack: payload.track,
      stats: payload.stats,
      meta: { inspectionContext: payload.inspectionContext, durationMin: payload.stats?.durationMin },
    });
    payload.aiSummary = summary;
    payload.insights = summary.insights;
    return payload;
  }

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function buildReportAiSectionHtml(summary) {
    if (!summary) return '';
    const sevLabel = { critical: tr() ? 'Kritik' : 'Critical', warning: tr() ? 'Uyarı' : 'Warning', info: tr() ? 'Bilgi' : 'Info' };
    const findings = (summary.findings || []).map(f =>
      '<li class="ftai-sev-' + f.severity + '"><strong>' + escapeHtml(f.title) + '</strong> — '
      + escapeHtml(f.detail) + ' <span class="ftai-loc">📍 ' + escapeHtml(f.location) + '</span></li>',
    ).join('');
    const actions = (summary.actions || []).map(a => '<li>' + escapeHtml(a) + '</li>').join('');
    const gaps = (summary.gaps || []).map(g => '<li>' + escapeHtml(g) + '</li>').join('');
    return '<section class="rpt-page ftai-report">'
      + '<h2>' + escapeHtml(tr() ? 'AI Saha Özeti' : 'AI Field Summary') + '</h2>'
      + '<p class="rpt-text ftai-lead">' + escapeHtml(summary.narrative) + '</p>'
      + (findings ? '<h3>' + escapeHtml(tr() ? 'Bulgular' : 'Findings') + '</h3><ul class="ftai-list">' + findings + '</ul>' : '')
      + (actions ? '<h3>' + escapeHtml(tr() ? 'Önerilen aksiyonlar' : 'Recommended actions') + '</h3><ul class="ftai-list">' + actions + '</ul>' : '')
      + (gaps ? '<h3>' + escapeHtml(tr() ? 'Kapsam notları' : 'Coverage notes') + '</h3><ul class="ftai-list ftai-gaps">' + gaps + '</ul>' : '')
      + '<p class="ftai-badge">' + escapeHtml(tr() ? 'PlanAI Field · yerel AI sentez' : 'PlanAI Field · on-device synthesis') + '</p>'
      + '</section>';
  }

  function renderPanelHtml(summary) {
    if (!summary) return '<p class="ftai-empty">' + escapeHtml(tr() ? 'Özet üretilemedi.' : 'Could not build summary.') + '</p>';
    const findings = (summary.findings || []).slice(0, 4).map(f =>
      '<article class="ftai-card ftai-sev-' + f.severity + '">'
      + '<span class="ftai-chip">' + escapeHtml(f.title) + '</span>'
      + '<p>' + escapeHtml(f.detail) + '</p></article>',
    ).join('');
    const actions = (summary.actions || []).slice(0, 3).map(a => '<li>' + escapeHtml(a) + '</li>').join('');
    return '<div class="ftai-panel">'
      + '<p class="ftai-lead">' + escapeHtml(summary.narrative) + '</p>'
      + (findings ? '<div class="ftai-cards">' + findings + '</div>' : '')
      + (actions ? '<ul class="ftai-actions">' + actions + '</ul>' : '')
      + '</div>';
  }

  function getGpsForAiNote() {
    if (typeof getGpsDisplayFix === 'function') {
      const g = getGpsDisplayFix();
      if (g?.lat != null && g?.lon != null) return { lat: g.lat, lon: g.lon };
    }
    if (typeof S !== 'undefined' && S.mapCenter?.lat != null) {
      return { lat: S.mapCenter.lat, lon: S.mapCenter.lon };
    }
    return null;
  }

  function saveAiVoiceNote(text) {
    const raw = String(text || '').trim();
    if (!raw) return false;
    if (typeof requireProject !== 'function' || typeof makeFieldNote !== 'function') return false;
    let saved = false;
    requireProject(() => {
      const geo = getGpsForAiNote();
      if (!geo) {
        if (typeof showHint === 'function') showHint(tr() ? 'GPS veya harita konumu gerekli' : 'GPS or map position required');
        return;
      }
      const sev = noteSeverity(raw);
      const prefix = sev === 'critical' ? '[KRİTİK] ' : (sev === 'warning' ? '[UYARI] ' : '');
      const n = makeFieldNote(geo.lat, geo.lon, prefix + raw, null);
      if (n && typeof S !== 'undefined') {
        S.objects.push(n);
        S.selectedIds = [n.id];
        if (typeof pushHistory === 'function') pushHistory();
        if (typeof scheduleProjectSave === 'function') scheduleProjectSave();
        if (typeof buildFieldNotesList === 'function') buildFieldNotesList();
        if (typeof buildLayerPanel === 'function') buildLayerPanel();
        if (typeof scheduleRender === 'function') scheduleRender();
        if (typeof showHint === 'function') {
          showHint(tr() ? 'AI saha notu #' + n.noteNum + ' kaydedildi' : 'AI field note #' + n.noteNum + ' saved');
        }
        saved = true;
      }
    });
    return saved;
  }

  function patchTrialHooks() {
    if (!window.FIELD_TRIAL_AI_ENABLED) return;
    if (typeof buildInspectionPlaybackPayload === 'function' && !buildInspectionPlaybackPayload.__ftaiPatched) {
      const orig = buildInspectionPlaybackPayload;
      const wrapped = function (data) {
        return enhancePayload(orig(data));
      };
      wrapped.__ftaiPatched = true;
      window.buildInspectionPlaybackPayload = wrapped;
    }
    if (typeof buildReportHTML === 'function' && !buildReportHTML.__ftaiPatched) {
      const origHtml = buildReportHTML;
      const wrappedHtml = function (data) {
        let html = origHtml(data);
        try {
          const summary = generateSummary(data);
          const block = buildReportAiSectionHtml(summary);
          const re = /<section class="rpt-page">\s*<h2>[^<]*AI[^<]*<\/h2>[\s\S]*?<\/section>/i;
          if (re.test(html)) html = html.replace(re, block);
        } catch (e) {
          console.warn('[FieldInspectionAi] report patch', e);
        }
        return html;
      };
      wrappedHtml.__ftaiPatched = true;
      window.buildReportHTML = wrappedHtml;
    }
  }

  return {
    generateSummary,
    enhancePayload,
    buildReportAiSectionHtml,
    renderPanelHtml,
    saveAiVoiceNote,
    noteSeverity,
    patchTrialHooks,
  };
})();

window.FieldInspectionAi = FieldInspectionAi;
