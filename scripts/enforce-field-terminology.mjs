#!/usr/bin/env node
/**
 * PlanAI Field — enforce project-centric terminology (not PIGO Journey terms).
 * Canonical root only; run after IA changes.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const FILES = [
  'js/app.js',
  'index.html',
  'index-trial.html',
  'css/app.css',
  'css/field-trial-shell.css',
  'js/ui/FieldTrialShell.js',
  'js/security/FieldAccessGate.js',
  'js/demo/FieldReportSimulation.js',
  'js/ui/FieldShellBridge.js',
  'AGENTS.md',
].map(f => path.join(ROOT, f));

const IDENT_REPLACEMENTS = [
  ['showFieldJourneyHub', 'showFieldStartHub'],
  ['hideFieldJourneyHub', 'hideFieldStartHub'],
  ['refreshFieldJourneyHubUi', 'refreshFieldStartHubUi'],
  ['updateFieldJourneyHubI18n', 'updateFieldStartHubI18n'],
  ['isFieldJourneyHubOpen', 'isFieldStartHubOpen'],
  ['fieldHubOpenJourney', 'fieldHubOpenProject'],
  ['stopGpsTrackReplay', 'stopGpsTrackScrub'],
  ['guideToReplayPoint', 'guideToTrackPoint'],
  ['buildReplayPayloadFromReport', 'buildInspectionPlaybackPayload'],
  ['nudgePreviewReplayMap', 'nudgePreviewInspectionMap'],
  ['_gpsTrackReplay', '_gpsTrackScrub'],
  ['toggleFieldPastTripsMenu', 'toggleFieldPastProjectsMenu'],
  ['field-journey-hub', 'field-start-hub'],
  ['field-journey-hub-active', 'field-start-hub-active'],
  ['field-dock-icon-journeys', 'field-dock-icon-projects'],
  ['fjh-chip-journeys', 'fjh-chip-projects'],
  ['fjh-journey-name', 'fjh-project-name'],
  ['fjh-journey-meta', 'fjh-project-meta'],
  ['totals.journeys', 'totals.projects'],
  ['journeys: projects.length', 'projects: projects.length'],
  ['guide.replayPoint', 'guide.trackPoint'],
  ['entry.journeyName', 'entry.projectName'],
  ['entry.createJourney', 'entry.createProject'],
  ['entry.noJourneys', 'entry.noProjects'],
  ['entry.journeysHead', 'entry.projectsHead'],
  ['hub.activeJourney', 'hub.activeProject'],
  ['hub.viewAllJourneys', 'hub.viewAllProjects'],
  ['hub.asideJourneys', 'hub.asideProjects'],
  ['onboard.replay', 'onboard.showTutorial'],
  ['panel.pastTrips', 'panel.pastProjects'],
  ['report.journeyBundleReady', 'report.projectBundleReady'],
  ['ln-replay-btn', 'ln-playback-btn'],
];

const VALUE_REPLACEMENTS = [
  // TR
  ["'panel.project': 'Gezi'", "'panel.project': 'Çalışma'"],
  ["'panel.projects': 'Geziler'", "'panel.projects': 'Saha Çalışmaları'"],
  ["'panel.pastTrips': 'Geçmiş geziler ▾'", "'panel.pastProjects': 'Geçmiş çalışmalar ▾'"],
  ["'panel.reports': 'Saha Yolculukları'", "'panel.reports': 'Raporlar'"],
  ["'project.reportDemo': 'Demo Yolculuk Simülasyonu'", "'project.reportDemo': 'Demo İnceleme Simülasyonu'"],
  ["'hub.title': 'Saha Yolculuk Merkezi'", "'hub.title': 'Saha İnceleme Merkezi'"],
  ["'hub.activeJourney': 'Aktif Yolculuk'", "'hub.activeProject': 'Aktif Çalışma'"],
  ["'hub.archiveLink': 'Tüm Yolculukları Gör'", "'hub.archiveLink': 'Tüm Çalışmaları Gör'"],
  ["'hub.recentKicker': 'Son Yolculuklar'", "'hub.recentKicker': 'Son Çalışmalar'"],
  ["'hub.viewAllJourneys': 'Tüm Yolculukları Gör'", "'hub.viewAllProjects': 'Tüm Çalışmaları Gör'"],
  ["'hub.colName': 'Yolculuk'", "'hub.colName': 'Çalışma'"],
  ["'hub.asideJourneys': 'Yolculuk'", "'hub.asideProjects': 'Çalışma'"],
  ["'gate.recoverSub': 'Yolculuklarınız korunur.", "'gate.recoverSub': 'Saha çalışmalarınız korunur."],
  ["'report.journeyBundleReady': 'Yolculuk ve PDF rapor kaydedildi'", "'report.projectBundleReady': 'Çalışma ve PDF rapor kaydedildi'"],
  ["'report.savedToProject': 'Yolculuk geziye kaydedildi'", "'report.savedToProject': 'Rapor çalışmaya kaydedildi'"],
  ["'report.interactiveShort': 'Yolculuk'", "'report.interactiveShort': 'İnceleme'"],
  ["'report.missing': 'Yolculuk dosyası bulunamadı'", "'report.missing': 'Rapor dosyası bulunamadı'"],
  ["'report.doc.projectDefault': 'Saha Gezisi'", "'report.doc.projectDefault': 'Saha Çalışması'"],
  ["'report.doc.cover.project': 'Gezi'", "'report.doc.cover.project': 'Çalışma'"],
  ["'report.doc.summary.title': 'Gezi Özeti'", "'report.doc.summary.title': 'Çalışma Özeti'"],
  ["'report.doc.projectInfo': 'Gezi bilgisi'", "'report.doc.projectInfo': 'Çalışma bilgisi'"],
  ["'report.doc.projectId': 'Gezi ID'", "'report.doc.projectId': 'Çalışma ID'"],
  ["'report.doc.map.routeCaption': 'Saha gezisi GPS rotası", "'report.doc.map.routeCaption': 'Saha çalışması GPS rotası"],
  ["'report.doc.progress.collect': 'Gezi verisi toplanıyor…'", "'report.doc.progress.collect': 'Saha verisi toplanıyor…'"],
  ["'onboard.s1.title': '1 · Gezi oluştur'", "'onboard.s1.title': '1 · Çalışma oluştur'"],
  ["'onboard.s1.body': 'Alttaki Geziler düğmesinden yeni gezi oluşturun", "'onboard.s1.body': 'Alttaki Saha Çalışmaları düğmesinden yeni çalışma oluşturun"],
  ["'onboard.s15.body': 'Geziler menüsünden PDF", "'onboard.s15.body': 'Saha Çalışmaları menüsünden PDF"],
  ["'onboard.replay': 'Kullanım turunu tekrar göster'", "'onboard.showTutorial': 'Kullanım turunu tekrar göster'"],
  ["'entry.journeyName': 'Yolculuk adı'", "'entry.projectName': 'Çalışma adı'"],
  ["'entry.createJourney': 'Yolculuğu Başlat'", "'entry.createProject': 'İncelemeyi Başlat'"],
  ["'entry.noJourneys': 'Henüz kayıtlı yolculuk yok.'", "'entry.noProjects': 'Henüz kayıtlı çalışma yok.'"],
  ["'entry.journeysHead': 'Önceki Yolculuklar'", "'entry.projectsHead': 'Önceki Çalışmalar'"],
  ["'entry.exploreTitle': 'Önceki Yolculukları Keşfet'", "'entry.exploreTitle': 'Önceki Çalışmaları Keşfet'"],
  // EN — panel + hub
  ["'panel.project': 'Journey'", "'panel.project': 'Project'"],
  ["'panel.projects': 'Journeys'", "'panel.projects': 'Field Projects'"],
  ["'panel.pastTrips': 'Past journeys ▾'", "'panel.pastProjects': 'Past projects ▾'"],
  ["'panel.reports': 'Field Journeys'", "'panel.reports': 'Reports'"],
  ["'project.reportInteractive': 'Start Field Journey'", "'project.reportInteractive': 'Start Interactive Inspection'"],
  ["'project.reportDemo': 'Demo Journey Simulation'", "'project.reportDemo': 'Demo Inspection Simulation'"],
  ["'hub.title': 'Field Journey Hub'", "'hub.title': 'Field Inspection Hub'"],
  ["'hub.activeJourney': 'Active Journey'", "'hub.activeProject': 'Active Project'"],
  ["'hub.cardContinueEmpty': 'No active journey'", "'hub.cardContinueEmpty': 'No active project'"],
  ["'hub.cardContinueDesc': 'Resume your latest journey.'", "'hub.cardContinueDesc': 'Resume your latest project.'"],
  ["'hub.archiveLink': 'View All Journeys'", "'hub.archiveLink': 'View All Projects'"],
  ["'hub.recentKicker': 'Recent Journeys'", "'hub.recentKicker': 'Recent Projects'"],
  ["'hub.viewAllJourneys': 'View All Journeys'", "'hub.viewAllProjects': 'View All Projects'"],
  ["'hub.recentEmpty': 'No other saved journeys'", "'hub.recentEmpty': 'No other saved projects'"],
  ["'hub.colName': 'Journey'", "'hub.colName': 'Project'"],
  ["'hub.asideJourneys': 'Journeys'", "'hub.asideProjects': 'Projects'"],
  ["'gate.recoverSub': 'Your journeys are preserved.", "'gate.recoverSub': 'Your field projects are preserved."],
  ["'report.interactive': 'Share journey or save to Drive'", "'report.interactive': 'Share report or save to Drive'"],
  ["'report.savedToProject': 'Journey saved'", "'report.savedToProject': 'Saved to project'"],
  ["'report.none': 'No journeys yet", "'report.none': 'No reports yet"],
  ["'report.interactiveShort': 'Journey'", "'report.interactiveShort': 'Inspection'"],
  ["'report.missing': 'Journey file not found'", "'report.missing': 'Report file not found'"],
  ["'report.demoReady': 'Demo journey saved", "'report.demoReady': 'Demo inspection saved"],
  ["'report.demoRunning': 'Preparing demo journey…'", "'report.demoRunning': 'Preparing demo inspection…'"],
  ["'report.count': '{n} journeys'", "'report.count': '{n} reports'"],
  ["'report.deleted': 'Journey deleted'", "'report.deleted': 'Report deleted'"],
  ["'report.deleteConfirm': 'Delete this journey?'", "'report.deleteConfirm': 'Delete this report?'"],
  ["'report.journeyBundleReady': 'Journey and PDF report saved'", "'report.projectBundleReady': 'Project and PDF report saved'"],
  ["'report.previewFirst': 'Preview, save, or share the journey'", "'report.previewFirst': 'Preview, save, or share the report'"],
  ["'report.doc.projectDefault': 'Field Journey'", "'report.doc.projectDefault': 'Field Project'"],
  ["'report.doc.cover.project': 'Journey'", "'report.doc.cover.project': 'Project'"],
  ["'report.doc.summary.title': 'Journey Summary'", "'report.doc.summary.title': 'Project Summary'"],
  ["'report.doc.projectInfo': 'Journey information'", "'report.doc.projectInfo': 'Project information'"],
  ["'report.doc.projectId': 'Journey ID'", "'report.doc.projectId': 'Project ID'"],
  ["'report.doc.map.routeCaption': 'Field journey GPS route", "'report.doc.map.routeCaption': 'Field project GPS route"],
  ["'report.doc.progress.collect': 'Collecting journey data…'", "'report.doc.progress.collect': 'Collecting field data…'"],
  ["'entry.headline': 'Start Your Spatial Inspection Journey'", "'entry.headline': 'Start Your Field Inspection'"],
  ["'entry.startDesc': 'Create a new field journey with", "'entry.startDesc': 'Create a new field project with"],
  ["'entry.continueDesc': 'Resume an existing inspection journey", "'entry.continueDesc': 'Resume an existing field project"],
  ["'entry.exploreTitle': 'Explore Previous Journeys'", "'entry.exploreTitle': 'Explore Previous Projects'"],
  ["'entry.exploreDesc': 'Review completed inspections and replay field journeys.'", "'entry.exploreDesc': 'Review completed inspections and open field projects.'"],
  ["'entry.journeyName': 'Journey name'", "'entry.projectName': 'Project name'"],
  ["'entry.createJourney': 'Start Journey'", "'entry.createProject': 'Start Inspection'"],
  ["'entry.noRecent': 'No saved inspection to continue — start a new journey.'", "'entry.noRecent': 'No saved inspection to continue — start a new project.'"],
  ["'entry.noJourneys': 'No saved journeys yet.'", "'entry.noProjects': 'No saved projects yet.'"],
  ["'entry.journeysHead': 'Previous Journeys'", "'entry.projectsHead': 'Previous Projects'"],
  ["'project.recent': 'Recent journeys'", "'project.recent': 'Recent projects'"],
  ["'project.none': 'No journeys yet'", "'project.none': 'No field projects yet'"],
  ["'project.delete': 'Delete journey'", "'project.delete': 'Delete project'"],
  ["'project.deleted': 'Journey deleted'", "'project.deleted': 'Project deleted'"],
  ["'project.head': 'Journeys'", "'project.head': 'Field Projects'"],
  ["'onboard.s1.title': '1 · Create a journey'", "'onboard.s1.title': '1 · Create a project'"],
  ["'onboard.s1.body': 'Use Journeys at the bottom to create a new journey", "'onboard.s1.body': 'Use Field Projects to create a new project"],
  ["'onboard.s15.title': '15 · Spatial Storytelling'", "'onboard.s15.title': '15 · Reports & playback'"],
  ["'onboard.s15.body': 'From Journeys, create a PDF", "'onboard.s15.body': 'From Field Projects, create a PDF"],
  ["'onboard.replay': 'Show quick tour again'", "'onboard.showTutorial': 'Show quick tour again'"],
  ["'project.untitled': 'Untitled journey'", "'project.untitled': 'Untitled project'"],
  ["'project.namePrefix': 'Field Journey'", "'project.namePrefix': 'Field Project'"],
  // hardcoded hints in app.js
  ["showHint('Önce gezi oluşturun", "showHint('Önce saha çalışması oluşturun"],
  ["showHint('Gezi kaydedildi')", "showHint(t('project.saved') || 'Çalışma kaydedildi')"],
  ["showHint('Gezi otomatik oluşturuldu:", "showHint('Çalışma otomatik oluşturuldu:"],
  ["prompt('Gezi adı:'", "prompt(t('project.newName') + ':'"],
  ["showHint('Gezi adı güncellendi')", "showHint(t('phub.saved') || 'Çalışma adı güncellendi')"],
  ["showHint('Gezi oluşturulamadı:", "showHint('Çalışma oluşturulamadı:"],
  ["showHint('Gezi açıldı')", "showHint(t('phub.openProject') || 'Çalışma açıldı')"],
  ["showHint('Gezi ZIP içe aktarıldı", "showHint('Çalışma ZIP içe aktarıldı"],
  ["'Önce gezi oluşturun veya açın'", "'Önce saha çalışması oluşturun veya açın'"],
  ["'Önce gezi oluşturun veya açın —", "'Önce saha çalışması oluşturun —"],
  ["'ZIP: Shapefile (.shp) veya gezi ZIP kullanın'", "'ZIP: Shapefile (.shp) veya çalışma ZIP kullanın'"],
  ["(PA_LANG === 'tr' ? 'Gezi oluşturuldu: '", "(PA_LANG === 'tr' ? 'Çalışma oluşturuldu: '"],
  ["(PA_LANG === 'tr' ? 'Rota oynatılıyor' : 'Track replay')", "(PA_LANG === 'tr' ? 'Rota oynatılıyor' : 'Track playback')"],
  ["label: tr ? 'Yolculuk Başladı' : 'Journey Started'", "label: tr ? 'İnceleme Başladı' : 'Inspection Started'"],
  ["text: tr ? 'Saha incelemesi başlangıcı' : 'Field inspection journey start'", "text: tr ? 'Saha incelemesi başlangıcı' : 'Field inspection start'"],
  ["label: tr ? 'Yolculuk Tamamlandı' : 'Journey Completed'", "label: tr ? 'İnceleme Tamamlandı' : 'Inspection Completed'"],
  ["text: tr ? 'Yolculuk sonu' : 'Journey end'", "text: tr ? 'İnceleme sonu' : 'Inspection end'"],
  ["FIELD_PROJECT.name === 'Adsız Gezi'", "FIELD_PROJECT.name === 'Adsız Çalışma'"],
  ["'Adsız Gezi'", "'Adsız Çalışma'"],
  ["'Untitled journey'", "'Untitled project'"],
  ["|| 'gezi')", "|| 'project')"],
  ["|| 'Adsız Gezi'", "|| t('project.untitled')"],
  ["console.warn('[FieldReplay]", "console.warn('[FieldInspection]"],
];

function applyReplacements(content, pairs) {
  let out = content;
  for (const [from, to] of pairs) {
    if (!out.includes(from.split("'")[0]) && !out.includes(from)) continue;
    out = out.split(from).join(to);
  }
  return out;
}

let changed = 0;
for (const file of FILES) {
  if (!fs.existsSync(file)) continue;
  let src = fs.readFileSync(file, 'utf8');
  const orig = src;
  src = applyReplacements(src, IDENT_REPLACEMENTS);
  if (file.endsWith('app.js')) src = applyReplacements(src, VALUE_REPLACEMENTS);
  if (src !== orig) {
    fs.writeFileSync(file, src, 'utf8');
    changed++;
    console.log('updated', path.relative(ROOT, file));
  }
}
console.log('done, files changed:', changed);
