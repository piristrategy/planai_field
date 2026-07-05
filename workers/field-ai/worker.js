/**
 * PlanAI Field — Saha Asistanı AI proxy (Cloudflare Worker).
 * Deploy: wrangler deploy; secret OPENAI_API_KEY
 *
 * POST /v1/refine  { lang, intent, raw, ruleText, severity, themes }
 * POST /v1/summary { lang, intent, projectName, stats, events, gaps, ... }
 */
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
    },
  });
}

async function chatJson(env, system, user) {
  const apiKey = env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY not configured');
  const model = env.OPENAI_MODEL || 'gpt-4o-mini';
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature: 0.25,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error('OpenAI ' + res.status + ': ' + t.slice(0, 200));
  }
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error('Empty model response');
  return JSON.parse(content);
}

const REFINE_SYSTEM = `You refine field inspection observations for PlanAI Field.
Return JSON only: {"text":"...","severity":"critical|warning|info"}
- Keep facts; remove filler words; professional Turkish or English matching lang.
- Do not invent measurements or locations not in the input.
- severity: critical=structural/safety hazard; warning=maintenance/drainage; info=routine.`;

const SUMMARY_SYSTEM = `You write field inspection summaries for PlanAI Field.
Return JSON only:
{"headline":"...","narrative":"2-4 sentences","findings":[{"severity":"critical|warning|info","title":"...","detail":"...","location":"lat,lon or —"}],"actions":["..."],"gaps":["..."]}
Use only provided events/stats. No invented GPS. Match lang (tr/en).`;

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return json({ ok: true });
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, '');

    try {
      if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

      if (path === '/v1/refine' || path === '/refine') {
        const body = await request.json();
        const lang = body.lang === 'en' ? 'en' : 'tr';
        const user = [
          'lang:', lang,
          'intent:', body.intent || 'general',
          'raw:', String(body.raw || '').slice(0, 800),
          'rule draft:', String(body.ruleText || '').slice(0, 480),
          'rule severity:', body.severity || 'info',
          'themes:', (body.themes || []).join(','),
        ].join('\n');
        const out = await chatJson(env, REFINE_SYSTEM, user);
        return json({
          text: String(out.text || body.ruleText || '').slice(0, 480),
          severity: out.severity || body.severity || 'info',
        });
      }

      if (path === '/v1/summary' || path === '/summary') {
        const body = await request.json();
        const user = JSON.stringify({
          lang: body.lang === 'en' ? 'en' : 'tr',
          intent: body.intent || 'general',
          projectName: String(body.projectName || '').slice(0, 120),
          stats: body.stats || {},
          routeKm: body.routeKm || 0,
          themes: body.themes || [],
          events: (body.events || []).slice(0, 24),
          gaps: body.gaps || [],
          narrativeHint: String(body.narrativeHint || '').slice(0, 600),
        });
        const out = await chatJson(env, SUMMARY_SYSTEM, user);
        return json(out);
      }

      return json({ error: 'Not found' }, 404);
    } catch (e) {
      return json({ error: e.message || String(e) }, 500);
    }
  },
};
