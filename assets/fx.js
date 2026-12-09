// riley.dev — เสียงอวกาศ (สังเคราะห์สด ไม่มีไฟล์เสียง), วงเครื่องมือโคจรรอบรูป, ไข่อีสเตอร์ซูเปอร์โนวา + หลุมดำ
const $ = s => document.querySelector(s);
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE = matchMedia("(hover: hover) and (pointer: fine)").matches;
const isEN = () => document.documentElement.lang === "en";

/* =========================================================
   1. เสียง: ปิดไว้ก่อนเสมอ กดปุ่มลำโพงที่แถบเมนูเพื่อเปิด
   ========================================================= */
let ac = null, master = null, sfxBus = null, ambBus = null, noiseBuf = null, soundOn = false;
function audio(){
  if(ac) return ac;
  ac = new (window.AudioContext || window.webkitAudioContext)();
  master = ac.createGain(); master.gain.value = 0;
  const comp = ac.createDynamicsCompressor(); master.connect(comp).connect(ac.destination);
  sfxBus = ac.createGain(); sfxBus.gain.value = .5; sfxBus.connect(master);
  ambBus = ac.createGain(); ambBus.gain.value = 0; ambBus.connect(master);
  // เสียงซ่าสำหรับลม/วาร์ป (pink-ish noise 2 วินาที วนซ้ำ)
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noiseBuf.getChannelData(0); let b = 0;
  for(let i = 0; i < d.length; i++){ b = .97 * b + .03 * (Math.random() * 2 - 1); d[i] = b * 4; }
  ambient();
  return ac;
}
function noise(){ const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true; return n; }
// เสียงบรรยากาศ: ฮัมต่ำสองเส้นที่เพี้ยนกันนิดๆ + ลมอวกาศที่ฟิลเตอร์ค่อยๆ เลื่อน
function ambient(){
  const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 380; lp.connect(ambBus);
  [[55, "sine", .5], [55.35, "sine", .45], [82.4, "triangle", .12], [110.2, "sine", .06]].forEach(([f, type, g]) => {
    const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = f; v.gain.value = g; o.connect(v).connect(lp); o.start(); });
  const n = noise(), bp = ac.createBiquadFilter(), ng = ac.createGain();
  bp.type = "bandpass"; bp.frequency.value = 500; bp.Q.value = .8; ng.gain.value = .22;
  const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .05; lg.gain.value = 320; lfo.connect(lg).connect(bp.frequency); lfo.start();
  n.connect(bp).connect(ng).connect(ambBus); n.start();
}
function env(g, t, a, peak, rel){ g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + rel); }
function tone(type, f0, f1, dur, peak = .2, at = 0){
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, Math.min(.02, dur / 4), peak, dur); o.connect(g).connect(sfxBus); o.start(t); o.stop(t + dur + .05);
}
function sweep(f0, f1, dur, peak = .3, q = 1.2, at = 0){
  const t = ac.currentTime + at, n = noise(), bp = ac.createBiquadFilter(), g = ac.createGain();
  bp.type = "bandpass"; bp.Q.value = q; bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, dur * .35, peak, dur * .65); n.connect(bp).connect(g).connect(sfxBus); n.start(t); n.stop(t + dur + .05);
}
const SFX = {
  tick:   () => tone("sine", 1400, 900, .05, .06),
  poke:   () => { tone("sine", 520, 980, .12, .14); tone("triangle", 1300, 1800, .08, .05, .04); },
  zoom:   () => { tone("sine", 260, 640, .45, .12); sweep(400, 1600, .45, .12); },
  out:    () => { tone("sine", 600, 260, .35, .09); sweep(1400, 400, .35, .08); },
  whoosh: () => sweep(300, 2600, .6, .35, .9),
  warp:   () => { sweep(200, 4200, .55, .4, .7); tone("sawtooth", 70, 420, .5, .05); },
  boom:   () => { tone("sine", 90, 28, 2.6, .55); sweep(1800, 60, 2.8, .7, .5); tone("triangle", 220, 55, 1.2, .12, .05); },
  suck:   () => { tone("sine", 700, 35, 1.7, .25); sweep(3200, 80, 1.8, .5, .6); },
  pop:    () => { tone("sine", 90, 600, .35, .2); sweep(200, 3000, .4, .3); }
};
window.rileySfx = name => { if(!soundOn || !ac || !SFX[name]) return; try{ SFX[name](); }catch(e){} };
function setSound(on, save = true){
  soundOn = on; if(save) try{ localStorage.setItem("riley-sound", on ? "1" : "0"); }catch(e){}
  const btn = $("#sndBtn"); if(btn){ btn.setAttribute("aria-pressed", on); btn.classList.toggle("on", on);
    btn.setAttribute("aria-label", on ? (isEN() ? "Sound off" : "ปิดเสียง") : (isEN() ? "Sound on" : "เปิดเสียง")); }
  if(on){ audio(); ac.resume(); }
  if(!ac) return;
  const t = ac.currentTime;
  master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(on ? .9 : 0, t + (on ? .6 : .3));
  ambBus.gain.cancelScheduledValues(t); ambBus.gain.setValueAtTime(ambBus.gain.value, t); ambBus.gain.linearRampToValueAtTime(on ? .16 : 0, t + (on ? 2.2 : .3));
  if(on) setTimeout(() => SFX.tick(), 50);
}
function soundButton(){
  const btn = document.createElement("button");
  btn.className = "snd-btn"; btn.id = "sndBtn"; btn.type = "button"; btn.setAttribute("aria-pressed", "false");
  btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="spk" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="w1" d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path class="w2" d="M18 6.8a7.5 7.5 0 0 1 0 10.4"/><path class="x" d="m16 9.5 5 5m0-5-5 5"/></svg>`;
  const lang = $("#langBtn"); (lang ? lang.after(btn) : $(".nav")?.append(btn));
  btn.addEventListener("click", () => setSound(!soundOn));
  setSound(false, false);
  document.addEventListener("riley:lang", () => setSound(soundOn, false));
  // เคยเปิดเสียงไว้: รอให้ผู้ใช้แตะหน้าเว็บครั้งแรกก่อน (เบราว์เซอร์ไม่ให้เล่นเสียงเอง)
  let want = false; try{ want = localStorage.getItem("riley-sound") === "1"; }catch(e){}
  if(want) addEventListener("pointerdown", e => { if(!e.target.closest("#sndBtn")) setSound(true); }, {once: true});
  // เสียงคลิกเบาๆ ที่ปุ่มและเมนู
  document.addEventListener("click", e => { if(e.target.closest(".btn, .nav nav a, .lang-btn, #filters button, .or-dot, .hc-btn")) window.rileySfx("tick"); });
}

/* =========================================================
   2. เครื่องมือที่ใช้ โคจรรอบรูปโปรไฟล์ (วงรีเอียง ด้านหลังมุดหลังรูป)
   ========================================================= */
const TOOL_COLORS = ["#FF8A3D", "#7DA9FF", "#B58CFF", "#5BE0C2", "#FF6FA8", "#FFD05A", "#8CE06B", "#6FD3FF"];
function toolOrbit(){
  const vf = $("#viewfinder"), hero = $(".hero"); if(!vf || !hero) return;
  const names = (window.RILEY?.C?.toolbox || ["Blender", "CapCut", "HyperFrames", "Three.js"]).slice(0, innerWidth < 760 ? 6 : 8);
  const box = document.createElement("div"); box.className = "tool-orbit"; box.setAttribute("aria-hidden", "true");
  const chips = names.map((n, i) => { const c = document.createElement("span"); c.className = "tool-chip";
    c.innerHTML = `<i style="background:${TOOL_COLORS[i % TOOL_COLORS.length]}"></i>${n.replace(/[&<>]/g, "")}`; box.append(c); return c; });
  hero.append(box);
  let a = -Math.PI / 2, speed = .22, want = .22, visible = true, raf = 0, last = performance.now();
  vf.addEventListener("pointerenter", () => want = .06); vf.addEventListener("pointerleave", () => want = .22);
  const place = () => {
    const r = vf.getBoundingClientRect(), h = hero.getBoundingClientRect();
    const cx = r.left - h.left + r.width / 2, cy = r.top - h.top + r.height / 2;
    const rx = Math.min(r.width * .9, innerWidth / 2 - 70), ry = r.height * .2;
    // เลื่อนลงแล้ววงค่อยๆ จางหาย ไม่ไปทับดาวในตอนถัดไป
    const fade = Math.max(0, Math.min(1, 1 - (scrollY - innerHeight * .12) / (innerHeight * .25)));
    box.style.opacity = fade.toFixed(3); if(fade <= 0) return;
    chips.forEach((c, i) => {
      const th = a + i * Math.PI * 2 / chips.length, depth = Math.sin(th);            // -1 หลังรูป ... 1 หน้ารูป
      const x = cx + Math.cos(th) * rx, y = cy + depth * ry - Math.cos(th) * ry * .35;
      const s = .78 + .22 * (depth + 1) / 2;
      c.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${s.toFixed(3)})`;
      c.style.opacity = (.35 + .65 * (depth + 1) / 2).toFixed(3);
      c.style.zIndex = depth > 0 ? 3 : 0;
    });
  };
  const loop = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    speed += (want - speed) * .06; a += speed * dt; place();
    raf = visible ? requestAnimationFrame(loop) : 0;
  };
  if(REDUCED){ place(); addEventListener("resize", place); return; }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if(visible && !raf){ last = performance.now(); raf = requestAnimationFrame(loop); } }).observe(hero);
  raf = requestAnimationFrame(loop);
}

/* =========================================================
   3. ไข่อีสเตอร์
   ========================================================= */
// 3.1 ซูเปอร์โนวา: cosmos.js ส่งสัญญาณมาเมื่อจิ้มดวงอาทิตย์ครบ 5 ครั้ง
document.addEventListener("cosmos:nova", e => {
  if(REDUCED) return;
  const {x, y} = e.detail; window.rileySfx("boom");
  const fx = document.createElement("div"); fx.className = "nova"; fx.style.setProperty("--x", x + "px"); fx.style.setProperty("--y", y + "px");
  fx.innerHTML = `<i class="nv-flash"></i><i class="nv-ring"></i><i class="nv-ring r2"></i><i class="nv-ring r3"></i><b>${isEN() ? "Supernova" : "ซูเปอร์โนวา!"}</b>`;
  document.body.append(fx); setTimeout(() => fx.remove(), 3400);
});

// 3.2 หลุมดำ: พิมพ์ blackhole (ใช้ตำแหน่งปุ่ม จึงพิมพ์ได้แม้คีย์บอร์ดเป็นภาษาไทย)
let bhBusy = false;
function blackHole(){
  if(bhBusy || REDUCED) return; bhBusy = true;
  window.cosmosUnfocus?.(); window.rileySfx("suck"); window.cosmosKick?.(9);
  const hole = document.createElement("div"); hole.className = "bh"; hole.innerHTML = "<i></i>"; document.body.append(hole);
  document.documentElement.classList.add("bh-on");
  const main = $("main"), pinned = window.ScrollTrigger?.getAll?.().some(t => t.pin && t.isActive);
  let anim;
  if(!pinned){   // ดูดเนื้อหาหมุนเข้าหลุม (ถ้ามีส่วนที่ตรึงจออยู่ ใช้วงกลมหดแทน ไม่ให้ส่วนนั้นกระโดด)
    main.style.transformOrigin = `50% ${scrollY + innerHeight / 2 - main.offsetTop}px`;
    anim = main.animate([{transform: "none", opacity: 1}, {transform: "scale(.6) rotate(120deg)", opacity: .9, offset: .45}, {transform: "scale(0) rotate(540deg)", opacity: 0}],
                        {duration: 1500, easing: "cubic-bezier(.55,0,.9,.4)", fill: "forwards"});
  } else {
    const cy = scrollY + innerHeight / 2 - main.offsetTop, R = Math.hypot(innerWidth, innerHeight) / 2 + 40;
    anim = main.animate([{clipPath: `circle(${R}px at 50% ${cy}px)`}, {clipPath: `circle(0px at 50% ${cy}px)`}], {duration: 1300, easing: "cubic-bezier(.55,0,.9,.4)", fill: "forwards"});
  }
  setTimeout(() => {
    window.rileySfx("pop"); window.cosmosKick?.(-6);
    anim.reverse(); hole.classList.add("closing");
    anim.onfinish = () => { anim.cancel(); main.style.transformOrigin = ""; hole.remove(); document.documentElement.classList.remove("bh-on"); bhBusy = false; };
  }, 2300);
}
function eggs(){
  const WORD = "blackhole"; let buf = "";
  addEventListener("keydown", e => {
    if(e.target.closest?.("input, textarea")) return;
    const k = /^Key([A-Z])$/.exec(e.code); if(!k) return;
    buf = (buf + k[1].toLowerCase()).slice(-WORD.length);
    if(buf === WORD){ buf = ""; blackHole(); }
  });
  window.rileyBlackHole = blackHole;
}

/* ---------- เริ่ม ---------- */
function start(){ soundButton(); toolOrbit(); eggs(); }
if(window.RILEY) start(); else document.addEventListener("riley:ready", start, {once: true});
