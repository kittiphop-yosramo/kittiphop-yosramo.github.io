// หน้าดูไฟล์ Excel ในเว็บ: อ่านตัวอย่างจาก data/sheets/<ชื่อ>.json (สร้างด้วย portfolio/make_sheets.py)
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
let th = false; try{ th = localStorage.getItem("riley-lang") === "th"; }catch(e){}
document.documentElement.lang = th ? "th" : "en";
const T = th ? {back: "← กลับ", dl: "ดาวน์โหลด Excel", dash: "แดชบอร์ด", title: "ไฟล์ Excel",
    dashNote: "แดชบอร์ดที่สรุปจากข้อมูลในไฟล์นี้ กดแท็บด้านบนเพื่อดูข้อมูล", all: n => `ทั้งหมด ${n} แถว`,
    part: (a, n) => `แสดง ${a} แถวแรก จาก ${n} แถว ดาวน์โหลดไฟล์เพื่อดูทั้งหมด`, err: "เปิดไฟล์นี้ไม่ได้ ลองกลับไปเลือกไฟล์อีกครั้ง"}
  : {back: "← Back", dl: "Download Excel", dash: "Dashboard", title: "Excel file",
    dashNote: "The dashboard built from this file. Use the tabs above to see the data.", all: n => `All ${n} rows`,
    part: (a, n) => `Showing the first ${a} of ${n} rows. Download the file to see everything.`, err: "This file could not be opened. Go back and pick a file again."};
$("back").textContent = T.back;
const key = new URLSearchParams(location.search).get("f");
const num = v => typeof v === "number";
// ปีและรหัสไม่ใส่จุลภาค
const cell = (v, h) => num(v) && /^(value_usd_m|val)$/.test(h) ? v.toLocaleString("en-US") : esc(v);
function table(s){
  if(!s.head) return `<table class="src"><tbody>${s.rows.filter(r => r.some(v => v !== "")).map(r => `<tr>${r.map(v => `<td>${/^https:\/\//.test(v) ? `<a href="${esc(v)}" target="_blank" rel="noopener">${esc(v)}</a>` : esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  return `<table><thead><tr><th class="rn">#</th>${s.head.map(h => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${
    s.rows.map((r, i) => `<tr><td class="rn">${i + 1}</td>${r.map((v, c) => `<td${num(v) ? ' class="n"' : ""} title="${esc(v)}">${cell(v, s.head[c])}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
try{
  if(!["nvidia", "apple", "amazon", "tesla"].includes(key)) throw 0;
  const r = await fetch(`data/sheets/${key}.json`, {cache: "no-cache"}); if(!r.ok) throw 0;
  const d = await r.json(), f = n => n.toLocaleString("en-US");
  $("name").textContent = `${d.name} · ${T.title}`; document.title = `${d.name} · ${T.title} · Kittiphop Yosramo`;
  $("dl").href = d.file; $("dl").textContent = `↓ ${T.dl} (${d.mb} MB)`;
  const tabs = [{dash: 1}, ...d.sheets];
  $("tabs").innerHTML = tabs.map((s, i) => `<button role="tab" data-i="${i}">${s.dash ? T.dash : esc(th ? s.th : s.en)}</button>`).join("");
  const show = i => {
    const s = tabs[i]; [...$("tabs").children].forEach((b, n) => b.setAttribute("aria-selected", n === i));
    $("view").innerHTML = s.dash ? `<img src="${esc(d.img)}" alt="${esc(d.name)} dashboard">` : table(s);
    $("note").textContent = s.dash ? T.dashNote : s.rows.length < s.total ? T.part(f(s.rows.length), f(s.total)) : T.all(f(s.total));
    $("note").hidden = !s.dash && !s.head; $("view").scrollTo(0, 0);
  };
  $("tabs").addEventListener("click", e => { const b = e.target.closest("button"); if(b) show(+b.dataset.i); });
  show(0);
}catch(e){ $("name").textContent = T.title; $("dl").hidden = true; $("dl").style.display = "none"; $("note").textContent = T.err; }
