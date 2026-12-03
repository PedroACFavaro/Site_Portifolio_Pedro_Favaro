(function () {
  'use strict';

  /* ─────────────── Contato ───────────────
     WHATSAPP: só números, com DDI + DDD (ex.: 5541999998888).
     Enquanto estiver vazio, os botões abrem o WhatsApp com a mensagem pronta
     e a pessoa escolhe o contato. */
  var CONTATO = {
    email: 'pacfavaro@gmail.com',
    whatsapp: '5511953385338'
  };

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var vh = window.innerHeight;
  window.addEventListener('resize', function () { vh = window.innerHeight; }, { passive: true });

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  function whatsUrl(text) {
    var base = CONTATO.whatsapp ? 'https://wa.me/' + CONTATO.whatsapp : 'https://wa.me/';
    return base + '?text=' + encodeURIComponent(text);
  }

  /* ─────────────── Scroll suave com inércia ("gelinho") ───────────────
     Mesmos parâmetros validados no David Lima Eventos: desliza um pouco depois
     de soltar o mouse e assenta sem exagero. */
  var lenis = null;
  if (!reduceMotion && window.Lenis) {
    lenis = new Lenis({
      duration: 0.85,
      easing: function (t) { return 1 - Math.pow(1 - t, 3); },
      smoothWheel: true,
      smoothTouch: false
    });
    (function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    })(performance.now());
  }

  function scrollToTarget(el) {
    if (el.id === 'projetos' && typeof window.PF_projectsY === 'function') {
      var y = window.PF_projectsY();
      if (y != null) {
        if (lenis) lenis.scrollTo(y, { duration: 1.4 });
        else window.scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' });
        return;
      }
    }
    var offset = (el.id === 'topo' || el.id === 'intro' || el.id === 'projetos') ? 0 : -80;
    if (lenis) {
      lenis.scrollTo(el, { offset: offset, duration: 1.1 });
    } else {
      var top = el.getBoundingClientRect().top + window.scrollY + offset;
      window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var hash = a.getAttribute('href');
    if (!hash || hash.length < 2) return;
    var target = document.querySelector(hash);
    if (!target) return;
    e.preventDefault();
    closeMenu();
    scrollToTarget(target);
  });

  // Áreas com rolagem própria não devem ser sequestradas pelo Lenis
  ['mailBackdrop', 'briefPreview', 'mobileMenu'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.setAttribute('data-lenis-prevent', '');
  });

  /* ─────────────── Tema ─────────────── */
  var themeBtn = document.getElementById('themeBtn');
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  function applyThemeMeta() {
    if (themeMeta) themeMeta.setAttribute('content', root.getAttribute('data-theme') === 'light' ? '#f6f9fd' : '#05080f');
  }
  applyThemeMeta();
  themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('pf-theme', next); } catch (e) {}
    applyThemeMeta();
  });

  /* ─────────────── Navbar ─────────────── */
  var nav = document.getElementById('nav');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-links a'));
  var stuck = false;
  function updateNav(y) {
    var should = y > 80;
    if (should !== stuck) {
      stuck = should;
      nav.classList.toggle('is-stuck', stuck);
    }
  }

  // Link ativo conforme a seção visível
  if ('IntersectionObserver' in window) {
    var sectionIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id ? '#' + en.target.id : '';
        navLinks.forEach(function (l) { l.classList.toggle('is-active', l.getAttribute('href') === id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    // Observa todas as seções: nas que não estão no menu, nenhum link fica marcado
    document.querySelectorAll('main > section').forEach(function (s) { sectionIO.observe(s); });
  }

  /* ─────────────── Menu mobile ─────────────── */
  var menuBtn = document.getElementById('menuBtn');
  var mobileMenu = document.getElementById('mobileMenu');
  function openMenu() {
    document.body.classList.add('menu-open');
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.setAttribute('aria-label', 'Fechar menu');
    mobileMenu.setAttribute('aria-hidden', 'false');
    if (lenis) lenis.stop();
  }
  function closeMenu() {
    if (!document.body.classList.contains('menu-open')) return;
    document.body.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Abrir menu');
    mobileMenu.setAttribute('aria-hidden', 'true');
    if (lenis) lenis.start();
  }
  menuBtn.addEventListener('click', function () {
    document.body.classList.contains('menu-open') ? closeMenu() : openMenu();
  });
  window.addEventListener('resize', function () { if (window.innerWidth > 960) closeMenu(); });

  /* ─────────────── Texto que sobe por linha/palavra ─────────────── */
  document.querySelectorAll('[data-split]').forEach(function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim().replace(/\s+/g, ' '));
    el.textContent = '';
    words.forEach(function (w, i) {
      var outer = document.createElement('span');
      outer.className = 'split-w';
      outer.setAttribute('aria-hidden', 'true');
      var inner = document.createElement('span');
      inner.className = 'split-i';
      inner.style.setProperty('--i', i);
      inner.textContent = w;
      outer.appendChild(inner);
      el.appendChild(outer);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
  });

  /* ─────────────── Palavras do "Sobre" acendem com a rolagem ─────────────── */
  var aboutText = document.querySelector('[data-words]');
  var aboutWords = [];
  if (aboutText) {
    var aw = aboutText.textContent.trim().split(/\s+/);
    aboutText.textContent = '';
    aw.forEach(function (w, i) {
      var s = document.createElement('span');
      s.className = 'aw';
      s.textContent = w;
      aboutText.appendChild(s);
      if (i < aw.length - 1) aboutText.appendChild(document.createTextNode(' '));
      aboutWords.push(s);
    });
    if (reduceMotion) root.classList.add('no-words');
  }
  function updateAboutWords() {
    if (!aboutWords.length || reduceMotion) return;
    var r = aboutText.getBoundingClientRect();
    if (r.bottom < -200 || r.top > vh + 200) return;
    // começa quando o topo do texto chega a 85% da tela e termina quando o fim passa de 50%
    var start = vh * 0.85, end = vh * 0.5;
    var p = clamp((start - r.top) / (start - end + r.height), 0, 1);
    var lit = p * aboutWords.length;
    for (var i = 0; i < aboutWords.length; i++) {
      aboutWords[i].style.opacity = clamp(lit - i, 0.16, 1);
    }
  }

  /* ─────────────── Entradas ao aparecer na tela ─────────────── */
  var inTargets = document.querySelectorAll('.reveal-up, [data-split], .project-media');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });
    inTargets.forEach(function (el) {
      if (el.closest('.hero')) return;   // o hero tem a própria entrada
      io.observe(el);
    });
  } else {
    inTargets.forEach(function (el) { el.classList.add('is-in'); });
  }

  // Entrada do hero (roda quando a cortina do carregamento sobe)
  var heroTitle = document.querySelector('.hero-title');
  var heroBits = document.querySelectorAll('.hero .reveal-up');
  if (heroTitle) heroTitle.style.setProperty('--d', '.2s');
  function startHero() {
    document.querySelector('.hero').classList.add('is-ready');
    if (heroTitle) heroTitle.classList.add('is-in');
    heroBits.forEach(function (b) { b.classList.add('is-in'); });
  }

  /* ─────────────── Carregamento de abertura ───────────────
     Contador 0→100 que acompanha o carregamento real (foto do topo, foto da
     apresentação e fontes), com duração mínima pra não piscar e um teto de 4s
     pra nunca prender ninguém. Depois a cortina sobe e o hero entra. */
  var loader = document.getElementById('loader');
  (function runLoader() {
    if (!loader || reduceMotion) {
      if (loader) loader.classList.add('is-gone');
      requestAnimationFrame(startHero);
      return;
    }
    var countEl = document.getElementById('loaderCount');
    var barEl = document.getElementById('loaderBar');
    var MIN_MS = 1400, MAX_MS = 4000;
    var t0 = performance.now();
    var shown = 0, done = 0, total = 0, finished = false;

    if (lenis) lenis.stop();
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () { loader.classList.add('is-on'); });

    function track(promise) {
      total++;
      promise.then(function () { done++; }, function () { done++; });
    }
    ['.hero-img', '.intro-media img'].forEach(function (sel) {
      var img = document.querySelector(sel);
      if (!img) return;
      track(img.decode ? img.decode() : Promise.resolve());
    });
    if (document.fonts && document.fonts.ready) track(document.fonts.ready);
    track(new Promise(function (res) {
      if (document.readyState === 'complete') res();
      else window.addEventListener('load', res, { once: true });
    }));

    function finish() {
      finished = true;
      loader.classList.add('is-done');
      document.body.style.overflow = '';
      setTimeout(function () {
        startHero();
        if (lenis) lenis.start();
      }, 280);
      setTimeout(function () { loader.classList.add('is-gone'); }, 1200);
    }

    (function step(now) {
      if (finished) return;
      var elapsed = now - t0;
      var real = total ? done / total : 1;
      if (elapsed > MAX_MS) real = 1;
      // o número nunca passa do tempo mínimo nem do carregamento real
      var target = Math.min(real, elapsed / MIN_MS) * 100;
      shown += (target - shown) * 0.12;
      if (target >= 100 && shown > 99.4) shown = 100;
      var v = Math.floor(shown);
      countEl.textContent = v;
      barEl.style.setProperty('--p', (shown / 100).toFixed(3));
      if (v >= 100) { finished = true; setTimeout(finish, 180); return; }
      requestAnimationFrame(step);
    })(t0);
  })();

  /* ─────────────── Parallax ─────────────── */
  var heroImg = document.querySelector('.hero-img');
  var heroSection = document.querySelector('.hero');
  var projectImgs = Array.prototype.map.call(document.querySelectorAll('[data-parallax]'), function (box) {
    return { box: box, img: box.querySelector('img') };
  });
  var biggerBg = document.querySelector('.bigger-bg');

  function updateParallax(y) {
    if (reduceMotion) return;
    if (heroImg && y < heroSection.offsetHeight) {
      heroImg.style.translate = '0 ' + (y * 0.22).toFixed(1) + 'px';
    }
    for (var i = 0; i < projectImgs.length; i++) {
      var p = projectImgs[i];
      var r = p.box.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      // t: -1 (entrando por baixo) → 1 (saindo por cima)
      var t = clamp((vh / 2 - (r.top + r.height / 2)) / (vh / 2 + r.height / 2), -1, 1);
      p.img.style.translate = '0 ' + (-7 + t * 6).toFixed(2) + '%';
    }
    if (biggerBg) {
      var br = biggerBg.parentElement.getBoundingClientRect();
      if (br.bottom > 0 && br.top < vh) {
        var bt = (vh / 2 - (br.top + br.height / 2)) / (vh / 2 + br.height / 2);
        biggerBg.style.translate = '0 ' + (bt * 8).toFixed(2) + '%';
      }
    }
  }

  /* ─────────────── Entrada e saída "amortecidas" dos trechos presos ───────────────
     Quando uma seção gruda no topo (sticky), o conteúdo que vinha subindo pararia
     de uma vez. softPin faz ele continuar subindo e frear aos poucos; softRelease
     faz o contrário no fim: começa a subir devagar e chega na velocidade da rolagem
     no instante em que a seção solta. Velocidade contínua = nada de tranco. */
  function softPin(s, L) {            // s = px rolados desde que grudou
    if (s <= 0) return L / 2;
    if (s >= L) return 0;
    var x = s / L;
    return L / 2 - L * (x - (x * x * x - x * x * x * x / 2));
  }
  function softRelease(s, start, L) { // deslocamento pra cima acumulado na rampa [start, start+L]
    var x = clamp((s - start) / L, 0, 1);
    return L * (x * x * x - x * x * x * x / 2);
  }
  window.PF_soft = { pin: softPin, release: softRelease };

  /* ─────────────── PEDRO [foto] FAVARO ───────────────
     A seção é alta (280vh) e o conteúdo fica preso na tela (sticky). A foto já
     começa a crescer enquanto a seção ainda sobe, continua depois que ela gruda e
     termina junto com a saída, que é amortecida. */
  var intro = document.getElementById('intro');
  var introSticky = document.getElementById('introSticky');
  var introStage = document.getElementById('introStage');
  var introBox = { w0: 0, h0: 0, vw: 0, sh: 0, H: 0, Lp: 0, Lr: 0, mobile: false };
  function easeInOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function measureIntro() {
    if (!introSticky) return;
    var vw = introSticky.clientWidth;
    var sh = introSticky.clientHeight;
    var mobile = vw <= 720;
    var w0 = mobile ? vw * 0.54 : Math.min(vw * 0.22, 340);
    var h0 = w0 * (mobile ? 1.25 : 1.28);
    var H = intro.offsetHeight;
    introBox = { w0: w0, h0: h0, vw: vw, sh: sh, H: H, Lp: sh * 0.35, Lr: H * 0.14, mobile: mobile };
    // Foto em "cover" na tela inteira; FACE = centro do rosto (fração da foto),
    // HEAD = altura da cabeça (fração da altura da foto)
    var FACE = [0.495, 0.30], HEAD = 0.49;
    var img = introSticky.querySelector('.intro-media img');
    var nw = (img && img.naturalWidth) || 1672, nh = (img && img.naturalHeight) || 941;
    var c = Math.max(vw / nw, sh / nh);
    var iw = nw * c, ih = nh * c;
    introBox.iw = iw; introBox.ih = ih;
    // o <img> recebe o tamanho inteiro do "cover" (e não o da tela), pra que
    // ao afastar apareça o resto da foto em vez de borda vazia
    if (img) {
      img.style.width = iw.toFixed(1) + 'px';
      img.style.height = ih.toFixed(1) + 'px';
      img.style.left = ((vw - iw) / 2).toFixed(1) + 'px';
      img.style.top = ((sh - ih) / 2).toFixed(1) + 'px';
    }
    introBox.fx = (FACE[0] - 0.5) * iw;          // rosto em relação ao centro da tela
    introBox.fy = (FACE[1] - 0.5) * ih;
    // escala inicial: cabeça ocupando ~62% da altura do cartão, sem deixar borda vazia
    introBox.S0 = Math.max(0.62 * h0 / (HEAD * ih), w0 / iw, h0 / ih);
    introSticky.style.setProperty('--w0', w0.toFixed(1) + 'px');
    introSticky.style.setProperty('--h0', h0.toFixed(1) + 'px');
    // a próxima seção sobe o tanto que a saída amortecida adianta o conteúdo
    if (!reduceMotion) intro.style.marginBottom = (-introBox.Lr / 2).toFixed(1) + 'px';
  }
  measureIntro();
  window.addEventListener('resize', measureIntro, { passive: true });
  (function () {
    var img = introSticky && introSticky.querySelector('.intro-media img');
    if (img && !img.complete) img.addEventListener('load', function () { measureIntro(); updateIntro(); });
  })();

  function updateIntro() {
    if (!intro || reduceMotion) return;
    var r = intro.getBoundingClientRect();
    var b = introBox;
    if (r.bottom < -50 || r.top > b.sh + 50) return;
    var u = clamp((b.sh - r.top) / b.H, 0, 1);            // 0 = topo entrando por baixo, 1 = seção soltando
    var e = easeInOut(clamp((u - 0.2) / 0.72, 0, 1));
    var pinned = -r.top;                                    // px desde que grudou
    var R = b.H - b.sh;                                     // px que ela fica presa
    var ty = softPin(pinned, b.Lp) - softRelease(pinned, R - b.Lr, b.Lr);
    introStage.style.transform = 'translate3d(0,' + ty.toFixed(2) + 'px,0)';

    var ix = (b.vw - b.w0) / 2 * (1 - e);
    var iy = (b.sh - b.h0) / 2 * (1 - e);
    var st = introSticky.style;
    st.setProperty('--ix', ix.toFixed(1) + 'px');
    st.setProperty('--iy', iy.toFixed(1) + 'px');
    st.setProperty('--ir', (14 * (1 - e)).toFixed(1) + 'px');
    // Foto: no cartão pequeno o rosto fica enquadrado; conforme abre, a
    // câmera recua até a composição normal da foto em tela cheia
    var S = b.S0 + (1 - b.S0) * e;
    var w = b.vw - 2 * ix, h = b.sh - 2 * iy;
    var tx = -S * b.fx * (1 - e), ty2 = -S * b.fy * (1 - e);
    var mx = Math.max(0, (S * b.iw - w) / 2), my = Math.max(0, (S * b.ih - h) / 2);
    st.setProperty('--is', S.toFixed(4));
    st.setProperty('--itx', clamp(tx, -mx, mx).toFixed(1) + 'px');
    st.setProperty('--ity', clamp(ty2, -my, my).toFixed(1) + 'px');
    st.setProperty('--wx', (e * (b.mobile ? b.sh * 0.5 : b.vw * 0.55)).toFixed(1) + 'px');
    st.setProperty('--wo', clamp(1 - e * 1.4, 0, 1).toFixed(3));
    st.setProperty('--co', clamp((u - 0.8) / 0.1, 0, 1).toFixed(3));
  }

  /* ─────────────── Faixa de tecnologias ───────────────
     Anda sozinha e acelera um pouco com a velocidade da rolagem. */
  var track = document.getElementById('marqueeTrack');
  var marqueeX = 0, marqueeHalf = 0;
  if (track) {
    track.innerHTML += track.innerHTML;
    Array.prototype.slice.call(track.children, track.children.length / 2).forEach(function (s) { s.setAttribute('aria-hidden', 'true'); });
    var measure = function () { marqueeHalf = track.scrollWidth / 2; };
    measure();
    window.addEventListener('resize', measure, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  }
  var lastT = performance.now();
  function tickMarquee(now) {
    var dt = Math.min(64, now - lastT); lastT = now;
    if (track && marqueeHalf && !reduceMotion) {
      var vel = lenis ? Math.abs(lenis.velocity || 0) : 0;
      marqueeX -= (0.04 + Math.min(vel, 60) * 0.012) * dt;
      if (marqueeX <= -marqueeHalf) marqueeX += marqueeHalf;
      track.style.transform = 'translate3d(' + marqueeX.toFixed(2) + 'px,0,0)';
    }
    requestAnimationFrame(tickMarquee);
  }
  requestAnimationFrame(tickMarquee);

  /* ─────────────── Loop de rolagem ─────────────── */
  function onScroll() {
    var y = window.scrollY;
    updateNav(y);
    updateParallax(y);
    updateAboutWords();
    updateIntro();
  }
  if (lenis) lenis.on('scroll', onScroll);
  else window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ─────────────── Links de WhatsApp com mensagem pronta ─────────────── */
  document.querySelectorAll('[data-whatsapp]').forEach(function (a) {
    a.href = whatsUrl(a.getAttribute('data-whatsapp'));
    a.target = '_blank';
    a.rel = 'noopener';
  });

  // linha do rodapé mostra o número quando ele estiver preenchido
  var fwt = document.getElementById('footerWhatsText');
  if (fwt && CONTATO.whatsapp) {
    var n = CONTATO.whatsapp.replace(/\D/g, '').replace(/^55/, '');
    var fmt = n.length === 11 ? '(' + n.slice(0, 2) + ') ' + n.slice(2, 7) + '-' + n.slice(7) : n;
    fwt.textContent = 'WhatsApp · ' + fmt;
  }

  /* ─────────────── Botão flutuante de WhatsApp ───────────────
     Aparece quando a seção Sobre chega na tela e acompanha até o fim. */
  var waFloat = document.getElementById('waFloat');
  var aboutSec = document.getElementById('sobre');
  function updateWaFloat() {
    if (!waFloat || !aboutSec) return;
    var on = aboutSec.getBoundingClientRect().top < vh * 0.6;
    if (on !== waFloat.classList.contains('is-on')) {
      waFloat.classList.toggle('is-on', on);
      waFloat.tabIndex = on ? 0 : -1;
    }
  }
  if (lenis) lenis.on('scroll', updateWaFloat);
  else window.addEventListener('scroll', updateWaFloat, { passive: true });
  window.addEventListener('resize', updateWaFloat, { passive: true });
  updateWaFloat();

  /* ─────────────── Montador de mensagem (orçamento) ─────────────── */
  var form = document.getElementById('briefForm');
  var preview = document.getElementById('briefPreview');
  var btnWhats = document.getElementById('briefWhats');
  var btnMail = document.getElementById('briefMail');

  function joinPt(list) {
    if (list.length <= 1) return list.join('');
    return list.slice(0, -1).join(', ') + ' e ' + list[list.length - 1];
  }
  function selected(group) {
    var box = form.querySelector('[data-group="' + group + '"]');
    return Array.prototype.map.call(box.querySelectorAll('.chip.is-on'), function (c) { return c.getAttribute('data-value'); });
  }
  function buildMessage() {
    var nome = form.nome.value.trim();
    var empresa = form.empresa.value.trim();
    var detalhes = form.detalhes.value.trim();
    var tipo = selected('tipo')[0];
    var recursos = selected('recursos');
    var tem = selected('tem');
    var prazo = selected('prazo')[0];

    var lines = ['Olá, Pedro! Vim pelo seu portfólio.'];
    if (nome) lines.push('', 'Meu nome é ' + nome + (empresa ? ', da ' + empresa : '') + '.');
    else if (empresa) lines.push('', 'Falo pela ' + empresa + '.');

    var info = [];
    if (tipo) info.push('Tipo de projeto: ' + tipo);
    if (recursos.length) info.push('Precisa ter: ' + recursos.join(', '));
    if (tem.length) info.push('Já tenho: ' + joinPt(tem));
    if (prazo) info.push('Prazo: ' + prazo);
    if (info.length) lines.push('', info.join('\n'));
    if (detalhes) lines.push('', detalhes);

    var empty = !tipo && !recursos.length && !tem.length && !prazo && !detalhes && !nome && !empresa;
    return { text: lines.join('\n'), empty: empty, tipo: tipo, nome: nome };
  }
  function render() {
    var m = buildMessage();
    preview.textContent = m.text;
    if (m.empty) {
      var ph = document.createElement('span');
      ph.className = 'ph';
      ph.textContent = '\n\nMarque as opções para montar a mensagem.';
      preview.appendChild(ph);
    }
    btnWhats.href = whatsUrl(m.text);
    btnWhats.target = '_blank';
    btnWhats.rel = 'noopener';
    var subject = 'Orçamento: ' + (m.tipo || 'novo projeto') + (m.nome ? ' — ' + m.nome : '');
    btnMail.href = 'mailto:' + CONTATO.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(m.text);
  }
  if (form) {
    form.addEventListener('click', function (e) {
      var chip = e.target.closest && e.target.closest('.chip');
      if (!chip) return;
      var group = chip.parentElement;
      var on = !chip.classList.contains('is-on');
      if (group.hasAttribute('data-single')) {
        group.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('is-on'); c.setAttribute('aria-pressed', 'false'); });
      }
      chip.classList.toggle('is-on', on);
      chip.setAttribute('aria-pressed', on ? 'true' : 'false');
      render();
    });
    form.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
    form.addEventListener('input', render);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    render();
  }

  /* ─────────────── Popup de e-mail ───────────────
     Mesmo fluxo da NexHero: sem app de e-mail padrão o mailto: não faz nada,
     então todo link mailto: abre as opções (Gmail / Outlook / app / copiar). */
  var backdrop = document.getElementById('mailBackdrop');
  var toEl = document.getElementById('mailTo');
  var current = null, lastFocus = null;

  function parseMailto(href) {
    var rest = href.replace(/^mailto:/i, '');
    var i = rest.indexOf('?');
    var to = decodeURIComponent(i < 0 ? rest : rest.slice(0, i));
    var q = new URLSearchParams(i < 0 ? '' : rest.slice(i + 1));
    return { href: href, to: to, subject: q.get('subject') || '', body: q.get('body') || '' };
  }
  function isOpen() { return backdrop.classList.contains('open'); }
  function openMail(m) {
    current = m;
    toEl.textContent = m.to;
    lastFocus = document.activeElement;
    closeMenu();
    if (lenis) lenis.stop();
    document.body.style.overflow = 'hidden';
    backdrop.setAttribute('aria-hidden', 'false');
    backdrop.classList.add('open');
    var first = backdrop.querySelector('[data-mail-act]');
    if (first) first.focus({ preventScroll: true });
  }
  function closeMail() {
    if (!isOpen()) return;
    backdrop.classList.remove('open');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lenis) lenis.start();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function copyAddress(btn) {
    var label = btn.querySelector('.mail-label');
    var done = function () {
      var old = label.textContent;
      label.textContent = 'Copiado!';
      setTimeout(function () { label.textContent = old; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(current.to).then(done, function () { window.prompt('Copie o endereço:', current.to); });
    } else {
      window.prompt('Copie o endereço:', current.to);
    }
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="mailto:"]');
    if (!a) return;
    e.preventDefault();
    openMail(parseMailto(a.getAttribute('href')));
  });

  backdrop.addEventListener('click', function (e) {
    if (e.target === backdrop || (e.target.closest && e.target.closest('[data-mail-close]'))) { closeMail(); return; }
    var btn = e.target.closest && e.target.closest('[data-mail-act]');
    if (!btn || !current) return;
    var enc = encodeURIComponent;
    var act = btn.getAttribute('data-mail-act');
    if (act === 'gmail') {
      window.open('https://mail.google.com/mail/?view=cm&fs=1&to=' + enc(current.to) + '&su=' + enc(current.subject) + '&body=' + enc(current.body), '_blank', 'noopener');
    } else if (act === 'outlook') {
      window.open('https://outlook.live.com/mail/0/deeplink/compose?to=' + enc(current.to) + '&subject=' + enc(current.subject) + '&body=' + enc(current.body), '_blank', 'noopener');
    } else if (act === 'app') {
      window.location.href = current.href;
    } else if (act === 'copy') {
      copyAddress(btn);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeMail(); closeMenu(); return; }
    if (!isOpen() || e.key !== 'Tab') return;
    // Prende o Tab dentro do popup
    var f = backdrop.querySelectorAll('button');
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ─────────────── Barra de rolagem própria ───────────────
     A nativa não aceita desfoque, então ela fica escondida e esta é desenhada
     por cima: aparece ao rolar, some parada, dá pra arrastar e clicar no trilho. */
  var sbar = document.getElementById('sbar');
  var thumb = document.getElementById('sbarThumb');
  var sbarHide = 0, thumbH = 40, trackH = 1, maxScroll = 1, dragging = false;
  function layoutSbar() {
    if (!sbar) return;
    trackH = sbar.clientHeight;
    var docH = document.documentElement.scrollHeight;
    maxScroll = Math.max(1, docH - window.innerHeight);
    thumbH = Math.max(40, trackH * window.innerHeight / docH);
    thumb.style.height = thumbH.toFixed(1) + 'px';
  }
  function placeSbar(y) {
    if (!sbar) return;
    var t = clamp(y / maxScroll, 0, 1) * (trackH - thumbH);
    thumb.style.transform = 'translate3d(0,' + t.toFixed(1) + 'px,0)';
  }
  function flashSbar() {
    if (!sbar) return;
    sbar.classList.add('is-on');
    clearTimeout(sbarHide);
    sbarHide = setTimeout(function () { if (!dragging) sbar.classList.remove('is-on'); }, 1100);
  }
  function scrollInstant(y) {
    if (lenis) lenis.scrollTo(y, { immediate: true });
    else window.scrollTo(0, y);
  }
  if (sbar) {
    layoutSbar();
    window.addEventListener('resize', layoutSbar, { passive: true });
    window.addEventListener('load', layoutSbar);
    if (window.ResizeObserver) new ResizeObserver(layoutSbar).observe(document.body);
    placeSbar(window.scrollY);

    var dragStartY = 0, dragStartScroll = 0;
    thumb.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      dragging = true;
      dragStartY = e.clientY;
      dragStartScroll = window.scrollY;
      thumb.setPointerCapture(e.pointerId);
      sbar.classList.add('is-drag', 'is-on');
      document.documentElement.classList.add('is-dragging-sbar');
    });
    thumb.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var ratio = maxScroll / Math.max(1, trackH - thumbH);
      scrollInstant(clamp(dragStartScroll + (e.clientY - dragStartY) * ratio, 0, maxScroll));
    });
    function endDrag() {
      if (!dragging) return;
      dragging = false;
      sbar.classList.remove('is-drag');
      document.documentElement.classList.remove('is-dragging-sbar');
      flashSbar();
    }
    thumb.addEventListener('pointerup', endDrag);
    thumb.addEventListener('pointercancel', endDrag);
    // clique no trilho: rola até aquele ponto
    sbar.addEventListener('pointerdown', function (e) {
      if (e.target === thumb) return;
      var rect = sbar.getBoundingClientRect();
      var y = clamp((e.clientY - rect.top - thumbH / 2) / (trackH - thumbH), 0, 1) * maxScroll;
      if (lenis) lenis.scrollTo(y, { duration: 1 });
      else window.scrollTo({ top: y, behavior: 'smooth' });
    });
  }
  if (lenis) lenis.on('scroll', function (l) { placeSbar(window.scrollY); flashSbar(); });
  else window.addEventListener('scroll', function () { placeSbar(window.scrollY); flashSbar(); }, { passive: true });

  /* ─────────────── Ano do rodapé ─────────────── */
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
