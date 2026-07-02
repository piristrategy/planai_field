'use strict';
/**
 * PlanAI Field — index-trial.html AI deneme arayüzü.
 */
const FieldTrialAiShell = (function () {
  let _lastSummary = null;

  function tr() {
    return (typeof PA_LANG !== 'undefined' && PA_LANG === 'tr');
  }

  function $(id) {
    return document.getElementById(id);
  }

  async function buildSummaryFromCurrentProject() {
    if (typeof ReportDataBuilder === 'undefined' || typeof FieldInspectionAi === 'undefined') {
      throw new Error(tr() ? 'Rapor verisi hazırlanamadı' : 'Report data unavailable');
    }
    const data = await ReportDataBuilder.buildFromCurrentProject();
    return FieldInspectionAi.generateSummary(data);
  }

  function renderSummary(summary) {
    _lastSummary = summary;
    const out = $('field-ai-summary');
    if (!out || typeof FieldInspectionAi === 'undefined') return;
    out.innerHTML = FieldInspectionAi.renderPanelHtml(summary);
    const block = document.querySelector('.pdet-ai');
    if (block) {
      block.hidden = false;
      block.removeAttribute('aria-hidden');
    }
  }

  async function runSummary(refreshBtn) {
    if (!FIELD_PROJECT?.id) {
      if (typeof showHint === 'function') showHint(tr() ? 'Önce çalışma açın' : 'Open a project first');
      return;
    }
    const btn = refreshBtn || $('pdet-btn-ai-summary');
    if (btn) btn.disabled = true;
    try {
      if (typeof setReportProgress === 'function') setReportProgress(10, tr() ? 'AI saha özeti…' : 'AI field summary…');
      const summary = await buildSummaryFromCurrentProject();
      renderSummary(summary);
      if (typeof showHint === 'function') showHint(tr() ? 'AI özet hazır' : 'AI summary ready');
    } catch (e) {
      console.warn('[FieldTrialAi]', e);
      if (typeof showHint === 'function') showHint((tr() ? 'AI özet: ' : 'AI summary: ') + (e.message || e));
    } finally {
      if (btn) btn.disabled = false;
      if (typeof hideReportProgress === 'function') hideReportProgress();
    }
  }

  function openSheet() {
    const sheet = $('field-ai-sheet');
    if (!sheet) return;
    sheet.hidden = false;
    sheet.setAttribute('aria-hidden', 'false');
    document.body.classList.add('field-ai-sheet-open');
    const input = $('field-ai-note-input');
    if (input) {
      input.value = '';
      setTimeout(() => input.focus(), 80);
    }
  }

  function closeSheet() {
    const sheet = $('field-ai-sheet');
    if (!sheet) return;
    sheet.hidden = true;
    sheet.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('field-ai-sheet-open');
    const status = $('field-ai-note-status');
    if (status) status.textContent = '';
  }

  function saveSheetNote() {
    const input = $('field-ai-note-input');
    const text = input?.value?.trim() || '';
    if (!text) {
      if (typeof showHint === 'function') showHint(tr() ? 'Konuşun veya yazın' : 'Speak or type a note');
      return;
    }
    if (typeof FieldInspectionAi !== 'undefined' && FieldInspectionAi.saveAiVoiceNote(text)) {
      closeSheet();
    }
  }

  async function toggleDictation() {
    if (typeof toggleFieldDictation !== 'function') {
      if (typeof showHint === 'function') showHint(tr() ? 'Dikte desteklenmiyor' : 'Dictation unsupported');
      return;
    }
    await toggleFieldDictation('field-ai-note-input', 'field-ai-note-status');
  }

  function bindUi() {
    $('field-ai-fab')?.addEventListener('click', openSheet);
    $('field-ai-sheet-close')?.addEventListener('click', closeSheet);
    $('field-ai-sheet-backdrop')?.addEventListener('click', closeSheet);
    $('field-ai-note-save')?.addEventListener('click', saveSheetNote);
    $('field-ai-note-dictate')?.addEventListener('click', () => { toggleDictation().catch(() => {}); });
    $('pdet-btn-ai-summary')?.addEventListener('click', () => runSummary($('pdet-btn-ai-summary')));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && document.body.classList.contains('field-ai-sheet-open')) closeSheet();
    });
  }

  function init() {
    if (!window.FIELD_TRIAL_AI_ENABLED) return;
    if (typeof FieldInspectionAi !== 'undefined') FieldInspectionAi.patchTrialHooks();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bindUi, { once: true });
    } else {
      bindUi();
    }
  }

  return { init, runSummary, renderSummary, openSheet, closeSheet, getLastSummary: () => _lastSummary };
})();

window.FieldTrialAiShell = FieldTrialAiShell;
if (window.FIELD_TRIAL_AI_ENABLED) {
  FieldTrialAiShell.init();
}
