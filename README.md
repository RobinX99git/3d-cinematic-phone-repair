# JavítPont — Cinematic Phone Repair Website

A scroll-driven concept website for a fictional Budapest phone repair shop at Blaha Lujza tér. Scrolling plays one repair from start to finish — cracked screen, diagnosis, the workbench, then the fixed phone glowing back in its owner's hand — after which the services slide past with Ft prices and turnaround times. Brands serviced, a 12-month warranty, opening hours and call/WhatsApp actions follow.

**Live:** https://robinx99git.github.io/3d-cinematic-phone-repair/

## Tech
- `index.html` + `css/style.css` + `js/main.js`, no build step
- Three.js (pinned CDN, WebGL): a 3D phone built from rounded-box primitives — body, emissive screen, camera lenses — that rotates through the story, explodes into screen / battery / board layers on the bench, then reassembles with the screen glowing; mouse parallax, pauses off-screen, graceful fallback to the photographs if WebGL is unavailable
- GSAP + ScrollTrigger (CDN): pinned four-scene scroll story with a progress rail, horizontal services strip on desktop, stacked price list on phones
- Photography from Unsplash (hotlinked)
- Fully responsive, with a reduced-motion fallback that stacks the scenes as a photo essay

## Run locally
```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

Concept site built to show clients a cinematic-scroll style. Brand, prices, address and phone number are fictional.
