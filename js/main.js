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

  /* ---------- 0. Real phone photo card ---------- */
  var rpImgs = gsap.utils.toArray(".rp-img");
  var rpTag = document.getElementById("rpTag");
  var rpLabels = ["Cracked screen", "Diagnosis", "On the bench", "Fixed — 45 min"];
  var rpCurrent = 0;
  function setRealPhone(index) {
    if (index === rpCurrent || !rpImgs.length) return;
    rpCurrent = index;
    rpImgs.forEach(function (img, i) { img.classList.toggle("is-on", i === index); });
    if (rpTag) rpTag.textContent = rpLabels[index];
  }
  /* gentle mouse parallax on the photo card (desktop) */
  var realPhone = document.getElementById("realPhone");
  if (realPhone && window.matchMedia("(min-width: 861px)").matches) {
    window.addEventListener("pointermove", function (e) {
      var nx = (e.clientX / window.innerWidth) * 2 - 1;
      var ny = (e.clientY / window.innerHeight) * 2 - 1;
      gsap.to(realPhone, { x: nx * 14, rotationY: nx * 5, rotationX: -ny * 4,
        transformPerspective: 900, duration: 0.6, ease: "power2.out", overwrite: "auto" });
    }, { passive: true });
  }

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
        setRealPhone(Math.min(3, Math.floor(p * 3.999)));
        if (hint) hint.style.opacity = p > 0.04 ? "0" : "1";
      }
    }
  });

  scenes.forEach(function (scene, i) {
    var img = scene.querySelector("img");
    var caption = scene.querySelector(".caption");
    var chips = scene.querySelectorAll(".chips li, .caption-cta .btn");

    if (i === 0) {
      /* Opening frame: caption + chips fully visible on load (no from()
         tween — its immediateRender hid scene 01 at scroll 0). Only the
         photo pushes in slowly. */
      gsap.set(scene, { autoAlpha: 1 });
      gsap.set(caption, { y: 0, autoAlpha: 1 });
      gsap.set(chips, { y: 0, autoAlpha: 1 });
      story.fromTo(img, { scale: 1.16 }, { scale: 1.02, duration: 1, ease: "none", immediateRender: false }, 0);
    } else {
      var at = i; /* one timeline unit per scene */
      var prev = scenes[i - 1];
      var prevCaption = prev.querySelector(".caption");
      /* Deterministic hand-over: outgoing caption is fully gone
         (autoAlpha 0 = opacity 0 + visibility hidden) BEFORE the
         incoming caption starts, so headlines never stack. */
      gsap.set(scene, { autoAlpha: 0 });
      gsap.set(caption, { y: 54, autoAlpha: 0 });
      gsap.set(chips, { y: 18, autoAlpha: 0 });
      story.to(prevCaption, { y: -34, autoAlpha: 0, duration: 0.22, ease: "power2.in" }, at);
      story.to(prev, { autoAlpha: 0, duration: 0.3 }, at + 0.02);
      story.set(prev, { visibility: "hidden" }, at + 0.34);
      story.set(scene, { visibility: "visible" }, at + 0.02);
      story.to(scene, { autoAlpha: 1, duration: 0.34 }, at + 0.02);
      story.fromTo(img,
        { scale: 1.14, xPercent: i % 2 ? -1.6 : 1.6 },
        { scale: 1.02, xPercent: 0, duration: 1, ease: "none", immediateRender: false }, at);
      story.to(caption,
        { y: 0, autoAlpha: 1, duration: 0.34, ease: "power3.out" }, at + 0.4);
      story.to(chips,
        { y: 0, autoAlpha: 1, stagger: 0.06, duration: 0.28, ease: "power3.out" }, at + 0.54);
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

})();
