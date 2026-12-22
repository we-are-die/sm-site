// 홈 화면: 목초지 실험 + 죄수의 딜레마
// 목초지 모형 (단순화)
//   풀 최대치 100. 양 한 마리가 풀 1을 먹고 돈 1을 번다.
//   풀이 모자라면 양 수에 비례해서 나눠 먹는다.
//   남은 풀은 해마다 0.5 × 풀 × (1 − 풀/100) 만큼 다시 자란다 (풀이 50일 때 가장 빨리 자람).
(function pasture() {
  const g = document.querySelector("[data-game]");
  if (!g) return;
  const $ = s => g.querySelector(s);
  const YEARS = 12, MAX = 100, GROW = 0.5, GREEDY = 8, PROMISE = 3;
  const slider = $("[data-sheep]");
  let st;

  const r1 = n => Math.round(n * 10) / 10;

  function reset() {
    st = { year: 0, grass: MAX, mine: 0, all: 0, broken: false, over: false, mode: st ? st.mode : "free" };
    $("[data-log]").innerHTML = "";
    say(st.mode === "free"
      ? "다른 세 목동은 해마다 8마리씩 풀어요. 당신은 몇 마리를 풀까요?"
      : "모두 3마리까지만 풀기로 약속했어요. 약속을 지킬지는 당신의 선택이에요.");
    $("[data-step]").disabled = false;
    draw();
  }

  function say(text, tone) {
    const m = $("[data-msg]");
    m.textContent = text;
    m.className = "game-msg" + (tone ? " " + tone : "");
  }

  function draw() {
    $("[data-year]").textContent = st.over ? "끝" : `${st.year + 1}년째`;
    $("[data-left]").textContent = r1(st.grass);
    $("[data-mine]").textContent = r1(st.mine);
    $("[data-all]").textContent = r1(st.all);
    const grass = $("[data-grass]");
    grass.style.height = (st.grass / MAX * 100) + "%";
    grass.style.filter = `saturate(${0.3 + 0.7 * st.grass / MAX})`;
    $("[data-sheep-out]").textContent = slider.value;
  }

  function step() {
    if (st.over) return;
    const mine = Number(slider.value);
    const other = st.mode === "rule" && !st.broken ? PROMISE : GREEDY;
    const demand = mine + other * 3;
    const eaten = Math.min(demand, st.grass);
    const share = demand ? eaten / demand : 0;
    st.mine += mine * share;
    st.all += eaten;
    st.grass -= eaten;
    const grow = st.grass > 0.5 ? GROW * st.grass * (1 - st.grass / MAX) : 0;
    if (st.grass <= 0.5) st.grass = 0;
    st.grass = Math.min(MAX, st.grass + grow);
    st.year++;

    const li = document.createElement("li");
    li.textContent = `${st.year}년: 내 양 ${mine}마리, 다른 목동 ${other}마리씩 → 풀 ${r1(eaten)} 먹음, ${r1(grow)} 다시 자람, 남은 풀 ${r1(st.grass)}`;
    $("[data-log]").prepend(li);

    let note = "";
    if (st.mode === "rule" && !st.broken && mine > PROMISE) {
      st.broken = true;
      note = "다른 목동들이 당신이 약속을 깬 것을 알아챘어요. 내년부터 그들도 8마리씩 풉니다. ";
    }

    if (st.grass === 0) {
      st.over = true;
      say(`${note}${st.year}년 만에 목초지가 사라졌어요. 이제 아무도 양을 키울 수 없어요. 내가 번 돈은 ${r1(st.mine)}.`, "bad");
    } else if (st.year >= YEARS) {
      st.over = true;
      say(`${note}12년을 버텼어요! 풀은 ${r1(st.grass)} 남았고, 내가 번 돈은 ${r1(st.mine)}, 마을 전체는 ${r1(st.all)}이에요.`, "good");
    } else if (note) {
      say(note, "bad");
    } else if (st.grass < 30) {
      say("풀이 눈에 띄게 줄고 있어요. 남이 가져가기 전에 내가 더 가져갈까요, 아니면 아낄까요?", "bad");
    } else {
      say("한 해가 지났어요. 다음 해에는 몇 마리를 풀까요?");
    }
    if (st.over) $("[data-step]").disabled = true;
    draw();
  }

  g.querySelectorAll("[data-mode]").forEach(btn => btn.addEventListener("click", () => {
    g.querySelectorAll("[data-mode]").forEach(b => b.setAttribute("aria-checked", b === btn));
    st.mode = btn.dataset.mode;
    reset();
  }));
  slider.addEventListener("input", draw);
  $("[data-step]").addEventListener("click", step);
  $("[data-reset]").addEventListener("click", reset);
  reset();
})();

// 죄수의 딜레마: 상대의 선택에 따라 내 결과를 보여 준다 (『벌거벗은 경제학』 2장의 설명 그대로, 형량은 말로만)
(function dilemma() {
  const box = document.querySelector("[data-pd]");
  if (!box) return;
  const OUT = {
    silent:  { silent: ["둘 다 가벼운 벌", 2], confess: ["나만 무거운 벌", 0] },
    confess: { silent: ["나는 풀려남", 3], confess: ["둘 다 꽤 무거운 벌", 1] },
  };
  // OUT[나][상대] = [결과, 나에게 좋은 정도]
  const MSG = {
    silent: "상대가 입을 다문다면, 나는 자백해서 풀려나는 편이 유리해요.",
    confess: "상대가 자백한다면, 나도 자백해야 혼자 무거운 벌을 받지 않아요.",
  };
  function show(other) {
    box.querySelectorAll(".pd-cell").forEach(cell => {
      const [text] = OUT[cell.dataset.me][other];
      cell.querySelector("[data-out]").textContent = text;
      const better = OUT[cell.dataset.me][other][1] > OUT[cell.dataset.me === "silent" ? "confess" : "silent"][other][1];
      cell.classList.toggle("better", better);
    });
    document.querySelector("[data-pd-msg]").textContent = MSG[other];
  }
  document.querySelectorAll("[data-other]").forEach(btn => btn.addEventListener("click", () => {
    document.querySelectorAll("[data-other]").forEach(b => b.setAttribute("aria-checked", b === btn));
    show(btn.dataset.other);
  }));
  show("silent");
})();
