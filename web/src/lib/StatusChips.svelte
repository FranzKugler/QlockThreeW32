<script>
  /**
   * StatusChips
   * The two things worth knowing before opening any tab: is the clock on the
   * network, and how bright is it running. Shown in the header.
   *
   * Polled slowly, and not at all while the page is hidden: the clock's web
   * server is synchronous and answers one request at a time, and the colour
   * and brightness tabs already poll /light faster while they are open.
   *
   * The time of the last NTP sync would be the obvious third chip, and is not
   * here because no endpoint reports it - that needs a firmware change first.
   *
   * @author   Franz Kugler / franz _AT_ franz _MINUS_ kugler _DOT_ de
   * @version  1.0
   * @created  19.12.2026
   * @updated  19.12.2026
   */
  import { onMount } from 'svelte';
  import { fetchWifi, fetchLight } from './api.js';
  import { dict } from './i18n.svelte.js';
  import { bars } from './signal.js';

  /** The clock's settings, for the manual brightness and the automatic flag. */
  let { clock } = $props();

  const POLL_MS = 15000;
  const t = $derived(dict());

  let wifi = $state(null);
  let light = $state(null);

  const signal = $derived(wifi?.rssi != null ? bars(wifi.rssi) : 0);
  // Same condition the colour tab uses to call the brightness automatic: a
  // switch nobody can see (no sensor) must not be reported as on.
  const automatic = $derived(!!(clock.automaticLum && light?.present));
  const percent = $derived(
    automatic ? Math.round(light.applied ?? light.brightness ?? clock.lum) : clock.lum
  );

  async function refresh() {
    if (document.hidden) return;
    const [w, l] = await Promise.allSettled([fetchWifi(), fetchLight()]);
    wifi = w.status === 'fulfilled' ? w.value : null;
    if (l.status === 'fulfilled') light = l.value;
  }

  onMount(() => {
    refresh();
    const timer = setInterval(refresh, POLL_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  });
</script>

<div class="status-chips">
  {#if wifi}
    <span class="chip" title={wifi.ssid}>
      <span class="bars" aria-hidden="true">
        {#each [1, 2, 3, 4] as n (n)}<i class:on={n <= signal}></i>{/each}
      </span>
      <span>{t.tabs[3]} · {t.quality[signal - 1]}</span>
    </span>
  {/if}
  <span class="chip">
    <span class="dot" aria-hidden="true"></span>
    <span>{automatic ? t.automatic : t.brightness} · {percent} %</span>
  </span>
</div>

<style>
  .status-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }

  /* On a phone the header is one line: name and theme switch. Here rather
     than in app.css, where the scoped class would outrank the media query. */
  @media (max-width: 40rem) {
    .status-chips {
      display: none;
    }
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    box-sizing: border-box;
    height: var(--chip-height);
    padding: 0 0.85rem;
    border-radius: 999px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    color: var(--text);
    font-size: 0.8rem;
    white-space: nowrap;
  }

  .chip .bars {
    height: 0.8rem;
  }

  .dot {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: var(--accent);
  }
</style>
