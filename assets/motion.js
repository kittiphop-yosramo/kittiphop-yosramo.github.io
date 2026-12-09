// riley.dev — scroll motion (GSAP + ScrollTrigger, vendored in assets/gsap)
// site.js renders the content, then fires "riley:ready"; this file only adds motion on top.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const gsap = window.gsap, ST = window.ScrollTrigger;
const SVGNS = "http://www.w3.org/2000/svg";
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const MOTION = !!(gsap && ST) && !REDUCED;

/* ---------- static builds (also used when motion is off) ---------- */
const RING_R = 46, HEX = [[0, 0], ...Array.from({length: 6}, (_, k) => [Math.cos((k * 60 - 90) * Math.PI / 180), Math.sin((k * 60 - 90) * Math.PI / 180)])];
function buildRings(){
  const svg = $("#rings"); if(!svg) return [];
  // each ring is three slightly offset strokes, a hand-drawn "light trail" look
  svg.innerHTML = HEX.map(() => `<g class="ring">${[[0, 0, .9, 1.4], [1.2, -.8, .45, 1], [-.9, 1, .25, .8]].map(([dx, dy, o, w]) =>
    `<circle cx="${dx}" cy="${dy}" r="${RING_R + dx}" stroke-opacity="${o}" stroke-width="${w}"/>`).join("")}</g>`).join("");
  const gs = [...svg.querySelectorAll(".ring")];
  placeRings(gs, MOTION ? 2 * RING_R + 6 : RING_R);
  return gs;
}
function placeRings(gs, d){ gs.forEach((g, i) => g.setAttribute("transform", `translate(${HEX[i][0] * d} ${HEX[i][1] * d})`)); }

function thumbOf(p){
  const i = p?.media?.find(m => m.type === "image"); if(i) return i.src;
  const v = p?.media?.find(m => m.type === "video"); return v ? v.poster : "";
}
// [left %, top %, depth]: deeper cards move faster and sit bigger, like they pass the camera
const CARD_SPOTS = [[6, 14, 1.25], [74, 8, .8], [16, 64, .9], [80, 58, 1.35], [40, 80, .7], [58, 26, .6], [2, 40, .55], [88, 34, 1]];
function buildCards(R){
  const box = $("#moveCards"); if(!box) return [];
  const picks = (R.D.projects || []).map(p => ({p, src: thumbOf(p)})).filter(x => x.src).slice(0, CARD_SPOTS.length);
  box.innerHTML = picks.map(({p, src}, i) => { const [l, t, z] = CARD_SPOTS[i];
    return `<div class="mc" data-z="${z}" style="left:${l}%;top:${t}%;transform:scale(${(.75 + z * .25).toFixed(2)})"><img src="${src}" alt="" loading="lazy"><span>${p.title}</span></div>`; }).join("");
  return [...box.children];
}

const WAVES = 34;
function buildWaves(){
  const svg = $("#waves"); if(!svg) return null;
  svg.innerHTML = `<defs><linearGradient id="wvGrad" x1="0" x2="1"><stop offset="0" stop-color="#3A2BFF" stop-opacity="0"/><stop offset=".5" stop-color="#8C8CFF" stop-opacity=".9"/><stop offset="1" stop-color="#3A2BFF" stop-opacity="0"/></linearGradient></defs>`
    + Array.from({length: WAVES}, () => "<path/>").join("");
  const paths = [...svg.querySelectorAll("path")];
  const draw = (p = .5) => paths.forEach((el, i) => {
    const k = i / (WAVES - 1), base = 120 + k * 260, amp = 26 + 60 * Math.sin(k * Math.PI) * (0.4 + p), ph = p * 6 + k * 2.2;
    let d = "";
    for(let x = 0; x <= 1200; x += 30){ const y = base + Math.sin(x / 170 + ph) * amp * Math.sin(x / 1200 * Math.PI) + Math.sin(x / 61 + ph * 1.7 + k * 4) * 6;
      d += (x ? "L" : "M") + x + " " + y.toFixed(1); }
    el.setAttribute("d", d); el.style.opacity = (0.18 + 0.7 * Math.sin(k * Math.PI)).toFixed(2);
  });
  draw(); return draw;
}

function heroDust(){
  const cv = $("#heroDust"); if(!cv) return; const ctx = cv.getContext("2d");
  const paint = () => { const d = Math.min(devicePixelRatio, 2), W = cv.clientWidth, H = cv.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    for(let i = 0, n = Math.round(W * H / 3800); i < n; i++){ const z = Math.random(); ctx.globalAlpha = .15 + z * .6;
      ctx.fillStyle = z > .85 ? "#A9ACFF" : "#E8EAFF"; ctx.beginPath(); ctx.arc(Math.random() * W, Math.random() * H, .3 + z * 1.1, 0, 6.283); ctx.fill(); } };
  new ResizeObserver(paint).observe(cv);
}

/* ---------- word split for the intro reveal (Thai-safe: Intl.Segmenter, never per character) ---------- */
function splitWords(el){
  const text = el.textContent; const lang = document.documentElement.lang === "en" ? "en" : "th";
  let parts;
  try{ parts = [...new Intl.Segmenter(lang, {granularity: "word"}).segment(text)].map(s => s.segment); }
  catch(e){ parts = text.split(/(\s+)/); }
  el.innerHTML = `<span class="sr-only">${text.replace(/[&<>]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;"}[c]))}</span>` + parts.map(s => /^\s+$/.test(s) ? s : `<span class="w" aria-hidden="true">${s.replace(/[&<>]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;"}[c]))}</span>`).join("");
  return [...el.querySelectorAll(".w")];
}

/* ---------- motion ---------- */
let revealTween = null;
function revealIntro(){
  const el = $("#intro"); if(!el || !el.textContent.trim()) return;
  revealTween?.scrollTrigger?.kill(); revealTween?.kill();
  const words = splitWords(el);
  revealTween = gsap.to(words, {opacity: 1, ease: "none", stagger: .05,
    scrollTrigger: {trigger: el, start: "top 78%", end: "bottom 45%", scrub: .6, refreshPriority: -1}});
}

function start(){
  const R = window.RILEY; if(!R || start.done) return; start.done = true;
  const rings = buildRings(), cards = buildCards(R), drawWaves = buildWaves();
  if(!window.RILEY_PLAY) heroDust();
  if(!MOTION) return;
  document.documentElement.classList.add("motion");
  gsap.registerPlugin(ST);

  // one orchestrated page-load moment: the photo card rises into place
  gsap.from("#viewfinder", {y: 140, opacity: 0, rotateZ: -22, duration: 1.3, ease: "expo.out", delay: .15});
  gsap.from(".hero-cta, .hero-card", {y: 24, opacity: 0, duration: .8, ease: "expo.out", delay: .55, stagger: .08});

  revealIntro();
  document.addEventListener("riley:lang", () => { revealIntro(); ST.refresh(); });

  const mm = gsap.matchMedia();
  mm.add({desk: "(min-width: 700px)", mob: "(max-width: 699px)"}, ctx => {
    const {desk} = ctx.conditions;

    // hero: name dissolves, the card straightens and lifts as you scroll away
    gsap.timeline({scrollTrigger: {trigger: ".hero", start: "top top", end: "bottom top", scrub: .5}})
      .to(".hero-name", {scale: 1.18, yPercent: -30, opacity: 0, filter: "blur(14px)", ease: "none"}, 0)
      .to("#viewfinder", {y: desk ? -160 : -80, rotateZ: 0, rotateX: 0, ease: "none"}, 0)
      .to(".hero-glow", {opacity: .15, scale: 1.2, ease: "none"}, 0);

    // interlude: seven rings → flower of life → words with icon pills
    const ring = {d: 2 * RING_R + 6};
    const kw = $$("#kinetic .kw, #kinetic .pill");
    gsap.set(kw, {opacity: 0, y: 40, filter: "blur(12px)", scale: 1.08});
    gsap.set(rings, {opacity: 0, scale: .4, transformOrigin: "center"});
    gsap.timeline({scrollTrigger: {trigger: "#interlude", start: "top top", end: desk ? "+=75%" : "+=70%", pin: true, scrub: .6, anticipatePin: 1}})
      .to(rings, {opacity: 1, scale: 1, stagger: .06, duration: .6, ease: "power2.out"})
      .to(ring, {d: RING_R, duration: 1, ease: "power2.inOut", onUpdate: () => placeRings(rings, ring.d)}, ">-.1")
      .to("#rings", {rotate: 120, duration: 1.2, ease: "none", transformOrigin: "50% 50%"}, "<")
      .to("#rings", {scale: 2.4, opacity: 0, filter: "blur(10px)", duration: .8, ease: "power2.in"})
      .to(kw, {opacity: 1, y: 0, filter: "blur(0px)", scale: 1, stagger: .07, duration: .6, ease: "power3.out"}, "<.3")
      .to({}, {duration: .5});

    // make it move: cards fly past the title at different depths
    gsap.set(".move-title", {scale: .82, opacity: .25});
    const tl = gsap.timeline({scrollTrigger: desk
      ? {trigger: "#move", start: "top top", end: "+=45%", pin: true, scrub: .6}
      : {trigger: "#move", start: "top bottom", end: "bottom top", scrub: .6}});
    tl.to(".move-title", {scale: 1, opacity: 1, ease: "power2.out", duration: .5}, 0);
    cards.forEach(c => { const z = +c.dataset.z;
      tl.fromTo(c, {y: innerHeight * .7 * z, opacity: 0}, {y: -innerHeight * .9 * z, opacity: 1, ease: "none", duration: 1}, 0)
        .to(c, {opacity: 0, duration: .15}, .85); });

    // work cards tilt in from depth
    gsap.set(".work", {opacity: 0, y: 70, rotateX: 14, z: -60, transformOrigin: "50% 100%"});
    ST.batch(".work", {start: "top 92%", once: true,
      onEnter: b => gsap.to(b, {opacity: 1, y: 0, rotateX: 0, z: 0, stagger: .08, duration: .9, ease: "expo.out", clearProps: "transform"})});

    // wordmark: blur-in with breathing waves
    if(drawWaves){ const st = {p: 0};
      gsap.to(st, {p: 1, ease: "none", onUpdate: () => drawWaves(st.p), scrollTrigger: {trigger: ".wordmark", start: "top bottom", end: "bottom top", scrub: true}}); }
    gsap.fromTo("#wmBig", {opacity: 0, letterSpacing: "0.2em", filter: "blur(22px) drop-shadow(0 0 30px rgba(110,110,255,.5))"},
      {opacity: 1, letterSpacing: "-0.06em", filter: "blur(0px) drop-shadow(0 0 30px rgba(110,110,255,.5))", ease: "none",
       scrollTrigger: {trigger: ".wordmark", start: "top 85%", end: "center 55%", scrub: .5}});

    // giant footer word rises out of the glow
    gsap.from(".foot-word", {yPercent: 45, opacity: 0, ease: "none", scrollTrigger: {trigger: ".foot-word", start: "top bottom", end: "bottom 95%", scrub: .5}});
  });

  // (ปุ่มหัวข้อตอนนี้แค่เลื่อนไปที่หัวข้อ ไม่เปลี่ยนเลย์เอาต์ จึงไม่ต้อง refresh pin ซึ่งจะไปหยุดการเลื่อน)
  // a ?work= share link scrolled to #work before the pins existed: put it back on the grid
  const refresh = () => { ST.refresh(); if(new URL(location.href).searchParams.has("work")) document.getElementById("work")?.scrollIntoView({block: "start", behavior: "instant"}); };
  document.fonts?.ready.then(refresh);
  if(document.readyState === "complete") requestAnimationFrame(refresh); else addEventListener("load", refresh, {once: true});
}

if(window.RILEY) start(); else document.addEventListener("riley:ready", start, {once: true});
