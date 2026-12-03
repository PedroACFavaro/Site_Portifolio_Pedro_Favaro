/* ==========================================================================
   Notebook 3D (Three.js) — abre a tampa, dá uma girada e a câmera entra na
   tela conforme a rolagem. A tela mostra a própria continuação da página (uma
   cópia da seção Projetos, em HTML posicionado em 3D com o CSS3DRenderer); no
   fim ela coincide pixel a pixel com a seção real, que está logo atrás, e a
   troca é invisível.

   O modelo é montado aqui mesmo (sem arquivo .glb), então não há licença de
   terceiros nem download extra. O Three.js chega pelo <script type="module">
   do index.html, que publica window.PF3D e dispara o evento 'pf3d-ready'.
   ========================================================================== */
(function () {
  'use strict';

  var section = document.getElementById('computador');
  if (!section) return;
  // (movimento reduzido não esconde mais: a cena só anda junto com a rolagem)
  function hideSection() { section.style.display = 'none'; }

  var started = false;
  // Sem internet (CDN fora) ou sem WebGL: a seção some e a página segue normal
  var giveUp = setTimeout(function () { if (!started) hideSection(); }, 8000);
  function boot() {
    if (started) return;
    started = true;
    clearTimeout(giveUp);
    try { init(window.PF3D); } catch (err) { console.error('[notebook 3D]', err); hideSection(); }
  }
  if (window.PF3D) boot();
  else window.addEventListener('pf3d-ready', boot, { once: true });

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  // passo suave entre a e b (0→1)
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function easeInOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function init(L) {
    var THREE = L.THREE;
    var CA = 0.72, CB = 0.88;   // rampa do conteúdo da tela (ver contentScroll)
    var RBox = L.RoundedBoxGeometry;

    var sticky = document.getElementById('deviceSticky');
    var stage = document.getElementById('deviceStage');
    var canvas = document.getElementById('deviceCanvas');
    var realProjects = document.getElementById('projetos');

    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    var scene = new THREE.Scene();
    var pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new L.RoomEnvironment(), 0.04).texture;

    var camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);

    /* ---------- Materiais ---------- */
    var alu = new THREE.MeshStandardMaterial({ color: 0x2b3446, metalness: 0.85, roughness: 0.3 });
    var aluDark = new THREE.MeshStandardMaterial({ color: 0x141a25, metalness: 0.6, roughness: 0.45 });
    var keyMat = new THREE.MeshStandardMaterial({ color: 0x0a0e15, metalness: 0.15, roughness: 0.65 });
    var bezelMat = new THREE.MeshStandardMaterial({ color: 0x030406, metalness: 0, roughness: 0.6, envMapIntensity: 0.12 });   // preto fosco: sem refletir o ambiente

    /* ---------- Notebook ---------- */
    var laptop = new THREE.Group();
    scene.add(laptop);

    var W = 3.2, D = 2.2, H = 0.1;          // base
    var base = new THREE.Mesh(new RBox(W, H, D, 4, 0.05), alu);
    base.position.y = H / 2;
    laptop.add(base);

    // Área do teclado (rebaixo escuro) + teclas
    var KB_Z = -0.36;
    var well = new THREE.Mesh(new RBox(2.8, 0.02, 1.04, 2, 0.008), aluDark);
    well.position.set(0, H, KB_Z);
    laptop.add(well);

    var cols = 14, rows = 5, kw = 0.158, gap = 0.035, step = kw + gap;
    var keys = new THREE.InstancedMesh(new RBox(kw, 0.028, kw, 2, 0.01), keyMat, cols * rows);
    var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
    var x0 = -(cols * step - gap) / 2 + kw / 2;
    var z0 = KB_Z - (rows * step - gap) / 2 + kw / 2;
    var n = 0;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        if (r === rows - 1 && c >= 4 && c <= 9) continue;          // espaço da barra
        pos.set(x0 + c * step, H + 0.016, z0 + r * step);
        m4.compose(pos, q, sc.set(1, 1, 1));
        keys.setMatrixAt(n++, m4);
      }
    }
    // barra de espaço = uma tecla esticada no lugar das 6 do meio
    pos.set(x0 + 6.5 * step, H + 0.016, z0 + (rows - 1) * step);
    m4.compose(pos, q, sc.set((6 * step - gap) / kw, 1, 1));
    keys.setMatrixAt(n++, m4);
    keys.count = n;
    laptop.add(keys);

    var pad = new THREE.Mesh(new RBox(1.05, 0.006, 0.62, 2, 0.003), aluDark);
    pad.position.set(0, H + 0.001, 0.58);
    laptop.add(pad);

    // Tampa: gira em torno da dobradiça, na borda de trás da base
    var LH = 2.1, LT = 0.055;
    var lidPivot = new THREE.Group();
    lidPivot.position.set(0, H + LT / 2, -D / 2 + 0.04);
    laptop.add(lidPivot);

    var lid = new THREE.Mesh(new RBox(W, LH, LT, 4, 0.025), alu);
    lid.position.y = LH / 2;
    lidPivot.add(lid);

    var bezel = new THREE.Mesh(new RBox(W - 0.014, LH - 0.014, 0.004, 2, 0.022), bezelMat);
    bezel.position.set(0, LH / 2, LT / 2);
    lidPivot.add(bezel);

    // Tela 16:10 — o vidro é preto (tela "desligada"); o conteúdo é o HTML por cima
    var SW = 2.96, SH = 1.85;
    var scrMat = new THREE.MeshBasicMaterial({ color: 0x020306 });
    var screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), scrMat);
    screen.position.set(0, LH / 2 + 0.05, LT / 2 + 0.005);
    lidPivot.add(screen);

    // Sombra de contato (gradiente radial) sob o notebook
    var shCanvas = document.createElement('canvas');
    shCanvas.width = shCanvas.height = 256;
    var sctx = shCanvas.getContext('2d');
    var grd = sctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, 'rgba(0,0,0,0.55)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = grd;
    sctx.fillRect(0, 0, 256, 256);
    var shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 3.8),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shCanvas), transparent: true, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -0.002;
    laptop.add(shadow);

    /* ---------- Luzes ---------- */
    var key = new THREE.DirectionalLight(0xffffff, 1.3);
    key.position.set(3, 5, 4);
    scene.add(key);
    var rim = new THREE.DirectionalLight(0x6aa6ff, 1.6);   // contorno azul, da paleta do site
    rim.position.set(-4, 2.5, -3.5);
    scene.add(rim);
    scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x0a0f1a, 0.35));

    /* ---------- Conteúdo da tela: a continuação da página ----------
       scrWrap tem a proporção da tela; dentro dele, scrView tem o tamanho exato
       da viewport, centralizado, com uma cópia da seção Projetos já "revelada". */
    var cssRenderer = new L.CSS3DRenderer();
    cssRenderer.domElement.className = 'device-css';
    stage.appendChild(cssRenderer.domElement);

    var scrWrap = document.createElement('div');
    scrWrap.className = 'device-screen';
    var scrView = document.createElement('div');
    scrView.className = 'device-view';
    scrWrap.appendChild(scrView);

    var clone = realProjects.cloneNode(true);
    clone.removeAttribute('id');
    clone.classList.add('is-clone');
    clone.setAttribute('inert', '');
    clone.querySelectorAll('.reveal-up, [data-split], .project-media').forEach(function (el) { el.classList.add('is-in'); });
    clone.querySelectorAll('img').forEach(function (img) { img.loading = 'eager'; });
    scrView.appendChild(clone);

    var cssObj = new L.CSS3DObject(scrWrap);
    screen.add(cssObj);

    // a imagem dos projetos tem parallax; a cópia acompanha a real
    var realBoxes = realProjects.querySelectorAll('[data-parallax]');
    var cloneImgs = clone.querySelectorAll('[data-parallax] img');
    var noParallax = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // posição (topo e altura) de cada imagem dentro da seção — igual na cópia e na real
    var boxTop = [], boxH = [];
    function measureBoxes() {
      var top0 = realProjects.getBoundingClientRect().top;
      for (var i = 0; i < realBoxes.length; i++) {
        var r = realBoxes[i].getBoundingClientRect();
        boxTop[i] = r.top - top0; boxH[i] = r.height;
      }
    }
    // fontes/imagens podem mudar a altura dos textos depois do primeiro cálculo
    window.addEventListener('load', measureBoxes);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureBoxes);

    // garante que o topo da seção real já terminou de "entrar" quando a troca acontecer
    var revealed = false;
    function revealReal() {
      revealed = true;
      var top0 = realProjects.getBoundingClientRect().top;
      var limit = contentScroll(1, section.offsetHeight) + vh * 1.1;   // o que estará na tela na troca
      realProjects.querySelectorAll('.reveal-up, [data-split], .project-media').forEach(function (el) {
        if (el.getBoundingClientRect().top - top0 < limit) el.classList.add('is-in');
      });
    }

    /* ---------- Tamanho ---------- */
    var vw = 1, vh = 1, wPx = 1;
    function resize() {
      vw = sticky.clientWidth; vh = sticky.clientHeight;
      renderer.setSize(vw, vh, false);
      cssRenderer.setSize(vw, vh);
      camera.aspect = vw / vh;
      camera.updateProjectionMatrix();

      // menor retângulo 16:10 que contém a viewport inteira
      wPx = Math.max(vw, vh * SW / SH);
      var hPx = wPx * SH / SW;
      scrWrap.style.width = wPx + 'px';
      scrWrap.style.height = hPx + 'px';
      scrView.style.width = vw + 'px';
      scrView.style.height = vh + 'px';
      scrView.style.left = ((wPx - vw) / 2) + 'px';
      scrView.style.top = ((hPx - vh) / 2) + 'px';
      cssObj.scale.setScalar(SW / wPx);   // 1px do HTML = SW/wPx unidades na cena

      // a seção Projetos real sobe pra ficar atrás da cena; no fim ela já está
      // deslocada exatamente o quanto o conteúdo da tela rolou
      section.style.marginBottom = (-(vh + contentScroll(1, section.offsetHeight))).toFixed(1) + 'px';
      measureBoxes();
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    /* ---------- Animação guiada pela rolagem ---------- */
    var Y = new THREE.Vector3(0, 1, 0);
    var helper = new THREE.PerspectiveCamera();   // câmera auxiliar: lookAt de câmera aponta o -Z pro alvo
    var camA = new THREE.Vector3(), camB = new THREE.Vector3(), lookA = new THREE.Vector3(), lookB = new THREE.Vector3();
    var camAB = new THREE.Vector3(), lookAB = new THREE.Vector3(), qAB = new THREE.Quaternion();
    var sPos = new THREE.Vector3(), sQuat = new THREE.Quaternion(), sNormal = new THREE.Vector3(), sUp = new THREE.Vector3();
    var camC = new THREE.Vector3(), qC = new THREE.Quaternion(), upV = new THREE.Vector3();
    var OPEN = THREE.MathUtils.degToRad(106);
    var tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

    function lookQuat(from, to, up, out) {
      helper.position.copy(from);
      helper.up.copy(up);
      helper.lookAt(to);
      return out.copy(helper.quaternion);
    }

    /* Linha do tempo, em u = px rolados desde que o topo da seção entrou por baixo,
       dividido pela altura da seção (0 → 1; a seção gruda em u ≈ 0,24 e solta em 1):
         tampa abre ........ 0,08 → 0,42   (começa antes de grudar: já está em movimento)
         giradinha ......... 0,15 → 0,62
         câmera entra ...... 0,55 → 0,88   (desacelera até parar com a tela = viewport)
         conteúdo rola ..... 0,72 → 0,88 acelerando; depois 1:1 com a rolagem
       Na hora da troca o conteúdo da tela já rola na mesma velocidade da página. */
    function contentScroll(u, Hs) {        // px que o conteúdo dentro da tela já subiu
      if (u <= CA) return 0;
      var L = CB - CA;
      if (u < CB) { var x = (u - CA) / L; return Hs * L * (x * x * x - x * x * x * x / 2); }
      return Hs * (L / 2 + (u - CB));
    }

    // posição de rolagem em que a troca acontece (usada pelo link "Projetos" do menu)
    window.PF_projectsY = function () {
      if (section.style.display === 'none') return null;
      var r = section.getBoundingClientRect();
      return window.scrollY + r.top + section.offsetHeight - vh;
    };

    function update() {
      var r = section.getBoundingClientRect();
      var Hs = section.offsetHeight;
      var u = clamp((vh - r.top) / Hs, 0, 1);

      var open = smooth(0.08, 0.42, u);
      var turn = smooth(0.15, 0.62, u);
      var dive = smooth(0.55, 0.88, u);

      lidPivot.rotation.x = Math.PI / 2 - open * OPEN;
      laptop.rotation.y = -0.9 * (1 - turn);
      laptop.position.y = -0.25 * (1 - open);
      scrWrap.style.opacity = smooth(0.2, 0.42, u).toFixed(3);   // tela "acende"

      // entrada amortecida: ao grudar, o palco continua subindo e freia aos poucos
      var soft = window.PF_soft;
      var ty = soft ? soft.pin(-r.top, vh * 0.4) : 0;
      stage.style.transform = 'translate3d(0,' + ty.toFixed(2) + 'px,0)';

      // Em tela estreita (celular) a câmera recua até o notebook caber na largura
      var k = Math.max(1, 3.9 / (2 * 6.8 * tanHalf * camera.aspect));
      camA.set(0.4 * k, 3.3 * k, 10 * k);  lookA.set(0, 0.6, 0);
      camB.set(0, 1.8 * k, 6.8 * k);       lookB.set(0, 1.0, 0);
      camAB.lerpVectors(camA, camB, turn);
      lookAB.lerpVectors(lookA, lookB, turn);

      // Pose final: de frente para a tela, à distância em que ela cobre a viewport
      laptop.updateMatrixWorld(true);
      screen.getWorldPosition(sPos);
      screen.getWorldQuaternion(sQuat);
      sNormal.set(0, 0, 1).applyQuaternion(sQuat);
      sUp.set(0, 1, 0).applyQuaternion(sQuat);
      var visH = vh * SW / wPx;
      camC.copy(sPos).addScaledVector(sNormal, visH / (2 * tanHalf));

      // Antes do mergulho o olhar migra para o centro exato da tela; durante o
      // mergulho a câmera mira sempre esse centro → a tela cresce sem sair do eixo
      var aim = smooth(0.4, 0.6, u);
      lookAB.lerp(sPos, aim);
      camera.position.lerpVectors(camAB, camC, dive);
      upV.copy(Y).lerp(sUp, dive).normalize();
      lookQuat(camera.position, lookAB, upV, qC);
      camera.quaternion.copy(qC);

      // conteúdo da tela rolando (a seção real faz o mesmo, por trás)
      clone.style.transform = 'translate3d(0,' + (-contentScroll(u, Hs)).toFixed(2) + 'px,0)';
      // parallax da cópia calculado pela posição que ela ocupa na tela — mesma
      // fórmula do main.js, então na troca a imagem real já está no mesmo lugar
      if (!noParallax) {
        var shift = contentScroll(u, Hs);
        for (var i = 0; i < cloneImgs.length && i < boxTop.length; i++) {
          var y = boxTop[i] - shift, h = boxH[i];
          var t = Math.max(-1, Math.min(1, (vh / 2 - (y + h / 2)) / (vh / 2 + h / 2)));
          cloneImgs[i].style.translate = '0 ' + (-7 + t * 6).toFixed(2) + '%';
        }
      }
      if (!revealed && u > 0.5) revealReal();

      // fim: a cópia está exatamente sobre a seção real (e na mesma velocidade) → mostra a real
      sticky.style.visibility = u >= 0.9995 ? 'hidden' : '';
    }

    /* ---------- Loop: só desenha com a seção na tela ---------- */
    // Só redesenha quando a rolagem/tamanho mudou, e nada depois que a página
    // real assumiu — senão a cena (e a cópia dos Projetos) roubam quadros da
    // rolagem e a inércia do Lenis "trava" logo depois do notebook.
    var visible = false, rafId = 0, lastKey = '';
    function frame(now) {
      rafId = 0;
      if (!visible) return;
      var key = section.getBoundingClientRect().top.toFixed(1) + '|' + vw + '|' + vh;
      if (key !== lastKey) {
        lastKey = key;
        update();
        if (sticky.style.visibility !== 'hidden') {
          renderer.render(scene, camera);
          cssRenderer.render(scene, camera);
        }
      }
      rafId = requestAnimationFrame(frame);
    }
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible && !rafId) rafId = requestAnimationFrame(frame);
    }, { rootMargin: '200px 0px' }).observe(section);

    // primeiro quadro já pronto antes de a seção aparecer
    update();
    renderer.render(scene, camera);
    cssRenderer.render(scene, camera);
    section.classList.add('is-ready');
  }
})();
