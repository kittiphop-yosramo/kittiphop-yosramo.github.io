// riley.dev — interaction layer (ลูกเล่นที่ตอบสนองเมาส์/นิ้ว) วางทับ site.js + motion.js
// ทุกอย่างปิดเองเมื่อผู้ใช้ตั้ง "ลดการเคลื่อนไหว"; ลูกเล่นที่ต้องใช้เมาส์เปิดเฉพาะเครื่องที่มีเมาส์
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE = matchMedia("(hover: hover) and (pointer: fine)").matches;
const lerp = (a, b, t) => a + (b - a) * t;
if(!REDUCED) window.RILEY_PLAY = true;   // motion.js ปล่อยให้ไฟล์นี้วาดฝุ่นดาวบนหน้าแรกแทน

const mouse = {x: innerWidth / 2, y: innerHeight / 2, on: false};
addEventListener("pointermove", e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; }, {passive: true});
document.addEventListener("pointerleave", () => mouse.on = false);

/* ---------- 1. เคอร์เซอร์: จุด + วงแหวนที่ตามช้าๆ มีป้ายบอกเมื่อชี้ผลงาน ---------- */
function cursor(){
  const dot = Object.assign(document.createElement("div"), {className: "cur-dot"});
  const ring = Object.assign(document.createElement("div"), {className: "cur-ring", innerHTML: "<span></span>"});
  document.body.append(ring, dot); document.documentElement.classList.add("has-cur");
  const label = ring.firstChild; let rx = mouse.x, ry = mouse.y;
  const tick = () => {
    rx = lerp(rx, mouse.x, .18); ry = lerp(ry, mouse.y, .18);
    dot.style.transform = `translate(${mouse.x}px,${mouse.y}px)`;
    ring.style.transform = `translate(${rx}px,${ry}px)`;
    document.documentElement.classList.toggle("cur-off", !mouse.on);
    requestAnimationFrame(tick);
  };
  tick();
  document.addEventListener("pointerover", e => {
    const work = e.target.closest(".work, .reel > *, .mc"), link = e.target.closest("a, button, [role=tab], input, video[controls], #lanyard, #viewfinder");
    ring.classList.toggle("big", !!work); ring.classList.toggle("link", !work && !!link);
    label.textContent = work ? (work.querySelector("video") || work.closest(".reel") ? "Play" : "View") : "";
  });
  addEventListener("pointerdown", () => ring.classList.add("press"));
  addEventListener("pointerup", () => ring.classList.remove("press"));
}

/* ---------- 2. ปุ่มแม่เหล็ก: ปุ่มเอนเข้าหาเมาส์ ---------- */
function magnets(){
  const SEL = ".btn, .nav nav a, .nav-mark, .lang-btn, .theme-btn, #filters button, .hc-btn, .contact-links a, .scroll-btns button";
  let cur = null;
  document.addEventListener("pointermove", e => {
    const el = e.target.closest(SEL);
    if(cur && cur !== el){ cur.style.transform = ""; cur.classList.remove("mag"); }
    cur = el; if(!el) return;
    const r = el.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    el.classList.add("mag"); el.style.transform = `translate(${dx * .28}px,${dy * .38}px)`;
  }, {passive: true});
}

/* ---------- 3. การ์ดผลงานเอียงแบบ 3D + แสงสะท้อนตามเมาส์ ---------- */
function tilt(){
  document.addEventListener("pointermove", e => {
    const w = e.target.closest(".work"); $$(".work.tilting").forEach(x => { if(x !== w){ x.classList.remove("tilting"); x.style.removeProperty("--rx"); x.style.removeProperty("--ry"); } });
    if(!w) return;
    const r = w.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    w.classList.add("tilting");
    w.style.setProperty("--rx", ((.5 - py) * 9).toFixed(2) + "deg"); w.style.setProperty("--ry", ((px - .5) * 11).toFixed(2) + "deg");
    w.style.setProperty("--gx", (px * 100).toFixed(1) + "%"); w.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
  }, {passive: true});
}

/* ---------- 4. หัวข้อสลับตัวอักษรก่อนนิ่ง (เฉพาะหัวข้ออังกฤษ ไม่แตะภาษาไทย) ---------- */
const GLYPH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#/*+=<>0123456789";
function scramble(el){
  const text = el.dataset.txt || (el.dataset.txt = el.textContent); if(/[฀-๿]/.test(text) || !text.trim()) return;
  let f = 0; const total = 22;
  const step = () => {
    el.textContent = [...text].map((c, i) => c === " " || i < (f / total) * text.length ? c : GLYPH[(Math.random() * GLYPH.length) | 0]).join("");
    if(++f <= total) requestAnimationFrame(step); else el.textContent = text;
  };
  step();
}
function scrambles(){
  const io = new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting){ io.unobserve(e.target); scramble(e.target); } }), {threshold: .6});
  $$(".block-head h2, .move-title em").forEach(h => io.observe(h));
  if(FINE) $$(".block-head h2").forEach(h => h.addEventListener("pointerenter", () => scramble(h)));
}

/* ---------- 5. ฝุ่นดาวหน้าแรก: ลอยช้าๆ หลบเมาส์ และลากเส้นหากันเมื่ออยู่ใกล้ ---------- */
function stars(){
  if(window.RILEY_COSMOS) return;   // มีกาแล็กซี WebGL แล้ว ไม่ต้องวาดดาวซ้ำ
  const cv = $("#heroDust"); if(!cv) return; const ctx = cv.getContext("2d"), hero = cv.parentElement;
  let W = 0, H = 0, P = [], on = true;
  const size = () => { const d = Math.min(devicePixelRatio, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    P = Array.from({length: Math.min(260, Math.round(W * H / 5200))}, () => { const z = Math.random(); return {x: Math.random() * W, y: Math.random() * H, z, vx: (Math.random() - .5) * .12, vy: -.04 - z * .1, ox: 0, oy: 0}; }); };
  new ResizeObserver(size).observe(cv);
  new IntersectionObserver(es => on = es[0].isIntersecting).observe(hero);
  const draw = () => {
    requestAnimationFrame(draw); if(!on || !W) return;
    ctx.clearRect(0, 0, W, H);
    const r = cv.getBoundingClientRect(), mx = mouse.x - r.left, my = mouse.y - r.top;
    for(const p of P){
      p.x += p.vx; p.y += p.vy; if(p.y < -4) { p.y = H + 4; p.x = Math.random() * W; } if(p.x < -4) p.x = W + 4; if(p.x > W + 4) p.x = -4;
      const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy, R = 130;
      if(mouse.on && d2 < R * R){ const f = (1 - Math.sqrt(d2) / R) * 26 * (.4 + p.z); const d = Math.sqrt(d2) || 1; p.ox = lerp(p.ox, dx / d * f, .2); p.oy = lerp(p.oy, dy / d * f, .2); }
      else { p.ox = lerp(p.ox, 0, .05); p.oy = lerp(p.oy, 0, .05); }
      // ภาพซ้อนเลื่อนตามเมาส์เล็กน้อย ดาวใกล้เลื่อนมากกว่า
      p.sx = p.x + p.ox + (mx - W / 2) * p.z * -.02; p.sy = p.y + p.oy + (my - H / 2) * p.z * -.02;
    }
    if(mouse.on){ ctx.lineWidth = .6;
      for(const p of P){ const dx = p.sx - mx, dy = p.sy - my; if(dx * dx + dy * dy > 200 * 200) continue;
        for(const q of P){ if(q === p) break; const ex = p.sx - q.sx, ey = p.sy - q.sy, e2 = ex * ex + ey * ey; if(e2 < 70 * 70){
          ctx.strokeStyle = `rgba(150,156,255,${(1 - Math.sqrt(e2) / 70) * .35})`; ctx.beginPath(); ctx.moveTo(p.sx, p.sy); ctx.lineTo(q.sx, q.sy); ctx.stroke(); } } } }
    for(const p of P){ ctx.globalAlpha = .15 + p.z * .6; ctx.fillStyle = p.z > .85 ? "#A9ACFF" : "#E8EAFF"; ctx.beginPath(); ctx.arc(p.sx, p.sy, .3 + p.z * 1.1, 0, 6.283); ctx.fill(); }
    ctx.globalAlpha = 1;
  };
  draw();
}

/* ---------- 6. แถบความคืบหน้า + ความเร็วการเลื่อนทำให้ภาพเอียงและแถบเครื่องมือวิ่งเร็วขึ้น ---------- */
function scrollFx(){
  const bar = Object.assign(document.createElement("div"), {className: "progress"}); document.body.append(bar);
  let last = scrollY, v = 0;
  const tick = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    v = lerp(v, scrollY - last, .12); last = scrollY;
    const k = Math.max(-1, Math.min(1, v / 40));
    document.documentElement.style.setProperty("--skew", (k * -3).toFixed(2) + "deg");
    const mq = $("#mqTrack"); if(mq) mq.style.animationDuration = (40 / (1 + Math.abs(k) * 3)).toFixed(1) + "s";
    requestAnimationFrame(tick);
  };
  tick();
}

/* ---------- 7. แตะ/คลิกแล้วมีคลื่นแสงกระจายจากจุดที่แตะ ---------- */
function ripples(){
  document.addEventListener("pointerdown", e => {
    const el = e.target.closest(".btn, .work, #filters button, .hc-btn"); if(!el) return;
    const r = el.getBoundingClientRect(), s = document.createElement("span");
    s.className = "ripple"; s.style.left = (e.clientX - r.left) + "px"; s.style.top = (e.clientY - r.top) + "px";
    el.append(s); s.addEventListener("animationend", () => s.remove());
  });
}

/* ---------- 8. ไข่อีสเตอร์: พิมพ์ "riley" แล้วฝนดาวตก ---------- */
function egg(){
  let buf = "";
  addEventListener("keydown", e => {
    if(e.target.closest("input, textarea")) return;
    buf = (buf + e.key.toLowerCase()).slice(-5); if(buf !== "riley") return;
    for(let i = 0; i < 26; i++){ const m = document.createElement("i"); m.className = "meteor";
      m.style.left = (Math.random() * 110) + "vw"; m.style.animationDelay = (Math.random() * 1.2) + "s"; m.style.animationDuration = (.7 + Math.random() * .7) + "s";
      document.body.append(m); m.addEventListener("animationend", () => m.remove()); }
  });
}

function start(){
  if(REDUCED) return;
  stars(); scrollFx(); scrambles(); ripples(); egg();
  if(FINE){ cursor(); magnets(); tilt(); }
}
if(window.RILEY) start(); else document.addEventListener("riley:ready", start, {once: true});
