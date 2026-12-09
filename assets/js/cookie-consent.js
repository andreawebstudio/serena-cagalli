/* Serena Cagalli — banner cookie (Linee guida Garante Privacy, 10 giugno 2021)
 *
 * - "Accetta" e "Rifiuta" hanno la stessa evidenza; la X chiude e vale come rifiuto.
 * - La scelta viene salvata nel browser (localStorage) per 6 mesi, poi viene richiesta di nuovo.
 * - Il link "Preferenze cookie" nel footer (attributo data-cookie-settings) riapre il banner.
 *
 * La mappa di Google Maps in "Dove ricevo" è incorporata direttamente nella pagina (scelta del cliente).
 * Eventuali strumenti futuri (statistiche, video o post dai social) possono essere attivati solo dopo il consenso:
 *
 *   window.CookieConsent.onAccept(function () { ...carica lo script... });
 */
(function () {
  'use strict';

  var KEY = 'sc-cookie-consent';
  var MAX_AGE = 180 * 24 * 60 * 60 * 1000; // 6 mesi
  var acceptCallbacks = [];
  var banner = null;
  var lastFocus = null;

  function read() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY));
      if (!data || !data.choice || !data.date) return null;
      if (Date.now() - data.date > MAX_AGE) return null;
      return data.choice;
    } catch (e) { return null; }
  }

  function save(choice) {
    try { localStorage.setItem(KEY, JSON.stringify({ choice: choice, date: Date.now() })); } catch (e) { /* storage non disponibile */ }
  }

  function runAccepted() {
    while (acceptCallbacks.length) {
      try { acceptCallbacks.shift()(); } catch (e) { /* ignora errori di script terzi */ }
    }
  }

  function choose(choice) {
    save(choice);
    hide();
    if (choice === 'accepted') runAccepted();
    document.dispatchEvent(new CustomEvent('cookieconsent', { detail: { choice: choice } }));
  }

  function build() {
    banner = document.createElement('section');
    banner.className = 'cookie-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-labelledby', 'cookie-title');
    banner.setAttribute('aria-describedby', 'cookie-text');
    banner.hidden = true;
    banner.innerHTML =
      '<button class="cookie-close" type="button" data-choice="rejected" aria-label="Chiudi e rifiuta i cookie non necessari">&times;</button>' +
      '<p class="cookie-title" id="cookie-title">Rispetto la tua privacy</p>' +
      '<p class="cookie-text" id="cookie-text">Questo sito usa solo cookie tecnici, necessari al suo funzionamento. ' +
      'La mappa di Google Maps nella sezione «Dove ricevo» è un servizio esterno e Google può usare cookie propri. ' +
      'Puoi cambiare idea quando vuoi dal link «Preferenze cookie» in fondo alla pagina. ' +
      'Maggiori informazioni nella <a href="cookie-policy.html">Cookie Policy</a>.</p>' +
      '<div class="cookie-actions">' +
        '<button class="btn btn-primary" type="button" data-choice="rejected">Rifiuta</button>' +
        '<button class="btn btn-primary" type="button" data-choice="accepted">Accetta</button>' +
      '</div>';
    document.body.appendChild(banner);

    banner.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-choice]');
      if (btn) choose(btn.getAttribute('data-choice'));
    });
    banner.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') banner.querySelector('.cookie-close').click();
    });
  }

  function show(focus) {
    if (!banner) build();
    lastFocus = document.activeElement;
    banner.hidden = false;
    banner.classList.add('is-entering');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { banner.classList.remove('is-entering'); });
    });
    if (focus) banner.querySelector('.cookie-actions .btn').focus({ preventScroll: true });
  }

  function hide() {
    if (!banner) return;
    banner.hidden = true;
    if (lastFocus && lastFocus.focus && lastFocus !== document.body) lastFocus.focus({ preventScroll: true });
  }

  window.CookieConsent = {
    choice: read,
    open: function () { show(true); },
    accept: function () { choose('accepted'); },
    onAccept: function (fn) {
      if (read() === 'accepted') fn(); else acceptCallbacks.push(fn);
    }
  };

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-cookie-settings]')) { e.preventDefault(); show(true); }
  });

  if (!read()) show(false);
})();
