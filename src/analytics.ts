
const origin = 'https://wildbrawl.alon.one';
const game = 'wildbrawl';
const endpoint = 'https://idbuslad-express-alonapi.apps-5.websson.cloud/analytics/v1/events';
type Metrics = { mode?: "normal" | "daily"; outcome?: "win" | "loss" | "abandoned"; level?: number; score?: number; duration_ms?: number };
export function track(event: string, fields: Metrics = {}) {
  try {
    if (typeof window === 'undefined' || location.origin !== origin || navigator.doNotTrack === '1' || navigator.doNotTrack === 'yes' || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true) return;
    const payload: Record<string, string | number> = { game_slug: game, event };
    if (fields.mode === 'normal' || fields.mode === 'daily') payload.mode = fields.mode;
    if (fields.outcome === 'win' || fields.outcome === 'loss' || fields.outcome === 'abandoned') payload.outcome = fields.outcome;
    for (const [key, min, max] of [['level',1,1000000],['score',-1000000000,1000000000],['duration_ms',0,86400000]] as const) {
      const value = fields[key];
      if (typeof value === 'number' && Number.isFinite(value)) payload[key] = Math.min(max, Math.max(min, Math.round(value)));
    }
    void fetch(endpoint, {method:'POST', headers:{'Content-Type':'application/json'}, credentials:'omit', referrerPolicy:'no-referrer', keepalive:true, body:JSON.stringify(payload)}).catch(()=>{});
  } catch { /* Analytics must never interrupt the game. */ }
}
track('page_view');

