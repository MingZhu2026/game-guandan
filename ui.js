const $ = (s) => document.querySelector(s),
  app = $("main"),
  modal = $("dialog");
function read(key) {
  try {
    return JSON.parse(localStorage.getItem("gd1-" + key));
  } catch {
    return null;
  }
}
function write(key, x) {
  try {
    localStorage.setItem("gd1-" + key, JSON.stringify(x));
  } catch {
    toast(t("Local save unavailable", "无法保存到本机"));
  }
}
let zh = read("zh") ?? true,
  sound = read("sound") ?? true,
  saved = read("live"),
  g = null,
  sel = [],
  timer,
  ctx,
  advice,
  reviewData,
  dealNo,
  seat,
  phase,
  idx,
  toastTimer,
  fast = false;
const t = (en, cn) => (zh ? cn : en),
  rand = () => String(Math.floor(1e6 + Math.random() * 9e6));
let draft = { seed: rand(), bots: [20, 20, 20, 20] };
const player = (i) =>
  t(["You", "Rui", "Lin", "Mei"][i], ["你", "阿瑞", "小林", "阿梅"][i]);
const team = (i) => (i ? t("Rivals", "对方") : t("Us", "我方"));
const symbols = "♣♦♠♥",
  rank = (r) =>
    [
      "",
      "",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "10",
      "J",
      "Q",
      "K",
      "A",
      t("SJ", "小王"),
      t("BJ", "大王"),
    ][r];
const level = (n) => (n >= 14 ? "A" + (n - 13) : rank(n));
const label = (c) => rank(G.rank(c)) + (symbols[G.suit(c)] || "");
const names = (a) => a.map(label).join(" ");
const btn = (id, s, cls = "", attrs = "") =>
  '<button data-act="' +
  id +
  '" class="' +
  cls +
  '" ' +
  attrs +
  ">" +
  s +
  "</button>";
const action = (a) =>
  ({
    give: t("Tribute", "进贡"),
    return: t("Return", "还贡"),
    play: t("Play", "出牌"),
    pass: t("Pass", "过牌"),
    one: t("Single", "单张"),
    pair: t("Pair", "对子"),
    three: t("Triple", "三张"),
    run: t("Straight", "顺子"),
    plates: t("Two triples", "钢板"),
    pairs: t("Three pairs", "三连对"),
    house: t("Full house", "三带二"),
    bomb: t("Bomb", "炸弹"),
    flush: t("Straight flush", "同花顺"),
    crown: t("Four jokers", "天王炸"),
  })[a];
function desc(a) {
  return (
    action(a.t) +
    (a.r && a.t !== "crown"
      ? " · " +
        (a.t === "bomb" ? a.b + "×" : "") +
        rank(a.r) +
        (a.extra ? " + " + rank(a.extra) : "") +
        (a.s >= 0 ? symbols[a.s] : "")
      : "") +
    (a.as?.length
      ? "  ✦→" +
        a.as.map((r) => rank(r) + (a.s >= 0 ? symbols[a.s] : "")).join(" ")
      : "")
  );
}
const explain = (k) =>
  ({
    random: t("A random legal play.", "从合法选项中随机选择。"),
    forced: t("Only one option in the candidate set.", "候选中只有这一项。"),
    give: t(
      "Pay the highest eligible rank. Prefer to keep groups intact.",
      "进贡最大的非逢人配，尽量保留组合。",
    ),
    return: t(
      "Favor a low eligible card to limit what the rival receives.",
      "优先还小牌，减少对方获得的牌力。",
    ),
    finish: t(
      "Empty this hand now and secure a finishing place.",
      "一次出完，锁定名次。",
    ),
    finishPartner: t(
      "Beat the partner’s play only because this empties the entire hand and secures a finishing place.",
      "这手牌能一次走完，锁定名次，因此破例压搭档。",
    ),
    relay: t(
      "Your partner is out. Pass to inherit the lead if no rival beats their last play.",
      "搭档已出完。选择过牌，若无人压住搭档的最后一手，就能接风。",
    ),
    yield: t(
      "Pass to leave your partner ahead and save your cards. A rival may still respond.",
      "把牌权留给搭档，对手仍有可能压住。",
    ),
    save: t(
      "Save strong cards. Passing risks giving up the lead.",
      "保存实力，代价是可能让出牌权。",
    ),
    simple: t(
      "Favor shedding more cards at a lower rank.",
      "倾向用较小点数多走牌。",
    ),
    block: t(
      "A rival has at most two cards left. Contest control, especially on A3.",
      "有对手只剩一两张牌，优先争夺牌权，A3 时更重视牌力。",
    ),
    learnedLead: t("Both evaluations favor this lead over the original plan. It keeps at least as many independent bombs available for later.", "两种评估都更看好这样领出，预计能保留的独立炸弹也不少于原方案。"),
    Mteamfit: t("This move gave our team a better average finish across three possible deals chosen from recent public plays.", "根据近期公开出牌推测了三种可能的手牌分布，模拟结果显示这手牌能让本方平均成绩更好。"),
    duel: t("From the cards played, I can work out the last opponent’s hand. This move has a winning continuation against the replies I checked.", "根据已出的牌可以推算最后一位对手的手牌。对于推演过的应对方式，这手牌都有获胜路线。"),
    feed: t(
      "Lead the same number as your partner holds. They might be able to finish.",
      "出牌张数与搭档余牌数相同，搭档可能借机走完。",
    ),
    overtake: t(
      "Overtaking a partner spends team control.",
      "压搭档可能浪费己方的牌权。",
    ),
    group: t(
      "Shed a group while favoring low ranks and preserving bombs.",
      "成组走牌，优先小牌，保留炸弹。",
    ),
    intercept: t("The leader may go out in one play. I would use a bomb to interrupt.", "对手可能一手走完，建议用炸弹夺回牌权。"),
    holdLead: t("The opponents may have no answer to two kings. I would try to keep the lead.", "对手可能压不过对 K，争取保住牌权。"),
    saveBomb: t("The leader looks unlikely to finish in one play. I would save the bomb.", "对手一手走完的可能性较低，先保留炸弹。"),
    count: t(
      "I weighed the groups left in hand against the replies still possible among unseen cards.",
      "结合已出的牌，权衡剩余手牌的组合和其他玩家可能的应对。",
    ),
    coverExit: t(
      "The next opponent could go out if you pass. Take the lead from your partner with this unbeatable play, then play your remaining cards together.",
      "过牌可能让下家直接走完。虽然搭档在领牌，但这手牌无人能压，拿到牌权后余牌可一次走完。",
    ),
    secureExit: t(
      "No unseen cards can beat this play, even with a bomb. I can finish on my next lead.",
      "根据已出的牌，没有人能压过这一手，炸弹也不行。下次领出时就能走完。",
    ),
    intactBomb: t("Play the whole bomb. It beats more replies and avoids leaving one card of this rank behind.", "整副炸弹一起出，能压住更多牌，也不会拆出一张同点数的单牌。"),
    splitBomb: t("The smaller bomb leaves one card of the same rank behind.", "小一档的炸弹会留下一张同点数的单牌。"),
    lowRun: t("Lead the straight to clear several low singles together while keeping the same number of bombs.", "先出顺子，一次带走多张小单牌，同时保留炸弹数量。"),
    lowSingle: t("Lead a low single while you have control. It has no natural straight and may be hard to play later.", "趁有牌权先走小单。这张牌无法自然成顺，留到后面可能难以脱手。"),
    plan: t(
      "I compared how the remaining cards fit together. This play balances the strength spent now against the groups and bombs I can keep.",
      "我比较了不同出法后剩下的牌能怎么组合。这手牌兼顾了当前的出牌代价和之后能保留的牌型与炸弹。",
    ),
    reserve: t(
      "Keep the wild heart available for bombs. A cheaper play or a pass avoids using it now.",
      "保留逢人配，优先组炸弹。此时可以过牌或用普通牌。",
    ),
    wildCost: t(
      "This ordinary play would spend a wild heart and reduce future bomb options.",
      "这手普通牌会用掉逢人配，减少之后组炸弹的机会。",
    ),
    wildStop: t(
      "A rival has at most two cards left. Spend the wild to contest the lead before they go out.",
      "有对手只剩一两张牌，破例用逢人配争夺牌权。",
    ),
    saveHigh: t("Lead the lower single. If someone takes the lead, the higher card gives you more chances to finish in reply.", "先出小单。即使牌权被抢走，留下的大牌也更容易接别人的单牌走完。"),
    setup: t(
      "The remaining hand can go out in one play if we get the lead again.",
      "剩余手牌可以一次出完，但还需要再次获得出牌机会。",
    ),
    bombStop: t(
      "Bomb to take control from a rival with five or fewer cards. They may still counter.",
      "对方余牌不超过五张，用炸弹抢回牌权，但仍可能被反压。",
    ),
    bomb: t(
      "This uses a bomb. Prefer the least costly one and keep stronger options in reserve.",
      "此牌会消耗炸弹，尽量用较小代价保留更强的牌。",
    ),
    split: t(
      "This breaks up a group that could be useful later.",
      "需要拆开可能留到后面使用的组合。",
    ),
    spend: t(
      "This spends a wild, a bomb or part of a bomb. Weigh that cost against gaining control.",
      "这会消耗逢人配、炸弹或拆炸，需要权衡牌权。",
    ),
    low: t(
      "Use a low single and conserve stronger cards.",
      "先出小牌，保留大牌。",
    ),
  })[k] || "";
function toast(s) {
  clearTimeout(toastTimer);
  $("#toast").textContent = s;
  toastTimer = setTimeout(() => ($("#toast").textContent = ""), 3000);
}
function tone(n = 450) {
  if (!sound) return;
  try {
    ctx ??= new AudioContext();
    ctx.resume();
    let o = ctx.createOscillator(),
      a = ctx.createGain();
    o.frequency.value = n;
    o.connect(a);
    a.connect(ctx.destination);
    a.gain.value = 0.055;
    a.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.27);
    o.start();
    o.stop(ctx.currentTime + 0.28);
  } catch {}
}
function openBox(title, body) {
  modal.innerHTML =
    "<header><b>" +
    title +
    "</b>" +
    btn("close", "×", "icon", 'aria-label="' + t("Close", "关闭") + '"') +
    "</header><article>" +
    body +
    "</article>";
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
const themes = {
  premium: ["✦", "Premium Dark", "暗夜星河"],
  lotus: ["✿", "Lotus", "荷塘"],
  moon: ["☾", "Moonrise", "月下"],
  jade: [
    '<svg aria-hidden="true" viewBox="0 0 28 22" width="1.3em" height="1em" style="vertical-align:-.12em" fill="currentColor"><circle cx="21" cy="5" r="3"/><path d="M1 20 11 2l10 18Zm6-8 4-2 4 2-4-7Z" fill-rule="evenodd"/><path d="m18 12 2-3 7 11h-4Z"/></svg>',
    "Jade Peaks",
    "青山",
  ],
  lantern: ["◇", "Lanterns", "灯火"],
};
let theme = read("theme"),
  settling = false;
if (!Object.hasOwn(themes, theme))
  theme = read("lotus") === false ? "moon" : "lotus";

// Reuse War's deterministic star field, cached across turns.
let stars;
function premiumSky() {
  if (stars) return stars;
  const c = document.createElement("canvas"),
    g = c.getContext("2d"),
    w = (c.width = 1500),
    h = (c.height = 900);
  let seed = 42,
    r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let [x, y, radius, color] of [
    [0.5, 0.48, 0.55, "#282057"],
    [0.96, 0.7, 0.36, "#431586"],
    [0.02, 0.28, 0.28, "#2c1471"],
  ]) {
    let bg = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, radius * w);
    bg.addColorStop(0, color);
    bg.addColorStop(1, "transparent");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
  }
  for (let i = 0; i < 18000; i++) {
    let x = r() * w,
      y = r() * h;
    if (i > 1000) {
      let t = x / w;
      y =
        h *
        (0.88 -
          0.68 * t +
          0.15 * Math.sin(6 * t) +
          (r() + r() + r() - 1.5) * 0.19);
      g.fillStyle = "rgba(167,112,255," + 0.13 * r() + ")";
      g.fillRect(x, y, 2, 2);
    } else {
      g.fillStyle = "rgba(229,225,255," + r() * 0.85 + ")";
      g.fillRect(x, y, 1, 1);
      if (i % 45 === 0) {
        g.fillRect(x - 3, y, 7, 1);
        g.fillRect(x, y - 3, 1, 7);
      }
    }
  }
  return (stars = '<img class="scene" alt="" src="' + c.toDataURL() + '">');
}
function landscape(id) {
  if (id === "premium") return premiumSky();
  if (id === "moon") return scene();
  if (id === "lotus") return pond();
  const jade = id === "jade";
  const ridges = Array.from({ length: 5 }, (_, i) => {
    const path = Array.from({ length: 151 }, (_, j) => {
      const x = j * 8,
        y =
          360 +
          i * 83 +
          72 * Math.sin(x / 109 + i * 4) +
          39 * Math.cos(x / 48 - i) +
          10 * Math.sin(x / 9 + i * 11) +
          6 * Math.cos(x * 3);
      return "L" + x + " " + Math.round(y);
    }).join("");
    return (
      '<path d="M0 750' +
      path +
      'V750Z" fill="' +
      ["#74aba3", "#468787", "#286866", "#16484c", "#0b3139"][i] +
      '"/>'
    );
  }).join("");
  const lamps = [
    [66, 255, 1.25],
    [201, 137, 0.7],
    [539, 111, 0.55],
    [660, 212, 0.85],
    [1080, 220, 1],
    [1160, 410, 0.55],
    [318, 585, 0.48],
    [477, 644, 0.65],
    [129, 523, 0.35],
    [828, 148, 0.62],
  ]
    .map(
      ([x, y, s]) =>
        `<g transform="translate(${x} ${y}) scale(${s})"><circle r="166" fill="url(#halo)"/><path d="M0 -600V-52M0 52V111" stroke="#e49751" stroke-width="3"/><ellipse rx="55" ry="58" fill="url(#lamp)"/><g fill="none" stroke="#b43326"><ellipse rx="34" ry="58"/><ellipse rx="13" ry="58"/></g><path d="M-20 -56H20M-20 56H20M0 78V116" stroke="#ffc672" stroke-width="9"/></g>`,
    )
    .join("");
  return `<svg class="scene" viewBox="0 0 1200 750" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
 <linearGradient id="dusk" x2="0" y2="1"><stop stop-color="${jade ? "#276b71" : "#280f28"}"/><stop offset=".55" stop-color="${jade ? "#ffebc3" : "#892937"}"/><stop offset="1" stop-color="${jade ? "#99c4ba" : "#250d21"}"/></linearGradient>
 <radialGradient id="halo"><stop stop-color="#ff7721" stop-opacity=".58"/><stop offset="1" stop-color="#ff6415" stop-opacity="0"/></radialGradient>
 <radialGradient id="lamp"><stop stop-color="#ffdc86"/><stop offset="1" stop-color="#ed3821"/></radialGradient></defs>
 <rect width="1200" height="750" fill="url(#dusk)"/>
 ${jade ? '<circle cx="331" cy="277" r="110" fill="#fff5d1"/>' + ridges : lamps}</svg>`;
}
function settings() {
  const tiles = Object.entries(themes)
    .map(([id, [, en, cn]]) => {
      const art = (id === "lotus" ? pond().replace("0 0 1200 750", "40 10 640 300") : landscape(id)).replace(
        /(id="|url\(#|href="#)/g,
        "$1mini-" + id + "-",
      );
      return btn(
        "theme",
        art + "<span>" + t(en, cn) + "</span>",
        "tile",
        'data-theme="' + id + '" aria-pressed="' + (theme === id) + '"',
      );
    })
    .join("");
  openBox(
    t("Settings", "设置"),
    '<div class="preferences"><h3>' +
      t("Table theme", "牌桌主题") +
      '</h3><div class="themes">' +
      tiles +
      "</div>" +
      btn(
        "sound",
        t("Sound", "音效") +
          "<b>" +
          (sound ? t("On", "开启") : t("Off", "关闭")) +
          "</b>",
        "full audio-setting",
        'aria-pressed="' + sound + '"',
      ) +
      (g
        ? "<p>" +
          t("Seed ", "种子 ") +
          g.seed +
          "</p>" +
          [2, 3, 1]
            .map((i) => player(i) + " · " + difficulty(g.bots[i]))
            .join("<br>") +
          btn("home", t("Back to lobby", "返回大厅"), "full")
        : "") +
      "<details><summary>" + t("Difficulty levels", "难度说明") + "</summary><p>" +
      t("Easy counts played cards and plans combinations. Medium also uses bomb timing learned from simulated games. Hard weighs how many bombs remain, looks for ways to clear low singles, and checks for endgame threats. The Advisor always uses Hard.",
        "简单会记牌和规划组合。中等还会根据模拟对局学到的经验选择出炸时机。困难会进一步考虑剩余炸弹数量、如何处理小单牌和残局防守。出牌建议始终使用困难策略。") +
      "</p></details>" +
      btn("close", t("Done", "完成"), "gold full") +
      '<small class="game-version">' +
      t("Game version", "游戏版本") + " · v" + gameVersion +
      "</small>" +
      "</div>",
  );
}
function pond() {
  const flower = Array.from(
    { length: 12 },
    (_, i) =>
      '<path transform="rotate(' +
      i * 30 +
      ')" d="M0 0Q-33 -22 0 -67Q33 -22 0 0" fill="url(#pink)" stroke="#fff3dd"/>',
  ).join("");
  const leaves = Array.from(
    { length: 16 },
    (_, i) =>
      '<path transform="rotate(' +
      i * 22 +
      ')" d="M0 0Q-6 -40 0 -87" stroke="#f7eac4" opacity=".25" fill="none"/>',
  ).join("");
  return `<svg class="scene" preserveAspectRatio="xMidYMid slice" viewBox="0 0 1200 750" aria-hidden="true">
 <defs>
 <linearGradient id="water" x2=".35" y2="1"><stop stop-color="#fbf2dd"/><stop offset=".56" stop-color="#cce5d6"/><stop offset="1" stop-color="#79b7ac"/></linearGradient>
 <linearGradient id="pink" x2="0" y2="1"><stop stop-color="#dc7580"/><stop offset=".76" stop-color="#fff4df"/></linearGradient>
 <radialGradient id="jade"><stop stop-color="#8db899"/><stop offset="1" stop-color="#337970"/></radialGradient>
 <g id="leaf"><path fill="url(#jade)" d="M0 0L0 -89A89 89 0 1 1 -34 -82Z"/>${leaves}</g>
 <g id="bloom">${flower}<g transform="scale(.65) rotate(15)">${flower}</g><circle r="12" fill="#dd9539" stroke="#ffdc76" stroke-width="6"/></g>
 <g id="pads"><use href="#leaf" transform="rotate(60)"/><use href="#leaf" transform="translate(134 52) scale(.8) rotate(102)"/><use href="#leaf" transform="translate(70 -83) scale(.55) rotate(-60)"/><use href="#bloom" x="55" y="-14"/></g>
 </defs><path fill="url(#water)" d="M0 0H1200V750H0Z"/>
 ${[
   [-5, 522],
   [480, 643],
   [1040, 102],
   [1045, 498],
   [220, 135],
 ]
   .map(([x, y]) =>
     [1, 2, 3, 5]
       .map(
         (j) =>
           '<ellipse cx="' +
           x +
           '" cy="' +
           y +
           '" rx="' +
           j * 66 +
           '" ry="' +
           j * 23 +
           '" fill="none" stroke="#fff8db" opacity=".55"/>',
       )
       .join(""),
   )
   .join("")}
 <g opacity=".92"><use href="#pads" transform="translate(10 145) rotate(-25)"/><use href="#pads" transform="translate(1200 85) rotate(127) scale(1.35)"/><use href="#pads" transform="translate(0 691) scale(1.27) rotate(-14)"/><use href="#pads" transform="translate(1180 620) scale(1.6) rotate(155)"/><use href="#pads" transform="translate(470 735) scale(.8) rotate(-80)"/></g>
 </svg>`;
}
// Only the most recent decision per seat survives a second lap of the table.
function plays() {
  const latest = [];
  let lastPlay = -1;
  for (let i = g.events.length - 1; i >= 0; i--) {
    const e = g.events[i];
    if (
      e.phase !== "play" ||
      (e.relay !== undefined && (!settling || i !== g.events.length - 1))
    )
      break;
    if (lastPlay < 0 && e.a.t !== "pass") lastPlay = i;
    latest[e.seat] ??= e;
  }
  // A human pass only applies to the cards it answered.
  if (latest[0]?.a.t === "pass" && g.events.lastIndexOf(latest[0]) < lastPlay)
    delete latest[0];
  const high = settling && g.phase !== "end" ? g.events.at(-1).top : g.top;
  return latest
    .map(({ seat, a }) => {
      const leading = seat === high?.seat;
      return (
        '<div data-seat="' +
        seat +
        '" class="move m' +
        seat +
        (leading ? " high" : "") +
        '">' +
        (a.t === "pass"
          ? '<span class="passed">' + t("Pass", "过牌") + "</span>"
          : display(a) + "<b>" + (leading ? "◆ " : "") + desc(a) + "</b>") +
        "</div>"
      );
    })
    .join("");
}
function afterPlay() {
  const e = g.events.at(-1);
  if (e.relay === undefined && g.phase !== "end") return tick();
  settling = true;
  draw();
  function release() {
    if (modal.open) {
      timer = setTimeout(release, 200);
      return;
    }
    settling = false;
    tick();
  }
  timer = setTimeout(release, fast ? 850 : 1750);
}

function scene() {
  let trees = "";
  for (let i = 0; i < 65; i++) {
    let x = (i * 163) % 1200,
      y = 460 + 100 * Math.sin(x / 315) + 22 * Math.sin(x / 42),
      h = 23 + ((i * 7) % 48);
    trees +=
      '<path fill="#142335" d="M' +
      x +
      " " +
      y +
      "l-12 8 12 -" +
      h +
      " 11 " +
      h +
      'Z"/>';
  }
  return `<svg class="scene" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#16223d"/><stop offset=".55" stop-color="#805575"/><stop offset="1" stop-color="#eda071"/></linearGradient><linearGradient id="moon" x2="0" y2="1"><stop stop-color="#fff1c3"/><stop offset="1" stop-color="#ff986e"/></linearGradient></defs>
 <path fill="url(#sky)" d="M0 0H1200V700H0Z"/><circle cx="353" cy="287" r="205" fill="#ffc88a" opacity=".08"/><circle cx="353" cy="287" r="180" fill="url(#moon)"/>
 ${Array.from({ length: 62 }, (_, i) => '<circle cx="' + ((97 * i) % 1200) + '" cy="' + ((i * 67) % 350) + '" r="' + (1 + (i % 2) * 0.6) + '" fill="#ffe7bb" opacity=".55"/>').join("")}
 <path fill="#864f65" d="M0 303L80 239 145 323 223 293 354 414 480 311 532 341 690 205 825 314 1020 175 1200 300V700H0Z"/>
 <path fill="#523e5c" d="M0 213Q110 288 200 403L298 365 440 470 580 354 641 399 805 306 970 386 1200 230V700H0Z"/>
 <path fill="#302f4b" d="M0 315Q135 362 242 480L505 545Q630 473 783 402L843 448 980 350 1200 287V700H0Z"/>
 ${trees}<path fill="#142335" d="M0 440Q340 655 636 526T1200 346V700H0Z"/>
 <g fill="#222239" transform="translate(123 337)"><path d="M-22 95V0H22V95M0 -66L5 -35Q17 -16 51 -18L30 -7H-30L-51 -18Q-17 -16 -5 -35Z"/>${[0, 31, 62].map((y) => '<path transform="translate(0 ' + y + ')" d="M-33 0H33V24H-33ZM-28 12Q-38 24 -61 18L-42 30H42L61 18Q38 24 28 12Z"/><path fill="#ffbe74" d="M-12 ' + (y + 3) + "h6v9h-6zM6 " + (y + 3) + 'h6v9H6z"/>').join("")}</g>
 <g fill="none" stroke="#502e42" stroke-width="3" stroke-linecap="round"><path d="M404 176q13 -1 19 8q5 -15 19 -17M461 208q9 -1 13 6q4 -11 14 -12M425 220q7 0 11 5q3 -9 12 -10"/></g></svg>`;
}
function avatar(i) {
  const colors = ["#d57463", "#6993ba", "#e7b46c", "#8e85b3"];
  return (
    '<svg viewBox="0 0 60 60" class="avatar"><circle cx="30" cy="30" r="29" fill="' +
    colors[i] +
    '"/><path fill="#312537" d="M9 12L25 20Q30 18 36 20L51 12 48 30Q56 53 30 54Q4 53 12 30Z"/><path fill="#fff1d8" d="M13 29Q21 23 30 33Q39 23 47 29Q49 48 30 50Q11 48 13 29"/><path fill="#281d2b" d="M27 39h6l-3 4z"/><g fill="#2d2439"><circle cx="21" cy="34" r="3"/><circle cx="39" cy="34" r="3"/></g><path stroke="' +
    colors[i] +
    '" stroke-width="3" d="M16 39h7m14 0h7"/><text x="30" y="18" text-anchor="middle" font-size="16" fill="#fff3ca">' +
    ["✦", "♠", "✿", "☾"][i] +
    "</text></svg>"
  );
}
function head() {
  return (
    "<nav><strong>" +
    (themes[theme][0] + " " + t(themes[theme][1], themes[theme][2] + "掼蛋")) +
    "</strong><div>" +
    (g
      ? btn("log", t("History", "记录"))
      : btn("archive", t("Review", "复盘"))) +
    btn("rules", t("Rules", "规则")) +
    btn("lang", zh ? "EN" : "中") +
    btn(
      "menu",
      '<span aria-hidden="true">⚙︎</span> <span>' +
        t("Settings", "设置") +
        "</span>",
      "gear",
      'aria-label="' + t("Settings", "设置") + '"',
    ) +
    "</div></nav>"
  );
}
const difficulty = (i) =>
  t(
    ["Legacy easy", "Legacy medium", "Easy", "Forecast", "Medium", "Always bomb", "Selective +0.15", "Balanced +0.27", "Patient +0.45", "Always pass", "Stage only", "Spend surplus", "Protect surplus", "Last resort", "Low straights", "Low singles", "Hard (1.1)", "Hard (1.2)", "Hard (1.3)", "Hard (1.4)", "Hard"][i],
    ["旧版简单", "旧版中等", "简单", "预测", "中等", "逢机必炸", "择机 +0.15", "均衡 +0.27", "谨慎 +0.45", "逢机必过", "按阶段", "多炸多用", "多炸少用", "最后关头", "小牌顺子", "先走小单", "困难 (1.1)", "困难 (1.2)", "困难 (1.3)", "困难 (1.4)", "困难"][i],
  );
function home() {
  return (
    '<div class="home"><div class="hero"><small>✦　' +
    t(
      "掼 蛋",
      themes[theme][1]
        .toUpperCase()
        .split(" ")
        .map((w) => w.split("").join(" "))
        .join("　"),
    ) +
    "　✦</small><h1>" +
    t("Guandan", "掼 蛋") +
    "</h1><p>" +
    t(
      "Two decks · Two teams · Three chances at ace",
      "双副牌　·　四人搭档　·　三次打 A",
    ) +
    "</p></div><section>" +
    (saved ? btn("resume", t("Resume match", "继续比赛"), "gold full") : "") +
    "<h2>" +
    t("Your table", "牌桌设置") +
    "</h2>" +
    [2, 3, 1]
      .map(
        (i) =>
          "<label>" +
          avatar(i) +
          "<b>" +
          player(i) +
          "<small>" +
          (i === 2 ? t("Partner", "搭档") : t("Rival", "对手")) +
          '</small></b><select data-bot="' +
          i +
          '">' +
          [2, 4, 20]
            .map(
              (d) =>
                '<option value="' +
                d +
                '" ' +
                (d === draft.bots[i] ? "selected" : "") +
                ">" +
                difficulty(d) +
                "</option>",
            )
            .join("") +
          "</select></label>",
      )
      .join("") +
    "<label>" +
    t("Shuffle seed", "洗牌种子") +
    '<input id="seed" inputmode="numeric" maxlength="12" value="' +
    draft.seed +
    '">' +
    btn("roll", "⚄") +
    "</label>" +
    btn("start", t("Deal cards  →", "开始发牌  →"), "gold full") +
    "</section></div>"
  );
}
function card(c, hand = false, selection=sel, prefix="c") {
  let r = G.rank(c),
    s = G.suit(c),
    w = G.wild(c, g.l),
    red = s === 1 || s === 3 || r === 16;
  let content =
    "<b>" +
    (r > 14 ? (r === 16 ? t("BJ", "大") : t("SJ", "小")) : rank(r)) +
    "<i>" +
    (symbols[s] || "★") +
    "</i></b><em>" +
    (w ? "✦" : symbols[s] || "★") +
    "</em>";
  let cls =
    "card " +
    (red ? "red " : "") +
    (w ? "wild " : r === g.l ? "level " : "") +
    (hand && selection.includes(c) ? "chosen" : "");
  return hand
    ? btn(
        prefix + c,
        content,
        cls,
        'aria-pressed="' +
          selection.includes(c) +
          '" aria-label="' +
          label(c) +
          (w ? t(" wild", " 逢人配") : "") +
          '"',
      )
    : '<span class="' + cls + '">' + content + "</span>";
}
let grouped = read("grouped") ?? true,
  editing = [],
  bundles = [];
function livePins() {
  return g.organizer?.num === g.num
    ? g.organizer.pins.filter((a) =>
        a.cards.every((c) => g.hands[0].includes(c)),
      )
    : [];
}
function hand() {
  if (!grouped || g.phase !== "play") return rankHand();
  bundles = organizeHand(G, g.hands[0], g.l, livePins());
  return (
    '<div class="bundles">' +
    bundles
      .map((a, i) => {
        const loose = a.t === "loose",
          title = loose ? t("Singles", "散牌") : action(a.t);
        const caption =
          (a.pinned ? "★ " : "") +
          title +
          (a.as?.length ? " ✦" + a.as.map(rank).join(",") : "");
        const picked = a.cards.every((c) => sel.includes(c));
        return (
          '<div class="bundle ' +
          (a.pinned ? "pinned" : a.b ? "power" : "") +
          '">' +
          (loose
            ? "<span>" + title + "</span>"
            : btn(
                "bundle" + i,
                caption,
                "tag",
                'title="' +
                  desc(a) +
                  '" aria-pressed="' +
                  picked +
                  '" ' +
                  (myTurn() ? "" : "disabled"),
              )) +
          "<div>" +
          a.cards.map((c) => card(c, true)).join("") +
          "</div></div>"
        );
      })
      .join("") +
    "</div>"
  );
}
function interpretations() {
  return editing.length < 2 ? [] : G.moves(editing, g.l, null, true);
}
function organizeBox() {
  const pins = livePins(),
    opts = interpretations();
  const overlap = pins.some((a) => a.cards.some((c) => editing.includes(c)));
  const scroll = modal.open ? modal.scrollTop : 0;
  openBox(
    t("Organize hand", "理牌"),
    '<div class="organize">' +
      btn(
        "layout",
        grouped
          ? t("Switch to rank order", "切换为按点数排列")
          : t("Show groups", "按牌型排列"),
      ) +
      "<p>" +
      t(
        "Pick cards to pin a combo. Tap a group name at the table to select it. Wild hearts stay free until pinned.",
        "选牌后固定牌组。牌桌上点击组名即可整组选牌。逢人配默认留作散牌。",
      ) +
      "</p>" +
      '<div class="picker">' +
      g.hands[0].map((c) => card(c, true, editing, "pick")).join("") +
      "</div>" +
      btn("unpick", t("Clear", "清空选择") + " · " + editing.length) +
      (overlap
        ? "<p>" +
          t("Saving replaces overlapping groups.", "保存将替换有重叠的牌组。") +
          "</p>"
        : "") +
      (opts.length
        ? opts
            .map((a, i) =>
              btn("pin" + i, t("★ Pin ", "★ 固定 ") + desc(a), "full"),
            )
            .join("")
        : editing.length
          ? "<p>" +
            t("Select a legal combination.", "请选择完整的合法牌型。") +
            "</p>"
          : "") +
      pins
        .map((a, i) =>
          btn(
            "free" + i,
            t("Unpin ", "取消固定 ") + desc(a) + " · " + names(a.cards),
            "full",
          ),
        )
        .join("") +
      btn("close", t("Done", "完成"), "full") +
      "</div>",
  );
  modal.scrollTop = scroll;
}
function organizeClick(id) {
  if (id === "organize") editing = sel.slice();
  else if (id.startsWith("pick")) {
    const c = +id.slice(4);
    editing = editing.includes(c)
      ? editing.filter((x) => x !== c)
      : [...editing, c];
  } else if (id === "unpick") editing = [];
  else {
    let pins = livePins();
    if (id === "layout") grouped = !grouped;
    else if (id.startsWith("free")) pins.splice(+id.slice(4), 1);
    else {
      const move = interpretations()[+id.slice(3)];
      pins = pins.filter((a) => !a.cards.some((c) => editing.includes(c)));
      pins.push(move);
      grouped = true;
      editing = [];
      sel = [];
    }
    g.organizer = { num: g.num, pins };
    write("grouped", grouped);
    save();
    draw();
  }
  organizeBox();
}
function rankHand() {
  let cards = g.hands[0],
    n = Math.ceil(
      cards.length / (innerWidth < 520 ? 10 : innerWidth < 900 ? 16 : 28),
    ),
    size = Math.ceil(cards.length / n);
  return Array.from({ length: n }, (_, i) => {
    let a = cards.slice(i * size, (i + 1) * size);
    return (
      '<div class="row" style="--n:' +
      a.length +
      '">' +
      a.map((c) => card(c, true)).join("") +
      "</div>"
    );
  }).join("");
}
// Settlement also assigns places to players still holding cards.
function place(i) {
  return g.hands[i].length ? 0 : g.finish.indexOf(i) + 1;
}
function medal(n) {
  const label = t(["1st", "2nd", "3rd", "4th"][n-1], ["头游", "二游", "三游", "末游"][n-1]);
  return `<span class="medal place-${n}" role="img" aria-label="${t("Finished · ", "已出完 · ")+label}"><span>${label}</span></span>`;
}
function seatBox(i) {
  const n = place(i);
  return (
    '<div class="seat p' + i +
    (n ? " finished" : !settling && g.turn === i && g.phase !== "end" ? " active" : "") +
    '">' + (n ? medal(n) : avatar(i)) +
    "<div>" + player(i) + "<small>" +
    (i === 2 ? t("Partner ", "搭档 ") : "") + g.hands[i].length +
    (n ? ' <span class="out-check" aria-hidden="true">✓</span>' : "") +
    "</small></div></div>"
  );
}
function display(a) {
  return (
    '<div class="pile" style="--n:' +
    a.cards.length +
    '">' +
    a.cards.map((c) => card(c)).join("") +
    "</div>"
  );
}
const myTurn = () => !settling && g && g.phase !== "end" && g.turn === 0;
function table() {
  const last = g.events.at(-1),
    me = myTurn(),
    end = g.phase === "end";
  const top = g.top;
  let info = end
    ? t("Deal complete", "本局已结束")
    : g.phase !== "play"
      ? player(g.turn) + " · " + action(g.phase)
      : top
        ? player(top.seat) + " · " + desc(top)
        : player(g.turn) + t(" leads", "领出");
  let msg = last
    ? player(last.seat) +
      " · " +
      desc(last.a) +
      (last.to !== undefined ? " → " + player(last.to) : "") +
      (last.relay !== undefined
        ? " → " + player(last.relay) + t(" leads", "领出")
        : "")
    : g.exempt
      ? t("Tribute waived", "抗贡")
      : t("Opening play", "首出");
  if (settling)
    info = end
      ? t("Deal complete", "本局结束")
      : player(g.turn) + t(" leads next", "下轮领出");
  if (!settling && last?.relay !== undefined)
    msg =
      last.top.seat === g.turn
        ? t("Won the round", "赢得本轮")
        : t("Partner takes the lead", "搭档接风");
  const options = me && sel.length ? G.choices(G.view(g), sel) : [];
  let status = sel.length
    ? options.length
      ? options.length > 1
        ? t("Choose meaning", "选择牌型")
        : desc(options[0])
      : t("No valid play", "不能这样出")
    : me
      ? g.phase === "give"
        ? t("Highest non-wild", "选最大非逢人配")
        : g.phase === "return"
          ? t("Return a low card", "选择还贡牌")
          : top
            ? t("Beat or pass", "压牌或过牌")
            : t("Choose a lead", "请选择首出牌")
      : "";
  return (
    '<div class="board"><div class="scores"><span>' +
    t("Deal ", "第 ") +
    g.num +
    t("", " 局") +
    "</span>" +
    [0, 1]
      .map(
        (i) =>
          '<span class="' +
          (i === g.active ? "lit" : "") +
          '">' +
          (i === g.active ? "◆ " : "") +
          team(i) +
          " <b>" +
          level(g.levels[i]) +
          "</b></span>",
      )
      .join("") +
    '<span class="lit">♥ ' +
    rank(g.l) +
    ' ✦</span></div><div class="felt">' +
    [1, 2, 3].map(seatBox).join("") +
    plays() +
    (!top && !settling
      ? '<div class="center"><strong>' +
        info +
        "</strong><small>" +
        msg +
        "</small></div>"
      : "") +
    "</div>" +
    '<div class="rack"><div class="line"><span class="my-count">' +
    (place(0) ? medal(place(0)) : "") +
    player(0) +
    " · " +
    g.hands[0].length +
    (place(0) ? t(" · Finished", " · 已出完") : "") +
    "</span><b>" +
    status +
    "</b>" +
    (g.phase==="play" && g.hands[0].length ? btn("organize",t("Organize","理牌")):"")+
    btn("speed", fast ? "2×" : "1×") +
    '</div><div class="hand">' +
    hand() +
    "</div><footer>" +
    (settling
      ? "<b>" + info + "</b>"
      : end
        ? btn("result", t("Results", "结算"), "gold")
        : me
          ? btn("hint", t("Hint", "建议")) +
            btn("clear", t("Clear", "重选")) +
            (top ? btn("pass", t("Pass", "过牌")) : "") +
            btn("play", action(g.phase), "gold")
          : "<span>" +
            player(g.turn) +
            t(" is thinking…", "思考中…") +
            "</span>") +
    "</footer></div></div>"
  );
}
function draw() {
  document.documentElement.lang = zh ? "zh-CN" : "en";
  app.className = g ? "playing" : "";
  document.body.classList.toggle("lotus", theme === "lotus");
  document.body.dataset.skin = theme;
  app.innerHTML = landscape(theme) + head() + (g ? table() : home());
}
function report(r) {
  const x = r.result;
  return (
    "<h3>" +
    r.finish.map(player).join(" → ") +
    "</h3>" +
    [0, 1]
      .map(
        (i) => team(i) + "　" + level(r.levels[i]) + " → " + level(x.next[i]),
      )
      .join("<br>") +
    "<p>" +
    (x.win !== null
      ? team(x.win) + t(" won at ace!", "打 A 成功，赢得比赛！")
      : x.failed
        ? team(r.active) +
          (r.levels[r.active] === 16
            ? t(" failed A3 and returns to 2.", "第三次打 A 失败，退回 2。")
            : t(" failed at ace.", "未能通过 A。"))
        : team(x.side) +
          t(" earned ", "升 ") +
          (5 - x.place) +
          t(" levels, capped at ace.", " 级，最高到 A。")) +
    "</p>"
  );
}
function result() {
  const over = g.result.win !== null;
  openBox(
    over ? t("Match complete", "比赛结束") : t("Deal complete", "本局结算"),
    report(g.history.at(-1)) +
      btn("review", t("Strategy review", "策略复盘"), "full") +
      btn("export", t("Export completed deals", "导出已完成牌局"), "full") +
      btn(
        over ? "home" : "next",
        over ? t("Lobby", "返回大厅") : t("Next deal →", "下一局 →"),
        "full gold",
      ),
  );
}
function record() {
  return { version: g.version, seed: g.seed, bots: g.bots, history: g.history };
}
function save() {
  if (g.phase === "end" && g.result.win !== null) {
    saved = null;
    write("live", null);
    write("archive", record());
  } else {
    saved = g;
    write("live", g);
  }
}
function tick() {
  clearTimeout(timer);
  draw();
  if (g.phase === "end") {
    save();
    tone(880);
    result();
    return;
  }
  if (myTurn()) {
    save();
    tone(640);
    return;
  }
  function run() {
    if (modal.open) {
      timer = setTimeout(run, 250);
      return;
    }
    G.step(g);
    tone(g.events.at(-1).a.t === "pass" ? 240 : 400);
    afterPlay();
  }
  timer = setTimeout(run, fast ? 310 : 900);
}
function commit(a) {
  if (!myTurn()) return;
  G.act(g, a);
  sel = [];
  tone();
  afterPlay();
}
function historyBox() {
  openBox(
    t("History", "记录"),
    (g.history.length
      ? btn("review", t("Strategy review", "策略复盘")) +
        btn("export", t("Export", "导出"))
      : "") +
      "<p>" +
      t("Deal ", "牌局 ") +
      g.num +
      " · " +
      g.seed +
      (g.exempt ? t(" · Tribute waived", " · 抗贡") : "") +
      "</p>" +
      g.events
        .slice()
        .reverse()
        .map(
          (e, i) =>
            "<p>" +
            (g.events.length - i) +
            " · " +
            player(e.seat) +
            (e.to !== undefined ? " → " + player(e.to) : "") +
            "　" +
            desc(e.a) +
            " " +
            names(e.a.cards) +
            "</p>",
        )
        .join(""),
  );
}
const moveText = (a) => "<b>" + desc(a) + "</b>　" + names(a.cards);
function advise(v, events) {
  const d = G.timing(v, events, 20);
  if (v.phase !== "play" || v.played.length < 60 || d.forecast) return d;
  // Show forecasts on request even when the planner kept its usual move.
  return {...d, forecast:G.learned.predict(v,G.learned.visible(events,v.l))};
}
function timingText(d,v) {
  const play = !!d.a.b;
  const bomb = play ? d.a : d.alt;
  const title = "<b>" + t("Bomb or pass?", "炸还是过？") + "</b><br>";
  if (!v) return title;
  const left = v.hand.filter(c=>!bomb.cards.includes(c));
  const before=G.inventory(v.hand,v.l), remaining=G.inventory(left,v.l);
  const reserve=remaining>0;
  const stock=t("Independent bombs if played", "若出炸弹，独立炸弹数") + " · " + before + " → " + remaining;
  const style=d.style ? difficulty(d.style)+" · " : "";
  const extra = bomb.t==="bomb" ? left.filter(c=>G.rank(c)===bomb.r).length : 0;
  const after = G.moves(left,v.l,null,true).length
    ? t("If the bomb holds, you can lead the rest in one play.", "若无人压过，余牌可以一手走完。")
    : reserve ? t("Another bomb would remain available.", "出完仍有炸弹可用。")
    : t("This would spend your last bomb.", "这会用掉最后一副炸弹。");
  const cost = extra
    ? t("This splits a group of "+(extra+bomb.cards.filter(c=>G.rank(c)===bomb.r).length)+" cards of rank "+rank(bomb.r)+", leaving "+extra+" behind.",
        "这会拆开手里的 "+rank(bomb.r)+"，还剩 "+extra+" 张。")
    : bomb.cards.some(c=>G.wild(c,v.l)) ? t("This uses a wild heart.", "这手要用逢人配。") : "";
  const who=player(v.top.seat);
  const context = v.counts[v.top.seat] ?
    t(who+" has "+v.counts[v.top.seat]+" cards left and leads again if everyone passes.",
      who+" 还剩 "+v.counts[v.top.seat]+" 张。若都过牌，将继续领出。") :
    t(who+" is out. Passing around gives the lead to their partner.",who+" 已走完。若都过牌，对方搭档将接风。");
  const tip = play ? t("Bomb to contest the lead now.", "现在出炸弹争夺牌权。") :
    t("Pass to keep the bomb for a later trick.", "先过牌，留炸弹等下一轮机会。");
  const pressure = d.style !== 17 || d.exit || d.threat || !v.counts[v.top.seat] ? "" :
    v.counts[v.top.seat] > 8
      ? t(" With more than eight cards left, there’s less urgency to stop them.", " 对方还剩超过八张，可以考虑留炸。")
      : t(" With eight or fewer cards left, taking the lead is more urgent.", " 对方只剩八张或更少，争夺牌权更紧迫。");
  return title + style + tip + " " + context + pressure + "<br>" + cost + " " + after + "<br>" + stock +
    "<br><small>"+t("Only this bomb and passing were compared.", "这里只比较了这一副炸弹与过牌。")+"</small>";
}
function why(d,v) {

  return (
    "<p>" +
    moveText(d.a) +
    "</p><p>" +
    (d.delta == null ? explain(d.reason) : timingText(d,v)) +
    (d.forecast ? "</p><hr><b>"+t("Forecast · estimates", "预测 · 估算概率")+"</b>"+
      d.forecast.risks.map(r=>"<p>"+player(r.seat)+" · "+
        t("Bomb ", "有炸弹 ")+Math.round(100*r.bomb)+"% · "+
        t("One-play finish on lead ", "领出时一手走完 ")+Math.round(100*r.finish)+"%</p>").join("")+
      t("Neither opponent can beat KK ", "双方对手都压不过对 K ")+Math.round(100*d.forecast.clear)+"%<p>" : "") +
    (d.evidence
      ? "<br>" +
        t("Unseen cards", "未见牌") +
        " " +
        Number(d.evidence.unseen) +
        " · " +
        t("Wild hearts", "逢人配") +
        " " +
        Number(d.evidence.unseenWilds) +
        "<br>" +
        t(
          "Higher ordinary strengths of this shape",
          "同牌型更高的普通点数种类",
        ) +
        " " +
        Number(d.evidence.higher) +
        " · " +
        (d.evidence.bombPossible
          ? t("A stronger bomb may exist", "可能有炸弹能压过")
          : t("No bomb can beat it", "没有炸弹能压过"))
      : "") +
    (d.reserve?.bomb
      ? "<br>" +
        t("One bomb still available", "保留的炸弹示例") +
        " · " +
        moveText(d.reserve.bomb)
      : "") +
    "</p>" +
    (d.alt
      ? "<hr><small>" +
        t("Alternative", "备选") +
        "</small><p>" +
        moveText(d.alt) +
        "</p>" +
        (d.delta == null ? explain(d.other) : "")
      : "") +
    "<p><small>" +
    t(
      "Other hands and future actions are unknown.",
      "其他手牌及之后的选择仍未知。",
    ) +
    "</small></p>"
  );
}
function showReview(data) {
  reviewData = data;
  dealNo = data.history.length - 1;
  seat = 2;
  phase = "play";
  idx = 0;
  review();
}
function select(id, options, val) {
  return (
    '<select id="' +
    id +
    '">' +
    options
      .map(
        ([k, v]) =>
          '<option value="' +
          k +
          '" ' +
          (k === val ? "selected" : "") +
          ">" +
          v +
          "</option>",
      )
      .join("") +
    "</select>"
  );
}
function review() {
  const r = reviewData.history[dealNo],
    list = r.events.filter(
      (e) => (seat < 0 || seat === e.seat) && (!phase || phase === e.phase),
    );
  idx = Math.max(0, Math.min(idx, list.length - 1));
  const e = list[idx];
  let body =
    '<div class="filters">' +
    select(
      "deal",
      reviewData.history.map((d, i) => [i, t("Deal ", "局 ") + d.num]),
      dealNo,
    ) +
    select(
      "seat",
      [[-1, t("All", "全部")], ...[0, 1, 2, 3].map((i) => [i, player(i)])],
      seat,
    ) +
    select(
      "phase",
      [
        ["", t("All", "全部")],
        ...["give", "return", "play"].map((p) => [p, action(p)]),
      ],
      phase,
    ) +
    "</div>";
  if (e) {
    const v = {
      ...e,
      turn: e.seat,
      played: G.seen(r.events.slice(0, r.events.indexOf(e))),
      l: r.l,
      levels: r.levels,
      active: r.active,
    };
    body +=
      '<div class="filters">' +
      btn("prev", "←") +
      '<input aria-label="Move" id="move" type="range" min="0" max="' +
      (list.length - 1) +
      '" value="' +
      idx +
      '">' +
      (idx + 1) +
      "/" +
      list.length +
      btn("forward", "→") +
      "</div><h3>" +
      player(e.seat) +
      " · " +
      action(e.phase) +
      "　♥ " +
      rank(r.l) +
      "</h3><p>" +
      names(e.hand) +
      "</p>" +
      (e.top
        ? "<small>" +
          t("To beat", "要压的牌") +
          " · " +
          player(e.top.seat) +
          " " +
          desc(e.top) +
          " " +
          names(e.top.cards) +
          "</small>"
        : "") +
      (e.why
        ? why(e.why,v)
        : "<p>" +
          t("You chose", "实际选择") +
          " · " +
          moveText(e.a) +
          "</p><h3>" +
          t("Retrospective advice", "复盘建议") +
          "</h3>" +
          why(advise(v,r.events.slice(0,r.events.indexOf(e))),v)) +
      "<details><summary>" +
      t("All hands at this point", "当时的全知视角") +
      "</summary>" +
      [0, 1, 2, 3]
        .map((i) => {
          const hand = r.deck.slice(i * 27, i * 27 + 27);
          for (const m of r.events) {
            if (m === e) break;
            if (m.seat === i)
              for (let c of m.a.cards) hand.splice(hand.indexOf(c), 1);
            if (m.to === i) hand.push(...m.a.cards);
          }
          return (
            "<p>" + player(i) + " · " + names(G.sorted(hand, r.l)) + "</p>"
          );
        })
        .join("") +
      "</details>";
  } else
    body +=
      "<p>" +
      t("No such decisions in this deal.", "本局没有此类决策。") +
      "</p>";
  openBox(
    t("Strategy review", "策略复盘"),
    body +
      "<details><summary>" +
      t("Later result", "后续结果") +
      "</summary>" +
      report(r) +
      "</details>" +
      btn("export", t("Export", "导出"), "full") +
      (g?.phase === "end"
        ? btn("result", t("Back to results", "返回结算"), "full")
        : ""),
  );
}
function start() {
  draft.seed ||= rand();
  g = G.create(draft.seed, draft.bots.slice());
  sel = [];
  tick();
}
document.oninput = (e) => {
  if (e.target.id === "seed")
    draft.seed = e.target.value = e.target.value.replace(/\D/g, "");
};
document.onchange = (e) => {
  const { id, value, dataset } = e.target;
  if (dataset.bot) {
    draft.bots[dataset.bot] = +value;
    return;
  }
  if (id === "seat") seat = +value;
  else if (id === "deal") dealNo = +value;
  else if (id === "phase") phase = value;
  else if (id !== "move") return;
  idx = id === "move" ? +value : 0;
  review();
};
document.onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const id = b.dataset.act,
    wasReview = !!$("#move") || !!$("#deal");
  if (id === "theme" || id === "sound") {
    if (id === "theme") {
      theme = b.dataset.theme;
      write("theme", theme);
      draw();
      modal
        .querySelectorAll(".tile")
        .forEach((tile) => tile.setAttribute("aria-pressed", tile === b));
    } else {
      sound = !sound;
      write("sound", sound);
      tone();
      b.setAttribute("aria-pressed", sound);
      b.querySelector("b").textContent = sound
        ? t("On", "开启")
        : t("Off", "关闭");
    }
    return;
  }
  if (/^(organize|layout|unpick|(pick|pin|free)\d+)$/.test(id)) return organizeClick(id);
  if (/^bundle\d+$/.test(id) && myTurn()) {
    const cards=bundles[+id.slice(6)].cards;
    sel=cards.every(c=>sel.includes(c))?[]:cards.slice();
    return draw();
  }
  if (modal.open) modal.close();
  if (id === "lang") {
    zh = !zh;
    write("zh", zh);
    draw();
  }
  if (id === "rules") openBox(t("Rules", "玩法规则"), rules[+zh]);
  if (id === "roll") {
    draft.seed = rand();
    draw();
  }
  if (id === "start") {
    tone(490);
    if (saved)
      openBox(
        t("Replace saved match?", "替换未完成的比赛？"),
        btn("replace", t("Start over", "重新开始"), "full gold"),
      );
    else start();
  }
  if (id === "replace") start();
  if (id === "resume") {
    g = saved;
    sel = [];
    tick();
  }
  if (id === "menu") settings();
  if (id === "home") {
    clearTimeout(timer);
    settling = false;
    save();
    g = null;
    draft.seed = rand();
    draw();
  }
  if (id === "speed") {
    fast = !fast;
    draw();
  }
  if (id === "result") result();
  if (id === "next") {
    G.next(g);
    sel = [];
    save();
    tick();
  }
  if (id === "log") historyBox();
  if (id === "review") showReview(record());
  if (id === "archive") {
    const recent = read("archive");
    if (!saved?.history.length && !recent)
      toast(t("Complete a deal to review it.", "打完一局即可复盘。"));
    else
      openBox(
        t("Review", "复盘"),
        (saved?.history.length
          ? btn(
              "ongoing",
              t("Current match", "当前比赛") + " · " + saved.seed,
              "full",
            )
          : "") +
          (recent
            ? btn(
                "recent",
                t("Last finished match", "上场比赛") + " · " + recent.seed,
                "full",
              )
            : ""),
      );
  }
  if (id === "ongoing") showReview(saved);
  if (id === "recent") showReview(read("archive"));
  if (id === "prev" || id === "forward") {
    idx += id === "prev" ? -1 : 1;
    review();
  }
  if (id === "export") {
    const data = wasReview ? reviewData : record(),
      el = document.createElement("a");
    el.download = "guandan-" + data.seed + ".json";
    el.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify({
            version: data.version,
            seed: data.seed,
            bots: data.bots,
            history: data.history,
          }),
        ],
        { type: "application/json" },
      ),
    );
    el.click();
    setTimeout(() => URL.revokeObjectURL(el.href), 2000);
  }
  if (!myTurn()) return;
  if (/^c\d+$/.test(id)) {
    const c = +id.slice(1);
    sel = sel.includes(c)
      ? sel.filter((k) => k !== c)
      : g.phase === "play"
        ? [...sel, c]
        : [c];
    draw();
  }
  if (id === "clear") {
    sel = [];
    draw();
  }
  if (id === "hint") {
    advice = advise(G.view(g),g.events);
    openBox(
      t("Advisor", "出牌建议"),
      why(advice,G.view(g)) +
        btn(
          "select",
          advice.a.cards.length
            ? t("Select cards", "选中建议牌")
            : t("Back to table", "返回牌桌"),
          "gold full",
        ),
    );
  }
  if (id === "select") {
    sel = advice.a.cards.slice();
    draw();
  }
  if (id === "pass" && g.top) commit({ t: "pass", cards: [] });
  if (id === "play") {
    const opts = G.choices(G.view(g), sel).filter((a) => a.t !== "pass");
    if (!opts.length)
      toast(
        g.phase === "play"
          ? g.top
            ? t(
                "Beat the same type or use a stronger bomb.",
                "请用同型大牌或更大的炸弹。",
              )
            : t("Select a valid opening combination.", "请选择合法的首出牌型。")
          : t(
              "Select an eligible card. Try Hint.",
              "请选择合规的牌，可查看建议。",
            ),
      );
    else if (opts.length === 1) commit(opts[0]);
    else
      openBox(
        t("Play as…", "选择牌型并打出"),
        "<p>" +
          names(sel) +
          "</p>" +
          opts.map((a, i) => btn("as" + i, desc(a), "full")).join(""),
      );
  }
  if (/^as\d+$/.test(id)) commit(G.choices(G.view(g), sel)[+id.slice(2)]);
};
window.addEventListener("pagehide", () => {
  if (g) save();
});
window.onresize = () => draw();
draw();
