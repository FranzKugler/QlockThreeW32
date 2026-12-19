<script>
  /**
   * Color
   * Colour tab: wheel for hue and saturation, sliders for hue, saturation and
   * brightness, and a preview of the lit clock face.
   *
   * @author   Franz Kugler / franz _AT_ franz _MINUS_ kugler _DOT_ de
   * @version  2.0
   * @created  15.8.2026
   * @updated  15.8.2026
   */
  import iro from '@jaames/iro';
  import { onMount } from 'svelte';
  import * as api from '../lib/api.js';
  import { throttle } from '../lib/throttle.js';
  import { cells } from '../lib/panel.js';
  import { dict } from '../lib/i18n.svelte.js';
  import { errorText } from '../lib/errors.js';
  import SliderRow from './SliderRow.svelte';
  import { hsvRgb, css, ledFor } from '../lib/colour.js';
  import { darkTheme } from '../lib/theme.svelte.js';

  // Aliased: a local binding called `state` would turn every `$state(...)` in
  // this component into a store subscription instead of the rune, and the
  // compiler only warns. See the note in CLAUDE.md.
  let { state: clock } = $props();

  const t = $derived(dict());

  // Null until asked, and left null when the clock cannot answer - in both
  // cases the automatic section stays hidden rather than appearing and then
  // vanishing again.
  let sensor = $state(null);

  /**
   * The face, polled separately from the sensor and more slowly: the letters
   * change every five minutes and the corners once a minute, so there is
   * nothing to gain from asking at the sensor's rate - and the clock's web
   * server answers one request at a time.
   */
  let panel = $state(null);
  const PANEL_POLL_MS = 5000;

  // Set when the clock refuses a calibration point, cleared on the next try.
  let calibrationError = $state(null);

  // Matches the sampling interval in the firmware, so the number moves as fast
  // as it can and no faster. Only while this tab is open: the clock's web
  // server is single-threaded and this is the only tab that needs live data.
  const POLL_MS = 2000;

  /*
   * What the brightness slider shows while the automatic is on: the level the
   * curve currently asks for, which is not clock.lum - that stays the manual
   * setting, to be given back when the automatic goes off again.
   */
  let autoLum = $state(0);

  // Polling must not yank the slider out from under a finger, nor undo an
  // adjustment that the next poll has not caught up with yet.
  let adjustedAt = 0;
  const SETTLE_MS = 2000;

  async function refresh() {
    try {
      const next = await api.fetchLight();
      sensor = next;

      // Two things have to be over before the slider follows the curve again.
      // The local one stops a poll yanking it out from under a finger. The
      // clock's own `adjusting` is the longer of the two: it holds the nudge
      // for ten seconds before learning from it, and `brightness` meanwhile is
      // still what the *old* line says - following that would snap the slider
      // back to a value the clock is not showing and is about to revise.
      const settled = Date.now() - adjustedAt > SETTLE_MS && !next.adjusting;
      if (settled && next.brightness != null) autoLum = next.brightness;
    } catch {
      /* older firmware has no /light; treat that as no sensor */
    }
  }

  /*
   * A nudge is an ordinary brightness write. The clock knows its own automatic
   * is on and reads it as "at this light, I want this much": it steps the
   * automatic aside, and ten seconds after the last move it keeps the pair and
   * fits its line again through everything it has been told. Nothing here has
   * to know that, and there is no button to press afterwards, because the
   * adjustment *is* the lesson.
   *
   * Throttled like the colour wheel and for the same reason: one POST per
   * pointer move would bury the clock's single-threaded web server.
   */
  const pushNudge = throttle((want) => api.setColor({ lum: want }), 250);

  function nudge() {
    adjustedAt = Date.now();
    pushNudge(autoLum);
  }

  async function refreshPanel() {
    try {
      panel = await api.fetchPanel();
    } catch {
      /* older firmware has no /panel; the face stays empty rather than wrong */
    }
  }

  onMount(() => {
    refresh();
    refreshPanel();
    const timer = setInterval(refresh, POLL_MS);
    const faceTimer = setInterval(refreshPanel, PANEL_POLL_MS);
    return () => {
      clearInterval(timer);
      clearInterval(faceTimer);
    };
  });

  /*
   * The two images are updated independently, so this UI can find itself
   * talking to a firmware from before the line existed: it answers /light with
   * a reading and no curve at all. Everything below is gated on this rather
   * than on `present`, because reading a field that is not there would take
   * the whole tab down.
   */
  const hasCurve = $derived(sensor?.slope != null);

  // Whether the ambient light is actually in charge of the display right now.
  const autoActive = $derived(sensor?.present && clock.automaticLum && hasCurve);

  /*
   * The regulated range, taken from the clock rather than assumed here. Below a
   * fifth the face is not really readable, and zero is the display switching
   * itself off - a mode chosen in the display tab, never something the light
   * sensor decides. The slider therefore stops where the regulation stops,
   * instead of letting somebody ask for a level the clock will quietly refuse.
   */
  const autoMin = $derived(sensor?.minPercent ?? 20);
  const autoMax = $derived(sensor?.maxPercent ?? 100);

  async function resetCurve() {
    const result = await api.resetLightCurve();
    calibrationError = result.error ?? null;
    if (!result.error) sensor = result;
  }

  /*
   * Colour and brightness go separately, and that is not tidiness.
   *
   * A body carrying `lum` is a statement about the brightness, and with the
   * automatic on the clock keeps it as a calibration point. Sending all three
   * on every change therefore meant that dragging the colour wheel taught the
   * automatic a point nobody had asked for, at whatever brightness happened to
   * be showing. The firmware now treats each field as optional; this sends
   * only the one that moved.
   */
  const pushColour = throttle((hue, sat) => api.setColor({ hue, sat }), 120);
  const sendColour = () => pushColour(clock.hue, clock.sat);

  const pushBrightness = throttle((lum) => api.setColor({ lum }), 120);
  const sendBrightness = () => pushBrightness(clock.lum);

  let picker = null;
  // Set while we move the wheel ourselves, so its change event doesn't bounce
  // back into the slider that caused it.
  let applying = false;

  const WHEEL_SIZE = 200;

  // The wheel picks hue and saturation only. Brightness is a separate value in
  // the firmware (CHSV(hue, sat, 255), scaled afterwards), so it stays out of
  // the wheel: feeding it in as HSL lightness would wash the colour out towards
  // white and silently change the saturation.
  function wheel(node) {
    picker = new iro.ColorPicker(node, {
      width: WHEEL_SIZE,
      borderWidth: 2,
      borderColor: 'rgba(128,128,128,0.35)',
      layout: [{ component: iro.ui.Wheel }],
      color: { h: clock.hue, s: clock.sat, v: 100 }
    });

    const onChange = (color) => {
      if (applying) return;
      clock.hue = Math.round(color.hsv.h);
      clock.sat = Math.round(color.hsv.s);
      sendColour();
    };
    picker.on('color:change', onChange);

    return {
      destroy() {
        picker.off('color:change', onChange);
        picker = null;
      }
    };
  }

  /** Moves the wheel handle after a slider changed hue or saturation. */
  function syncWheel() {
    if (!picker) return;
    applying = true;
    picker.color.set({ h: clock.hue, s: clock.sat, v: 100 });
    applying = false;
  }

  function onWheelValueChange() {
    syncWheel();
    sendColour();
  }

  /*
   * Quick picks: seven colours and white, one tap each. White is saturation
   * zero; its hue is left as it was, since below LIT_MIN_SAT nothing shows it.
   * The names are in the locales (t.swatchNames), in this order.
   */
  const SWATCHES = [
    { hue: 32, sat: 100 },
    { hue: 0, sat: 100 },
    { hue: 120, sat: 100 },
    { hue: 180, sat: 100 },
    { hue: 230, sat: 100 },
    { hue: 275, sat: 100 },
    { hue: 325, sat: 100 },
    { hue: null, sat: 0 }
  ];

  const isPicked = (swatch) =>
    swatch.hue === null
      ? clock.sat < LIT_MIN_SAT
      : clock.hue === swatch.hue && clock.sat === swatch.sat;

  function pick(swatch) {
    if (swatch.hue !== null) clock.hue = swatch.hue;
    clock.sat = swatch.sat;
    syncWheel();
    sendColour();
  }

  const HUE_TRACK =
    'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)';

  // Saturation runs from white to the pure hue; brightness from black to the
  // colour at full brightness.
  const satTrack = $derived(
    `linear-gradient(to right, ${css(hsvRgb(clock.hue, 0, 100))}, ${css(hsvRgb(clock.hue, 100, 100))})`
  );
  const lumTrack = $derived(
    `linear-gradient(to right, #000, ${css(hsvRgb(clock.hue, clock.sat, 100))})`
  );

  const face = $derived(cells(panel));

  /**
   * How a lit letter is drawn: the chosen hue at full saturation and full
   * value, whatever the clock is actually set to.
   *
   * It used to be the real colour blended towards the face by the brightness,
   * which is what a dim LED looks like and which made the preview useless: at
   * 30 % brightness and 40 % saturation the letters were a few per cent away
   * from the face they sat on, and the one thing this window is for - reading
   * what the clock says - could not be done. The preview shows *which* letters
   * are lit; how bright the clock runs is on the wall and on the slider.
   *
   * Below LIT_MIN_SAT the hue means nothing anyway - it is a colour nobody
   * chose, arrived at by dragging saturation to the bottom - so the letters
   * are simply white, which is what the clock is really showing.
   */
  const LIT_MIN_SAT = 20;

  /*
   * The face follows the theme: black in the dark one, white in the light
   * one, which is what the real panel is. White letters on a white face would
   * vanish, so for a white clock the light face is tinted grey instead - the
   * letters then carry a glow and a hairline edge, see app.css.
   */
  const white = $derived(clock.sat < LIT_MIN_SAT);
  const litRgb = $derived(white ? [255, 255, 255] : ledFor(clock.hue, darkTheme()));

  const ledColor = $derived(css(litRgb));

  /**
   * The four corner LEDs, in reading order.
   *
   * With the coloured corners switched on they are not in the display colour:
   * the newest one walks the hue wheel with the seconds, so its colour says
   * roughly how far into the minute the clock is. The clock computes that -
   * `cornerColors` in /panel - because the driver is the only place that knows
   * it, and a second implementation here would be one to keep in step.
   *
   * Absent means the mode is off, and then a lit corner is simply the display
   * colour, as before. The colours arrive at full intensity and are drawn at
   * full intensity, the same as the letters.
   */
  const corners = $derived.by(() =>
    [0, 1, 2, 3].map((i) => {
      const hex = panel?.cornerColors?.[i];
      if (hex === undefined) return { on: panel?.corners?.[i] === true, color: null };
      if (!hex) return { on: false, color: null };

      const rgb = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
      return { on: true, color: css(rgb) };
    })
  );
</script>

<div class="colour-layout">
  <!--
    The real face, not a mock-up of one: the letters are the panel of the
    language that is running and the lit ones are read off the clock's frame
    buffer. What is on screen here is what is on the wall, a wrong render
    included - which is the point of not rebuilding the grammar in JavaScript.
  -->
  <section class="face-col">
    <h2 class="col-label">{t.livePreview}</h2>
    <div
      class="preview"
      class:dark-face={darkTheme()}
      class:white-face={white && !darkTheme()}
      style="--led: {ledColor}"
      role="img"
      aria-label={panel?.text || t.colorTitle}
    >
      <!-- Keyed by position; `--led` is overridden per corner only when the
           clock says that corner is showing a colour of its own. -->
      {#each ['tl', 'tr', 'br', 'bl'] as where, i (where)}
        <span
          class="corner {where}"
          class:on={corners[i].on}
          style={corners[i].color ? `--led: ${corners[i].color}` : ''}
        ></span>
      {/each}

      <!-- Keyed by position, not by letter: a panel carries the same letter
           many times over and a keyed each would throw on the repeat. -->
      <div class="letters" aria-hidden="true">
        {#each face as cell (cell.key)}
          <span class:on={cell.on}>{cell.letter}</span>
        {/each}
      </div>
    </div>
    {#if panel?.text}
      <p class="face-caption">{panel.text}</p>
    {/if}
  </section>

  <div class="controls-col">
    <section class="card">
      <h2>{t.colorTitle}</h2>

      <!-- Wheel or sliders: both set the same hue and saturation, and each
           follows the other. Brightness has no place on the wheel. -->
      <div class="picker">
        <div class="wheel" use:wheel></div>

        <div class="swatches" role="group" aria-label={t.quickPick}>
          {#each SWATCHES as swatch, i (i)}
            <button
              type="button"
              class="swatch-button"
              aria-label={t.swatchNames[i]}
              title={t.swatchNames[i]}
              aria-pressed={isPicked(swatch)}
              style="background: {swatch.hue === null ? '#fff' : css(hsvRgb(swatch.hue, 90, 95))}"
              onclick={() => pick(swatch)}
            ></button>
          {/each}
        </div>
      </div>

      <SliderRow
        id="hue"
        label={t.hue}
        unit="°"
        min={0}
        max={359}
        stepSize={2}
        wrap
        bind:value={clock.hue}
        track={HUE_TRACK}
        onchange={onWheelValueChange}
      />

      <SliderRow
        id="sat"
        label={t.saturation}
        unit="%"
        bind:value={clock.sat}
        track={satTrack}
        onchange={onWheelValueChange}
      />

      <!--
        Two meanings, one control. With the automatic off it is the brightness.
        With it on it is "at this light, I want this much": the clock keeps the
        pair and fits its line again through everything it has been told. Which
        is the only way it can ever learn anything - nudging the slider is the
        one signal a user gives about whether the automatic got it right, so
        that nudge has to be the lesson. There is deliberately nothing to press
        afterwards.
      -->
      {#if autoActive}
        <SliderRow
          id="lum"
          label={t.brightness}
          unit="%"
          min={autoMin}
          max={autoMax}
          bind:value={autoLum}
          track={lumTrack}
          onchange={nudge}
        />
        <p class="hint">{t.calHint}</p>
      {:else}
        <SliderRow
          id="lum"
          label={t.brightness}
          unit="%"
          bind:value={clock.lum}
          track={lumTrack}
          onchange={sendBrightness}
        />
      {/if}
    </section>

    <!--
      Only shown when the clock has a light sensor. Most do not: the firmware is
      the same for every build of the clock and the sensor is an addition, so a
      switch that cannot do anything would be worse than no switch at all.
    -->
    {#if sensor?.present}
      <section class="card">
        <div class="card-head">
          <h2><label for="autoLum">{t.automatic}</label></h2>
          <span class="switch">
            <input
              id="autoLum"
              type="checkbox"
              bind:checked={clock.automaticLum}
              onchange={() => api.setAutoLuminance(clock.automaticLum)}
            />
            <span></span>
          </span>
        </div>

        <div class="tiles">
          <div class="tile">
            <span class="tile-key">{t.measured}</span>
            {#if sensor.available}
              <span class="tile-value">{sensor.lux.toFixed(1)} <small>lx</small></span>
              <!-- The unsmoothed reading beside it: moving the sensor around
                   behind the panel is only possible with a number that reacts. -->
              <span class="tile-sub">{sensor.raw.toFixed(1)} lx</span>
            {:else}
              <span class="tile-value">…</span>
            {/if}
          </div>
          {#if hasCurve}
            <div class="tile">
              <span class="tile-key">{t.calibration}</span>
              <span class="tile-value">{sensor.taught ?? 0}</span>
              <span class="tile-sub">{t.calTaught(sensor.taught ?? 0)}</span>
            </div>
          {/if}
        </div>

        {#if calibrationError}
          <p class="hint error">{errorText(t, calibrationError, '')}</p>
        {/if}

        <p class="hint">{t.ldrHint}</p>

        <div class="card-actions">
          <a class="more-link" href="#luminance">{t.lumTitle} →</a>
          {#if hasCurve}
            <button type="button" class="secondary" onclick={resetCurve}>{t.calReset}</button>
          {/if}
        </div>
      </section>
    {/if}
  </div>
</div>

<style>
  .error {
    color: var(--danger, #c0392b);
  }
</style>
