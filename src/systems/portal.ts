/** Game-site support. Only the CrazyGames build (`npm run build:crazygames`) loads their SDK; everywhere else this does nothing. */
let sdk: any = null, on = false;
export const store = () => sdk?.data as Storage | undefined;
export async function initPortal() {
  if (import.meta.env.MODE !== 'crazygames') return;
  try { const s = (window as any).CrazyGames.SDK; await s.init(); if (s.environment !== 'disabled') sdk = s; } catch (e: any) { console.warn('CrazyGames SDK unavailable:', e?.message || e); }
}
export function playing(v: boolean) { if (!sdk || v === on) return; on = v; try { v ? sdk.game.gameplayStart() : sdk.game.gameplayStop(); } catch (e: any) { console.warn('CrazyGames SDK:', e?.message || e); } }
