(function () {
  var box = document.getElementById('auth');
  if (!box) return;
  var L = {
    en: { signinWith: 'Sign in with', signin: 'Sign in', signout: 'Sign out', hi: 'Hi, {n}' },
    es: { signinWith: 'Entrar con', signin: 'Iniciar sesión', signout: 'Cerrar sesión', hi: 'Hola, {n}' }
  };
  var user = null, providers = [];
  function lang() { return document.documentElement.lang === 'es' ? 'es' : 'en'; }
  function draw() {
    var t = L[lang()];
    box.textContent = '';
    if (!user) {
      if (!providers.length) return;
      if (providers.length > 1) {
        var lbl = document.createElement('span');
        lbl.className = 'lbl'; lbl.textContent = t.signin + ':';
        box.appendChild(lbl);
      }
      providers.forEach(function (p) {
        var a = document.createElement('a');
        a.className = 'signin';
        a.href = '/auth/' + p.id;
        a.textContent = providers.length > 1 ? p.name : t.signinWith + ' ' + p.name;
        a.setAttribute('aria-label', t.signinWith + ' ' + p.name);
        box.appendChild(a);
      });
      return;
    }
    if (user.avatar) {
      var img = document.createElement('img');
      img.referrerPolicy = 'no-referrer'; img.src = user.avatar; img.alt = ''; img.width = 34; img.height = 34;
      box.appendChild(img);
    }
    var name = document.createElement('span');
    name.className = 'who';
    name.textContent = t.hi.replace('{n}', user.name || user.email);
    box.appendChild(name);
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'signout'; b.textContent = t.signout;
    b.addEventListener('click', function () {
      fetch('/auth/logout', { method: 'POST', credentials: 'same-origin' })
        .then(function () { location.reload(); });
    });
    box.appendChild(b);
  }
  function json(url) {
    return fetch(url, { credentials: 'same-origin' }).then(function (r) { return r.json(); });
  }
  Promise.all([json('/auth/me'), json('/auth/providers')])
    .then(function (r) { user = r[0].user || null; providers = r[1].providers || []; draw(); })
    .catch(draw);
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
