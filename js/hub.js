const GAMES = [
  {
    id: "aveley",
    title: "Aveley Drive",
    description: "Walk through Aveley as Nan or take her blue Mustang GT for a spin. Find six gold stars along the way.",
    thai: "เดินเที่ยวเอเวอลีย์กับแนน หรือขับมัสแตง GT สีน้ำเงินออกไปตามหาดาวสีทองทั้ง 6 ดวง",
    path: "games/aveley/",
    status: "playable",
  },
  {
    id: "vale",
    thai: "สำรวจป่ากับแซค สะสมของวิเศษหกชิ้น ไขปริศนาในห้องสมบัติ 30 แห่ง แล้วท้าแนนเล่นหมากรุกสากลชิงทอง",
    title: "Embervale",
    description: "Explore the jungle with Zac. Win six magical relics, open 30 puzzle vaults and play Nan at chess for gold.",
    path: "games/vale/",
    status: "playable",
  },
  {
    id: "tower-defense",
    thai: "วางป้อมเพื่อป้องกันฐานจากแนน รับมือการบุก 5 ระลอกใน 3 ด่าน",
    title: "Stop Nan TD",
    description: "Place towers and stop Nan from raiding the base. Survive 5 waves across 3 levels.",
    path: "games/tower-defense/",
    status: "playable",
    icon: "assets/nan/enemy.png",
  },
  {
    id: "shooter",
    thai: "หนีออกจากลานเรือนจำทั้งสามแห่งในโลก 3 มิติ หลบผู้คุม เผชิญหน้ากับพัศดีแนน แล้ววิ่งเข้าป่า",
    title: "Escape from NAN's Jail",
    description: "Escape three prison yards in 3D. Dodge the guards, face Warden Nan and make a run for the forest.",
    path: "games/shooter/",
    status: "playable",
    icon: "assets/nan/enemy.png",
  },
  {
    id: "platformer",
    thai: "ช่วยแนนกอบกู้อาหารทั้ง 4 ด่าน กระโดดข้ามหลุม เก็บเสบียง แล้วหยุดแซคให้ได้",
    title: "Super NAN Bros",
    description: "Classic multi-level Mario-style platformer. Run, jump on enemies (zac.png), collect coins!",
    path: "games/platformer/",
    status: "playable",
    icon: "assets/nan/enemy.png",
  },
];

const languageKey = "nan-arcade-language";
function preference() {
  const requested = new URLSearchParams(location.search).get("lang");
  if (requested === "th" || requested === "en") return requested;
  try {
    return localStorage.getItem(languageKey) === "th" ? "th" : "en";
  } catch { return "en"; }
}

function renderArcade(lang) {
  const thai = lang === "th";
  document.documentElement.lang = lang;
  document.querySelector(".language").setAttribute("aria-label", thai ? "ภาษา" : "Language");
  document.querySelectorAll("[data-lang]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.lang === lang));
  });
  document.querySelector(".hub-tagline").textContent = thai
    ? "รวมเกมผจญภัยของแนน เลือกเกมที่ชอบแล้วเริ่มเล่นได้เลย"
    : "A collection of games starring Nan. Pick a game below and jump in.";
  document.querySelector(".hub-section-title").textContent = thai ? "เกมทั้งหมด" : "Games";
  document.querySelector(".hub-footer").textContent = thai
    ? "NAN Arcade — พบกับเกมใหม่เร็ว ๆ นี้"
    : "NAN Arcade — more games coming soon.";
  const grid = document.getElementById("gameGrid");
  if (!grid) return;

  grid.innerHTML = GAMES.map((game) => {
    const playable = game.status === "playable";
    const tag = document.createElement("a");
    tag.className = `game-card ${game.id} ${playable ? "playable" : "coming-soon"}`;
    if (playable) {
      tag.href = game.path;
      if (game.id === "aveley" || game.id === "vale" || (game.id === "platformer" && thai)) tag.href += "?lang=" + lang;
    }

    tag.innerHTML = `
      ${game.icon ? `<img class="game-card-icon" src="${game.icon}" alt="${game.title}" />` : ""}
      <h2 class="game-card-title">${game.title}</h2>
      <p class="game-card-desc">${thai ? game.thai : game.description}</p>
      <div class="game-card-footer">
        <span class="game-badge ${playable ? "play" : "soon"}">${playable ? (thai ? "เล่นเลย" : "Play Now") : (thai ? "เร็ว ๆ นี้" : "Coming Soon")}</span>
        ${playable ? `<span class="game-card-cta">${thai ? "เข้าเกม" : "Launch"} →</span>` : ""}
      </div>
    `;
    return tag.outerHTML;
  }).join("");
}

document.querySelectorAll("[data-lang]").forEach(button => {
  button.addEventListener("click", () => {
    const lang = button.dataset.lang;
    try { localStorage.setItem(languageKey, lang); } catch {}
    const url = new URL(location.href);
    url.searchParams.set("lang", lang);
    try { if (localStorage.getItem(languageKey) === lang) url.searchParams.delete("lang"); } catch {}
    history.replaceState(null, "", url);
    renderArcade(lang);
  });
});
renderArcade(preference());
window.addEventListener("pageshow", event => {
  if (event.persisted) renderArcade(preference());
});
