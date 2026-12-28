/* ==========================================================================
   Plume — démonstration statique
   Toute la logique vit dans le navigateur. Les données sont conservées dans
   le stockage local. Aucun appel réseau, aucun paiement réel.
   ========================================================================== */

(function () {
  'use strict';

  /* ---------------------------------------------------------------- stockage */

  var memory = {};
  var storage = {
    get: function (key, fallback) {
      try {
        var raw = localStorage.getItem(key);
        if (raw !== null) return JSON.parse(raw);
      } catch (e) {
        /* stockage indisponible : on garde en mémoire */
      }
      return key in memory ? memory[key] : fallback;
    },
    set: function (key, value) {
      memory[key] = value;
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
        /* quota dépassé ou stockage bloqué : la mémoire suffit pour la session */
      }
    },
    clear: function () {
      memory = {};
      try {
        Object.keys(KEY).forEach(function (k) { localStorage.removeItem(KEY[k]); });
      } catch (e) {
        /* ignoré */
      }
    }
  };

  var KEY = {
    users: 'plume2.users',
    session: 'plume2.session',
    works: 'plume2.works',
    comments: 'plume2.comments',
    likes: 'plume2.likes',
    views: 'plume2.views',
    usage: 'plume2.usage',
    drafts: 'plume2.drafts',
    seeded: 'plume2.seeded'
  };

  /* ---------------------------------------------------------------- modèles */

  var KINDS = {
    roman: 'Roman',
    conte: 'Conte',
    poesie: 'Poésie',
    bd: 'BD',
    dessin: 'Dessin'
  };

  var LANGUAGES = [
    ['en', 'English'],
    ['es', 'Español'],
    ['pt', 'Português'],
    ['ar', 'العربية'],
    ['sw', 'Kiswahili'],
    ['ln', 'Lingála'],
    ['de', 'Deutsch'],
    ['it', 'Italiano'],
    ['zh', '中文'],
    ['hi', 'हिन्दी'],
    ['ru', 'Русский'],
    ['tr', 'Türkçe']
  ];

  var FREE_TRANSLATIONS_PER_DAY = 5;

  /* Démo uniquement : à remplacer par une vraie authentification serveur. */
  var ADMIN_EMAIL = 'admin@plume.app';
  var ADMIN_PASSWORD = 'plume-admin-2026';

  var LICENCES = {
    reserve: 'Tous droits réservés',
    'cc-by': 'Creative Commons BY',
    'cc-by-nc': 'Creative Commons BY-NC',
    'cc-by-nd': 'Creative Commons BY-ND'
  };
  var DAY = 24 * 60 * 60 * 1000;

  function uid() {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function esc(value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function plural(n, one, many) {
    return n + ' ' + (n > 1 ? many : one);
  }

  function dateFr(iso) {
    try {
      return new Date(iso).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    } catch (e) {
      return '';
    }
  }

  /* ---------------------------------------------------------------- données */

  function users() {
    return storage.get(KEY.users, []);
  }
  function saveUsers(list) {
    storage.set(KEY.users, list);
  }
  function works() {
    return storage.get(KEY.works, []);
  }
  function saveWorks(list) {
    storage.set(KEY.works, list);
  }
  function comments() {
    return storage.get(KEY.comments, []);
  }
  function saveComments(list) {
    storage.set(KEY.comments, list);
  }
  function likes() {
    return storage.get(KEY.likes, []);
  }
  function saveLikes(list) {
    storage.set(KEY.likes, list);
  }
  function views() {
    return storage.get(KEY.views, []);
  }
  function saveViews(list) {
    storage.set(KEY.views, list);
  }
  function usage() {
    return storage.get(KEY.usage, []);
  }
  function saveUsage(list) {
    storage.set(KEY.usage, list);
  }

  function currentUser() {
    var id = storage.get(KEY.session, null);
    if (!id) return null;
    return users().filter(function (u) {
      return u.id === id;
    })[0] || null;
  }

  function isPremium(user) {
    if (!user || !user.premiumUntil) return false;
    return new Date(user.premiumUntil).getTime() > Date.now();
  }

  function drafts() {
    return storage.get(KEY.drafts, []);
  }
  function saveDrafts(list) {
    storage.set(KEY.drafts, list);
  }

  function manquants(w) {
    var m = [];
    if (w.status !== 'verified') m.push('statut verified');
    if (!w.territoires || !w.territoires.length) m.push('territoires');
    if (!w.preuve) m.push('preuve');
    if (!w.verificateur) m.push('vérificateur');
    var t = Date.parse(w.dateVerification || '');
    if (isNaN(t) || t > Date.now()) m.push('date de vérification');
    if (!w.edition || !w.sourceUrl) m.push('édition et source exactes');
    return m;
  }

  function estPubliable(w) {
    if (w.origine !== 'domaine_public') return true;
    return manquants(w).length === 0;
  }

  function publishedWorks() {
    return works().filter(estPubliable);
  }

  function findWork(id) {
    return works().filter(function (w) {
      return w.id === id;
    })[0] || null;
  }

  /* ---------------------------------------------------------------- images */

  function svgUri(svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/\s{2,}/g, ' '));
  }

  function artRiver() {
    return svgUri(
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'>" +
        "<rect width='400' height='300' fill='#2b241d'/>" +
        "<circle cx='302' cy='78' r='34' fill='#f2e5c9' opacity='0.92'/>" +
        "<circle cx='302' cy='78' r='52' fill='#f2e5c9' opacity='0.08'/>" +
        "<path d='M0 196 Q90 172 180 202 T400 188 L400 300 L0 300 Z' fill='#3c3327'/>" +
        "<path d='M0 234 Q120 208 226 240 T400 228 L400 300 L0 300 Z' fill='#524534'/>" +
        "<g stroke='#c8a878' stroke-width='1.4' opacity='0.45' stroke-linecap='round'>" +
        "<path d='M52 226 h44'/><path d='M148 248 h58'/><path d='M268 232 h46'/><path d='M96 264 h32'/>" +
        '</g></svg>'
    );
  }

  function artBaobab() {
    return svgUri(
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'>" +
        "<rect width='400' height='300' fill='#eadcc0'/>" +
        "<circle cx='104' cy='92' r='42' fill='#c96a3a' opacity='0.5'/>" +
        "<path d='M0 246 Q140 226 260 244 T400 238 L400 300 L0 300 Z' fill='#c2a87f'/>" +
        "<path d='M238 300 L238 150' stroke='#4b3a29' stroke-width='20' stroke-linecap='round'/>" +
        "<path d='M238 168 L196 128 M238 158 L286 118 M238 186 L204 176 M238 176 L282 168'" +
        " stroke='#4b3a29' stroke-width='9' stroke-linecap='round' fill='none'/>" +
        "<circle cx='192' cy='122' r='13' fill='#5c7a3a'/><circle cx='290' cy='112' r='15' fill='#5c7a3a'/>" +
        "<circle cx='238' cy='132' r='11' fill='#6d8c46'/>" +
        '</svg>'
    );
  }

  function artDrums() {
    return svgUri(
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'>" +
        "<rect width='400' height='300' fill='#22405c'/>" +
        "<g fill='none' stroke='#d99a52' stroke-width='3' opacity='0.85'>" +
        "<circle cx='200' cy='150' r='34'/><circle cx='200' cy='150' r='62' opacity='0.6'/>" +
        "<circle cx='200' cy='150' r='90' opacity='0.35'/><circle cx='200' cy='150' r='118' opacity='0.16'/>" +
        '</g>' +
        "<g fill='#c96a3a'>" +
        "<circle cx='200' cy='150' r='18'/>" +
        "<circle cx='200' cy='26' r='7'/><circle cx='200' cy='274' r='7'/>" +
        "<circle cx='76' cy='150' r='7'/><circle cx='324' cy='150' r='7'/>" +
        '</g>' +
        "<g stroke='#d99a52' stroke-width='4' stroke-linecap='round' opacity='0.8'>" +
        "<path d='M42 40 h30 M42 56 h18'/><path d='M328 244 h30 M340 260 h18'/>" +
        '</g></svg>'
    );
  }

  function artFeather() {
    return svgUri(
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'>" +
        "<rect width='400' height='300' fill='#f0e6d4'/>" +
        "<path d='M120 258 Q186 176 268 62' stroke='#a8431f' stroke-width='4' fill='none' stroke-linecap='round'/>" +
        "<g fill='#a8431f' opacity='0.28'>" +
        "<ellipse cx='166' cy='188' rx='34' ry='11' transform='rotate(-38 166 188)'/>" +
        "<ellipse cx='194' cy='152' rx='30' ry='10' transform='rotate(-40 194 152)'/>" +
        "<ellipse cx='220' cy='118' rx='26' ry='9' transform='rotate(-42 220 118)'/>" +
        "<ellipse cx='244' cy='88' rx='21' ry='8' transform='rotate(-44 244 88)'/>" +
        '</g>' +
        "<g fill='#8c3517' opacity='0.2'>" +
        "<ellipse cx='150' cy='222' rx='28' ry='9' transform='rotate(-36 150 222)'/>" +
        "<ellipse cx='182' cy='170' rx='26' ry='9' transform='rotate(-38 182 170)'/>" +
        '</g></svg>'
    );
  }

  /* ---------------------------------------------------------------- amorçage */

  function seed() {
    if (storage.get(KEY.seeded, false)) return;

    var demoUser = {
      id: 'u-demo',
      name: 'Awa Mbala',
      email: 'demo@plume.app',
      password: 'plume2026',
      premiumUntil: null,
      createdAt: nowIso()
    };
    var premiumUser = {
      id: 'u-premium',
      name: 'Kwame Osei',
      email: 'premium@plume.app',
      password: 'plume2026',
      premiumUntil: new Date(Date.now() + 300 * DAY).toISOString(),
      createdAt: nowIso()
    };
    saveUsers([demoUser, premiumUser]);

    var base = Date.now();
    var sample = [
      {
        id: 'w-fleuve',
        title: 'Le Fleuve et la Nuit',
        kind: 'poesie',
        content:
          "Le fleuve murmure à la nuit\n" +
          'des mots que personne ne traduit.\n\n' +
          'Il porte les pirogues et les serments,\n' +
          "les noms qu'on chuchote en partant.\n\n" +
          "Sur la berge, une lampe s'allume,\n" +
          "puis s'éteint, comme une promesse.\n\n" +
          'Le fleuve ne répond jamais.\n' +
          "Il emporte, c'est tout ce qu'on lui demande.",
        images: [artRiver()],
        authorId: 'u-demo',
        authorName: 'Awa Mbala',
        likes: 34,
        views: 218,
        featured: false,
        createdAt: new Date(base - 2 * DAY).toISOString()
      },
      {
        id: 'w-kinshasa',
        title: 'Kinshasa, quatre heures du matin',
        kind: 'roman',
        content:
          "La ville ne dort jamais, mais à quatre heures elle change de voix. Les taxis-bus se sont tus, les " +
          "vendeuses de beignets n'ont pas encore installé leurs tables. Il ne reste que les chiens et le bruit " +
          'de la pluie sur les tôles.\n\n' +
          "Je marchais vers le fleuve parce que je n'arrivais pas à dormir, et parce que j'avais une lettre " +
          "dans la poche que je n'osais pas ouvrir depuis trois jours.\n\n" +
          "Au coin de l'avenue, un homme réparait une bicyclette sous une ampoule nue. Il m'a regardé, puis il a " +
          "dit : « Tu attends quelqu'un ? » J'ai répondu non. Il a hoché la tête et il a continué à réparer. " +
          "C'est la chose la plus gentille qu'on m'ait dite cette semaine.\n\n" +
          "La lettre disait ce que j'avais peur de lire. Je l'ai lue au bord de l'eau, et puis je l'ai pliée, " +
          'et je suis rentré.',
        images: [],
        authorId: 'u-demo',
        authorName: 'Awa Mbala',
        likes: 51,
        views: 342,
        featured: false,
        createdAt: new Date(base - 5 * DAY).toISOString()
      },
      {
        id: 'w-tambours',
        title: 'Les Tambours de Mbuji-Mayi',
        kind: 'bd',
        content:
          'Planche 1 — Le village se réveille avant le soleil. Les tambours annoncent la fête des récoltes.\n\n' +
          'Planche 2 — Une fillette suit le son. Elle ne devrait pas être là.\n\n' +
          'Planche 3 — Elle rencontre le tambourinaire, qui lui apprend que les tambours parlent encore ' +
          'à ceux qui écoutent assez longtemps.',
        images: [artDrums()],
        authorId: 'u-premium',
        authorName: 'Kwame Osei',
        likes: 27,
        views: 159,
        featured: true,
        createdAt: new Date(base - 8 * DAY).toISOString()
      },
      {
        id: 'w-baobab',
        title: 'Baobab',
        kind: 'dessin',
        content: "Encre et aquarelle. Le baobab du quartier, dessiné à l'aube avant que la chaleur monte.",
        images: [artBaobab()],
        authorId: 'u-premium',
        authorName: 'Kwame Osei',
        likes: 63,
        views: 401,
        featured: true,
        createdAt: new Date(base - 12 * DAY).toISOString()
      },
      {
        id: 'w-lettre',
        title: 'Lettre à ma grand-mère',
        kind: 'poesie',
        content:
          "Tu disais que la patience est une plante\n" +
          'qui pousse sans qu\u2019on la regarde.\n\n' +
          "J'ai regardé. Elle n'a pas poussé plus vite.\n\n" +
          'Tu riais de mes impatiences\n' +
          'comme on rit des enfants qui courent\n' +
          'après un ballon dans le vent.\n\n' +
          'Aujourd\u2019hui je sais marcher.\n' +
          "C'est moins drôle, mais c'est grâce à toi.",
        images: [artFeather()],
        authorId: 'u-demo',
        authorName: 'Awa Mbala',
        likes: 44,
        views: 287,
        featured: false,
        createdAt: new Date(base - 16 * DAY).toISOString()
      }
    ];
    saveWorks(sample);

    saveComments([
      {
        id: 'c-1',
        workId: 'w-fleuve',
        userId: 'u-premium',
        author: 'Kwame Osei',
        text: "La dernière strophe m'a arrêté. C'est exactement ça.",
        createdAt: new Date(base - 1 * DAY).toISOString()
      },
      {
        id: 'c-2',
        workId: 'w-kinshasa',
        userId: 'u-premium',
        author: 'Kwame Osei',
        text: "L'homme à la bicyclette. On le voit.",
        createdAt: new Date(base - 3 * DAY).toISOString()
      }
    ]);

    saveLikes([]);
    saveViews([]);
    saveUsage([]);
    storage.set(KEY.seeded, true);
  }

  /* ---------------------------------------------------------------- retours */

  var toastTimer = null;
  function toast(message) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 3200);
  }

  /* ---------------------------------------------------------------- routeur */

  function parseRoute() {
    var raw = (location.hash || '#/').replace(/^#/, '');
    if (!raw || raw === '/') return { name: 'home', param: null };
    var parts = raw.replace(/^\//, '').split('/');
    if (parts[0] === 'oeuvre' && parts[1]) return { name: 'reader', param: parts[1] };
    if (parts[0] === 'publier') return { name: 'publish' };
    if (parts[0] === 'admin') return { name: 'admin' };
    if (parts[0] === 'premium') return { name: 'premium' };
    if (parts[0] === 'connexion') return { name: 'login' };
    if (parts[0] === 'inscription') return { name: 'register' };
    return { name: 'home' };
  }

  function go(hash) {
    location.hash = hash;
  }

  /* ---------------------------------------------------------------- nav */

  function renderNav() {
    var nav = document.getElementById('nav');
    var user = currentUser();
    var current = parseRoute().name;

    function link(href, label, name, extra) {
      var active = current === name ? ' aria-current="page"' : '';
      return (
        '<a href="' + href + '"' + active + (extra || '') + '>' + esc(label) + '</a>'
      );
    }

    var html = link('#/', 'Accueil', 'home');
    html += link('#/premium', 'Premium', 'premium');

    if (user) {
      html += link('#/publier', 'Publier', 'publish');
      if (user.role === 'admin') html += link('#/admin', 'Admin', 'admin');
      html +=
        '<span class="nav-user"><span class="avatar" aria-hidden="true">' +
        esc(user.name.slice(0, 1).toUpperCase()) +
        '</span><span>' +
        esc(user.name) +
        (isPremium(user) ? ' <span class="badge-premium">Premium</span>' : '') +
        '</span></span>';
      html += '<button type="button" id="logout" data-testid="logout-btn">Déconnexion</button>';
    } else {
      html += link('#/connexion', 'Connexion', 'login');
      html +=
        '<a href="#/inscription" class="nav-cta" data-testid="nav-register">S\u2019inscrire</a>';
    }

    nav.innerHTML = html;

    var logout = document.getElementById('logout');
    if (logout) {
      logout.addEventListener('click', function () {
        storage.set(KEY.session, null);
        toast('Tu es déconnecté.');
        render();
        go('#/');
      });
    }
  }

  /* ---------------------------------------------------------------- accueil */

  var activeKind = '';

  function workCard(work) {
    var hasImage = work.images && work.images[0];
    var media = hasImage
      ? '<img src="' + esc(work.images[0]) + '" alt="" loading="lazy">'
      : '<span class="card-glyph" aria-hidden="true">\u00ab</span>';
    var flag = work.featured
      ? '<span class="card-flag">Mise en avant</span>'
      : '';
    return (
      '<a class="card" href="#/oeuvre/' + esc(work.id) + '" data-testid="work-card">' +
      '<div class="card-media' + (hasImage ? '' : ' card-media--type') + '">' + media + flag + '</div>' +
      '<div class="card-body">' +
      '<span class="card-title">' + esc(work.title) + '</span>' +
      '<span class="card-meta">' +
      '<span class="tag">' + esc(KINDS[work.kind] || work.kind) + '</span>' +
      '<span>' + esc(work.authorName) + '</span>' +
      '</span>' +
      '<span class="card-stats"><span>♥ ' + work.likes + '</span><span>◉ ' + work.views + '</span></span>' +
      '</div></a>'
    );
  }

  function viewHome() {
    var list = publishedWorks();
    list.sort(function (a, b) {
      if (!!b.featured !== !!a.featured) return b.featured ? 1 : -1;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    if (activeKind) {
      list = list.filter(function (w) {
        return w.kind === activeKind;
      });
    }

    var chips = ['', 'roman', 'conte', 'poesie', 'bd', 'dessin']
      .map(function (kind) {
        var label = kind ? KINDS[kind] : 'Tout';
        return (
          '<button type="button" class="chip" data-kind="' + kind + '" aria-pressed="' +
          (activeKind === kind) +
          '" data-testid="filter-' + (kind || 'all') + '">' + esc(label) + '</button>'
        );
      })
      .join('');

    var body = list.length
      ? '<div class="grid">' + list.map(workCard).join('') + '</div>'
      : '<div class="empty"><h2>Rien ici pour le moment</h2><p>Aucune œuvre dans cette catégorie. ' +
        'Change de filtre, ou publie la première.</p></div>';

    var main = document.getElementById('contenu');
    main.innerHTML =
      '<div class="page-head"><div><p class="eyebrow">Lecture</p>' +
      '<h1>Œuvres récentes</h1>' +
      '<p>Romans, poésie, bandes dessinées et dessins de la communauté.</p></div>' +
      '<p class="muted">' + plural(publishedWorks().length, 'œuvre publiée', 'œuvres publiées') + '</p></div>' +
      '<div class="filters" role="group" aria-label="Filtrer par genre">' + chips + '</div>' +
      body;

    Array.prototype.forEach.call(main.querySelectorAll('.chip'), function (chip) {
      chip.addEventListener('click', function () {
        activeKind = chip.getAttribute('data-kind');
        viewHome();
      });
    });

    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ---------------------------------------------------------------- lecture */

  function registerView(work, user) {
    var viewer = user ? user.id : 'anonyme';
    var ledger = views();
    var cutoff = Date.now() - DAY;
    var recent = ledger.filter(function (v) {
      return v.workId === work.id && v.viewer === viewer && new Date(v.at).getTime() > cutoff;
    });
    if (!recent.length) {
      ledger.push({ workId: work.id, viewer: viewer, at: nowIso() });
      saveViews(ledger);
      var all = works().map(function (w) {
        if (w.id === work.id) w.views = (w.views || 0) + 1;
        return w;
      });
      saveWorks(all);
      work.views = (work.views || 0) + 1;
    }
  }

  function translationCountToday(userId) {
    var today = new Date().toISOString().slice(0, 10);
    return usage().filter(function (u) {
      return u.userId === userId && u.date === today;
    }).length;
  }

  function provenanceHtml(work) {
    if (work.origine === 'domaine_public') {
      return (
        '<div class="msg msg-note" data-testid="provenance">' +
        '<strong>Fonds Plume · domaine public.</strong> ' +
        esc(work.originalAuthor || '') +
        (work.year ? ' (' + esc(work.year) + ')' : '') +
        (work.edition ? ' — ' + esc(work.edition) : '') +
        (work.sourceUrl
          ? ' — <a href="' + esc(work.sourceUrl) + '" target="_blank" rel="noopener noreferrer">source exacte</a>'
          : '') +
        '. Le nom de l\u2019auteur est toujours à citer (droit moral).</div>'
      );
    }
    var lic = LICENCES[work.licence] || LICENCES.reserve;
    return (
      '<p class="faint" data-testid="provenance">© ' + esc(work.authorName) + ', ' +
      esc(String(work.createdAt).slice(0, 4)) + ' · ' + esc(lic) + '</p>'
    );
  }

  function viewReader(id) {
    var work = findWork(id);
    if (work && !estPubliable(work)) work = null;
    var main = document.getElementById('contenu');
    if (!work) {
      main.innerHTML =
        '<div class="empty"><h2>Œuvre introuvable</h2><p>Ce lien ne correspond à aucune œuvre de cette démo.</p>' +
        '<p style="margin-top:1.5rem"><a class="btn" href="#/">Retour à l\u2019accueil</a></p></div>';
      return;
    }

    var user = currentUser();
    registerView(work, user);

    var liked = user
      ? likes().some(function (l) {
          return l.workId === work.id && l.userId === user.id;
        })
      : false;

    var images = (work.images || [])
      .map(function (src) {
        return '<figure class="reader-figure"><img src="' + esc(src) + '" alt="Illustration de l\u2019œuvre"></figure>';
      })
      .join('');

    var list = comments()
      .filter(function (c) {
        return c.workId === work.id;
      })
      .sort(function (a, b) {
        return new Date(b.createdAt) - new Date(a.createdAt);
      });

    var commentHtml = list.length
      ? list
          .map(function (c) {
            return (
              '<article class="comment"><div class="comment-head">' +
              '<span class="avatar" aria-hidden="true">' + esc(c.author.slice(0, 1).toUpperCase()) + '</span>' +
              '<strong>' + esc(c.author) + '</strong><span>· ' + esc(dateFr(c.createdAt)) + '</span></div>' +
              '<p>' + esc(c.text) + '</p></article>'
            );
          })
          .join('')
      : '<p class="muted">Aucun commentaire. Sois le premier.</p>';

    var commentForm = user
      ? '<form class="stack" id="comment-form" style="margin-bottom:1.5rem">' +
        '<div class="field"><label for="comment-text">Ton commentaire</label>' +
        '<textarea id="comment-text" rows="3" data-testid="comment-input" placeholder="Réagis à cette œuvre…" required></textarea></div>' +
        '<div><button class="btn" type="submit" data-testid="comment-btn">Publier le commentaire</button></div></form>'
      : '<p class="muted" style="margin-bottom:1.5rem"><a href="#/connexion">Connecte-toi</a> pour commenter.</p>';

    var premiumBanner =
      user && isPremium(user)
        ? '<p class="badge-premium">Premium · traductions illimitées</p>'
        : '';

    main.innerHTML =
      '<div class="narrow">' +
      '<p class="muted" style="margin-bottom:1rem"><a href="#/">← Toutes les œuvres</a></p>' +
      '<header class="reader-head">' +
      '<span class="tag">' + esc(KINDS[work.kind] || work.kind) + '</span>' +
      '<h1 data-testid="work-title">' + esc(work.title) + '</h1>' +
      '<div class="reader-meta"><span>' + esc(work.authorName) + '</span><span>·</span>' +
      '<span>' + esc(dateFr(work.createdAt)) + '</span><span>·</span>' +
      '<span data-testid="view-count">◉ ' + work.views + ' lectures</span></div>' +
      '</header>' +
      provenanceHtml(work) +
      images +
      '<article class="reader-body' + (work.kind === 'poesie' || work.kind === 'conte' ? ' serif' : '') + '" data-testid="work-content">' +
      esc(work.content) +
      '</article>' +
      '<div class="reader-actions">' +
      '<button type="button" class="like-btn" id="like-btn" aria-pressed="' + liked + '" data-testid="like-btn">' +
      '<span aria-hidden="true">♥</span> <span id="like-count">' + work.likes + '</span></button>' +
      '<label class="sr-only" for="lang">Traduire vers</label>' +
      '<select class="lang-select" id="lang" data-testid="lang-select"><option value="">Traduire vers…</option>' +
      LANGUAGES.map(function (pair) {
        return '<option value="' + pair[0] + '">' + esc(pair[1]) + '</option>';
      }).join('') +
      '</select>' +
      premiumBanner +
      '</div>' +
      '<div id="translation-slot"></div>' +
      '<section class="comments"><h2>Commentaires (' + list.length + ')</h2>' +
      commentForm +
      '<div id="comment-list">' + commentHtml + '</div></section>' +
      '</div>';

    /* like */
    var likeBtn = document.getElementById('like-btn');
    likeBtn.addEventListener('click', function () {
      var u = currentUser();
      if (!u) {
        toast('Connecte-toi pour aimer une œuvre.');
        return;
      }
      var entry = { workId: work.id, userId: u.id };
      var list2 = likes();
      var has = list2.some(function (l) {
        return l.workId === work.id && l.userId === u.id;
      });
      var all = works();
      all.forEach(function (w) {
        if (w.id !== work.id) return;
        w.likes = Math.max(0, (w.likes || 0) + (has ? -1 : 1));
        work.likes = w.likes;
      });
      saveWorks(all);
      if (has) {
        saveLikes(
          list2.filter(function (l) {
            return !(l.workId === work.id && l.userId === u.id);
          })
        );
      } else {
        list2.push(entry);
        saveLikes(list2);
      }
      likeBtn.setAttribute('aria-pressed', String(!has));
      document.getElementById('like-count').textContent = work.likes;
    });

    /* traduction */
    document.getElementById('lang').addEventListener('change', function (e) {
      var target = e.target.value;
      var slot = document.getElementById('translation-slot');
      if (!target) {
        slot.innerHTML = '';
        return;
      }
      var u = currentUser();
      if (!u) {
        slot.innerHTML =
          '<div class="msg msg-error">Connecte-toi pour traduire une œuvre. ' +
          '<a href="#/connexion">Se connecter</a></div>';
        e.target.value = '';
        return;
      }
      if (!isPremium(u) && translationCountToday(u.id) >= FREE_TRANSLATIONS_PER_DAY) {
        slot.innerHTML =
          '<div class="msg msg-error">Limite gratuite atteinte : ' + FREE_TRANSLATIONS_PER_DAY +
          ' traductions par jour. <a href="#/premium">Passer en Premium</a> pour un accès illimité.</div>';
        e.target.value = '';
        return;
      }
      var log = usage();
      log.push({ userId: u.id, date: new Date().toISOString().slice(0, 10), type: 'translate' });
      saveUsage(log);

      var label = LANGUAGES.filter(function (p) {
        return p[0] === target;
      })[0][1];
      var remaining = isPremium(u)
        ? 'illimité'
        : FREE_TRANSLATIONS_PER_DAY - translationCountToday(u.id) + ' restantes aujourd\u2019hui';

      slot.innerHTML =
        '<div class="translation-panel" data-testid="translation-panel">' +
        '<h3>Traduction vers ' + esc(label) + ' <span class="tag">simulée</span></h3>' +
        '<p class="muted" style="margin-bottom:0.75rem">Dans cette démo, le texte original est réaffiché : ' +
        'aucune traduction réelle n\u2019est effectuée. La version connectée appelle Claude.</p>' +
        '<div class="reader-body serif">' + esc(work.content) + '</div>' +
        '<p class="faint" style="margin-top:1rem">Quota : ' + esc(remaining) + '</p>' +
        '</div>';
    });

    /* commentaire */
    var form = document.getElementById('comment-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = document.getElementById('comment-text');
        var text = input.value.trim();
        if (!text) return;
        var u = currentUser();
        var all = comments();
        all.push({
          id: uid(),
          workId: work.id,
          userId: u.id,
          author: u.name,
          text: text,
          createdAt: nowIso()
        });
        saveComments(all);
        toast('Commentaire publié.');
        viewReader(work.id);
      });
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ---------------------------------------------------------------- auth */

  function viewAuth(mode) {
    var isLogin = mode === 'login';
    var main = document.getElementById('contenu');
    main.innerHTML =
      '<div class="narrow">' +
      '<div class="page-head"><div><p class="eyebrow">Compte</p>' +
      '<h1>' + (isLogin ? 'Connexion' : 'Créer un compte') + '</h1>' +
      '<p>' + (isLogin
        ? 'Retrouve tes œuvres, tes brouillons et ton abonnement.'
        : 'Publie tes textes et tes dessins, gratuitement.') + '</p></div></div>' +
      '<form class="form-card stack" id="auth-form">' +
      (isLogin
        ? ''
        : '<div class="field"><label for="name">Nom d\u2019auteur</label>' +
          '<input id="name" name="name" type="text" autocomplete="name" required data-testid="name-input"></div>') +
      '<div class="field"><label for="email">Adresse e-mail</label>' +
      '<input id="email" name="email" type="email" autocomplete="email" required data-testid="email-input"></div>' +
      '<div class="field"><label for="password">Mot de passe</label>' +
      '<input id="password" name="password" type="password" autocomplete="' +
      (isLogin ? 'current-password' : 'new-password') + '" required minlength="6" data-testid="password-input">' +
      (isLogin ? '' : '<span class="hint">Six caractères minimum.</span>') +
      '</div>' +
      '<div id="auth-error"></div>' +
      '<div><button class="btn" type="submit" data-testid="submit-btn">' +
      (isLogin ? 'Se connecter' : 'Créer mon compte') + '</button></div>' +
      '<p class="muted">' +
      (isLogin
        ? 'Pas encore de compte ? <a href="#/inscription">S\u2019inscrire</a>'
        : 'Déjà inscrit ? <a href="#/connexion">Se connecter</a>') +
      '</p>' +
      '<div class="msg msg-note">Comptes de démonstration : <strong>demo@plume.app</strong> ' +
      'et <strong>premium@plume.app</strong>, mot de passe <strong>plume2026</strong>.</div>' +
      '</form></div>';

    document.getElementById('auth-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var errorSlot = document.getElementById('auth-error');
      errorSlot.innerHTML = '';
      var email = document.getElementById('email').value.trim().toLowerCase();
      var password = document.getElementById('password').value;
      var name = isLogin ? '' : document.getElementById('name').value.trim();

      if (!isLogin && name.length < 2) {
        errorSlot.innerHTML = '<div class="msg msg-error">Indique un nom d\u2019auteur d\u2019au moins deux caractères.</div>';
        return;
      }

      var list = users();

      if (isLogin) {
        var found = list.filter(function (u) {
          return u.email === email && u.password === password;
        })[0];
        if (!found) {
          errorSlot.innerHTML =
            '<div class="msg msg-error">E-mail ou mot de passe incorrect. ' +
            'Tu peux utiliser un compte de démonstration.</div>';
          return;
        }
        storage.set(KEY.session, found.id);
        toast('Bienvenue, ' + found.name + '.');
        render();
        go('#/');
        return;
      }

      if (
        list.some(function (u) {
          return u.email === email;
        })
      ) {
        errorSlot.innerHTML =
          '<div class="msg msg-error">Cette adresse est déjà utilisée. <a href="#/connexion">Se connecter</a></div>';
        return;
      }
      if (password.length < 6) {
        errorSlot.innerHTML = '<div class="msg msg-error">Le mot de passe doit faire six caractères minimum.</div>';
        return;
      }

      var user = {
        id: 'u-' + uid(),
        name: name,
        email: email,
        password: password,
        premiumUntil: null,
        createdAt: nowIso()
      };
      list.push(user);
      saveUsers(list);
      storage.set(KEY.session, user.id);
      toast('Compte créé. Bienvenue, ' + user.name + '.');
      render();
      go('#/');
    });
  }

  /* ---------------------------------------------------------------- publier */

  var draft = { images: [] };

  function viewPublish() {
    var user = currentUser();
    var main = document.getElementById('contenu');
    if (!user) {
      main.innerHTML =
        '<div class="empty"><h2>Connexion requise</h2>' +
        '<p>Tu dois être connecté pour publier une œuvre.</p>' +
        '<p style="margin-top:1.5rem"><a class="btn" href="#/connexion">Se connecter</a></p></div>';
      return;
    }

    main.innerHTML =
      '<div class="narrow">' +
      '<div class="page-head"><div><p class="eyebrow">Écriture</p><h1>Publier une œuvre</h1>' +
      '<p>Texte, images, ou les deux. Tout reste dans ce navigateur.</p></div></div>' +
      '<form class="form-card stack" id="publish-form">' +
      '<div class="field"><label for="title">Titre</label>' +
      '<input id="title" type="text" required data-testid="title-input" placeholder="Le titre de ton œuvre"></div>' +
      '<div class="field"><label for="kind">Genre</label>' +
      '<select id="kind" data-testid="kind-select">' +
      Object.keys(KINDS).map(function (k) {
        return '<option value="' + k + '">' + KINDS[k] + '</option>';
      }).join('') +
      '</select></div>' +
      '<div class="field"><label for="content">Texte</label>' +
      '<textarea id="content" rows="12" data-testid="content-input" placeholder="Écris ici…"></textarea>' +
      '<span class="hint">Pour une BD ou un dessin, tu peux décrire les planches.</span></div>' +
      '<div class="field"><label for="images">Images</label>' +
      '<input id="images" type="file" accept="image/png,image/jpeg,image/webp" multiple data-testid="image-input">' +
      '<span class="hint">JPG, PNG ou WebP. Redimensionnées à 1000 px pour tenir dans le navigateur.</span></div>' +
      '<div class="preview-strip" id="preview"></div>' +
      '<div class="field"><label for="licence">Licence</label>' +
      '<select id="licence" data-testid="licence-select">' +
      Object.keys(LICENCES).map(function (k) {
        return '<option value="' + k + '">' + esc(LICENCES[k]) + '</option>';
      }).join('') +
      '</select></div>' +
      '<label class="check"><input type="checkbox" id="attest" data-testid="attest-input"> ' +
      'Je certifie être l\u2019auteur de cette œuvre ou détenir l\u2019autorisation de la publier.</label>' +
      '<div id="publish-error"></div>' +
      '<div><button class="btn" type="submit" data-testid="publish-btn">Publier l\u2019œuvre</button></div>' +
      '</form></div>';

    function drawPreview() {
      document.getElementById('preview').innerHTML = draft.images
        .map(function (src, i) {
          return (
            '<figure><img src="' + esc(src) + '" alt="Aperçu ' + (i + 1) + '">' +
            '<button type="button" class="link-btn" data-remove="' + i + '" ' +
            'style="position:absolute;bottom:0;right:0;background:#fff;padding:0 4px;font-size:11px">retirer</button></figure>'
          );
        })
        .join('');
      Array.prototype.forEach.call(document.querySelectorAll('[data-remove]'), function (btn) {
        btn.addEventListener('click', function () {
          draft.images.splice(Number(btn.getAttribute('data-remove')), 1);
          drawPreview();
        });
      });
    }
    drawPreview();

    document.getElementById('images').addEventListener('change', function (e) {
      var files = Array.prototype.slice.call(e.target.files || []);
      var errorSlot = document.getElementById('publish-error');
      errorSlot.innerHTML = '';
      files.forEach(function (file) {
        if (draft.images.length >= 4) return;
        if (file.size > 6 * 1024 * 1024) {
          errorSlot.innerHTML = '<div class="msg msg-error">Image trop lourde : 6 Mo maximum.</div>';
          return;
        }
        shrinkImage(file)
          .then(function (dataUrl) {
            draft.images.push(dataUrl);
            drawPreview();
          })
          .catch(function () {
            errorSlot.innerHTML = '<div class="msg msg-error">Lecture de l\u2019image impossible.</div>';
          });
      });
      e.target.value = '';
    });

    document.getElementById('publish-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var errorSlot = document.getElementById('publish-error');
      errorSlot.innerHTML = '';
      var title = document.getElementById('title').value.trim();
      var content = document.getElementById('content').value.trim();
      var kind = document.getElementById('kind').value;

      if (title.length < 2) {
        errorSlot.innerHTML = '<div class="msg msg-error">Donne un titre à ton œuvre.</div>';
        return;
      }
      if (!content && !draft.images.length) {
        errorSlot.innerHTML = '<div class="msg msg-error">Ajoute du texte ou au moins une image.</div>';
        return;
      }

      if (!document.getElementById('attest').checked) {
        errorSlot.innerHTML = '<div class="msg msg-error">Tu dois certifier que tu es titulaire des droits sur cette œuvre.</div>';
        return;
      }

      var all = works();
      var premium = isPremium(user);
      all.push({
        id: 'w-' + uid(),
        title: title,
        kind: kind,
        content: content,
        images: draft.images.slice(),
        authorId: user.id,
        authorName: user.name,
        likes: 0,
        views: 0,
        featured: premium,
        origine: 'utilisateur',
        licence: document.getElementById('licence').value,
        attestedAt: nowIso(),
        createdAt: nowIso()
      });
      saveWorks(all);
      draft = { images: [] };
      toast('Œuvre publiée.');
      go('#/');
    });
  }

  function shrinkImage(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = reject;
      reader.onload = function () {
        var img = new Image();
        img.onerror = reject;
        img.onload = function () {
          var max = 1000;
          var scale = Math.min(1, max / Math.max(img.width, img.height));
          var canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          try {
            resolve(canvas.toDataURL('image/jpeg', 0.82));
          } catch (err) {
            reject(err);
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ---------------------------------------------------------------- admin */

  var adminDraft = { images: [] };

  function viewAdmin() {
    var user = currentUser();
    var main = document.getElementById('contenu');
    if (!user || user.role !== 'admin') {
      main.innerHTML =
        '<div class="empty"><h2>Accès réservé</h2><p>Cet espace est réservé à l\u2019éditeur de Plume.</p>' +
        '<p style="margin-top:1.5rem"><a class="btn" href="#/connexion">Se connecter</a></p></div>';
      return;
    }
    var fonds = works().filter(function (w) {
      return w.origine === 'domaine_public';
    });

    main.innerHTML =
      '<div class="narrow">' +
      '<div class="page-head"><div><p class="eyebrow">Administration</p><h1>Fonds Plume</h1>' +
      '<p>Ajoute des œuvres libres de droits. Publication immédiate, sans validation.</p></div></div>' +
      '<form class="form-card stack" id="admin-form">' +
      '<div class="field"><label for="a-title">Titre</label><input id="a-title" type="text" required data-testid="admin-title"></div>' +
      '<div class="field"><label for="a-author">Auteur d\u2019origine</label><input id="a-author" type="text" required data-testid="admin-author"></div>' +
      '<div class="field"><label for="a-year">Année de l\u2019édition</label><input id="a-year" type="text" data-testid="admin-year"></div>' +
      '<div class="field"><label for="a-kind">Genre</label><select id="a-kind" data-testid="admin-kind">' +
      Object.keys(KINDS).map(function (k) {
        return '<option value="' + k + '"' + (k === 'conte' ? ' selected' : '') + '>' + KINDS[k] + '</option>';
      }).join('') +
      '</select></div>' +
      '<div class="field"><label for="a-edition">Édition exacte</label>' +
      '<input id="a-edition" type="text" required data-testid="admin-edition" placeholder="Titre, éditeur, lieu, année"></div>' +
      '<div class="field"><label for="a-source">URL de la source exacte</label>' +
      '<input id="a-source" type="url" required data-testid="admin-source" placeholder="https://…"></div>' +
      '<div class="field"><label for="a-terr">Territoires (séparés par des virgules)</label>' +
      '<input id="a-terr" type="text" data-testid="admin-terr" placeholder="ex. : RDC, Cameroun, UE"></div>' +
      '<div class="field"><label for="a-proof">Preuve (URL ou référence)</label><input id="a-proof" type="text" data-testid="admin-proof"></div>' +
      '<div class="field"><label for="a-verifier">Vérificateur</label><input id="a-verifier" type="text" data-testid="admin-verifier"></div>' +
      '<div class="field"><label for="a-vdate">Date de vérification</label><input id="a-vdate" type="date" data-testid="admin-vdate"></div>' +
      '<div class="field"><label for="a-content">Texte</label><textarea id="a-content" rows="12" data-testid="admin-content"></textarea></div>' +
      '<div class="field"><label for="a-images">Image (facultatif)</label>' +
      '<input id="a-images" type="file" accept="image/png,image/jpeg,image/webp" data-testid="admin-image"></div>' +
      '<div class="preview-strip" id="a-preview"></div>' +
      '<label class="check"><input type="checkbox" id="a-confirm" data-testid="admin-confirm"> ' +
      'Je confirme que cette œuvre et cette édition sont libres de tout droit.</label>' +
      '<div id="admin-error"></div>' +
      '<div><button class="btn" type="submit" data-testid="admin-submit">Publier au fonds</button> ' +
      '<button class="btn" type="button" id="a-draft" data-testid="admin-draft">Enregistrer en brouillon</button></div>' +
      '</form>' +
      '<h2 style="margin-top:2rem">Fonds actuel (' + fonds.length + ')</h2>' +
      (fonds.length
        ? fonds.map(function (w) {
            return '<p><a href="#/oeuvre/' + esc(w.id) + '">' + esc(w.title) + '</a> — ' + esc(w.originalAuthor || '') +
              ' <button type="button" class="link-btn" data-del="' + esc(w.id) + '">retirer</button></p>';
          }).join('')
        : '<p class="muted">Aucune œuvre ajoutée pour le moment.</p>') +
      '<h2 style="margin-top:2rem">Brouillons privés (' + drafts().length + ')</h2>' +
      '<p class="muted">Jamais visibles dans le catalogue ni dans les œuvres publiées.</p>' +
      drafts().map(function (d) {
        return '<p>' + esc(d.title) + ' <button type="button" class="link-btn" data-edit="' + esc(d.id) + '">reprendre</button> ' +
          '<button type="button" class="link-btn" data-dropdraft="' + esc(d.id) + '">supprimer</button></p>';
      }).join('') +
      '</div>';

    function drawPreview() {
      document.getElementById('a-preview').innerHTML = adminDraft.images
        .map(function (src) {
          return '<figure><img src="' + esc(src) + '" alt="Aperçu"></figure>';
        })
        .join('');
    }
    drawPreview();

    document.getElementById('a-images').addEventListener('change', function (e) {
      var file = (e.target.files || [])[0];
      if (!file) return;
      shrinkImage(file).then(function (d) {
        adminDraft.images = [d];
        drawPreview();
      });
      e.target.value = '';
    });

    Array.prototype.forEach.call(main.querySelectorAll('[data-del]'), function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-del');
        saveWorks(works().filter(function (w) {
          return w.id !== id;
        }));
        toast('Œuvre retirée.');
        viewAdmin();
      });
    });

    document.getElementById('admin-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var u = currentUser();
      var err = document.getElementById('admin-error');
      err.innerHTML = '';
      if (!u || u.role !== 'admin') {
        err.innerHTML = '<div class="msg msg-error">Accès refusé.</div>';
        return;
      }
      var v = function (id) {
        return document.getElementById(id).value.trim();
      };
      var terr = v('a-terr').split(',').map(function (t) {
        return t.trim();
      }).filter(Boolean);
      var item = {
        id: 'w-' + uid(),
        title: v('a-title'),
        kind: v('a-kind'),
        content: v('a-content'),
        images: adminDraft.images.slice(),
        authorId: u.id,
        authorName: 'Fonds Plume',
        originalAuthor: v('a-author'),
        year: v('a-year'),
        edition: v('a-edition'),
        sourceUrl: v('a-source'),
        territoires: terr,
        preuve: v('a-proof'),
        verificateur: v('a-verifier'),
        dateVerification: v('a-vdate'),
        status: 'verified',
        origine: 'domaine_public',
        likes: 0,
        views: 0,
        featured: false,
        createdAt: nowIso()
      };
      var manque = manquants(item);
      if (!document.getElementById('a-confirm').checked) manque.push('confirmation « libre de tout droit »');
      if (!v('a-content') && !adminDraft.images.length) manque.push('texte ou image');
      if (!v('a-title') || !v('a-author')) manque.push('titre et auteur');
      if (manque.length) {
        err.innerHTML = '<div class="msg msg-error">Publication impossible. Manque : ' + esc(manque.join(', ')) +
          '. Tu peux l\u2019enregistrer en brouillon.</div>';
        return;
      }
      var all = works();
      all.push(item);
      saveWorks(all);
      adminDraft = { images: [] };
      toast('Œuvre ajoutée au fonds.');
      viewAdmin();
    });

    document.getElementById('a-draft').addEventListener('click', function () {
      var u = currentUser();
      var err = document.getElementById('admin-error');
      if (!u || u.role !== 'admin') return;
      var v = function (id) {
        return document.getElementById(id).value.trim();
      };
      if (!v('a-title')) {
        err.innerHTML = '<div class="msg msg-error">Un brouillon a au moins besoin d\u2019un titre.</div>';
        return;
      }
      var list = drafts();
      list.push({
        id: 'd-' + uid(), title: v('a-title'), kind: v('a-kind'), content: v('a-content'),
        images: adminDraft.images.slice(), originalAuthor: v('a-author'), year: v('a-year'),
        edition: v('a-edition'), sourceUrl: v('a-source'), terr: v('a-terr'), preuve: v('a-proof'),
        verificateur: v('a-verifier'), dateVerification: v('a-vdate')
      });
      saveDrafts(list);
      adminDraft = { images: [] };
      toast('Brouillon enregistré (privé).');
      viewAdmin();
    });

    Array.prototype.forEach.call(main.querySelectorAll('[data-dropdraft]'), function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-dropdraft');
        saveDrafts(drafts().filter(function (d) {
          return d.id !== id;
        }));
        viewAdmin();
      });
    });

    Array.prototype.forEach.call(main.querySelectorAll('[data-edit]'), function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-edit');
        var d = drafts().filter(function (x) {
          return x.id === id;
        })[0];
        if (!d) return;
        var set = function (k, val) {
          document.getElementById(k).value = val || '';
        };
        set('a-title', d.title); set('a-author', d.originalAuthor); set('a-year', d.year);
        set('a-kind', d.kind); set('a-edition', d.edition); set('a-source', d.sourceUrl);
        set('a-terr', d.terr); set('a-proof', d.preuve); set('a-verifier', d.verificateur);
        set('a-vdate', d.dateVerification); set('a-content', d.content);
        adminDraft.images = (d.images || []).slice();
        drawPreview();
        saveDrafts(drafts().filter(function (x) {
          return x.id !== id;
        }));
        toast('Brouillon rouvert dans le formulaire.');
      });
    });
  }

  /* ---------------------------------------------------------------- premium */

  function viewPremium() {
    var user = currentUser();
    var main = document.getElementById('contenu');
    var premium = isPremium(user);

    var status = premium
      ? '<div class="msg msg-ok" data-testid="premium-status">Ton abonnement est actif jusqu\u2019au ' +
        esc(dateFr(user.premiumUntil)) + '.</div>'
      : '<div class="msg msg-note">Tu es sur l\u2019offre gratuite : ' + FREE_TRANSLATIONS_PER_DAY +
        ' traductions par jour.</div>';

    main.innerHTML =
      '<div class="page-head"><div><p class="eyebrow">Abonnement</p><h1>Premium</h1>' +
      '<p>Traductions illimitées, assistant d\u2019écriture et mise en avant de tes œuvres.</p></div></div>' +
      status +
      '<div class="card-plans">' +
      '<section class="plan"><h2>Gratuit</h2><p class="price">0 F</p>' +
      '<ul><li>Publier et lire sans limite</li><li>Likes et commentaires</li>' +
      '<li>' + FREE_TRANSLATIONS_PER_DAY + ' traductions par jour</li></ul></section>' +
      '<section class="plan featured"><h2>Premium mensuel</h2><p class="price">2 500 FCFA<span class="muted"> / mois</span></p>' +
      '<ul><li>Traductions illimitées</li><li>Assistant d\u2019écriture</li>' +
      '<li>Œuvres mises en avant</li><li>Statistiques de lecture</li></ul></section>' +
      '<section class="plan"><h2>Premium annuel</h2><p class="price">25 000 FCFA<span class="muted"> / an</span></p>' +
      '<ul><li>Tout le mensuel</li><li>Deux mois offerts</li></ul></section>' +
      '</div>' +
      '<div class="narrow" style="margin-inline:0">' +
      '<form class="form-card stack" id="pay-form">' +
      '<h2 style="font-size:var(--text-lg)">Payer par mobile money</h2>' +
      '<p class="muted">Démonstration : le paiement n\u2019est pas réel. Aucune somme n\u2019est prélevée.</p>' +
      '<div class="field"><label for="plan">Formule</label>' +
      '<select id="plan" data-testid="plan-select">' +
      '<option value="30">Premium mensuel — 2 500 FCFA</option>' +
      '<option value="365">Premium annuel — 25 000 FCFA</option></select></div>' +
      '<div class="field"><label for="country">Pays</label>' +
      '<select id="country" data-testid="country-select">' +
      '<option value="CD">RD Congo</option><option value="CG">Congo</option>' +
      '<option value="CM">Cameroun</option><option value="CI">Côte d\u2019Ivoire</option>' +
      '<option value="SN">Sénégal</option><option value="GA">Gabon</option></select></div>' +
      '<div class="field"><label for="operator">Opérateur</label>' +
      '<select id="operator" data-testid="operator-select">' +
      '<option value="airtel">Airtel Money</option><option value="mtn">MTN MoMo</option>' +
      '<option value="orange">Orange Money</option></select></div>' +
      '<div class="field"><label for="phone">Numéro de téléphone</label>' +
      '<input id="phone" type="tel" inputmode="tel" required data-testid="phone-input" placeholder="+243 81 000 0000"></div>' +
      '<div id="pay-result"></div>' +
      '<div><button class="btn" type="submit" data-testid="pay-btn">Simuler le paiement</button></div>' +
      '</form></div>';

    document.getElementById('pay-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var slot = document.getElementById('pay-result');
      var phone = document.getElementById('phone').value.replace(/\D/g, '');
      if (phone.length < 8) {
        slot.innerHTML = '<div class="msg msg-error">Numéro de téléphone invalide.</div>';
        return;
      }
      var u = currentUser();
      if (!u) {
        slot.innerHTML = '<div class="msg msg-error">Connecte-toi d\u2019abord.</div>';
        return;
      }
      var days = Number(document.getElementById('plan').value);
      var list = users();
      list.forEach(function (item) {
        if (item.id !== u.id) return;
        var base = isPremium(item) ? new Date(item.premiumUntil).getTime() : Date.now();
        item.premiumUntil = new Date(base + days * DAY).toISOString();
      });
      saveUsers(list);
      slot.innerHTML =
        '<div class="msg msg-ok">Paiement simulé. Premium activé pour ' + days + ' jours.</div>';
      toast('Premium activé.');
      renderNav();
      setTimeout(function () {
        viewPremium();
      }, 900);
    });
  }

  /* ---------------------------------------------------------------- rendu */

  function render() {
    renderNav();
    var route = parseRoute();
    if (route.name === 'home') viewHome();
    else if (route.name === 'reader') viewReader(route.param);
    else if (route.name === 'login') viewAuth('login');
    else if (route.name === 'register') viewAuth('register');
    else if (route.name === 'publish') viewPublish();
    else if (route.name === 'admin') viewAdmin();
    else if (route.name === 'premium') viewPremium();
    else viewHome();
  }

  /* ---------------------------------------------------------------- départ */

  function ensureAdmin() {
    var list = users();
    var admin = list.filter(function (u) {
      return u.email === ADMIN_EMAIL;
    })[0];
    if (!admin) {
      list.push({
        id: 'u-admin',
        name: 'Éditeur Plume',
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        role: 'admin',
        premiumUntil: null,
        createdAt: nowIso()
      });
    } else {
      admin.role = 'admin';
    }
    list.forEach(function (u) {
      if (u.email !== ADMIN_EMAIL && u.role === 'admin') u.role = 'user';
    });
    saveUsers(list);
  }

  seed();
  ensureAdmin();
  render();

  window.addEventListener('hashchange', function () {
    render();
  });

  var resetArmed = false;
  var resetTimer = null;
  document.getElementById('reset-demo').addEventListener('click', function () {
    var btn = document.getElementById('reset-demo');
    if (!resetArmed) {
      resetArmed = true;
      btn.textContent = 'Clique à nouveau pour confirmer';
      clearTimeout(resetTimer);
      resetTimer = setTimeout(function () {
        resetArmed = false;
        btn.textContent = 'Réinitialiser la démo';
      }, 4000);
      return;
    }
    resetArmed = false;
    clearTimeout(resetTimer);
    btn.textContent = 'Réinitialiser la démo';
    storage.clear();
    activeKind = '';
    draft = { images: [] };
    seed();
    ensureAdmin();
    render();
    go('#/');
    toast('Démo réinitialisée.');
  });
})();
