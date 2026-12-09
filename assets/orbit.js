// riley.dev — แผนที่ระบบสุริยะข้างจอ (จรวดวิ่งตามการเลื่อน กดดาวเพื่อกระโดดไปตอนนั้น)
// + เอฟเฟกต์วาร์ปข้ามอวกาศตอนเปิดผลงาน ใช้คู่กับ cosmos.js
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const isEN = () => document.documentElement.lang === "en";

/* ---------- 1. วาร์ปตอนเปิดผลงาน: เส้นดาวพุ่งออกจากการ์ด แล้วค่อยเปิดแผ่นผลงาน ---------- */
const cv = Object.assign(document.createElement("canvas"), {className: "hyper"});
cv.setAttribute("aria-hidden", "true"); document.body.append(cv);
const ctx = cv.getContext("2d");
window.rileyHyper = (el, done) => {
  if(REDUCED){ done(); return; }
  const dpr = Math.min(devicePixelRatio, 2), W = innerWidth, H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy));
  const S = Array.from({length: 220}, () => ({a: Math.random() * 6.283, d: 20 + Math.random() * far * .6, v: .6 + Math.random() * 1.4,
    w: .6 + Math.random() * 1.6, c: Math.random() < .25 ? "190,170,255" : "235,240,255"}));
  window.cosmosWarp?.(); window.rileySfx?.("warp"); el.classList.add("jumping");
  const T = 460, OUT = 260, t0 = performance.now(); let opened = false;
  cv.classList.add("on");
  const tick = now => {
    const t = now - t0, k = Math.min(1, t / T), e = k * k * k;          // เร่งขึ้นเรื่อยๆ
    ctx.clearRect(0, 0, W, H);
    const fade = t > T ? Math.max(0, 1 - (t - T) / OUT) : 1;
    // แสงวาบตรงกลางการ์ด
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, far * (.15 + e * .5));
    g.addColorStop(0, `rgba(230,228,255,${.55 * e * fade})`); g.addColorStop(.3, `rgba(140,120,255,${.18 * e * fade})`); g.addColorStop(1, "rgba(60,40,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.lineCap = "round";
    for(const s of S){
      const d = s.d + e * far * 1.3 * s.v, len = 4 + e * 260 * s.v;
      const x1 = cx + Math.cos(s.a) * d, y1 = cy + Math.sin(s.a) * d, x0 = cx + Math.cos(s.a) * Math.max(0, d - len), y0 = cy + Math.sin(s.a) * Math.max(0, d - len);
      ctx.strokeStyle = `rgba(${s.c},${(.25 + .75 * k) * fade})`; ctx.lineWidth = s.w * (1 + e);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
    if(!opened && t >= T){ opened = true; el.classList.remove("jumping"); done(); }
    if(t < T + OUT) requestAnimationFrame(tick); else { ctx.clearRect(0, 0, W, H); cv.classList.remove("on"); }
  };
  requestAnimationFrame(tick);
};

/* ---------- 2. แผนที่ดาวข้างจอ ---------- */
function rail(){
  const M = window.cosmosMap; if(!M) return;
  const nav = document.createElement("nav");
  nav.className = "orbit-rail"; nav.setAttribute("aria-label", "แผนที่ดาว");
  const N = M.info.length;
  nav.innerHTML = `<div class="or-track"><i class="or-fill"></i></div>` +
    M.info.map((p, k) => `<button class="or-dot${p.tex ? "" : " home"}${p.ring ? " ring" : ""}" data-k="${k}" style="--y:${(k / (N - 1) * 100).toFixed(3)}%"><i${p.tex ? ` style="background-image:url(assets/cosmos/${p.tex})"` : ""}></i><span class="or-tip"></span></button>`).join("") +
    `<div class="or-rocket" aria-hidden="true"><svg viewBox="0 0 24 40"><path class="fl" d="M8 31q4 9 8 0q-4 4-8 0Z"/><path class="bd" d="M12 2c4 4 6 10 6 17v9H6v-9c0-7 2-13 6-17Z"/><circle cx="12" cy="15" r="2.6" class="wd"/><path class="fn" d="M6 21l-4 7v3l4-3ZM18 21l4 7v3l-4-3Z"/></svg></div>`;
  document.body.append(nav); document.documentElement.classList.add("has-rail");
  const dots = [...nav.querySelectorAll(".or-dot")], rocket = nav.querySelector(".or-rocket"), fill = nav.querySelector(".or-fill");
  const label = () => dots.forEach((b, k) => { const p = M.info[k], en = isEN();
    const t = `${en ? p.en : p.th} · ${en ? p.sen : p.sth}`; b.querySelector(".or-tip").textContent = t; b.setAttribute("aria-label", t); });
  label(); document.addEventListener("riley:lang", label); document.addEventListener("riley:ready", label);
  nav.addEventListener("click", e => { const b = e.target.closest(".or-dot"); if(b) M.go(+b.dataset.k); });
  let shown = -1, last = 0, dir = 1, cur = 0;
  const tick = () => {
    const s = M.sect(); cur += (s - cur) * (REDUCED ? 1 : .18);
    if(Math.abs(s - last) > .0005) dir = s > last ? 1 : -1; last = s;
    const p = cur / (N - 1);
    nav.style.setProperty("--p", p.toFixed(4)); nav.classList.toggle("up", dir < 0);
    const k = Math.round(s);
    if(k !== shown){ shown = k; dots.forEach((b, i) => { b.classList.toggle("on", i === k); b.classList.toggle("past", i < k); b.toggleAttribute("aria-current", i === k); }); }
    requestAnimationFrame(tick);
  };
  tick();
}
if(window.cosmosMap) rail(); else document.addEventListener("cosmos:ready", rail, {once: true});
