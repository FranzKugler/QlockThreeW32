<script>
  /**
   * App
   * Shell of the configuration SPA: loads the clock's settings once, then
   * hands them to the section shown by the selected tab.
   *
   * @author   Franz Kugler / franz _AT_ franz _MINUS_ kugler _DOT_ de
   * @version  2.0
   * @created  15.8.2026
   * @updated  15.8.2026
   */
  import { onMount } from 'svelte';
  import { fetchState, fetchExpert, fetchLanguages } from './lib/api.js';
  import { status } from './lib/status.svelte.js';
  import { dict, setLanguage, setLanguageList } from './lib/i18n.svelte.js';
  import { appName, setAppName } from './lib/appname.svelte.js';
  import { setAccent } from './lib/theme.svelte.js';
  import ThemeSwitch from './lib/ThemeSwitch.svelte';
  import StatusChips from './lib/StatusChips.svelte';
  import { ICONS } from './lib/icons.js';
  import Display from './sections/Display.svelte';
  import Color from './sections/Color.svelte';
  import Timezone from './sections/Timezone.svelte';
  import Wifi from './sections/Wifi.svelte';
  import Ota from './sections/Ota.svelte';
  import Debug from './sections/Debug.svelte';
  import Storage from './sections/Storage.svelte';
  import Expert from './sections/Expert.svelte';
  import Luminance from './sections/Luminance.svelte';

  // Labels come from t.tabs, in this order. The last four are only offered
  // once the clock is unlocked; t.tabs keeps all eight either way, so the label
  // of a tab is found by its place in this list rather than in the visible one.
  const ALL_TABS = ['display', 'color', 'timezone', 'wifi', 'ota', 'luminance', 'debug', 'storage'];
  const OPEN_TABS = 4;

  let active = $state('display');
  let clock = $state(null);
  let loadError = $state(null);

  // Until the clock says otherwise it is locked. That is the safe way round:
  // an older firmware with no /expert at all answers 404, and the tabs stay
  // away rather than being offered against endpoints that refuse them.
  let expert = $state({ enrolled: false, unlocked: false, grace: 0, lockedOut: false });

  // The "more" menu holding the tabs behind the lock. There are never more
  // than four open tabs plus that one button, which is what a phone's bottom
  // bar holds without labels getting cramped - and the desktop row uses the
  // same split, so the two layouts never disagree about where a tab lives.
  let menuOpen = $state(false);
  let navEl = $state(null);

  const t = $derived(dict());
  const primaryTabs = ALL_TABS.slice(0, OPEN_TABS);
  const moreTabs = $derived(expert.unlocked ? ALL_TABS.slice(OPEN_TABS) : []);
  // Decorative: the clock's own letter grid, three by three, lit in the accent.
  const LOGO = [1, 0, 1, 0, 1, 0, 1, 1, 0];
  const labelOf = (id) => t.tabs[ALL_TABS.indexOf(id)];
  // Two screens are reachable by address as well as - in one case - by chip.
  // #expert has no chip at all, on purpose. #luminance has one once the clock
  // is unlocked, and stays reachable by address while it is locked: the
  // brightness screen is read-only then, which is what somebody wants when the
  // automatic feels wrong and they have no password to hand.
  const HASH_SCREENS = { '#expert': 'expert', '#luminance': 'luminance' };

  function select(id) {
    active = id;
    menuOpen = false;
    // Leave the hash behind, or reloading the page would land back on it.
    if (location.hash) history.replaceState(null, '', location.pathname);
  }

  /**
   * The expert screen has no chip in the tab row - there is nothing there for
   * someone who has not gone looking, and a visible one would only invite
   * guessing. `#expert` in the address is the way in.
   */
  async function syncFromHash() {
    const screen = HASH_SCREENS[location.hash];
    if (!screen) return;

    active = screen;
    if (screen !== 'expert') return;

    // Fetched again on the way in: the reset window is counting down, and a
    // value read when the page loaded would be stale by minutes.
    try {
      expert = await fetchExpert();
    } catch {
      /* keep what we have */
    }
  }

  /**
   * Takes the state the clock answered with. Locking while an expert tab is
   * open would leave it on screen with every request behind it refused, so
   * step back to the front.
   */
  function applyExpert(next) {
    expert = next;
    // The brightness screen survives locking, because it is still readable at
    // #luminance - it simply stops offering the writes. Everything else behind
    // the lock would be left on screen with every request behind it refused.
    if (!next.unlocked && active !== 'luminance' && ALL_TABS.indexOf(active) >= OPEN_TABS) {
      active = 'display';
    }
  }

  // Close the menu the way a menu is expected to close.
  function onWindowKeydown(event) {
    if (event.key === 'Escape') menuOpen = false;
  }

  function onWindowPointerdown(event) {
    if (menuOpen && navEl && !navEl.contains(event.target)) menuOpen = false;
  }

  // The UI speaks whatever the clock speaks, so changing the language in the
  // display tab switches this page over as well.
  $effect(() => {
    if (clock) setLanguage(clock.language);
  });

  // Heading, browser tab and home screen label all follow the clock's own name,
  // which is the only thing distinguishing two of them on one network. The
  // WLAN tab updates it in place after a rename.
  $effect(() => {
    if (clock?.hostname) setAppName(clock.hostname);
  });

  // The page takes the clock's colour as its accent, live while the colour
  // tab is being dragged - see accentFor() in lib/colour.js.
  $effect(() => {
    if (clock) setAccent(clock.hue, clock.sat);
  });

  async function load() {
    loadError = null;
    try {
      clock = await fetchState();
    } catch (err) {
      loadError = err.message;
    }

    // Which languages the clock has, and what it calls them. Asked once:
    // it cannot change without a firmware update, and a firmware update
    // reloads this page anyway.
    try {
      setLanguageList(await fetchLanguages());
    } catch {
      // Firmware from before /languages existed. The built-in list is that
      // firmware's list, so the picker is right for it.
    }

    try {
      expert = await fetchExpert();
    } catch {
      // Not fatal, and not a reason to unlock anything: the default above
      // already says locked.
    }
  }

  onMount(async () => {
    await load();
    await syncFromHash();
  });
</script>

{#snippet icon(id)}
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d={ICONS[id]} />
  </svg>
{/snippet}

<svelte:window
  onkeydown={onWindowKeydown}
  onpointerdown={onWindowPointerdown}
  onhashchange={syncFromHash}
/>

<div class="app">
  <!--
    On a narrow screen the nav leaves the header and becomes a bar along the
    bottom edge (see app.css); it stays in the header in the markup so the tab
    order is the same either way.
  -->
  <header>
    <div class="titlebar">
      <div class="brand">
        <span class="logo" aria-hidden="true">
          {#each LOGO as lit, i (i)}<i class:on={lit}></i>{/each}
        </span>
        <h1>{appName()}</h1>
      </div>
      {#if clock}
        <StatusChips {clock} />
      {/if}
      <ThemeSwitch />
    </div>

    {#if clock}
      <nav bind:this={navEl} aria-label={t.navSections}>
        <div class="tabs">
          {#each primaryTabs as id (id)}
            <button
              type="button"
              aria-current={active === id ? 'page' : undefined}
              onclick={() => select(id)}
            >
              {@render icon(id)}
              <span>{labelOf(id)}</span>
            </button>
          {/each}

          <!-- The expert tabs are tabs of their own in the row, as they always
               were. Only on a phone, where the bottom bar has room for five,
               do they fold into "more" below instead. -->
          {#each moreTabs as id (id)}
            <button
              type="button"
              class="expert-tab"
              aria-current={active === id ? 'page' : undefined}
              onclick={() => select(id)}
            >
              {@render icon(id)}
              <span>{labelOf(id)}</span>
            </button>
          {/each}

          {#if moreTabs.length}
            <div class="more">
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-controls="more-menu"
                aria-current={moreTabs.includes(active) ? 'page' : undefined}
                onclick={() => (menuOpen = !menuOpen)}
              >
                {@render icon('more')}
                <span>{t.more}</span>
              </button>

              {#if menuOpen}
                <div class="more-menu" id="more-menu">
                  {#each moreTabs as id (id)}
                    <button
                      type="button"
                      aria-current={active === id ? 'page' : undefined}
                      onclick={() => select(id)}
                    >
                      {@render icon(id)}
                      <span>{labelOf(id)}</span>
                    </button>
                  {/each}
                </div>
              {/if}
            </div>
          {/if}
        </div>
      </nav>
    {/if}
  </header>

  <!-- Two columns of cards on most tabs; the expert screen and the
       brightness workbench keep the old single-column measure. -->
  <main class:narrow={active === 'expert' || active === 'luminance'}>
  {#if clock}
    {#if status.error}
      <p class="banner">{t.writeFailed} — {status.error}</p>
    {/if}

    {#if active === 'display'}
      <Display state={clock} {expert} />
    {:else if active === 'color'}
      <Color state={clock} />
    {:else if active === 'timezone'}
      <Timezone state={clock} />
    {:else if active === 'wifi'}
      <Wifi />
    {:else if active === 'ota'}
      <Ota />
    {:else if active === 'debug'}
      <Debug />
    {:else if active === 'storage'}
      <Storage />
    {:else if active === 'luminance'}
      <!-- The same screen either way; the lock decides whether it offers the
           writes. Two components would be two things to keep in step. -->
      <Luminance {expert} />
    {:else}
      <Expert {expert} onchange={applyExpert} />
    {/if}
  {:else if loadError}
    <p class="centered">
      {t.clockUnreachable} — {loadError}
      <br />
      <button type="button" onclick={load}>{t.retry}</button>
    </p>
  {:else}
    <p class="centered">{t.loading}</p>
  {/if}
  </main>
</div>
