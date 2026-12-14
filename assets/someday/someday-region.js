/**
 * Someday campaign region helpers (GitHub Pages — no edge geo by default).
 * Preference is set only on manual edition switch, never from auto-detect.
 *
 * Editions are registry-driven (eu / cee / de / us).
 */
(function (root) {
  var PREF_KEY = 'sunnomad_someday_edition';

  /**
   * Central edition registry.
   * path: public URL
   * countries: ISO 3166-1 alpha-2 (used when a country hint is available)
   * locales: exact locale tags
   * localePrefixes: language-region / language prefixes
   * default: true = fallback when nothing matches
   *
   * Switzerland (CH): not listed here — resolved by browser language
   * (German → de, otherwise → eu).
   */
  var EDITIONS = {
    de: {
      id: 'de',
      path: '/someday-de/',
      label: 'Deutschland',
      countries: ['DE', 'AT', 'LI'],
      locales: ['de', 'de-DE', 'de-AT', 'de-CH', 'de-LI', 'de-LU', 'de-BE'],
      localePrefixes: ['de-', 'de']
    },
    us: {
      id: 'us',
      path: '/someday-us/',
      label: 'North America',
      countries: [
        'US', 'CA', 'MX', 'AR', 'CL', 'CO', 'PE', 'VE', 'UY', 'PY', 'BO',
        'CR', 'PA', 'GT', 'HN', 'SV', 'NI', 'DO', 'PR', 'CU', 'EC', 'BR',
        'AU', 'NZ'
      ],
      locales: [
        'en-US', 'en-CA', 'en-AU', 'en-NZ',
        'es-US', 'es-MX', 'es-AR', 'es-CL', 'es-CO', 'es-PE', 'es-VE',
        'es-UY', 'es-PY', 'es-BO', 'es-CR', 'es-PA', 'es-GT', 'es-HN',
        'es-SV', 'es-NI', 'es-DO', 'es-PR', 'es-CU', 'es-EC',
        'fr-CA', 'pt-BR'
      ],
      localePrefixes: [
        'en-us', 'en-ca', 'en-au', 'en-nz',
        'es-us', 'es-mx', 'es-ar', 'es-cl', 'es-co', 'es-pe', 'es-ve',
        'es-uy', 'es-py', 'es-bo', 'es-cr', 'es-pa', 'es-gt', 'es-hn',
        'es-sv', 'es-ni', 'es-do', 'es-pr', 'es-cu', 'es-ec',
        'fr-ca', 'pt-br'
      ]
    },
    cee: {
      id: 'cee',
      path: '/someday-cee/',
      label: 'Central & Eastern Europe',
      countries: ['PL', 'CZ', 'SK', 'HU', 'LT', 'LV', 'EE', 'RO', 'UA'],
      locales: [
        'pl-PL', 'cs-CZ', 'sk-SK', 'hu-HU',
        'lt-LT', 'lv-LV', 'et-EE', 'ro-RO', 'uk-UA',
        'pl', 'cs', 'sk', 'hu', 'lt', 'lv', 'et', 'ro', 'uk'
      ],
      localePrefixes: [
        'pl-', 'cs-', 'sk-', 'hu-', 'lt-', 'lv-', 'et-', 'ro-', 'uk-'
      ]
    },
    eu: {
      id: 'eu',
      path: '/someday-eu/',
      label: 'Europe',
      countries: [],
      locales: [],
      localePrefixes: [],
      default: true
    }
  };

  var VALID_IDS = Object.keys(EDITIONS);
  var MATCH_ORDER = ['de', 'cee', 'us'];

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

  function isValidEdition(id) {
    return !!id && !!EDITIONS[id];
  }

  function getManualPreference() {
    var v = safeGet(PREF_KEY);
    return isValidEdition(v) ? v : null;
  }

  /** Manual only — do not call from auto-routing. */
  function setManualPreference(edition) {
    if (isValidEdition(edition)) safeSet(PREF_KEY, edition);
  }

  function defaultEdition() {
    for (var i = 0; i < VALID_IDS.length; i++) {
      if (EDITIONS[VALID_IDS[i]].default) return VALID_IDS[i];
    }
    return 'eu';
  }

  function getNavigatorLocales() {
    var list = [];
    try {
      if (navigator.languages && navigator.languages.length) {
        list = Array.prototype.slice.call(navigator.languages);
      } else if (navigator.language) {
        list = [navigator.language];
      }
    } catch (e) {}
    return list;
  }

  function normalizeLocale(raw) {
    return String(raw || '').replace('_', '-').trim();
  }

  function isGermanLocaleTag(tag) {
    var lower = normalizeLocale(tag).toLowerCase();
    if (!lower) return false;
    if (lower === 'de') return true;
    if (lower.indexOf('de-') === 0) return true;
    return false;
  }

  function localeSuggestsGerman() {
    var list = getNavigatorLocales();
    for (var i = 0; i < list.length; i++) {
      if (isGermanLocaleTag(list[i])) return true;
    }
    return false;
  }

  /**
   * Optional country hint without calling an external geolocation API.
   * Supports a pre-injected meta tag or a CDN cookie if the host ever sets one.
   */
  function getCountryHint() {
    try {
      if (root.__SUNNOMAD_COUNTRY__) {
        return String(root.__SUNNOMAD_COUNTRY__).toUpperCase();
      }
    } catch (e) {}
    try {
      var meta = typeof document !== 'undefined'
        ? document.querySelector('meta[name="geo-country"], meta[name="sunnomad-country"]')
        : null;
      if (meta && meta.content) return String(meta.content).trim().toUpperCase();
    } catch (e2) {}
    try {
      var m = typeof document !== 'undefined'
        ? document.cookie.match(/(?:^|;\s*)(?:cf_country|sunnomad_country)=([A-Za-z]{2})/)
        : null;
      if (m) return m[1].toUpperCase();
    } catch (e3) {}
    return null;
  }

  function editionForCountry(cc) {
    if (!cc) return null;
    var code = String(cc).toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) return null;

    /* CH: German browser language → de, otherwise European edition */
    if (code === 'CH') {
      return localeSuggestsGerman() ? 'de' : defaultEdition();
    }

    for (var i = 0; i < MATCH_ORDER.length; i++) {
      var ed = EDITIONS[MATCH_ORDER[i]];
      if (ed && ed.countries && ed.countries.indexOf(code) !== -1) return MATCH_ORDER[i];
    }
    /* Any other country code → European default (do not fall through to locale). */
    return defaultEdition();
  }

  function editionForLocaleTag(tag) {
    var raw = normalizeLocale(tag);
    if (!raw) return null;
    var lower = raw.toLowerCase();

    for (var i = 0; i < MATCH_ORDER.length; i++) {
      var ed = EDITIONS[MATCH_ORDER[i]];
      if (!ed) continue;
      var locales = ed.locales || [];
      for (var j = 0; j < locales.length; j++) {
        if (locales[j].toLowerCase() === lower) return MATCH_ORDER[i];
      }
      var prefixes = ed.localePrefixes || [];
      for (var k = 0; k < prefixes.length; k++) {
        var p = prefixes[k].toLowerCase();
        if (p === 'de') {
          if (lower === 'de' || lower.indexOf('de-') === 0) return MATCH_ORDER[i];
          continue;
        }
        if (lower.indexOf(p) === 0) return MATCH_ORDER[i];
      }
    }
    return null;
  }

  function localeSuggestsEdition() {
    var list = getNavigatorLocales();
    for (var i = 0; i < list.length; i++) {
      var hit = editionForLocaleTag(list[i]);
      if (hit) return hit;
    }
    return null;
  }

  /** @deprecated keep for callers that still check Americas locale */
  function localeSuggestsUs() {
    return localeSuggestsEdition() === 'us';
  }

  /**
   * Resolve edition for /someday/ routing and homepage teaser.
   * Priority:
   *   1. manual preference
   *   2. country geolocation hint (if present; CH uses language)
   *   3. browser locale
   *   4. European default
   * Explicit /someday-eu|us|cee|de/ URLs are never redirected by this helper.
   */
  function resolveEdition() {
    var manual = getManualPreference();
    if (manual) return manual;

    var country = getCountryHint();
    if (country) return editionForCountry(country);

    var byLocale = localeSuggestsEdition();
    if (byLocale) return byLocale;

    return defaultEdition();
  }

  function editionPath(edition, search, hash) {
    var ed = EDITIONS[edition] || EDITIONS[defaultEdition()];
    return ed.path + (search || '') + (hash || '');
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

  /** Wire footer edition links (sets manual pref on click). */
  function bindEditionSwitcher(currentEdition) {
    document.addEventListener(
      'click',
      function (ev) {
        var a = ev.target && ev.target.closest ? ev.target.closest('[data-sd-edition]') : null;
        if (!a) return;
        var next = a.getAttribute('data-sd-edition');
        if (!isValidEdition(next)) return;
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
    EDITIONS: EDITIONS,
    getManualPreference: getManualPreference,
    setManualPreference: setManualPreference,
    resolveEdition: resolveEdition,
    localeSuggestsUs: localeSuggestsUs,
    localeSuggestsEdition: localeSuggestsEdition,
    localeSuggestsGerman: localeSuggestsGerman,
    getCountryHint: getCountryHint,
    editionForCountry: editionForCountry,
    editionPath: editionPath,
    track: track,
    bindEditionSwitcher: bindEditionSwitcher
  };
})(typeof window !== 'undefined' ? window : this);
