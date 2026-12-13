// riley.dev — หน้าพอร์ต (static ล้วน ไม่เรียก API ของหลังบ้าน)
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE = matchMedia("(hover: hover) and (pointer: fine)").matches;
const LOCAL = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const CAT = {film:"Clips & film", motion:"Motion", "3d":"3D", web:"Web & tools", data:"Data"};
const ORDER = [["galaxy-reel","wide"],["space-station",""],
               ["rocket-staging",""],["dyson-ring","wide"],
               ["neon-city",""],["milkman",""],
               ["rileyv","wide"],["ion-03",""],
               ["sol-01",""],["robot-arm",""],
               ["3d-reenactment","wide"],
               ["mozone-web",""],["order-2am",""],["g7stars",""],
               ["mozone-clips","wide"],["riley-studio",""],["dashboard",""]];
let C = {}, D = {projects:[], stats:{}}, BY = new Map();
// เปิดเว็บครั้งแรกเป็นภาษาอังกฤษเสมอ ผู้ชมกดปุ่ม TH เพื่อเปลี่ยนได้ (จำค่าที่เลือกไว้)
let LANG = "en"; try{ LANG = localStorage.getItem("riley-lang") === "th" ? "th" : "en"; }catch(e){}
// ชื่อผลงานและชื่อคลิปที่เป็นภาษาไทย: ใช้ชื่ออังกฤษตอนเลือก EN
const EN_T = {"order-2am":"Order at 2 AM","milkman":"The Milkman"};
const EN_V = {"EP06 โมนาลิซา ภาพที่หายไป":"EP06 The Mona Lisa vanishes","EP05 อัลคาทราซ หัวบนหมอน":"EP05 Alcatraz: heads on the pillows",
  "EP03 เรือแมรีเซเลสต์":"EP03 The Mary Celeste","EP03 ทะเลสาบไนออส":"EP03 Lake Nyos","EP02 สะพานทาโคมา":"EP02 Tacoma Narrows Bridge",
  "EP01 น้ำท่วมกากน้ำตาล":"EP01 The Great Molasses Flood","ออเดอร์ตีสอง":"Order at 2 AM","เล่าเรื่อง จอผีสิง":"Story: The haunted screen",
  "เล่าเรื่อง ข้อความสุดท้ายของแม่":"Story: Mom's last message","แนะนำร้าน":"Shop intro","MOZONE MCLUB นำเสนอร้าน":"MOZONE MCLUB shop showcase",
  "g7stars architecture 2026 11 24 14 02 49":"G7STARS architecture","จากหินถึงอวกาศ realistic":"From Stone to Space, realistic",
  "จากหินถึงอวกาศ 4K":"From Stone to Space, 4K","สถานีอวกาศ โลก":"Space station over Earth","สถานีอวกาศ โลก v4 หน้าจอBlender":"Space station, Blender viewport",
  "วงแหวนดวงอาทิตย์ v4 cycles 16x9":"Dyson ring, Cycles render","วงแหวนดวงอาทิตย์ v4 before after 16x9":"Dyson ring, before and after",
  "จรวดทิ้งเชื้อเพลิง":"Rocket staging","เมืองไซเบอร์พังค์ 1080":"Neon city","test 1":"The Milkman","riley.dev galaxy v4 4K":"riley.dev galaxy, 4K"};
const TH_V = {"g7stars architecture 2026 11 24 14 02 49":"G7STARS architecture","test 1":"คนส่งนม"};
const PT = p => (LANG === "en" && EN_T[p?.slug]) || p?.title || "";
const VT = m => (LANG === "en" ? EN_V[m?.title] : TH_V[m?.title]) || m?.title || "";
// เปลี่ยนภาษาแล้วแก้ชื่อที่แสดงอยู่ในหน้าโดยไม่ต้องวาดการ์ดใหม่
function relabel(){
  $$("[data-pt]").forEach(el => el.textContent = PT(BY.get(el.dataset.pt)));
  $$("[data-vt]").forEach(el => el.textContent = VT(CLIPS[+el.dataset.vt]));
  $$("[data-vt-m]").forEach(el => { const [s, i] = el.dataset.vtM.split(":"); el.textContent = VT(BY.get(s)?.media[+i]); });
  $$("[data-sum]").forEach(el => el.textContent = L(BY.get(el.dataset.sum), "summary") || "");
  $$("[data-how]").forEach(el => { const [s, i] = el.dataset.how.split(":"); el.textContent = L(BY.get(s)?.stack?.[+i], "how") || ""; });
  $$("[data-tx]").forEach(el => el.textContent = tx(el.dataset.tx));
  $$(".proj-link span").forEach(el => el.textContent = tx("visit") + " ↗");
}
// ข้อความภาษาที่เลือก: ถ้ามีช่อง _en และเลือก EN ใช้ช่องนั้น ไม่มีก็ใช้ภาษาไทย
const L = (o, k) => (LANG === "en" && o?.[k + "_en"]) || o?.[k];
const TX = {
  th: {all: (n, k) => `ทั้งหมด ${n} ชิ้น ในนี้คือ ${k} ชิ้นล่าสุด`, soon: "รูปและวิดีโอของงานนี้กำลังจะตามมา", copy: "คัดลอกลิงก์ผลงานนี้", visit: "เข้าเว็บเลย", files: "ไฟล์ Excel เปิดดูหรือดาวน์โหลดได้เลย", filesHow: "กดชื่อบริษัทเพื่อดูไฟล์ในเบราว์เซอร์ หรือกดดาวน์โหลดเพื่อเก็บไฟล์เต็มไปเปิดใน Excel", open: "เปิดดูไฟล์", dl: "ดาวน์โหลด", stack: "เครื่องมือที่ใช้", copied: "คัดลอกแล้ว", img: "ภาพที่"},
  en: {all: (n, k) => `${n} pieces in total; these are the latest ${k}.`, soon: "Photos and video of this project are on the way.", copy: "Copy link to this project", visit: "Visit website", files: "Excel files: open or download", filesHow: "Click a company to view its file in the browser, or download the full workbook to open in Excel.", open: "Open file", dl: "Download", stack: "Tools I used", copied: "Link copied", img: "image"}
};
const tx = k => TX[LANG][k];

/* ---------------- loader ---------------- */
function runLoader(){
  // นับถอยหลังปล่อยจรวด 3·2·1 แล้วพุ่งเข้ากาแล็กซี
  const el = $("#loader");
  let seen = false; try{ seen = sessionStorage.getItem("riley-seen") === "1"; }catch(e){}
  if(REDUCED || seen){ el.classList.add("done"); return Promise.resolve(); }
  try{ sessionStorage.setItem("riley-seen", "1"); }catch(e){}
  const num = $("#loaderNum"), bar = $("#loaderBar"), word = $("#loaderWord");
  const STEP = 420, dur = STEP * 3, t0 = performance.now(); let shown = 3;
  const swap = txt => { word.classList.add("swap"); setTimeout(() => { word.textContent = txt; word.classList.remove("swap"); }, 120); };
  return new Promise(res => {
    const step = t => {
      const ms = t - t0, k = Math.min(1, ms / dur), left = Math.max(0, 3 * (1 - k));
      num.textContent = "T−00:0" + left.toFixed(2).padStart(4, "0"); bar.style.transform = `scaleX(${k})`;
      const want = Math.max(1, 3 - Math.floor(ms / STEP));
      if(k < 1 && want !== shown){ shown = want; swap(String(want)); }
      if(k < 1) return requestAnimationFrame(step);
      swap(LANG === "en" ? "Liftoff" : "ออกตัว!"); el.classList.add("launch");
      setTimeout(() => { window.cosmosWarp?.(); el.classList.add("done"); res(); }, 520);
    };
    requestAnimationFrame(step);
  });
}

/* ---------------- hero ---------------- */
function splitName(){
  const el = $("[data-name]"); const txt = C.name || "Riley"; let i = 0;
  // ชื่อหลายคำ: คำละบรรทัด
  el.innerHTML = txt.split(" ").map(w => `<span class="hn-w">${[...w].map(ch => `<span class="ch" style="transition-delay:${i++ * 45}ms">${esc(ch)}</span>`).join("")}</span>`).join(" ");
  el.setAttribute("aria-label", txt);
}
function rotateRoles(){
  const roles = C.roles?.length ? C.roles : ["short films"]; const el = $("#role");
  el.textContent = roles[0];
  if(REDUCED || roles.length < 2) return;
  let i = 0, timer = null;
  const tick = () => { el.classList.add("out"); setTimeout(() => { i = (i + 1) % roles.length; el.textContent = roles[i]; el.classList.remove("out"); }, 230); };
  const start = () => { if(!timer) timer = setInterval(tick, 2600); }, stop = () => { clearInterval(timer); timer = null; };
  new IntersectionObserver(es => es[0].isIntersecting && !document.hidden ? start() : stop()).observe($(".hero"));
  document.addEventListener("visibilitychange", () => document.hidden ? stop() : start());
}
function timecode(){
  const el = $("#timecode"), vf = $("#viewfinder"); let raf = 0, on = false; const t0 = performance.now();
  const draw = () => { const f = Math.floor((performance.now() - t0) / 40), s = Math.floor(f / 25);
    el.textContent = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60, f % 25].map(n => String(n).padStart(2, "0")).join(":");
    if(on) raf = requestAnimationFrame(draw); };
  if(REDUCED){ draw(); return; }
  new IntersectionObserver(es => { on = es[0].isIntersecting; cancelAnimationFrame(raf); if(on) raf = requestAnimationFrame(draw); }).observe(vf);
  // แตะบนจอสัมผัสเพื่อดูภาพสี
  vf.addEventListener("click", () => { if(!FINE) vf.classList.toggle("color"); });
}

/* ---------------- work ---------------- */
function cover(p){
  const vids = p.media.filter(m => m.type === "video"), imgs = p.media.filter(m => m.type === "image");
  if(p.cat === "film" && vids.length >= 2)
    return `<div class="strip">${vids.slice(0, 3).map(v => `<img loading="lazy" src="${esc(v.poster)}" alt="">`).join("")}</div>`;
  if(imgs.length) return `<img loading="lazy" src="${esc(imgs[0].src)}" alt="">` + (vids[0] ? `<video muted loop playsinline preload="none" data-src="${esc(vids[0].preview)}"></video>` : "");
  if(vids.length) return `<img loading="lazy" src="${esc(vids[0].poster)}" alt=""><video muted loop playsinline preload="none" data-src="${esc(vids[0].preview)}"></video>`;
  return `<div class="text-cover"><b data-pt="${esc(p.slug)}">${esc(PT(p))}</b><span>${esc(p.subtitle || "")}</span></div>`;
}
// ตอนผลงาน: แยกเป็นหัวข้อตามประเภท ทุกผลงานโชว์รูปและคลิปทั้งหมดในหน้าเลย ไม่ต้องกดเข้าไปดู
const SECTIONS = [["data", "Data", "Real company numbers, cleaned up and turned into dashboards."],
  ["3d", "3D", "Models, scenes and renders made in Blender, Fusion 360 and CAD."],
  ["film", "Clips & film", "Vertical series, short films, shop clips and showreels, from script to final cut."],
  ["motion", "Motion", "Showreels, one-shot films and scroll-driven story pages."],
  ["web", "Web & tools", "Websites and the back-office tools I build to work faster."]];
const host = u => new URL(u).host.replace(/^www\./, "");
// เครื่องมือที่ใช้ แยกตามชิ้นงานย่อย
const stackHtml = p => (p.stack || []).length ? `<div class="proj-stack"><b data-tx="stack">${tx("stack")}</b><ul>${p.stack.map((s, i) => `<li><span>${esc(s.name)}</span><strong>${esc(s.tool)}</strong><em data-how="${esc(p.slug)}:${i}">${esc(L(s, "how"))}</em></li>`).join("")}</ul></div>` : "";
// ไฟล์ Excel: ปุ่มใหญ่ เปิดดูในเว็บ (sheet.html) หรือดาวน์โหลด
const XL = `<svg class="xl" viewBox="0 0 48 48" aria-hidden="true"><rect x="12" y="4" width="32" height="40" rx="4" fill="#fff"/><path d="M28 12h12M28 20h12M28 28h12M28 36h12" stroke="#21A366" stroke-width="3"/><rect x="3" y="12" width="24" height="24" rx="3" fill="#0B5C30"/><path d="m10 18 10 12M20 18 10 30" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/></svg>`;
const filesHtml = p => (p.files || []).length ? `<section class="proj-files"><h5 data-tx="files">${tx("files")}</h5><p data-tx="filesHow">${tx("filesHow")}</p><ul>${p.files.map(f => `<li>
  <a class="xl-open" href="sheet.html?f=${encodeURIComponent(f.name.toLowerCase())}" target="_blank" rel="noopener">${XL}<span><strong>${esc(f.name)}</strong><em data-tx="open">${tx("open")}</em></span></a>
  <a class="xl-dl" href="${esc(f.src)}" download><span aria-hidden="true">↓</span> <span data-tx="dl">${tx("dl")}</span> <small>${esc(f.mb)} MB</small></a></li>`).join("")}</ul></section>` : "";
function mediaTile(p, m, i){
  const ar = m.w && m.h ? `${m.w}/${m.h}` : "16/9", g = m.w && m.h ? (m.w / m.h).toFixed(3) : "1.778", vert = m.h > m.w ? " vert" : "";
  if(m.type === "video") return `<button class="pm-m${vert}" style="--ar:${ar};--g:${g}" data-slug="${esc(p.slug)}" data-mi="${i}" aria-label="Play ${esc(VT(m))}">
      <img loading="lazy" src="${esc(m.poster)}" alt=""><video muted loop playsinline preload="none" data-src="${esc(m.preview)}"></video>
      <span class="pm-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg></span>
      <span class="pm-cap" data-vt-m="${esc(p.slug)}:${i}">${esc(VT(m))}</span></button>`;
  // งานที่มีเว็บจริง: กดรูปแล้วไปเว็บเลย
  if(p.link) return `<a class="pm-m img${vert}" style="--ar:${ar};--g:${g}" href="${esc(p.link)}" target="_blank" rel="noopener" aria-label="${esc(PT(p))} ${esc(host(p.link))}">
      <img loading="lazy" src="${esc(m.src)}" alt=""></a>`;
  return `<button class="pm-m img${vert}" style="--ar:${ar};--g:${g}" data-slug="${esc(p.slug)}" data-mi="${i}" aria-label="${esc(PT(p))} ${tx("img")} ${i + 1}">
      <img loading="lazy" src="${esc(m.src)}" alt=""></button>`;
}
function renderWork(){
  const grid = $("#workGrid");
  const order = ORDER.map(o => BY.get(o[0])).filter(Boolean);
  grid.innerHTML = SECTIONS.map(([cat, name, blurb]) => {
    const list = order.filter(p => p.cat === cat); if(!list.length) return "";
    return `<section class="wsec" id="w-${cat}" data-cat="${cat}"><header class="wsec-h"><h3>${esc(name)}</h3><span>${list.length} ${list.length === 1 ? "project" : "projects"}</span><p>${esc(blurb)}</p></header><div class="wsec-grid">
      ${list.map(p => `<article class="proj${p.media.length > 8 ? " proj-wide" : ""}${p.cat === "data" ? " proj-data" : ""}" data-slug="${esc(p.slug)}">
        <div class="proj-info"><p class="proj-k">${esc(CAT[p.cat] || "")} · ${esc(p.year || "")}</p>
          <h4 data-pt="${esc(p.slug)}">${esc(PT(p))}</h4><p class="proj-sub">${esc(p.subtitle || "")}</p>
          <p class="proj-sum" data-sum="${esc(p.slug)}">${esc(L(p, "summary") || "")}</p>
          ${(p.tools || []).length ? `<ul class="proj-tools">${p.tools.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
          ${p.link ? `<a class="proj-link" href="${esc(p.link)}" target="_blank" rel="noopener"><b>${esc(host(p.link))}</b><span>${tx("visit")} ↗</span></a>` : ""}${filesHtml(p)}${stackHtml(p)}</div>
        <div class="proj-media${p.media.length > 5 ? " many" : ""}" style="--sum:${p.media.reduce((t, m) => t + (m.w && m.h ? m.w / m.h : 1.778), 0).toFixed(3)};--n:${p.media.length}">${p.media.length ? p.media.map((m, i) => mediaTile(p, m, i)).join("") : `<p class="proj-soon">${tx("soon")}</p>`}</div>
      </article>`).join("")}</div></section>`;
  }).join("");
  grid.addEventListener("click", e => {
    const t = e.target.closest(".pm-m"); if(!t) return; const p = BY.get(t.dataset.slug), m = p?.media[+t.dataset.mi]; if(!m) return;
    if(m.type === "video") openPlayer({...m, project: p}, t); else hyper(t, () => openCase(p.slug, t));
  });
  // ปุ่มหัวข้อ: กระโดดไปที่หัวข้อนั้น
  $("#filters").addEventListener("click", e => {
    const b = e.target.closest("button"); if(!b) return; const f = b.dataset.f;
    $$("#filters button").forEach(x => x.setAttribute("aria-selected", x === b));
    const to = f === "all" ? $("#work") : $("#w-" + f); if(to) scrollTo({top: scrollY + to.getBoundingClientRect().top - 90, behavior: REDUCED ? "auto" : "smooth"});
  });
}

/* ---------------- วิดีโอเล่นเองตอนเลื่อนมาเห็น ---------------- */
// การ์ดผลงานและคลิปที่อยู่ในจอเกินครึ่งจะเล่นตัวอย่างเอง (ปิดเสียง วนซ้ำ) เลื่อนพ้นจอแล้วหยุด
// ไม่เล่นเองถ้าผู้ใช้ตั้งลดการเคลื่อนไหว หรือเปิดโหมดประหยัดเน็ต
function autoplay(){
  const save = navigator.connection?.saveData;
  if(REDUCED || save || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    const v = e.target, box = v.closest(".work, .clip, .pm-m");
    if(e.isIntersecting){
      if(!v.src) v.src = v.dataset.src;
      v.play().then(() => box?.classList.add("playing")).catch(() => {});
    } else { v.pause(); box?.classList.remove("playing"); }
  }), {threshold: .5});
  $$("#workGrid video, #reel video").forEach(v => io.observe(v));
  // ชี้แล้วเอาเมาส์ออก ไม่ต้องหยุดคลิปที่ยังอยู่ในจอ
  window.RILEY_AUTOPLAY = true;
}

/* ---------------- tally ---------------- */
function renderTally(){
  const s = D.stats || {}; const parts = [];
  if(s.clips) parts.push(`<b>${s.clips}</b> finished clips across <b>${s.channels}</b> projects`);
  let t = parts.join(", ");
  if(s.library) t += `${t ? ", and " : ""}a library of <b>${s.library.toLocaleString("en-US")}</b> files, sorted by the studio I built to make them.`;
  else t += ".";
  $("#tally").innerHTML = t;
}

/* ---------------- clips reel ---------------- */
let CLIPS = [];
function renderReel(){
  CLIPS = [];
  D.projects.filter(p => p.cat === "film").forEach(p => p.media.forEach(m => { if(m.type === "video" && m.watch) CLIPS.push({...m, project:p}); }));
  const fmt = d => d ? `${Math.floor(d / 60)}:${String(Math.round(d % 60)).padStart(2, "0")}` : "";
  $("#reel").innerHTML = CLIPS.map((c, i) => `<button class="clip" data-i="${i}" aria-label="Play ${esc(VT(c))}">
      <div class="cm"><img loading="lazy" src="${esc(c.poster)}" alt=""><video muted loop playsinline preload="none" data-src="${esc(c.preview)}"></video>
      <span class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg></span>${c.dur ? `<span class="dur">${fmt(c.dur)}</span>` : ""}</div>
      <h3 data-vt="${i}">${esc(VT(c))}</h3><p data-pt="${esc(c.project.slug)}">${esc(PT(c.project))}</p></button>`).join("");
  const reel = $("#reel");
  reel.addEventListener("click", e => { const c = e.target.closest(".clip"); if(c) openPlayer(CLIPS[+c.dataset.i], c); });   // คลิปเปิดทันที ให้วิดีโอเล่นเองได้ (ต้องอยู่ในจังหวะกด)
  if(FINE){
    reel.addEventListener("pointerover", e => { const c = e.target.closest(".clip"), v = c?.querySelector("video"); if(!v) return;
      if(!v.src) v.src = v.dataset.src; v.play().then(() => c.classList.add("playing")).catch(() => {}); });
    reel.addEventListener("pointerout", e => { const c = e.target.closest(".clip"); if(!c || c.contains(e.relatedTarget)) return;
      if(window.RILEY_AUTOPLAY) return; c.querySelector("video")?.pause(); c.classList.remove("playing"); });
  }
  const by = dir => reel.scrollBy({left: dir * reel.clientWidth * .8, behavior: REDUCED ? "auto" : "smooth"});
  $("#clipsPrev").onclick = () => by(-1); $("#clipsNext").onclick = () => by(1);
}

/* ---------------- toolbox / craft / about / contact ---------------- */
function renderToolbox(){
  const list = (C.toolbox || []).map(t => `<span>${esc(t)}</span>`).join("");
  $("#mqTrack").innerHTML = list + list.replace(/<span>/g, '<span aria-hidden="true">');
}
function thumbOf(p){
  const i = p?.media.find(m => m.type === "image"); if(i) return i.src;
  const v = p?.media.find(m => m.type === "video"); return v ? v.poster : "";
}
function renderCraft(){
  const box = $("#craftList");
  box.innerHTML = (C.expertise || []).map((x, i) => { const p = BY.get(x.project); const th = thumbOf(p);
    return `<div class="cr" ${i === 0 ? 'open-state="1"' : ""}>
      <button class="cr-h" aria-expanded="${i === 0}" aria-controls="cr${i}"><h3>${esc(x.title)}</h3><span class="tag">${(x.items || []).length} things I do</span>
        <span class="pm" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span></button>
      <div class="cr-b" id="cr${i}"><div><div class="cr-in">
        <div><p>${esc(L(x, "body"))}</p><ul>${(L(x, "items") || []).map(it => `<li>${esc(it)}</li>`).join("")}</ul></div>
        ${p ? `<button class="cr-feat" data-slug="${esc(p.slug)}">${th ? `<img loading="lazy" src="${esc(th)}" alt="">` : '<span class="ph"></span>'}<span><small>Featured project</small><b>${esc(PT(p))}</b></span></button>` : ""}
      </div></div></div></div>`; }).join("");
}
function bindCraft(){
  $("#craftList").addEventListener("click", e => {
    const f = e.target.closest(".cr-feat"); if(f){ hyper(f, () => openCase(f.dataset.slug, f)); return; }
    const h = e.target.closest(".cr-h"); if(!h) return; const cr = h.parentElement; const open = cr.getAttribute("open-state") === "1";
    cr.setAttribute("open-state", open ? "0" : "1"); h.setAttribute("aria-expanded", !open);
  });
}
function renderAbout(){
  $("#aboutTitle").textContent = C.about_title || "";
  $("#aboutBody").innerHTML = (L(C, "about") || []).map(p => `<p>${esc(p)}</p>`).join("");
}
function renderContact(){
  $("#contactTitle").textContent = C.contact_title || "Let's make something.";
  const c = C.contacts || {}; const links = [];
  const clean = v => String(v).trim().replace(/^@/, "");
  if(c.email) links.push(`<a class="main" href="mailto:${esc(c.email)}">${esc(c.email)}</a>`);
  if(c.tiktok) links.push(`<a href="https://www.tiktok.com/@${esc(clean(c.tiktok))}" target="_blank" rel="noopener">TikTok</a>`);
  if(c.instagram) links.push(`<a href="https://www.instagram.com/${esc(clean(c.instagram))}" target="_blank" rel="noopener">Instagram</a>`);
  if(c.youtube) links.push(`<a href="https://www.youtube.com/@${esc(clean(c.youtube))}" target="_blank" rel="noopener">YouTube</a>`);
  if(c.github) links.push(`<a href="https://github.com/${esc(clean(c.github))}" target="_blank" rel="noopener">GitHub</a>`);
  $("#contactLinks").innerHTML = links.join("");
  $("#contactEmpty").hidden = !!links.length || !LOCAL;
  // ยังไม่มีช่องทางติดต่อ: ซ่อนหัวข้อ เมนู Contact และการ์ด Say hi (ใส่ใน content.json แล้วจะกลับมาเอง)
  const none = !links.length;
  $("#contactTitle").hidden = none; $(".contact")?.classList.toggle("empty", none); $(".hero-card")?.toggleAttribute("hidden", none);
  $('.nav nav a[href="#contact"]')?.toggleAttribute("hidden", none);
  const phrase = "Let's make something move";
  $(".contact-marquee span").textContent = Array(4).fill(phrase).join("   ✦   ") + "   ✦   ";
  $("#year").textContent = new Date().getFullYear();
}

/* ---------------- sheet ---------------- */
// เปิดผลงานจากการ์ด: วาร์ปข้ามอวกาศก่อน (orbit.js) แล้วค่อยเปิดแผ่น กันกดซ้ำระหว่างวาร์ป
let jumping = false;
function hyper(el, go){
  if(REDUCED || !window.rileyHyper || !window.RILEY_COSMOS){ go(); return; }
  if(jumping) return; jumping = true;
  window.rileyHyper(el, () => { jumping = false; go(); });
}
let lastFocus = null, closing = false;
function openSheet(html, from){
  lastFocus = from || document.activeElement;
  $("#sheetBody").innerHTML = html; const s = $("#sheet"); s.hidden = false; s.classList.remove("closing");
  document.documentElement.style.overflow = "hidden";
  $("#sheetPanel").scrollTop = 0; $(".sheet-x").focus({preventScroll:true});
}
function closeSheet(){
  const s = $("#sheet"); if(s.hidden || closing) return; closing = true;
  $$("#sheetBody video").forEach(v => v.pause());
  setWorkParam(null);
  const done = () => { s.hidden = true; s.classList.remove("closing"); $("#sheetBody").innerHTML = ""; document.documentElement.style.overflow = ""; closing = false; lastFocus?.focus?.({preventScroll:true}); };
  if(REDUCED) return done();
  s.classList.add("closing"); setTimeout(done, 220);
}
function setWorkParam(slug){
  const u = new URL(location.href);
  if(slug) u.searchParams.set("work", slug); else u.searchParams.delete("work");
  if(u.href !== location.href) history.replaceState(null, "", u);
}
async function shareLink(btn){
  const u = new URL(location.href); u.hash = ""; u.searchParams.set("work", btn.dataset.share);
  const done = () => { btn.textContent = tx("copied"); setTimeout(() => { if(btn.isConnected) btn.textContent = tx("copy"); }, 1600); };
  try{ await Promise.race([navigator.clipboard.writeText(u.href), new Promise((_, no) => setTimeout(no, 900))]); done(); }
  catch(e){ // คัดลอกไม่ได้ (เช่นพรีวิวใน VS Code) ให้แสดงลิงก์ให้เลือกเอง
    btn.outerHTML = `<input class="cs-link" readonly value="${esc(u.href)}" aria-label="${esc(tx("copy"))}" onfocus="this.select()">`; $(".cs-link")?.focus(); }
}
$("#sheet").addEventListener("click", e => { const sh = e.target.closest("[data-share]"); if(sh){ shareLink(sh); return; } if(e.target.closest("[data-close]")) closeSheet(); const go = e.target.closest("[data-open]"); if(go) openCase(go.dataset.open); });
document.addEventListener("keydown", e => {
  if(e.key === "Escape") closeSheet();
  if(e.key === "Tab" && !$("#sheet").hidden){   // วนโฟกัสอยู่ในแผ่น
    const f = $$("#sheetPanel button, #sheetPanel a, #sheetPanel video[controls]"); if(!f.length) return;
    if(e.shiftKey && document.activeElement === f[0]){ e.preventDefault(); f[f.length - 1].focus(); }
    else if(!e.shiftKey && document.activeElement === f[f.length - 1]){ e.preventDefault(); f[0].focus(); }
  }
});
function openCase(slug, from){
  const p = BY.get(slug); if(!p) return;
  const vids = p.media.filter(m => m.type === "video"), imgs = p.media.filter(m => m.type === "image");
  const gal = [
    ...imgs.map((m, i) => `<figure class="${m.w > m.h * 1.3 && i === 0 ? "g-wide" : ""}"><img loading="lazy" src="${esc(m.src)}" alt="${esc(PT(p))} ${tx("img")} ${i + 1}" width="${m.w}" height="${m.h}"></figure>`),
    ...vids.map(m => `<figure><video ${m.h > m.w ? 'class="vert"' : ""} controls playsinline preload="none" poster="${esc(m.poster)}" src="${esc(m.watch || m.preview)}"></video><figcaption>${esc(VT(m))}</figcaption></figure>`)
  ].join("");
  const more = p.works > vids.length && vids.length ? `<p class="cs-note">${esc(tx("all")(p.works, vids.length))}</p>` : "";
  openSheet(`<div class="cs-head"><p class="cs-cat">${esc(CAT[p.cat] || "")}, ${esc(p.year || "")}</p><h2 id="sheetTitle">${esc(PT(p))}</h2>
      <p class="cs-sub">${esc(p.subtitle || "")}</p><p class="cs-sum">${esc(L(p, "summary") || "")}</p>
      <div class="cs-tools">${(p.tools || []).map(t => `<span>${esc(t)}</span>`).join("")}</div>
      ${p.link ? `<a class="btn solid cs-visit" href="${esc(p.link)}" target="_blank" rel="noopener">${esc(tx("visit"))}</a> ` : ""}<button class="btn cs-share" data-share="${esc(p.slug)}">${esc(tx("copy"))}</button>${filesHtml(p)}${stackHtml(p)}</div>
    ${gal ? `<div class="cs-gal">${gal}</div>` : `<p class="cs-note">${esc(tx("soon"))}</p>`}${more}`, from);
  setWorkParam(slug);
}
function openPlayer(c, from){
  openSheet(`<div class="player"><video controls autoplay playsinline poster="${esc(c.poster)}" src="${esc(c.watch)}"></video>
    <div><p class="cs-cat" style="color:var(--muted)">${esc(PT(c.project))}</p><h2 id="sheetTitle">${esc(VT(c))}</h2>
    <p>${esc(L(c.project, "summary") || "")}</p><button class="btn" data-open="${esc(c.project.slug)}">Open the project</button></div></div>`, from);
}

/* ---------------- nav / theme ---------------- */
function navSpy(){
  const links = $$(".nav nav a"); const map = new Map(links.map(a => [a.getAttribute("href").slice(1), a]));
  const io = new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting){ links.forEach(a => a.classList.remove("on")); map.get(e.target.id)?.classList.add("on"); } }), {rootMargin:"-45% 0px -50% 0px"});
  map.forEach((a, id) => { const s = document.getElementById(id); if(s) io.observe(s); });
}
function themeToggle(){
  const btn = $("#themeBtn"), root = document.documentElement;
  const icon = () => { btn.innerHTML = root.dataset.theme === "dark"
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9Z"/></svg>';
    btn.setAttribute("aria-label", root.dataset.theme === "dark" ? "เปลี่ยนเป็นโหมดสว่าง" : "เปลี่ยนเป็นโหมดมืด");
    document.querySelector('meta[name="theme-color"]').content = root.dataset.theme === "dark" ? "#05060F" : "#F2F1F4"; };
  icon();
  btn.onclick = () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    const apply = () => { root.dataset.theme = next; try{ localStorage.setItem("riley-theme", next); }catch(e){} icon(); };
    if(REDUCED || !document.startViewTransition){ apply(); return; }
    const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(apply).ready.then(() => root.animate(
      {clipPath:[`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`]},
      {duration:480, easing:"cubic-bezier(.22,1,.36,1)", pseudoElement:"::view-transition-new(root)"}));
  };
}

function langToggle(){
  const btn = $("#langBtn");
  const paint = () => { document.documentElement.lang = LANG; btn.textContent = LANG === "en" ? "TH" : "EN";
    btn.setAttribute("aria-label", LANG === "en" ? "เปลี่ยนเป็นภาษาไทย" : "Switch to English"); };
  paint();
  btn.onclick = () => {
    LANG = LANG === "en" ? "th" : "en"; try{ localStorage.setItem("riley-lang", LANG); }catch(e){}
    paint(); $("#intro").textContent = L(C, "intro") || ""; renderAbout(); renderCraft(); relabel();
    document.dispatchEvent(new CustomEvent("riley:lang"));
  };
}

/* ---------------- starfield (contact) ---------------- */
function stars(){
  const cv = $("#stars"), ctx = cv.getContext("2d"); let W = 0, H = 0, S = [], raf = 0, on = false, mx = 0, my = 0;
  const size = () => { const d = Math.min(devicePixelRatio, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    S = Array.from({length: Math.round(W * H / 5200)}, () => ({x: Math.random() * W, y: Math.random() * H, z: Math.random() * .9 + .1, t: Math.random() * 6.28})); };
  const draw = t => { ctx.clearRect(0, 0, W, H);
    for(const s of S){ const tw = REDUCED ? .7 : .55 + .45 * Math.sin(t / 900 * s.z + s.t);
      const x = (s.x + mx * s.z * 14 + W) % W, y = (s.y - (REDUCED ? 0 : t * .006 * s.z) + my * s.z * 10 + H * 50) % H;
      ctx.globalAlpha = tw * s.z; ctx.fillStyle = s.z > .8 ? "#8C8CFF" : "#E8EAFF"; ctx.beginPath(); ctx.arc(x, y, s.z * 1.3, 0, 6.283); ctx.fill(); }
    if(on && !REDUCED) raf = requestAnimationFrame(draw); };
  new ResizeObserver(() => { size(); draw(performance.now()); }).observe(cv);
  let seen = false; const sync = () => { const want = seen && !document.hidden; if(want === on) return; on = want; cancelAnimationFrame(raf); if(on) raf = requestAnimationFrame(draw); };
  new IntersectionObserver(es => { seen = es[0].isIntersecting; sync(); }).observe(cv);
  document.addEventListener("visibilitychange", sync);
  if(FINE) $(".contact").addEventListener("pointermove", e => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; });
}

/* ---------------- lanyard (three.js, verlet rope + card) ---------------- */
async function cardTexture(THREE){
  await Promise.all([document.fonts.load('italic 160px "Instrument"'), document.fonts.load('400 40px "Plex"')]).catch(() => {});
  const img = new Image(); img.src = "assets/img/riley.jpg?v=2"; await img.decode().catch(() => {});
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 1450; const g = cv.getContext("2d");
  g.fillStyle = "#16131A"; g.fillRect(0, 0, 1024, 1450);
  // ช่องคล้องสาย
  g.fillStyle = "#0B090E"; g.beginPath(); g.roundRect(432, 40, 160, 34, 17); g.fill();
  // ภาพ
  const px = 72, py = 120, pw = 880, ph = 900;
  g.save(); g.beginPath(); g.roundRect(px, py, pw, ph, 28); g.clip();
  if(img.naturalWidth){ const s = Math.max(pw / img.naturalWidth, ph / img.naturalHeight), iw = img.naturalWidth * s, ih = img.naturalHeight * s;
    g.filter = "grayscale(1) contrast(1.08)"; g.drawImage(img, px + (pw - iw) / 2, py + (ph - ih) * .18, iw, ih); g.filter = "none"; }
  g.restore();
  g.fillStyle = "#EDE8E2"; let fs = 190; do{ g.font = `italic ${fs}px "Instrument", Georgia, serif`; fs -= 4; }while(g.measureText(C.name || "Riley").width > 880 && fs > 40); g.fillText(C.name || "Riley", 68, 1180);
  g.fillStyle = "#A9A2AD"; g.font = '400 44px "Plex", sans-serif'; g.fillText("Clips, film & 3D worlds", 76, 1280);
  g.fillStyle = "#C7B3FF"; g.font = 'italic 56px "Instrument", Georgia, serif'; g.fillText("Portfolio", 76, 1378);
  g.fillStyle = "#FF4D4D"; g.beginPath(); g.arc(930, 1360, 16, 0, 6.283); g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
async function lanyard(){
  const box = $("#lanyard"), canvas = $("#lanyardCanvas");
  const THREE = await import("three");
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 100); camera.position.set(0, 0, 12);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a2238, 2.4));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 4, 7); scene.add(key);
  const W = 2.3, H = W * 1450 / 1024;
  const edge = new THREE.MeshStandardMaterial({color:0x221d28, roughness:.5});
  const front = new THREE.MeshStandardMaterial({map: await cardTexture(THREE), roughness:.42});
  const back = new THREE.MeshStandardMaterial({color:0x16131a, roughness:.6});
  const card = new THREE.Mesh(new THREE.BoxGeometry(W, H, .035), [edge, edge, edge, edge, front, back]);
  card.geometry.translate(0, -H / 2, 0); scene.add(card);           // จุดหมุนอยู่ขอบบนของบัตร
  const clip = new THREE.Mesh(new THREE.TorusGeometry(.13, .035, 10, 24), new THREE.MeshStandardMaterial({color:0xbab4c2, metalness:.9, roughness:.25}));
  scene.add(clip);
  const ropeMat = new THREE.MeshStandardMaterial({color:0x2b2533, roughness:.8});
  let rope = null;
  // verlet
  const N = 16, L = .18, top = new THREE.Vector3(0, 3.35, 0);
  const P = Array.from({length:N}, (_, i) => ({p: new THREE.Vector3(REDUCED ? 0 : .9 * i / N, top.y - i * L, 0)}));
  P.forEach(o => o.o = o.p.clone());
  let drag = null; const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
  const toWorld = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); ray.ray.intersectPlane(plane, hit); return hit; };
  canvas.addEventListener("pointerdown", e => { toWorld(e); if(!ray.intersectObject(card).length) return;
    canvas.setPointerCapture(e.pointerId); drag = hit.clone().sub(P[N - 1].p); wake(); });
  canvas.addEventListener("pointermove", e => { if(!drag) return; toWorld(e); P[N - 1].p.copy(hit).sub(drag); P[N - 1].p.z = 0; });
  const up = () => { drag = null; }; canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
  const resize = () => { const w = box.clientWidth, h = box.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(box); resize();
  let raf = 0, on = false, still = 0, yaw = 0;
  const step = () => {
    const g = new THREE.Vector3(0, -.0042, 0);
    for(let i = 1; i < N; i++){ const o = P[i]; if(drag && i === N - 1) continue;
      const v = o.p.clone().sub(o.o).multiplyScalar(.985); o.o.copy(o.p); o.p.add(v).add(i === N - 1 ? g.clone().multiplyScalar(3) : g); o.p.z *= .9; }
    for(let k = 0; k < 14; k++){ P[0].p.copy(top);
      for(let i = 0; i < N - 1; i++){ const a = P[i].p, b = P[i + 1].p, d = b.clone().sub(a), len = d.length() || 1e-6, diff = (len - L) / len;
        const lock = drag && i + 1 === N - 1; if(i === 0) b.sub(d.multiplyScalar(diff)); else if(lock) a.add(d.multiplyScalar(diff)); else { a.add(d.clone().multiplyScalar(diff * .5)); b.sub(d.multiplyScalar(diff * .5)); } } }
  };
  const render = () => {
    const end = P[N - 1].p, prev = P[N - 2].p, dir = end.clone().sub(prev);
    card.position.copy(end); card.rotation.z = Math.atan2(dir.x, -dir.y) * .9;
    const vx = end.x - P[N - 1].o.x; yaw += ((vx * 18) - yaw) * .08; card.rotation.y = yaw;
    clip.position.copy(end).add(new THREE.Vector3(0, .08, .03));
    if(rope) rope.geometry.dispose(); else { rope = new THREE.Mesh(undefined, ropeMat); scene.add(rope); }
    rope.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(o => o.p)), 48, .03, 6, false);
    renderer.render(scene, camera);
  };
  const loop = () => { step(); step(); render();
    const v = P[N - 1].p.distanceTo(P[N - 1].o); still = v < 1e-4 && !drag ? still + 1 : 0;
    if(on && still < 90) raf = requestAnimationFrame(loop); else raf = 0; };
  function wake(){ still = 0; if(!raf && on) raf = requestAnimationFrame(loop); }
  new IntersectionObserver(es => { on = es[0].isIntersecting && !document.hidden; if(on) wake(); else { cancelAnimationFrame(raf); raf = 0; } }).observe(box);
  document.addEventListener("visibilitychange", () => { on = !document.hidden; if(on) wake(); });
  if(REDUCED){ for(let i = 0; i < 400; i++) step(); render(); }
}

/* ---------------- boot ---------------- */
(async function(){
  if(LOCAL) $("#studioLink").hidden = false;
  const loaderDone = runLoader();
  try{
    [C, D] = await Promise.all([fetch("content.json", {cache:"no-cache"}).then(r => r.json()), fetch("data/projects.json", {cache:"no-cache"}).then(r => r.json())]);
  }catch(e){ console.error("โหลดข้อมูลพอร์ตไม่ได้", e); }
  BY = new Map((D.projects || []).map(p => [p.slug, p]));
  document.title = C.site || C.name || "Riley";
  splitName(); $("#intro").textContent = L(C, "intro") || "";
  renderWork(); renderTally(); renderReel(); renderToolbox(); renderCraft(); bindCraft(); renderAbout(); renderContact(); autoplay();
  navSpy(); themeToggle(); langToggle(); timecode(); stars();
  await loaderDone;
  requestAnimationFrame(() => { document.body.classList.add("ready"); window.RILEY = {C, D, BY, REDUCED, FINE, ORDER, CAT, PT, open: (slug, el) => hyper(el, () => openCase(slug, el))}; document.dispatchEvent(new CustomEvent("riley:ready")); });
  // เปิดลิงก์ ?work=<ชื่อผลงาน> แล้วเด้งผลงานนั้นขึ้นมาเลย
  const want = new URL(location.href).searchParams.get("work");
  if(want && BY.has(want)){ document.getElementById("work").scrollIntoView({block:"start"}); openCase(want, document.querySelector(`.work[data-slug="${CSS.escape(want)}"]`)); }
  else if(want) setWorkParam(null);
  rotateRoles();
  // โหลด three.js ตอนใกล้ถึงส่วน About เท่านั้น
  const lo = new IntersectionObserver(es => { if(es[0].isIntersecting){ lo.disconnect(); lanyard().catch(err => { console.warn("lanyard", err); $("#lanyard").hidden = true; }); } }, {rootMargin:"400px"});
  lo.observe($("#lanyard"));
})();
