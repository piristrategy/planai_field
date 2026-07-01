# PlanAI Field — Agent / geliştirme kaynağı

## Canonical root

**Tüm web düzenlemeleri ve güncellik kontrolü `D:\planai\field` üzerinden yapılır.**

| Ne | Nerede |
|----|--------|
| Web uygulaması (index, js, css, mpyy) | `D:\planai\field` |
| APK dağıtımı | `D:\planai\field\releases\` |
| Capacitor / Gradle kabuğu | `scripts/mobile-root.txt` (varsayılan: `D:\yazılım çalışmaları\planai_field_web\mobile`) |

## Komutlar (PowerShell)

```powershell
# Web → mobile/www senkron
D:\planai\field\scripts\sync-mobile-www.ps1

# Debug APK derle + releases/ kopyala
D:\planai\field\scripts\build-apk.ps1
```

## Akış

1. Kod değişikliği → doğrudan `D:\planai\field\` altında
2. APK gerekiyorsa → `build-apk.ps1`
3. Web test → `file:///D:/planai/field/index.html` (Ctrl+F5)

## Yedek (büyük düzenleme öncesi — zorunlu kural)

**State machine, hub yeniden tasarımı, replay/export pipeline, güvenlik/DB şema değişikliği** gibi geniş kapsamlı işlerden **önce** çalışan sürümü yedekleyin. Geri dönüş için `planai_web/demo` veya kısmi dosya kopyası kullanmayın; adlandırılmış snapshot alın.

```powershell
# Varsayılan: yedek/snapshot-v{app.js sürümü}-{tarih}/
D:\planai\field\scripts\snapshot-field-web.ps1

# Özel ad + not
D:\planai\field\scripts\snapshot-field-web.ps1 -Label "v1.1.57-onizleme-calisan" -Note "kısa açıklama"
```

| Ne yedeklenir | Nerede |
|---------------|--------|
| `index.html`, `css/app.css`, `js/app.js`, replay + demo modülleri | `yedek/snapshot-<label>/` |
| Geri yükleme notu | `yedek/snapshot-<label>/VERSION.txt` |

**Geri yükleme:** `yedek/snapshot-<label>/` içeriğini `D:\planai\field\` köküne kopyalayın. `index.html` içinde `<base href="/demo/">` olmamalı (yalnızca `planai.tr/demo` dağıtımında `sync-planai-web-demo.ps1` ekler).

**Kayıtlı çalışan sürüm (2026-06-25):** `yedek/snapshot-v1.1.57-onizleme-calisan/` — önizleme + demo + replay (Phase 0 öncesi davranış, DB v3 uyumu).

Desktop `planai_field_web` yalnızca git yedek / mobil kabuk için kullanılır; web kaynağı değildir.

## Terminology (PIGO ayrımı)

PlanAI Field **Journey** terminolojisi kullanmaz. Ayrıntılar: [`TERMINOLOGY.md`](TERMINOLOGY.md).

- UI / i18n: **Saha Çalışması**, Project, Inspection, Field Data, Reports
- Kod: `field-start-hub`, `FieldProjectHub`, `projects[]` — `journey` / `replay` / `gezi` yeni kodda yasak
- `scripts/enforce-field-terminology.mjs` — toplu denetim / düzeltme yardımcısı
