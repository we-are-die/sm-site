// 홈 화면: 첫 화면 인트로 + 목초지 실험 + 죄수의 딜레마

// 첫 화면 인트로
//   .intro 구역을 스크롤한 정도(0~1)를 재서, 구간마다 CSS 변수를 0→1로 바꾼다.
//   구간 [시작, 끝]을 바꾸면 장면이 나오는 때가 달라진다. 실제 움직임은 css/home.css.
(function intro() {
  const box = document.querySelector("[data-intro]");
  if (!box) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.getElementById("photo-credits")?.remove();  // 사진을 안 보여 주므로 출처도 뺀다
    return;
  }

  // ---- 쏟아지는 신문 사진 ----
  //   img/photos/credits.js의 사진 가운데 몇 장을 골라, 화면을 격자로 나눈 칸마다 한 장씩 흩어 놓는다.
  //   늘 같은 배치가 나오도록 고정된 씨앗으로 섞는다.
  (function clips() {
    const holder = box.querySelector("[data-clips]");
    const all = Object.values(window.PHOTOS || {}).flat();
    if (!holder || !all.length) return;
    const narrow = innerWidth <= 700;
    const [COLS, ROWS] = narrow ? [3, 5] : [6, 4];
    const COUNT = narrow ? 14 : 24;
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pick = all.map(p => [rand(), p]).sort((a, b) => a[0] - b[0]).slice(0, COUNT).map(x => x[1]);
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

    holder.innerHTML = pick.map((p, i) => {
      const col = i % COLS, row = Math.floor(i / COLS) % ROWS;
      const x = (col + 0.5 + (rand() - 0.5) * 0.7) / COLS * 100;
      const y = (row + 0.5 + (rand() - 0.5) * 0.7) / ROWS * 100;
      // 가운데에서 바깥쪽으로 날아갈 방향과 거리
      const dx = x - 50, dy = y - 50, len = Math.hypot(dx, dy) || 1;
      const far = 70 + rand() * 30;
      const r = (rand() - 0.5) * 24;
      const style = [
        `--x:${x.toFixed(1)}%`, `--y:${y.toFixed(1)}%`,
        `--r:${r.toFixed(1)}deg`, `--r0:${(r + (rand() - 0.5) * 120).toFixed(0)}deg`,
        `--spin:${((rand() - 0.5) * 80).toFixed(0)}deg`,
        `--bx:${(dx / len * far).toFixed(1)}vmax`, `--by:${(dy / len * far).toFixed(1)}vmax`,
        `--delay:${(rand() * 1.6).toFixed(2)}s`,
        `z-index:${1 + Math.floor(rand() * COUNT)}`,
      ].join(";");
      const src = p.src.replace("img/photos/", "img/photos/thumbs/");
      return `<div class="clip" style="${style}"><div class="clip-in"><figure>` +
        `<img src="${esc(src)}" alt="" decoding="async"><figcaption>▲ ${esc(p.alt)}</figcaption></figure></div></div>`;
    }).join("");

    // 출처 목록: 쏟아지는 사진 + 장면 2 신문에 실린 사진
    const bySrc = Object.fromEntries([...all, ...(window.HOME_PHOTOS || [])].map(p => [p.src, p]));
    const sheetPhotos = [...document.querySelectorAll("img[data-credit]")].map(img => bySrc[img.dataset.credit]).filter(Boolean);
    const used = [...new Set([...sheetPhotos, ...pick])];
    const list = document.querySelector("[data-credits]");
    if (list) list.innerHTML = used.map(p =>
      `<li>${esc(p.alt)} · ${esc(p.by)} · <a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.license)}</a></li>`).join("");
  })();

  const STEPS = {
    // 장면 1 → 2
    bg:   [0.00, 1.00],  // 배경 신문이 느리게 밀림 (패럴랙스)
    hint: [0.00, 0.05],  // "아래로 스크롤" 사라짐
    blow: [0.03, 0.24],  // 사진들이 바깥으로 흩어짐
    m:    [0.05, 0.22],  // 제목 띠가 위로 빠짐
    s:    [0.14, 0.38],  // 왼쪽 신문(질서)이 날아옴
    s2:   [0.20, 0.44],  // 오른쪽 신문(붕괴)이 날아옴
    t:    [0.30, 0.46],  // 헤드라인이 떠오름
    d:    [0.34, 0.54],  // 그래프 첫 선
    d2:   [0.42, 0.60],  // 두 번째 선과 만나는 점
    // 장면 2 → 3
    k:    [0.64, 0.80],  // 아래에서 먹색이 차오름
    q:    [0.72, 0.86],  // 질문과 두 색 막대
    w:    [0.82, 0.94],  // '차이'에 형광펜
  };
  // 오른쪽 점 세 개: 이 진행도를 넘으면 다음 장면
  const SCENES = [0.14, 0.64];
  // 관성: 매 프레임 목표의 이만큼씩 따라간다 (1이면 관성 없음)
  const FOLLOW = 0.16;

  const clamp01 = x => Math.min(1, Math.max(0, x));
  const ease = x => 1 - Math.pow(1 - x, 3);
  const stage = box.firstElementChild;
  let shown = null, running = false;

  function target() {
    const r = box.getBoundingClientRect();
    const stickTop = parseFloat(getComputedStyle(stage).top) || 0;  // 메뉴 높이(64px) 아래에 붙음
    return clamp01((stickTop - r.top) / Math.max(1, r.height - stage.offsetHeight));
  }

  function paint(p) {
    for (const [name, [a, b]] of Object.entries(STEPS)) {
      box.style.setProperty("--" + name, ease(clamp01((p - a) / (b - a))).toFixed(4));
    }
    box.dataset.scene = 1 + SCENES.filter(x => p >= x).length;
  }

  function frame() {
    const goal = target();
    shown += (goal - shown) * FOLLOW;
    if (Math.abs(goal - shown) < 0.0005) shown = goal;
    paint(shown);
    running = shown !== goal;
    if (running) requestAnimationFrame(frame);
  }
  const wake = () => { if (!running) { running = true; requestAnimationFrame(frame); } };

  shown = target();          // 처음에는 관성 없이 바로 맞춘다 (새로고침해서 중간에 있어도)
  if (shown > 0.02) box.classList.add("no-pour");  // 중간에서 열었으면 사진이 떨어지는 장면은 건너뛴다
  paint(shown);
  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", wake);

  // ---- 스페이스바로 한 장면씩 천천히 넘기기 ----
  //   인트로 안에서 스페이스(뒤로는 Shift+스페이스)를 누르면 브라우저의 한 화면 점프 대신
  //   다음 멈춤 지점까지 STEP_MS 동안 천천히 스크롤한다. 마지막 멈춤은 다음 구역(두 장면)의 시작.
  const STOPS = [0, 0.60, 0.95, "next"];  // 사진 더미 → 신문 두 장 → 질문과 형광펜 → 다음 구역
  const STEP_MS = 1400;
  const easeInOut = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  let anim = null;  // { to, stop }

  function stopY(stop) {
    const stickTop = parseFloat(getComputedStyle(stage).top) || 0;
    const boxTop = box.getBoundingClientRect().top + scrollY - stickTop;
    const run = box.offsetHeight - stage.offsetHeight;
    return Math.round(stop === "next" ? boxTop + box.offsetHeight : boxTop + stop * run);
  }

  function glide(to, done) {
    const from = scrollY, start = performance.now();
    const me = anim = { to };
    (function tick(now) {
      if (anim !== me) return;
      const x = Math.min(1, (now - start) / STEP_MS);
      scrollTo({ top: from + (to - from) * easeInOut(x), behavior: "instant" });
      if (x < 1) requestAnimationFrame(tick); else { anim = null; done?.(); }
    })(start);
  }

  addEventListener("keydown", e => {
    if (e.key !== " " && e.code !== "Space") return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // 버튼·입력칸에서 누른 스페이스는 원래대로 (버튼 누르기, 글자 입력)
    if (e.target.closest?.("input, textarea, select, button, a, [contenteditable], summary")) return;

    const now = anim ? anim.to : scrollY;           // 넘어가는 중에 또 누르면 그다음 장면으로
    const ys = STOPS.map(stopY);
    const back = e.shiftKey;
    if (!back && now >= ys[ys.length - 1] - 2) return;  // 인트로를 지났으면 브라우저 기본 동작
    if (back && (now <= ys[0] + 2 || now > ys[ys.length - 1] + 2)) return;

    const next = back
      ? [...ys].reverse().find(y => y < now - 2)
      : ys.find(y => y > now + 2);
    if (next === undefined) return;
    e.preventDefault();
    glide(next);
  });
  // 넘어가는 중에 휠·터치로 직접 스크롤하면 바로 멈춘다
  for (const t of ["wheel", "touchstart", "mousedown"]) addEventListener(t, () => { anim = null; }, { passive: true });

  // ---- 자동 넘김 ----
  //   맨 위에서 페이지를 열면 장면마다 HOLD_MS만큼 머문 뒤 저절로 다음 멈춤 지점으로 넘어간다.
  //   첫 장면은 사진이 다 떨어진 뒤(POUR_MS)부터 머문다. 마지막에는 다음 구역까지 내려가고 멈춘다.
  //   보는 사람이 휠·터치·클릭·키보드를 건드리면 그 순간 자동 넘김은 끝난다. 끄려면 AUTO = false.
  const AUTO = true;
  const HOLD_MS = 1200;
  const POUR_MS = 2600;  // 사진 떨어지는 시간: 가장 늦은 사진 1.6초 + 떨어지는 동안 0.95초
  let autoTimer = 0, autoOn = false;

  function stopAuto() {
    if (!autoOn) return;
    autoOn = false;
    clearTimeout(autoTimer);
    anim = null;
  }
  function autoFrom(i) {
    if (!autoOn || i >= STOPS.length) { autoOn = false; return; }
    autoTimer = setTimeout(() => {
      if (!autoOn) return;
      glide(stopY(STOPS[i]), () => autoFrom(i + 1));
    }, HOLD_MS);
  }
  if (AUTO && shown <= 0.02) {
    autoOn = true;
    autoTimer = setTimeout(() => autoFrom(1), POUR_MS);  // 사진이 다 떨어진 뒤부터 첫 장면이 HOLD_MS 머문다
    for (const t of ["wheel", "touchstart", "mousedown", "keydown"]) addEventListener(t, stopAuto, { passive: true, capture: true });
  }
})();

// 목초지 모형 (단순화)
//   양 한 마리가 풀 1을 먹고 돈 1을 번다. 풀이 모자라면 양 수에 비례해서 나눠 먹는다.
//   남은 풀은 해마다 0.5 × 풀 × (1 − 풀/최대치) 만큼 다시 자란다 (절반일 때 가장 빨리). 가뭄인 해에는 절반만 자란다.
//   규칙 네 가지: free 규칙 없음 / trust 말로 한 약속 / fine 지킴이와 벌금 / own 땅 나누기
(function pasture() {
  const g = document.querySelector("[data-game]");
  if (!g) return;
  const $ = s => g.querySelector(s);
  const YEARS = 20, MAX = 100, GROW = 0.5, MOST = 10, PROMISE = 3;
  const DROUGHT = [8, 15];            // 가뭄이 드는 해
  const FINE = 2, GUARD = 0.5;        // 넘은 양 1마리마다 내는 벌금, 해마다 내는 지킴이 품삯
  const FENCE = 5, TRUST_BACK = 2;    // 울타리 값, 믿음이 돌아오는 데 걸리는 해
  const NAMES = { free: "규칙 없음", trust: "말로 한 약속", fine: "지킴이와 벌금", own: "땅 나누기" };
  const results = {};
  const slider = $("[data-sheep]");
  let st, timer;

  const r1 = n => Math.round(n * 10) / 10;

  // ---- 들판의 양: 풀어 놓은 수만큼 양이 들판에 나타나 좌우로 살살 흔들린다 ----
  //   자리 36칸(9열 x 4줄)을 섞어 두고, 3칸마다 한 칸은 '내 양' 자리, 나머지는 다른 목동들 양 자리.
  const flockBox = $("[data-flock]");
  const SHEEP_SVG = '<svg viewBox="0 0 46 34"><g stroke="#2b2620" stroke-width="2.6" stroke-linecap="round"><path d="M15 23v9M21 24v8M29 24v8M34 23v9"/></g>' +
    '<g class="wool"><circle cx="15" cy="17" r="7"/><circle cx="22" cy="12.5" r="8"/><circle cx="30" cy="13.5" r="7.5"/><circle cx="35" cy="19" r="6"/><circle cx="23" cy="20" r="8.5"/><circle cx="13.5" cy="21" r="5.5"/></g>' +
    '<ellipse cx="8" cy="15" rx="5.2" ry="6.4" fill="#2b2620"/><ellipse cx="5" cy="10.5" rx="2.6" ry="1.4" fill="#2b2620" transform="rotate(-25 5 10.5)"/><circle cx="6.4" cy="14" r="1.1" fill="#fffdf7"/></svg>';
  const slots = (() => {
    let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const cells = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++)
      cells.push({ x: 2 + (c + 0.15 + rnd() * 0.7) * 10, y: 14 + (r + 0.1 + rnd() * 0.6) * 19, flip: rnd() < .5, delay: -rnd() * 3, speed: 2.2 + rnd() * 1.4 });
    for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    return { mine: cells.filter((_, i) => i % 3 === 0), other: cells.filter((_, i) => i % 3 !== 0) };
  })();
  const herd = { mine: [], other: [] };

  // ---- 풀밭: 풀 덩어리 여러 개로 덮어 두고, 풀이 줄면 양 가까운 곳부터 파먹혀 흙이 드러난다 ----
  //   다시 자라면 마지막에 먹힌 덩어리부터 돌아온다.
  const grassBox = $("[data-grass]");
  const tufts = (() => {
    let seed = 29; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const COLS = 30, ROWS = 10, spots = [...slots.mine, ...slots.other], list = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const x = (c + 0.5 + (rnd() - .5) * .6) / COLS * 100, y = (r + 0.5 + (rnd() - .5) * .6) / ROWS * 100;
      const near = Math.min(...spots.map(s => Math.hypot((s.x - x) * 1.6, s.y - y)));  // 들판이 가로로 길어서 x를 늘려 잰다
      const el = document.createElement("i");
      const w = 5 + rnd() * 2.5;
      el.style.cssText = `left:${x}%;top:${y}%;width:${w}%;--rot:${Math.round(rnd() * 360)}deg;--d:${(rnd() * .5).toFixed(2)}s;` +
        `border-radius:${40 + rnd() * 20}% ${40 + rnd() * 20}% ${40 + rnd() * 20}% ${40 + rnd() * 20}%`;
      list.push({ el, order: near + rnd() * 12 });
    }
    list.sort((a, b) => a.order - b.order);   // 앞쪽일수록 먼저 먹힌다
    list.slice().reverse().forEach(t => grassBox.append(t.el));
    return list.map(t => t.el);
  })();
  function drawGrass() {
    const eaten = Math.round(tufts.length * (1 - st.grass / st.cap));
    tufts.forEach((el, i) => el.classList.toggle("eaten", i < eaten));
    grassBox.style.filter = `saturate(${0.45 + 0.55 * st.grass / st.cap})`;
  }
  function placeSheep(kind, n) {
    const list = herd[kind];
    while (list.length < n && list.length < slots[kind].length) {
      const c = slots[kind][list.length], el = document.createElement("div");
      el.className = "sheep " + kind;
      el.style.cssText = `left:${c.x}%;top:${c.y}%;z-index:${Math.round(c.y)};--dl:${c.delay}s;--sp:${c.speed}s`;
      el.innerHTML = `<div class="sheep-body${c.flip ? " flip" : ""}">${SHEEP_SVG}</div>`;
      flockBox.append(el); list.push(el);
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("in")));
    }
    while (list.length > n) {
      const el = list.pop(); el.classList.remove("in");
      setTimeout(() => el.remove(), 350);
    }
  }
  function drawFlock() {
    const mine = Number(slider.value), own = st.mode === "own";
    const other = own ? 0 : st.other * 3;
    const gone = st.grass === 0;
    placeSheep("mine", gone ? 0 : mine);
    placeSheep("other", gone ? 0 : other);
    flockBox.classList.toggle("hungry", st.grass < st.cap * 0.3);
    $("[data-k-mine]").textContent = mine;
    $("[data-k-other]").textContent = own ? "각자 땅에 3마리씩" : other;
  }

  // 올해 먹을 풀과 다시 자랄 풀을 미리 계산한다
  function forecast() {
    const mine = Number(slider.value);
    const want = st.mode === "own" ? mine : mine + st.other * 3;
    const eaten = Math.min(want, st.grass), left = st.grass - eaten;
    const dry = DROUGHT.includes(st.year + 1);
    const grow = left > 0.5 ? GROW * left * (1 - left / st.cap) * (dry ? 0.5 : 1) : 0;
    return { mine, want, eaten, grow, dry, after: left > 0.5 ? left + grow : 0 };
  }

  function drawBalance() {
    const f = forecast(), top = st.mode === "own" ? 10 : 40;
    $("[data-eat]").style.setProperty("--w", Math.min(1, f.want / top));
    $("[data-grow]").style.setProperty("--w", Math.min(1, f.grow / top));
    $("[data-eat-n]").textContent = r1(f.want);
    $("[data-grow-n]").textContent = r1(f.grow);
    const v = $("[data-verdict]"), net = f.grow - f.eaten;
    let text, tone = "";
    if (st.over) text = st.grass ? "20년이 끝났습니다." : "풀이 바닥나서 다시 자라지 않습니다.";
    else if (f.after === 0) { text = "올해 풀이 바닥납니다."; tone = "bad"; }
    else if (net >= -0.5) { text = "먹는 만큼 다시 자랍니다. 풀밭이 유지됩니다."; tone = "good"; }
    else if (f.after > st.cap * 0.5) text = `풀이 ${r1(-net)} 줄지만 아직 넉넉합니다.`;
    else { text = `자라는 것보다 ${r1(-net)} 더 먹습니다. 계속 이러면 풀밭이 사라집니다.`; tone = "bad"; }
    v.textContent = (f.dry && !st.over ? "올해는 가뭄입니다. " : "") + text;
    v.className = tone;
  }

  function drawResults() {
    $("[data-results]").innerHTML = Object.keys(NAMES).map(k => {
      const r = results[k], now = k === st.mode ? ' class="now"' : "";
      return `<tr${now}><th scope="row">${NAMES[k]}</th>` + (r
        ? `<td class="${r.dead ? "bad" : "good"}">${r.dead ? r.dead + "년 만에 사라짐" : "20년 버팀"}</td><td>${r.grass}</td><td>${r.mine}</td><td>${r.all}</td>`
        : '<td class="muted" colspan="4">아직 해 보지 않았습니다</td>') + "</tr>";
    }).join("");
    $("[data-lesson]").hidden = Object.keys(results).length < 4;
  }

  const START = {
    free: "모두 3마리로 시작합니다. 규칙이 없으니 다른 목동들은 해마다 양을 늘립니다. 당신은 몇 마리를 풀겠습니까?",
    trust: "모두 3마리까지만 풀기로 약속했습니다. 지키는지 검사하는 사람은 없습니다. 약속을 지키겠습니까?",
    fine: "지킴이가 양을 셉니다. 3마리를 넘기면 벌금이 더 큽니다. 그래도 더 풀겠습니까?",
    own: "풀 25가 자라는 내 땅이 생겼습니다. 아끼면 내 풀이 남고, 욕심내면 내 풀만 사라집니다.",
  };
  const DEAD = {
    free: "규칙이 없으면 내가 아껴도 남이 먹어 치웁니다. 코뿔소와 같은 결말입니다.",
    trust: "약속이 깨지자 모두가 앞다투어 양을 늘렸습니다.",
    fine: "벌금을 내면서까지 너무 많이 풀었습니다.",
    own: "내 땅만 망가졌고, 손해도 모두 내 몫입니다.",
  };
  const ALIVE = {
    free: "규칙 없이 버텼습니다.",
    trust: "돈이 들지 않는 약속만으로 풀밭을 지켰습니다. 서로 믿었기 때문입니다.",
    fine: "지킴이 품삯은 들었지만, 어기면 손해라서 모두 지켰습니다.",
    own: "스웨덴 숲의 주인처럼, 내 것이라서 아꼈습니다.",
  };

  function stopAuto() {
    clearInterval(timer); timer = 0;
    $("[data-auto]").textContent = "끝까지 보내기";
  }

  function reset() {
    stopAuto();
    const mode = st ? st.mode : "free", own = mode === "own";
    st = { mode, year: 0, cap: own ? MAX / 4 : MAX, grass: own ? MAX / 4 : MAX, other: PROMISE,
      mine: own ? -FENCE : 0, all: own ? -FENCE * 4 : 0, broken: false, kept: 0, over: false };
    $("[data-log]").innerHTML = "";
    say(START[mode]);
    $("[data-step]").disabled = $("[data-auto]").disabled = false;
    draw();
  }

  function say(text, tone) {
    const m = $("[data-msg]");
    m.textContent = text;
    m.className = "game-msg" + (tone ? " " + tone : "");
  }

  function draw() {
    $("[data-year]").textContent = st.over ? "끝" : `${st.year + 1}년째`;
    $("[data-left-label]").textContent = st.mode === "own" ? "내 땅의 풀" : "남은 풀";
    $("[data-left]").textContent = r1(st.grass);
    $("[data-mine]").textContent = r1(st.mine);
    $("[data-all]").textContent = r1(st.all);
    drawGrass();
    $("[data-sheep-out]").textContent = slider.value;
    drawFlock();
    drawBalance();
    drawResults();
  }

  function step() {
    if (st.over) return;
    const f = forecast(), { mine } = f, own = st.mode === "own", over = Math.max(0, mine - PROMISE), notes = [];
    const before = st.other;
    st.mine += f.want ? mine * f.eaten / f.want : 0;
    st.all += f.eaten + (own ? PROMISE * 3 : 0);
    st.grass = f.after;
    st.year++;
    if (f.dry) notes.push("가뭄이 들어 풀이 절반만 자랐습니다.");

    // 규칙마다 달라지는 부분
    if (st.mode === "fine") {
      st.mine -= GUARD + over * FINE;
      st.all -= GUARD * 4;
      if (over) notes.push(`${over}마리를 넘겨 벌금 ${over * FINE}을 냈습니다. 더 번 돈보다 큽니다.`);
    } else if (st.mode === "free") {
      st.other = Math.min(MOST, Math.max(st.other + 1, mine));
      if (st.other > before) notes.push(`다른 목동들이 내년에는 ${st.other}마리씩 풉니다.`);
    } else if (st.mode === "trust") {
      if (over) {
        if (!st.broken) notes.push("약속을 깬 것을 다들 알아챘습니다.");
        st.broken = true; st.kept = 0;
        st.other = Math.min(MOST, Math.max(st.other + 1, mine));
        notes.push(`다른 목동들도 내년에는 ${st.other}마리씩 풉니다.`);
      } else if (st.broken) {
        if (++st.kept >= TRUST_BACK) {
          st.broken = false; st.other = PROMISE;
          notes.push("2년 동안 약속을 지키자 믿음이 돌아왔습니다. 모두 다시 3마리만 풉니다.");
        } else {
          st.other = Math.min(MOST, st.other + 1);
          notes.push("약속을 지켰지만 아직 아무도 믿지 않습니다. 한 해 더 지켜야 합니다.");
        }
      }
    }

    const li = document.createElement("li");
    li.textContent = `${st.year}년: 내 양 ${mine}마리, 다른 목동 ${own ? PROMISE : before}마리씩 → 풀 ${r1(f.eaten)} 먹음, ${r1(f.grow)} 다시 자람, 남은 풀 ${r1(st.grass)}`;
    $("[data-log]").prepend(li);

    const dead = st.grass === 0;
    if (dead || st.year >= YEARS) {
      st.over = true;
      stopAuto();
      results[st.mode] = { dead: dead ? st.year : 0, grass: `${r1(st.grass)} / ${st.cap}`, mine: r1(st.mine), all: r1(st.all) };
      say(dead
        ? `${st.year}년 만에 ${own ? "내 땅의 풀이" : "풀밭이"} 사라졌습니다. ${DEAD[st.mode]}`
        : `20년을 버텼습니다. ${ALIVE[st.mode]}`, dead ? "bad" : "good");
      $("[data-step]").disabled = $("[data-auto]").disabled = true;
    } else {
      const low = st.grass < st.cap * 0.3;
      if (low) notes.push("풀이 눈에 띄게 줄었습니다.");
      say(notes.join(" ") || "한 해가 지났습니다. 다음 해에는 몇 마리를 풀겠습니까?", low || over && !own ? "bad" : "");
    }
    draw();
  }

  g.querySelectorAll("[data-mode]").forEach(btn => btn.addEventListener("click", () => {
    g.querySelectorAll("[data-mode]").forEach(b => b.setAttribute("aria-checked", b === btn));
    st.mode = btn.dataset.mode;
    reset();
  }));
  slider.addEventListener("input", draw);
  $("[data-step]").addEventListener("click", () => { stopAuto(); step(); });
  $("[data-auto]").addEventListener("click", () => {
    if (timer) return stopAuto();
    $("[data-auto]").textContent = "멈추기";
    timer = setInterval(step, 600);
    step();
  });
  $("[data-reset]").addEventListener("click", reset);
  reset();
})();

// 죄수의 딜레마: 상대의 선택에 따라 내 결과를 보여 준다 (『벌거벗은 경제학』 2장의 설명 그대로, 형량은 말로만)
(function dilemma() {
  // 갈림길 그림: 상대의 선택 → 나의 선택 → 결과. 두 갈래를 다 보면 결론(.pd-end)이 나온다.
  const tree = document.querySelector("[data-pd]");
  if (!tree) return;
  const pd = tree.closest(".pd"), msg = pd.querySelector("[data-pd-msg]");
  const end = document.querySelector("[data-pd-end]");
  const BETTER = { silent: "confess", confess: "confess" };   // 상대가 무엇을 하든 자백이 유리
  const MSG = {
    silent: "상대가 침묵한다면, 나는 자백하는 쪽이 유리합니다. 나 혼자 풀려나기 때문입니다.",
    confess: "상대가 자백한다면, 나도 자백해야 나 혼자 무거운 벌을 받지 않습니다.",
  };
  const seen = new Set();
  if (end) end.hidden = true;
  msg.textContent = "상대의 선택 두 가지를 모두 눌러 보십시오.";

  // 선: 상자 사이를 잇는 곡선을 SVG로 그린다 (화면 크기가 바뀌면 다시 그림)
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "t-lines"); svg.setAttribute("aria-hidden", "true");
  tree.prepend(svg);
  const root = tree.querySelector(".t-root > span");
  const links = [];
  tree.querySelectorAll(".t-branch").forEach(br => {
    const pick = br.querySelector(".t-pick");
    links.push({ from: root, to: pick, branch: br.dataset.branch });
    br.querySelectorAll(".t-leaf").forEach(leaf => links.push({ from: pick, to: leaf, branch: br.dataset.branch, me: leaf.dataset.me }));
  });
  links.forEach(l => { l.path = document.createElementNS(NS, "path"); l.path.setAttribute("pathLength", "1"); svg.append(l.path); });
  function layout() {
    const box = tree.getBoundingClientRect();
    svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
    for (const l of links) {
      const a = l.from.getBoundingClientRect(), b = l.to.getBoundingClientRect();
      const side = b.left > a.right - 4;   // 오른쪽으로 이어지면 옆에서, 아니면 아래로
      const x1 = side ? a.right : a.left + a.width / 2, y1 = side ? a.top + a.height / 2 : a.bottom;
      const x2 = side ? b.left : b.left + b.width / 2, y2 = side ? b.top + b.height / 2 : b.top;
      const X1 = x1 - box.left, Y1 = y1 - box.top, X2 = x2 - box.left, Y2 = y2 - box.top;
      // 옆으로 이어지면 부드러운 곡선, 아래로 이어지면(좁은 화면) 왼쪽에서 내려와 꺾이는 선
      const ex = a.left + 18 - box.left, ey = b.top + b.height / 2 - box.top, bx = b.left - box.left;
      l.path.setAttribute("d", side
        ? `M${X1},${Y1} C${(X1 + X2) / 2},${Y1} ${(X1 + X2) / 2},${Y2} ${X2},${Y2}`
        : `M${ex},${Y1} V${ey - 10} Q${ex},${ey} ${ex + 10},${ey} H${bx}`);
    }
  }
  addEventListener("resize", layout);
  if (document.fonts) document.fonts.ready.then(layout);
  layout();

  function choose(other) {
    seen.add(other);
    tree.dataset.other = other;
    tree.querySelectorAll(".t-branch").forEach(br => {
      const on = br.dataset.branch === other;
      br.classList.toggle("on", on);
      br.classList.toggle("seen", seen.has(br.dataset.branch));
      br.querySelector(".t-pick").setAttribute("aria-pressed", on);
      br.querySelectorAll(".t-leaf").forEach(leaf => leaf.classList.toggle("better", leaf.dataset.me === BETTER[br.dataset.branch]));
    });
    for (const l of links) {
      l.path.classList.toggle("on", l.branch === other && (!l.me || l.me === BETTER[other]));
      l.path.classList.toggle("soft", l.branch === other && l.me && l.me !== BETTER[other]);
    }
    let text = MSG[other];
    if (seen.size === 2) {
      text += " 어느 쪽이든 자백이 유리하니, 결국 둘 다 자백합니다.";
      tree.classList.add("done");
      if (end) end.hidden = false;
    }
    msg.textContent = text;
    layout();
  }
  tree.querySelectorAll("[data-other]").forEach(btn => btn.addEventListener("click", () => choose(btn.dataset.other)));
})();

/* ---------- 인트로 아래: 화면에 들어오면 떠오르기 ----------
   [data-reveal]이 화면에 들어오면 .in을 붙인다(css/home.css). JS가 없거나 움직임 줄이기면 처음부터 다 보인다.
   [data-count]는 화면에 들어올 때마다 숫자가 자릿수별로 차르륵 굴러 올라가고 막대가 자란다
   (data-delay ms 뒤에 시작). 화면 밖으로 완전히 나가면 처음으로 되돌려 다시 재생할 준비를 한다. */
(function reveal() {
  const items = document.querySelectorAll("[data-reveal]");
  if (!items.length || !("IntersectionObserver" in window)) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.documentElement.classList.add("reveal-on");

  // ---------- 숫자 굴리기 ----------
  const EASE = "cubic-bezier(.16, .84, .3, 1)";
  const SPIN = 1300, STEP = 170;   // 한 자리가 도는 시간, 다음 자리가 멈추기까지의 간격(ms)

  function reset(box) {
    box.getAnimations({ subtree: true }).forEach(a => a.cancel());
    box.querySelectorAll("b[data-to]").forEach(b => { b.textContent = "0"; });
    box.querySelectorAll(".stat-row i").forEach(i => {
      i.style.transition = "none"; i.style.transform = "scaleX(0)";
    });
  }

  function roll(b) {
    const text = (+b.dataset.to).toLocaleString("ko-KR");
    const delay = +(b.dataset.delay || 200);
    const h = b.getBoundingClientRect().height;   // 줄 높이를 그대로 써서 화면이 흔들리지 않게
    const line = document.createElement("span");
    line.setAttribute("aria-hidden", "true");
    line.style.cssText = `display:inline-flex;height:${h}px;line-height:${h}px;overflow:hidden;vertical-align:top;font-size:inherit;color:inherit`;
    // .stat-row span의 작은 회색 글씨 규칙이 숫자에 걸리지 않게 b의 모양을 그대로 물려받는다
    const mk = () => { const s = document.createElement("span"); s.style.cssText = "display:block;font-size:inherit;color:inherit"; return s; };
    let n = 0, last;
    for (const ch of text) {
      const cell = mk();
      line.appendChild(cell);
      if (ch === ",") { cell.textContent = ch; continue; }
      const turns = 10 + 10 * Math.min(n, 2) + +ch;   // 뒤 자리일수록 더 많이 돈다
      for (let k = 0; k <= turns; k++) {
        const d = mk();
        d.textContent = k % 10;
        cell.appendChild(d);
      }
      last = cell.animate(
        [{ transform: "translateY(0)" }, { transform: `translateY(${-turns * h}px)` }],
        { duration: SPIN + n * STEP, delay, easing: EASE, fill: "both" });
      n++;
    }
    b.replaceChildren(line);
    last.onfinish = () => { b.textContent = text; };   // 다 돌면 보통 글자로 되돌린다
  }

  function play(box) {
    box.querySelectorAll(".stat-row").forEach(row => {
      const bar = row.querySelector("i"), b = row.querySelector("b[data-to]");
      if (!bar || !b) return;
      roll(b);
      bar.animate([{ transform: "scaleX(0)" }, { transform: `scaleX(${getComputedStyle(bar).getPropertyValue("--w")})` }],
        { duration: SPIN + 300, delay: +(b.dataset.delay || 200), easing: EASE, fill: "both" });
    });
  }

  const boxes = document.querySelectorAll("[data-count]");
  boxes.forEach(reset);
  const playing = new WeakSet();
  const ioCount = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (e.intersectionRatio >= 0.6 && !playing.has(e.target)) { playing.add(e.target); play(e.target); }
      else if (!e.isIntersecting && playing.has(e.target)) { playing.delete(e.target); reset(e.target); }
    }
  }, { threshold: [0, 0.6] });
  boxes.forEach(box => ioCount.observe(box));

  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("in");
      io.unobserve(e.target);
    }
  }, { rootMargin: "0px 0px -12% 0px", threshold: 0.15 });
  items.forEach(el => io.observe(el));
})();
