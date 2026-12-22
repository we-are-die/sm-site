// =========================================================
// 마스코트: 웃는 동전
// 오른쪽 아래에 떠 있다가, 누르면 동전 던지듯 한 바퀴 뒤집히며 말풍선으로 말합니다.
// 대사는 아래 PAGE_LINES(페이지별 첫마디)와 TIPS(돌아가며 하는 말)만 고치면 됩니다.
// 모양과 움직임은 css/site.css의 "마스코트" 부분에 있습니다.
// =========================================================
(function () {
  const PAGE_LINES = {
    "index.html": "안녕하세요! 저는 S.M의 동전입니다. S.M은 Selfish Market, '이기적인 시장'이라는 뜻입니다. 모두 자기 이익만 좇는데 어떻게 질서가 생길까요?",
    "dictionary.html": "모르는 경제 용어가 있으면 검색해 보십시오. 뜻부터 실제 사례까지 차례로 읽을 수 있습니다.",
    "cards.html": "카드 한 장에 개념 하나! 옆으로 넘기며 가볍게 읽어 보십시오.",
    "helper.html": "점선 친 용어를 눌러 보십시오. 밑줄을 긋고 댓글로 묻는 도우미입니다.",
    "about.html": "S.M이 한 학기 동안 무엇을 읽고 어떻게 탐구했는지 정리한 곳입니다.",
  };

  const TIPS = [
    "저 같은 동전 하나도 어딘가에 쓰면 다른 데는 못 씁니다. 그때 포기한 것 중 가장 큰 가치가 기회비용입니다.",
    "지금 저를 누르느라 쓴 시간도 기회비용입니다!",
    "물가가 오르면 저 하나로 살 수 있는 물건이 줄어듭니다. 이것을 인플레이션이라고 합니다.",
    "저를 은행에 맡기면 이자가 붙고, 그 이자에 또 이자가 붙습니다. 이것을 복리라고 합니다.",
    "다 같이 쓰는 풀밭은 금방 사라지기 쉽습니다. 홈 4면에서 직접 양을 풀어 보십시오.",
    "둘 다 입을 다물면 둘 다 좋은데, 결국 둘 다 자백하게 됩니다. 홈 5면의 죄수의 딜레마를 해 보십시오.",
    "사람들은 인센티브에 반응합니다. 컵 보증금을 돌려준다고 하면 컵을 반납하는 사람이 늘어납니다.",
    "각자 잘하는 일을 나눠 맡고 바꾸면 둘 다 이득입니다. 이것을 비교우위라고 합니다.",
    "줄이 긴 식당이 더 맛있어 보이지요? 남을 따라 하는 마음도 시장을 움직입니다.",
  ];

  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const page = location.pathname.split("/").pop() || "index.html";

  // ---------- 그림 (SVG) ----------
  const svg = `
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <g class="m-arm m-arm-l"><path d="M24 66 Q15 70 13 80"/></g>
      <g class="m-arm m-arm-r"><path d="M92 64 Q101 60 103 50"/></g>
      <g class="m-coin">
        <circle class="m-edge" cx="62" cy="62" r="36"/>
        <circle class="m-face-bg" cx="58" cy="60" r="36"/>
        <circle class="m-ring" cx="58" cy="60" r="28"/>
        <path class="m-shine" d="M36 34 Q42 26 52 24"/>
        <g class="m-eyes"><circle cx="50" cy="56" r="2.8"/><circle cx="66" cy="56" r="2.8"/></g>
        <path class="m-mouth" d="M54 62 Q58 66 62 62"/>
        <ellipse class="m-cheek" cx="41" cy="63" rx="3.8" ry="2.3"/>
        <ellipse class="m-cheek" cx="75" cy="63" rx="3.8" ry="2.3"/>
      </g>
    </svg>`;

  // ---------- 화면에 넣기 ----------
  const root = document.createElement("div");
  root.className = "mascot";
  root.innerHTML = `
    <div class="m-bubble" role="status" aria-live="polite" hidden></div>
    <button type="button" class="m-btn" aria-label="동전에게 말 걸기">${svg}</button>`;
  document.body.appendChild(root);

  const btn = root.querySelector(".m-btn");
  const bubble = root.querySelector(".m-bubble");
  let hideTimer, lineCount = 0, lastTip = -1;

  function nextLine() {
    lineCount++;
    if (lineCount === 1 && PAGE_LINES[page]) return PAGE_LINES[page];
    let i;
    do { i = Math.floor(Math.random() * TIPS.length); } while (TIPS.length > 1 && i === lastTip);
    lastTip = i;
    return TIPS[i];
  }

  function say(text) {
    clearTimeout(hideTimer);
    bubble.textContent = text;
    bubble.hidden = false;
    bubble.classList.remove("show");
    void bubble.offsetWidth;          // 애니메이션 다시 시작
    bubble.classList.add("show");
    // 글 길이에 맞춰 3~8초 보여 주기
    const ms = Math.min(8000, Math.max(3000, 1500 + text.length * 70));
    hideTimer = setTimeout(() => { bubble.classList.remove("show"); bubble.hidden = true; }, ms);
  }

  btn.addEventListener("click", () => {
    if (!still) {
      root.classList.remove("flip");
      void root.offsetWidth;          // 연달아 눌러도 처음부터 다시
      root.classList.add("flip");
    }
    say(nextLine());
  });
  root.addEventListener("animationend", (e) => {
    if (e.animationName === "m-flip") root.classList.remove("flip");
  });
  bubble.addEventListener("click", () => { clearTimeout(hideTimer); bubble.hidden = true; });

  // ---------- 스크롤하면 느리게 따라오기 ----------
  // 스크롤한 만큼 페이지와 함께 밀려났다가, 원래 자리(오른쪽 아래)로 천천히 돌아옵니다.
  // 떨림 방지: 스크롤 이벤트에서는 밀린 양만 모아 두고, 화면을 그리는 순간(requestAnimationFrame)에
  // "밀리기 + 돌아오기"를 한 번에 계산해 한 번만 움직입니다.
  if (!still) {
    let offset = 0;            // 제자리에서 떨어진 거리(px). 음수 = 위로 밀림
    let pending = 0;           // 아직 반영 안 한 스크롤 양
    let lastY = window.scrollY, lastT = 0, raf = 0;
    const limitUp = () => -(innerHeight + 40);
    const limitDown = () => root.offsetHeight + 40;
    // 돌아오는 빠르기: 가까우면 빨리(약 0.1초), 화면 밖까지 밀리면 천천히(약 0.8초 단위로 줄어듦)
    const tau = (d) => 0.08 + 0.7 * Math.pow(Math.min(1, d / Math.max(1, innerHeight)), 0.6);
    root.style.willChange = "transform";

    function frame(now) {
      const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 1 / 60;
      lastT = now;
      offset = Math.max(limitUp(), Math.min(limitDown(), offset + pending));
      pending = 0;
      offset *= Math.exp(-dt / tau(Math.abs(offset)));
      if (Math.abs(offset) < 0.4) {
        offset = 0; root.style.transform = ""; raf = 0; lastT = 0;
        return;
      }
      root.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
      raf = requestAnimationFrame(frame);
    }

    window.addEventListener("scroll", () => {
      const y = window.scrollY;
      pending -= y - lastY;
      lastY = y;
      if (!raf) raf = requestAnimationFrame(frame);
    }, { passive: true });
  }

  // 처음 들어온 방문자에게만 한 번 "눌러 보십시오!" 힌트
  try {
    if (!sessionStorage.getItem("sm-mascot-hint")) {
      sessionStorage.setItem("sm-mascot-hint", "1");
      setTimeout(() => { if (bubble.hidden) say("저를 눌러 보십시오!"); }, 1800);
    }
  } catch (e) { /* 저장소를 못 쓰는 환경에서는 힌트 생략 */ }
})();
