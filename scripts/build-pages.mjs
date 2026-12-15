import { writeFileSync, mkdirSync } from "node:fs";
import { RAW_A } from "../src/data/pack-a.ts";
import { RAW_B } from "../src/data/pack-b.ts";

const DIR = {
  乾: "西北",
  坎: "北",
  艮: "東北",
  震: "東",
  巽: "東南",
  離: "南",
  坤: "西南",
  兌: "西",
};

const BITS = {
  乾: "111",
  兌: "110",
  離: "101",
  震: "100",
  巽: "011",
  坎: "010",
  艮: "001",
  坤: "000",
};

const hexagrams = [...RAW_A, ...RAW_B].map((row, index) => ({
  id: index + 1,
  symbol: String.fromCodePoint(0x4dc0 + index),
  direction: DIR[row.upper],
  ...row,
}));

const data = JSON.stringify(hexagrams).replace(/</g, "\\u003c");

const html = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>易經六十四卦</title>
  <meta name="description" content="六爻轉盤。抽出後顯示卦辭、彖曰、象曰、爻辭與白話文。" />
  <style>
    :root {
      --bg: #14110c;
      --surface: #241c14;
      --fg: #f3ead7;
      --muted: #b5a48a;
      --primary: #c6a15b;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--fg);
      font-family: "Songti TC", "Noto Serif TC", serif;
    }
    button { cursor: pointer; font: inherit; }
    main { max-width: 48rem; margin: 0 auto; padding: 1.5rem 1rem 3rem; }
    header { text-align: center; margin-bottom: 1.25rem; }
    .kicker { color: var(--primary); letter-spacing: 0.2em; font-size: 0.875rem; }
    h1 { font-size: 1.875rem; font-weight: 500; margin: 0.5rem 0 0; }
    .sub, .motto { font-size: 0.875rem; line-height: 1.6; }
    .sub { color: var(--muted); }
    .motto { color: var(--primary); }
    .go {
      display: block;
      margin: 0 auto 1.25rem;
      min-height: 2.75rem;
      border: 0;
      border-radius: 999px;
      background: var(--primary);
      color: var(--bg);
      padding: 0.75rem 2.5rem;
      font-size: 1rem;
    }
    .go:disabled { opacity: 0.5; }
    .card {
      border: 1px solid color-mix(in srgb, var(--primary) 40%, transparent);
      background: var(--surface);
      border-radius: 1rem;
      padding: 1.25rem;
    }
    h2 { text-align: center; color: var(--primary); font-size: 1.25rem; font-weight: 500; margin: 0 0 1rem; }
    .line { display: flex; align-items: center; gap: 0.75rem; padding: 0.25rem 0.5rem; }
    .line.on { background: color-mix(in srgb, var(--primary) 15%, transparent); border-radius: 0.5rem; }
    .pos { width: 3.5rem; text-align: right; color: var(--muted); font-size: 0.75rem; flex: none; }
    .mark { width: 6rem; flex: none; }
    .bar, .half { display: block; height: 0.75rem; border-radius: 2px; background: var(--primary); }
    .ghost { background: color-mix(in srgb, var(--primary) 25%, transparent); }
    .split { display: flex; justify-content: space-between; }
    .half { width: 2.5rem; }
    .yao { flex: 1; font-size: 0.875rem; line-height: 1.6; }
    .read { margin-top: 1.5rem; border-top: 1px solid color-mix(in srgb, var(--primary) 30%, transparent); padding-top: 1rem; }
    .who { text-align: center; }
    .label { margin: 1rem 0 0; color: var(--muted); font-size: 0.75rem; letter-spacing: 0.15em; }
    details { margin-top: 2rem; }
    summary { color: var(--primary); font-size: 0.875rem; cursor: pointer; }
    .grid { margin-top: 0.75rem; display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.5rem; }
    @media (min-width: 640px) { .grid { grid-template-columns: repeat(8, 1fr); } }
    .gua {
      min-height: 2.75rem;
      border: 1px solid color-mix(in srgb, var(--primary) 30%, transparent);
      background: var(--surface);
      color: var(--fg);
      border-radius: 0.5rem;
      padding: 0.5rem 0.25rem;
      font-size: 0.75rem;
    }
    .sym { display: block; font-size: 1rem; line-height: 1; }
  </style>
</head>
<body>
  <main>
    <header>
      <p class="kicker">周易</p>
      <h1>六爻轉盤</h1>
      <p class="sub">由上到下六爻：最上是上爻，最下是初爻。</p>
      <p class="motto">莫問靈不靈，逢時掛自明</p>
    </header>
    <button class="go" id="go" type="button">演算開始</button>
    <section class="card" id="card">
      <h2 id="status">六爻尚未落下</h2>
      <div id="lines" aria-label="六爻，由上到下"></div>
      <div id="read"></div>
    </section>
    <details>
      <summary>六十四卦目錄</summary>
      <div class="grid" id="catalog"></div>
    </details>
  </main>
  <script>
    const HEX = ${data};
    const BITS = ${JSON.stringify(BITS)};
    const POS = ["上爻", "五爻", "四爻", "三爻", "二爻", "初爻"];
    const linesEl = document.getElementById("lines");
    const statusEl = document.getElementById("status");
    const readEl = document.getElementById("read");
    const go = document.getElementById("go");
    let timers = [];
    let spinning = false;

    function bitsOf(gua) {
      return (BITS[gua.lower] + BITS[gua.upper]).split("").map((bit) => bit === "1").reverse();
    }
    function textsOf(gua) { return gua.lines.slice().reverse(); }
    function pick() {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return HEX[buf[0] % HEX.length];
    }
    function mark(yang) {
      if (yang === null) return '<span class="bar ghost"></span>';
      if (yang) return '<span class="bar"></span>';
      return '<span class="split"><span class="half"></span><span class="half"></span></span>';
    }
    function draw(flags, texts, active) {
      linesEl.innerHTML = POS.map((pos, i) =>
        '<div class="line' + (i === active ? " on" : "") + '"><div class="pos">' + pos +
        '</div><div class="mark">' + mark(flags[i]) + '</div><p class="yao">' +
        (texts[i] || "") + "</p></div>"
      ).join("");
    }
    function block(label, text) {
      return text ? '<p class="label">' + label + '</p><p>' + text + "</p>" : "";
    }
    function showReading(gua) {
      readEl.innerHTML = '<div class="read"><p class="who">' + gua.name + "卦　上卦" + gua.upper +
        "，下卦" + gua.lower + "</p>" +
        block("方位（上卦，後天八卦）", gua.direction) +
        block("卦辭", gua.judgment) +
        block("彖曰", gua.tuan) +
        block("象曰", gua.xiang) +
        block("白話文", gua.plain) +
        block("用爻", gua.extra) +
        "</div>";
    }
    function reveal(gua) {
      timers.forEach((id) => { clearTimeout(id); clearInterval(id); });
      timers = [];
      spinning = false;
      go.disabled = false;
      go.textContent = "演算開始";
      statusEl.textContent = "第 " + gua.id + " 卦 · " + gua.name + " " + gua.symbol;
      draw(bitsOf(gua), textsOf(gua), null);
      showReading(gua);
    }
    function spin() {
      if (spinning) return;
      const gua = pick();
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        reveal(gua);
        return;
      }
      const target = bitsOf(gua);
      const answer = textsOf(gua);
      const order = [5, 4, 3, 2, 1, 0];
      const names = ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"];
      const flags = [null, null, null, null, null, null];
      const texts = ["", "", "", "", "", ""];
      timers.forEach((id) => { clearTimeout(id); clearInterval(id); });
      timers = [];
      spinning = true;
      go.disabled = true;
      go.textContent = "演算中";
      readEl.innerHTML = "";
      statusEl.textContent = "演算開始";
      draw(flags, texts, null);
      order.forEach((line, step) => {
        const start = setTimeout(() => {
          statusEl.textContent = "正在演算" + names[step];
          let flips = 0;
          const flip = setInterval(() => {
            flips += 1;
            const done = flips >= 5;
            flags[line] = done ? target[line] : Math.random() < 0.5;
            if (done) texts[line] = answer[line];
            draw(flags, texts, done ? null : line);
            if (!done) return;
            clearInterval(flip);
            if (step === 5) reveal(gua);
          }, 90);
          timers.push(flip);
        }, step * 720);
        timers.push(start);
      });
    }
    draw([null, null, null, null, null, null], ["", "", "", "", "", ""], null);
    go.addEventListener("click", spin);
    document.getElementById("catalog").innerHTML = HEX.map((gua) =>
      '<button class="gua" type="button" data-id="' + gua.id + '"><span class="sym">' +
      gua.symbol + "</span>" + gua.name + "</button>"
    ).join("");
    document.getElementById("catalog").addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button || spinning) return;
      reveal(HEX[Number(button.dataset.id) - 1]);
    });
  </script>
</body>
</html>
`;

mkdirSync("docs", { recursive: true });
writeFileSync("docs/index.html", html);
writeFileSync("docs/.nojekyll", "");
console.log("wrote docs/index.html", html.length);
