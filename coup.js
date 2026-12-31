(function () {
  var URL_IA = 'https://plume-ia-ia.moiselianza656.workers.dev';

  function installer() {
    var zone = document.getElementById('content');
    if (!zone || document.getElementById('coup-bloc')) return;

    var bloc = document.createElement('div');
    bloc.id = 'coup-bloc';
    bloc.className = 'field';
    bloc.innerHTML =
      '<button type="button">✨ Coup de plume</button>' +
      '<p class="hint">Ton texte est envoyé à Google (Gemini), qui peut s’en servir pour améliorer ses produits. N’envoie rien de privé.</p>' +
      '<div class="msg" role="status" style="white-space:pre-wrap" hidden></div>';
    zone.insertAdjacentElement('afterend', bloc);

    var bouton = bloc.querySelector('button');
    var sortie = bloc.querySelector('.msg');

    bouton.addEventListener('click', function () {
      var texte = zone.value.trim();
      sortie.hidden = false;
      if (!texte) { sortie.textContent = 'Écris d’abord quelques lignes 🙂'; return; }
      if (texte.length > 8000) { sortie.textContent = 'Texte trop long (8000 caractères maximum).'; return; }
      bouton.disabled = true;
      sortie.textContent = 'Lecture en cours…';
      fetch(URL_IA, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texte: texte })
      })
        .then(function (r) { return r.json(); })
        .then(function (d) { sortie.textContent = d.avis || d.erreur || 'Pas de réponse, réessaie.'; })
        .catch(function () { sortie.textContent = 'Connexion impossible, réessaie.'; })
        .then(function () { bouton.disabled = false; });
    });
  }

  new MutationObserver(installer).observe(document.getElementById('contenu'), { childList: true, subtree: true });
  installer();
})();
