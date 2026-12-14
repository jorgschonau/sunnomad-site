/**
 * Someday campaign region helpers (GitHub Pages — no edge geo).
 * Preference is set only on manual edition switch, never from auto-detect.
 */
(function (root) {
  var PREF_KEY = 'sunnomad_someday_edition';
  var US_LOCALE =
    /^(en-US|en-CA|en-AU|en-NZ|es-US|es-MX|es-AR|es-CL|es-CO|es-PE|es-VE|es-UY|es-PY|es-BO|es-CR|es-PA|es-GT|es-HN|es-SV|es-NI|es-DO|es-PR|es-CU|es-EC|fr-CA|pt-BR)$/i;

  // Broader: language-region pairs common in the Americas / ANZ
  var US_PREFIX =
    /^(en-(us|ca|au|nz)|es-(us|mx|ar|cl|co|pe|ve|uy|py|bo|cr|pa|gt|hn|sv|ni|do|pr|cu|ec|mx)|fr-ca|pt-br)/i;

  function safeGet(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function safeSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {}
  }

  function getManualPreference() {
    var v = safeGet(PREF_KEY);
    return v === 'us' || v === 'eu' ? v : null;
  }

  /** Manual only — do not call from auto-routing. */
  function setManualPreference(edition) {
    if (edition === 'us' || edition === 'eu') safeSet(PREF_KEY, edition);
  }

  function localeSuggestsUs() {
    var list = [];
    try {
      if (navigator.languages && navigator.languages.length) {
        list = Array.prototype.slice.call(navigator.languages);
      } else if (navigator.language) {
        list = [navigator.language];
      }
    } catch (e) {}

    for (var i = 0; i < list.length; i++) {
      var raw = String(list[i] || '').replace('_', '-');
      if (US_LOCALE.test(raw) || US_PREFIX.test(raw)) return true;
    }
    return false;
  }

  /**
   * Resolve edition for /someday/ routing and homepage teaser.
   * Priority: manual preference → browser locale → EU fallback.
   * (No CF-IPCountry / edge geo on GitHub Pages.)
   */
  function resolveEdition() {
    var manual = getManualPreference();
    if (manual) return manual;
    return localeSuggestsUs() ? 'us' : 'eu';
  }

  function editionPath(edition, search, hash) {
    var base = edition === 'us' ? '/someday-us/' : '/someday-eu/';
    return base + (search || '') + (hash || '');
  }

  function track(eventName, props) {
    var payload = Object.assign(
      {
        campaign: 'someday',
        path: typeof location !== 'undefined' ? location.pathname : null
      },
      props || {}
    );
    root.dataLayer = root.dataLayer || [];
    root.dataLayer.push(Object.assign({ event: eventName }, payload));
    if (typeof root.gtag === 'function') root.gtag('event', eventName, payload);
    try {
      root.dispatchEvent(
        new CustomEvent('sunnomad:analytics', {
          detail: { name: eventName, props: payload }
        })
      );
    } catch (e) {}
  }

  /** Wire footer Europe · North America links (sets manual pref on click). */
  function bindEditionSwitcher(currentEdition) {
    document.addEventListener(
      'click',
      function (ev) {
        var a = ev.target && ev.target.closest ? ev.target.closest('[data-sd-edition]') : null;
        if (!a) return;
        var next = a.getAttribute('data-sd-edition');
        if (next !== 'us' && next !== 'eu') return;
        setManualPreference(next);
        track('campaign_edition_switch', {
          edition: next,
          from_edition: currentEdition,
          placement: 'footer'
        });
      },
      true
    );
  }

  root.SunNomadSomeday = {
    PREF_KEY: PREF_KEY,
    getManualPreference: getManualPreference,
    setManualPreference: setManualPreference,
    resolveEdition: resolveEdition,
    localeSuggestsUs: localeSuggestsUs,
    editionPath: editionPath,
    track: track,
    bindEditionSwitcher: bindEditionSwitcher
  };
})(typeof window !== 'undefined' ? window : this);
