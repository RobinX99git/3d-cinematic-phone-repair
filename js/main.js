/* JavítPont — scroll drives one repair from cracked to glowing,
   then the services slide past. GSAP + ScrollTrigger via CDN. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* If GSAP did not load, or the visitor prefers reduced motion,
     stack the scenes as a photo essay instead of pinning them. */
  if (reduceMotion || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
    document.documentElement.classList.add("no-motion");
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- 0. The 3D phone (Three.js / WebGL) ---------- */
  var phone3d = initPhone3D();

  /* ---------- 1. The repair story ---------- */
  var scenes = gsap.utils.toArray(".scene");
  var railSteps = gsap.utils.toArray(".rail-step");
  var railFills = gsap.utils.toArray(".rail-line i");
  var hint = document.getElementById("scrollHint");

  function setActiveScene(index) {
    railSteps.forEach(function (step, i) {
      step.classList.toggle("is-active", i === index);
    });
  }

  /* Each scene holds while its words are read, then hands over. */
  var story = gsap.timeline({
    defaults: { ease: "power2.inOut" },
    scrollTrigger: {
      trigger: "#story",
      start: "top top",
      end: "+=340%",
      pin: true,
      scrub: 0.6,
      anticipatePin: 1,
      onUpdate: function (self) {
        var p = self.progress;
        /* progress rail: three segments between four scenes */
        railFills.forEach(function (fill, i) {
          var seg = gsap.utils.clamp(0, 1, p * 3 - i);
          fill.style.transform = "scaleY(" + seg + ")";
        });
        setActiveScene(Math.min(3, Math.floor(p * 3.999)));
        if (phone3d) phone3d.setProgress(p);
        if (hint) hint.style.opacity = p > 0.04 ? "0" : "1";
      }
    }
  });

  scenes.forEach(function (scene, i) {
    var img = scene.querySelector("img");
    var caption = scene.querySelector(".caption");
    var chips = scene.querySelectorAll(".chips li, .caption-cta .btn");

    if (i === 0) {
      /* Opening frame: slow push-in on the cracked phone. */
      story.fromTo(img, { scale: 1.16 }, { scale: 1.02, duration: 1, ease: "none" }, 0);
      story.from(caption, { y: 46, opacity: 0, duration: 0.55, ease: "power3.out" }, 0.05);
      story.from(chips, { y: 18, opacity: 0, stagger: 0.07, duration: 0.4, ease: "power3.out" }, 0.3);
    } else {
      var at = i; /* one timeline unit per scene */
      story.set(scene, { visibility: "visible" }, at - 0.001);
      story.fromTo(scene, { opacity: 0 }, { opacity: 1, duration: 0.42 }, at);
      story.fromTo(img,
        { scale: 1.14, xPercent: i % 2 ? -1.6 : 1.6 },
        { scale: 1.02, xPercent: 0, duration: 1, ease: "none" }, at);
      story.fromTo(caption,
        { y: 54, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" }, at + 0.14);
      story.fromTo(chips,
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, stagger: 0.07, duration: 0.35, ease: "power3.out" }, at + 0.34);
      if (i < scenes.length - 1) {
        story.to(scene, { opacity: 0, duration: 0.42 }, at + 1);
        story.set(scene, { visibility: "hidden" }, at + 1.42);
      }
    }
  });

  /* The fixed phone gets its warm glow as the last scene settles. */
  story.fromTo(".glow",
    { opacity: 0, scale: 0.7 },
    { opacity: 1, scale: 1.12, duration: 0.7, ease: "power2.out" }, 3.25);
  story.to({}, { duration: 0.55 }); /* hold the final frame */

  /* ---------- 2. Services slide past (desktop) ---------- */
  var mm = gsap.matchMedia();

  mm.add("(min-width: 861px)", function () {
    var strip = document.getElementById("strip");
    var giant = document.getElementById("giant");

    function distance() {
      return Math.max(0, strip.scrollWidth - window.innerWidth);
    }

    var slide = gsap.timeline({
      scrollTrigger: {
        trigger: "#repairs",
        start: "top top",
        end: function () { return "+=" + (distance() * 1.05); },
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
        invalidateOnRefresh: true
      }
    });

    slide.to(strip, { x: function () { return -distance(); }, ease: "none", duration: 1 }, 0);
    /* Giant outline word drifts the other way, slower, behind the strip. */
    slide.fromTo(giant, { x: "12vw" }, { x: "-38vw", ease: "none", duration: 1 }, 0);
    /* Each service sweeps in from muted to full cream as it arrives. */
    gsap.utils.toArray(".service").forEach(function (card, i) {
      slide.fromTo(card,
        { opacity: 0.25, y: 34 },
        { opacity: 1, y: card.classList.contains("service-tall") ? 42 : 0, duration: 0.22, ease: "power2.out" },
        0.08 + i * 0.16);
    });
  });

  /* On phones the strip is a stacked price list; fade each row in. */
  mm.add("(max-width: 860px)", function () {
    gsap.utils.toArray(".service, .strip-end").forEach(function (card) {
      gsap.from(card, {
        y: 36,
        opacity: 0,
        duration: 0.7,
        ease: "power3.out",
        scrollTrigger: { trigger: card, start: "top 88%" }
      });
    });
  });

  /* ---------- 3. Quiet reveals below the film ---------- */
  gsap.utils.toArray(".reveal").forEach(function (el) {
    gsap.from(el, {
      y: 42,
      opacity: 0,
      duration: 0.85,
      ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%" }
    });
  });

  /* Keep pin measurements honest once the photographs arrive. */
  window.addEventListener("load", function () { ScrollTrigger.refresh(); });

  /* ================================================================
     3D phone, built from rounded-box primitives.
     Scroll progress drives it: cracked and tilted at the drop,
     exploded into screen / battery / board layers for diagnosis
     and the bench, then reassembled with the screen glowing.
     Returns null (photographs carry the story) if WebGL is absent.
     ================================================================ */
  function initPhone3D() {
    var canvas = document.getElementById("phone3d");
    if (!canvas || typeof THREE === "undefined") return null;

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
      if (!renderer.getContext()) return null;
    } catch (err) {
      return null; /* graceful fallback: the photo story stands alone */
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
    camera.position.set(0, 0, 10.5);

    scene.add(new THREE.AmbientLight(0xfff2e0, 0.55));
    var key = new THREE.DirectionalLight(0xffffff, 1.15);
    key.position.set(4, 6, 7);
    scene.add(key);
    var rim = new THREE.DirectionalLight(0xff8c3a, 0.65);
    rim.position.set(-6, -2, -4);
    scene.add(rim);
    var screenGlow = new THREE.PointLight(0xff7a1e, 0, 14);
    screenGlow.position.set(0, 0, 3.2);
    scene.add(screenGlow);

    /* ---- helpers ---- */
    function roundedRectShape(w, h, r) {
      var s = new THREE.Shape(), x = -w / 2, y = -h / 2;
      s.moveTo(x + r, y);
      s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
      s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + r);
      s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
      return s;
    }
    function roundedBox(w, h, d, r, material) {
      var geo = new THREE.ExtrudeGeometry(roundedRectShape(w, h, r), {
        depth: Math.max(0.01, d - 0.04), bevelEnabled: true,
        bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 10
      });
      geo.translate(0, 0, -d / 2);
      return new THREE.Mesh(geo, material);
    }
    function std(color, roughness, metalness) {
      return new THREE.MeshStandardMaterial({
        color: color, roughness: roughness, metalness: metalness
      });
    }
    function canvasTexture(w, h, draw) {
      var c = document.createElement("canvas");
      c.width = w; c.height = h;
      draw(c.getContext("2d"), w, h);
      var tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = 4;
      return tex;
    }

    /* Screen faces: cracked glass first, warm lock screen after repair. */
    var crackedTex = canvasTexture(512, 1060, function (g, w, h) {
      g.fillStyle = "#14110d"; g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(255,140,60,0.10)";
      g.beginPath(); g.arc(w * 0.72, h * 0.3, 260, 0, 7); g.fill();
      var ix = w * 0.68, iy = h * 0.34; /* impact point */
      g.strokeStyle = "rgba(255,255,255,0.85)";
      for (var i = 0; i < 26; i++) {
        var a = (i / 26) * Math.PI * 2 + (i % 5) * 0.13;
        var len = 130 + ((i * 67) % 330);
        g.lineWidth = i % 4 === 0 ? 2.4 : 1.1;
        g.beginPath(); g.moveTo(ix, iy);
        var mx = ix + Math.cos(a) * len * 0.55 + ((i * 31) % 40) - 20;
        var my = iy + Math.sin(a) * len * 0.55 + ((i * 47) % 40) - 20;
        g.lineTo(mx, my);
        g.lineTo(ix + Math.cos(a) * len, iy + Math.sin(a) * len);
        g.stroke();
      }
      [46, 92, 150, 220].forEach(function (r) {
        g.lineWidth = 1.2;
        g.strokeStyle = "rgba(255,255,255,0.5)";
        g.beginPath(); g.arc(ix, iy, r, 0.4, 5.4); g.stroke();
      });
      g.fillStyle = "rgba(255,255,255,0.9)";
      g.beginPath(); g.arc(ix, iy, 7, 0, 7); g.fill();
    });
    var glowTex = canvasTexture(512, 1060, function (g, w, h) {
      var grad = g.createRadialGradient(w * 0.5, h * 0.34, 60, w * 0.5, h * 0.5, 760);
      grad.addColorStop(0, "#ffd9a8");
      grad.addColorStop(0.45, "#ff8a2a");
      grad.addColorStop(1, "#b63d00");
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(255,246,230,0.95)";
      g.textAlign = "center";
      g.font = "600 44px Archivo, sans-serif";
      g.fillText("Tuesday, Budapest", w / 2, 215);
      g.font = "700 150px 'Space Grotesk', sans-serif";
      g.fillText("9:41", w / 2, 360);
      g.font = "500 34px Archivo, sans-serif";
      g.fillText("Fixed at JavítPont", w / 2, h - 150);
      g.fillRect(w / 2 - 90, h - 62, 180, 9);
    });

    /* ---- build the phone in layers ---- */
    var phone = new THREE.Group();
    scene.add(phone);
    var W = 2.25, H = 4.65;

    /* back glass + camera lenses */
    var backLayer = new THREE.Group();
    backLayer.add(roundedBox(W, H, 0.14, 0.34, std(0x2a2118, 0.32, 0.55)));
    var lensPlate = roundedBox(0.92, 0.92, 0.1, 0.24, std(0x3a2d1e, 0.4, 0.6));
    lensPlate.position.set(-0.52, 1.66, -0.1);
    backLayer.add(lensPlate);
    [[-0.74, 1.88], [-0.3, 1.88], [-0.52, 1.44]].forEach(function (pos) {
      var ring = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.17, 0.09, 28), std(0x171310, 0.3, 0.8));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(pos[0], pos[1], -0.17);
      var glass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.1, 28), std(0x0d1a24, 0.08, 0.9));
      glass.rotation.x = Math.PI / 2;
      glass.position.set(pos[0], pos[1], -0.18);
      backLayer.add(ring); backLayer.add(glass);
    });

    /* logic board with chips */
    var boardLayer = new THREE.Group();
    boardLayer.add(roundedBox(W - 0.34, H - 1.15, 0.09, 0.16, std(0x1e4634, 0.55, 0.25)));
    [[-0.42, 1.25, 0.62, 0.62], [0.4, 1.05, 0.44, 0.8], [-0.35, 0.25, 0.8, 0.4],
     [0.42, -0.35, 0.5, 0.5], [-0.4, -1.15, 0.66, 0.66], [0.38, -1.35, 0.4, 0.4]
    ].forEach(function (chip, i) {
      var m = roundedBox(chip[2], chip[3], 0.09, 0.04,
        std(i === 0 ? 0xc8c2b4 : 0x1b1b1b, 0.35, 0.65));
      m.position.set(chip[0], chip[1], 0.07);
      boardLayer.add(m);
    });

    /* battery */
    var batteryLayer = new THREE.Group();
    batteryLayer.add(roundedBox(W - 0.42, H - 1.7, 0.16, 0.14, std(0x24211d, 0.6, 0.3)));
    var battLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(W - 0.72, 1.5),
      new THREE.MeshBasicMaterial({
        map: canvasTexture(384, 320, function (g, w, h) {
          g.fillStyle = "#ff5c00"; g.fillRect(0, 0, w, h);
          g.fillStyle = "#ffffff"; g.textAlign = "center";
          g.font = "700 52px 'Space Grotesk', sans-serif";
          g.fillText("JAVÍTPONT", w / 2, 120);
          g.font = "500 36px Archivo, sans-serif";
          g.fillText("new cell · 100%", w / 2, 190);
          g.fillText("12-month warranty", w / 2, 245);
        })
      }));
    battLabel.position.z = 0.09;
    batteryLayer.add(battLabel);

    /* midframe with side buttons and charging port */
    var frameLayer = new THREE.Group();
    frameLayer.add(roundedBox(W, H, 0.2, 0.34, std(0x4a3b28, 0.34, 0.85)));
    [[1.15, 0.95, 0.5], [1.15, 0.32, 0.34], [-1.15, 0.8, 0.42]].forEach(function (b) {
      var btn = roundedBox(0.07, b[2], 0.14, 0.03, std(0x33291c, 0.35, 0.85));
      btn.position.set(b[0], b[1], 0);
      frameLayer.add(btn);
    });
    var port = roundedBox(0.52, 0.09, 0.16, 0.04, std(0x0e0c0a, 0.6, 0.4));
    port.position.set(0, -H / 2 - 0.01, 0);
    frameLayer.add(port);

    /* screen assembly: bezel + cracked face + glowing face */
    var screenLayer = new THREE.Group();
    screenLayer.add(roundedBox(W, H, 0.12, 0.34, std(0x100e0c, 0.28, 0.6)));
    var faceGeo = new THREE.ShapeGeometry(roundedRectShape(W - 0.17, H - 0.17, 0.27), 10);
    var crackedFace = new THREE.Mesh(faceGeo, new THREE.MeshBasicMaterial({
      map: crackedTex, transparent: true
    }));
    crackedFace.position.z = 0.075;
    var glowFace = new THREE.Mesh(faceGeo, new THREE.MeshBasicMaterial({
      map: glowTex, transparent: true, opacity: 0
    }));
    glowFace.position.z = 0.082;
    screenLayer.add(crackedFace);
    screenLayer.add(glowFace);

    /* layer order front→back, with exploded z offsets */
    var layers = [
      { group: screenLayer, home: 0.16, exploded: 1.25, label: "New screen" },
      { group: frameLayer, home: 0.02, exploded: 0.45, label: null },
      { group: batteryLayer, home: -0.1, exploded: -0.35, label: "Battery" },
      { group: boardLayer, home: -0.2, exploded: -1.1, label: "Board" },
      { group: backLayer, home: -0.3, exploded: -1.85, label: "Back glass" }
    ];
    layers.forEach(function (layer) {
      layer.group.position.z = layer.home;
      phone.add(layer.group);
      if (layer.label) {
        var sprite = new THREE.Sprite(new THREE.SpriteMaterial({
          map: canvasTexture(512, 128, function (g, w, h) {
            g.fillStyle = "rgba(15,12,8,0.72)";
            g.beginPath();
            if (g.roundRect) g.roundRect(56, 22, w - 112, 84, 42);
            else g.rect(56, 22, w - 112, 84);
            g.fill();
            g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 3; g.stroke();
            g.fillStyle = "#ffffff"; g.textAlign = "center";
            g.font = "500 46px 'IBM Plex Mono', monospace";
            g.fillText(layer.label.toUpperCase(), w / 2, 82);
          }),
          transparent: true, opacity: 0, depthTest: false
        }));
        sprite.scale.set(1.9, 0.475, 1);
        sprite.position.set(1.95, layer.group === boardLayer ? -0.6 : 0.7, 0);
        layer.group.add(sprite);
        layer.sprite = sprite;
      }
    });

    /* ---- scroll choreography ---- */
    function keys(p, stops) {
      for (var i = 1; i < stops.length; i++) {
        if (p <= stops[i][0]) {
          var a = stops[i - 1], b = stops[i];
          var t = (p - a[0]) / (b[0] - a[0]);
          t = t * t * (3 - 2 * t);
          return a[1] + (b[1] - a[1]) * t;
        }
      }
      return stops[stops.length - 1][1];
    }

    var targetProgress = 0, progress = 0;
    var mouseX = 0, mouseY = 0, parX = 0, parY = 0;
    var running = false, rafId = null, clock = new THREE.Clock();

    function resize() {
      var w = canvas.clientWidth || window.innerWidth;
      var h = canvas.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener("resize", resize);

    window.addEventListener("pointermove", function (e) {
      mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      mouseY = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });

    function frame() {
      if (!running) return;
      rafId = requestAnimationFrame(frame);
      var t = clock.getElapsedTime();
      progress += (targetProgress - progress) * 0.075;
      parX += (mouseX - parX) * 0.045;
      parY += (mouseY - parY) * 0.045;
      var p = progress;

      var narrow = camera.aspect < 0.85;
      var explode = keys(p, [[0, 0], [0.3, 0], [0.52, 1], [0.68, 1], [0.88, 0], [1, 0]]);
      layers.forEach(function (layer) {
        layer.group.position.z =
          layer.home + (layer.exploded - layer.home) * explode;
        if (layer.sprite) layer.sprite.material.opacity = explode * 0.95;
      });

      /* cracked face gives way to the glowing one on the bench */
      var healed = keys(p, [[0, 0], [0.6, 0], [0.82, 1], [1, 1]]);
      crackedFace.material.opacity = 1 - healed;
      glowFace.material.opacity = healed;
      screenGlow.intensity = healed * 1.5;

      /* travel: right for the drop, left for diagnosis (words sit
         right there), right again for the bench and the hand-back */
      var x = narrow ? 0 : keys(p, [[0, 2.05], [0.3, 2.05], [0.45, -2.05], [0.62, -2.05], [0.78, 2.0], [1, 2.0]]);
      phone.position.x = x;
      phone.position.y = (narrow ? 1.28 : 0) + Math.sin(t * 1.25) * 0.07;
      var s = narrow ? 0.66 : Math.min(1, camera.aspect / 1.45);
      phone.scale.setScalar(s);

      phone.rotation.y = keys(p, [[0, -0.38], [0.3, 0.55], [0.52, 2.45], [0.68, 3.6], [0.88, 5.9], [1, 6.03]])
        + parX * 0.22;
      phone.rotation.x = keys(p, [[0, 0.1], [0.5, -0.16], [1, 0.04]]) + parY * 0.13;
      phone.rotation.z = keys(p, [[0, -0.07], [0.5, 0.05], [1, -0.02]]);

      renderer.render(scene, camera);
    }

    /* Pause off-screen: only render while the story is in view. */
    function setRunning(on) {
      if (on && !running) {
        running = true;
        clock.start();
        frame();
      } else if (!on && running) {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
      }
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        setRunning(entries[0].isIntersecting && !document.hidden);
      }, { threshold: 0.02 }).observe(canvas);
    } else {
      setRunning(true);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) setRunning(false);
    });

    document.documentElement.classList.add("webgl-on");
    return {
      setProgress: function (p) { targetProgress = p; }
    };
  }
})();
