<script>
  /**
   * ThemeSwitch
   * Light, dark, or follow the system - three buttons in the header. The
   * state lives in lib/theme.svelte.js; this is only the control for it.
   *
   * Icons are drawn inline, like the burger: nothing on this page may need
   * the network.
   *
   * @author   Franz Kugler / franz _AT_ franz _MINUS_ kugler _DOT_ de
   * @version  1.0
   * @created  19.12.2026
   * @updated  19.12.2026
   */
  import { dict } from './i18n.svelte.js';
  import { theme, setTheme } from './theme.svelte.js';

  const t = $derived(dict());

  const ICONS = {
    light:
      'M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4' +
      'M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
    dark: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
    auto: 'M3 4h18v12H3zM8 20h8M12 16v4'
  };

  const options = $derived([
    { id: 'light', label: t.themeLight },
    { id: 'dark', label: t.themeDark },
    { id: 'auto', label: t.themeAuto }
  ]);
</script>

<div class="theme-switch" role="group" aria-label={t.themeLabel}>
  {#each options as option (option.id)}
    <button
      type="button"
      aria-pressed={theme() === option.id}
      aria-label={option.label}
      title={option.label}
      onclick={() => setTheme(option.id)}
    >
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
        <path d={ICONS[option.id]} />
      </svg>
    </button>
  {/each}
</div>

<style>
  .theme-switch {
    display: inline-flex;
    flex: 0 0 auto;
    gap: 2px;
    padding: 3px;
    border-radius: 999px;
    background: var(--surface-2);
    border: 1px solid var(--border);
  }

  button {
    appearance: none;
    display: grid;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    padding: 0;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: var(--muted);
    cursor: pointer;
    transition: background-color 0.15s, color 0.15s;
  }

  button:hover {
    color: var(--text);
  }

  button[aria-pressed="true"] {
    background: var(--surface);
    color: var(--accent);
    box-shadow: 0 1px 3px rgb(0 0 0 / 0.12);
  }

  button:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    button {
      transition: none;
    }
  }
</style>
