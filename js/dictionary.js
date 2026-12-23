// 경제용어 사전 화면
// 주소: #기회비용 → 용어 화면 / #분야/거시 → 거시 목록 / #주제/탄력성 → 그 주제만 / 비어 있으면 미시 목록
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const norm = s => String(s || "").toLowerCase().replace(/[\s·()'’\-]/g, "");
  const href = t => "#" + encodeURIComponent(t);

  // 같은 이름이 두 번 나오면 먼저 나온 것만 남긴다
  const seen = new Set();
  // 팀이 읽은 책에서만 나온 용어는 뺀다
  const DROP = new Set(["청지기직"]);
  const TERMS = window.TERMS.filter(x => x && x.t && !DROP.has(x.t) && !seen.has(norm(x.t)) && seen.add(norm(x.t)));
  const FIELDS = window.FIELDS;
  const PHOTOS = window.PHOTOS || {};
  const GRAPHS = window.GRAPHS || {};

  // 이름 찾기 표: 용어 이름, 다른 이름, 영어
  const byName = new Map();
  const put = (k, x) => { const n = norm(k); if (n && !byName.has(n)) byName.set(n, x); };
  TERMS.forEach(x => put(x.t, x));
  TERMS.forEach(x => (x.alias || []).forEach(a => put(a, x)));
  Object.entries(window.ALIASES || {}).forEach(([k, v]) => { const x = byName.get(norm(v)); if (x) put(k, x); });
  TERMS.forEach(x => put(x.en, x));
  const find = s => byName.get(norm(s)) || null;

  // 화면의 '다른 이름'에서 뺄 말: 뜻이 다르거나, 더 넓거나 좁거나, 비유인 말.
  // 검색에는 계속 걸린다. 띄어쓰기만 다른 이름도 화면에서는 뺀다.
  const HIDE = {
    "합리적인 사람": ["합리적 선택"], "한계적 변화": ["한계적 사고", "한계"], "특화": ["분업"],
    "실증적 주장": ["실증적 분석"], "규범적 주장": ["규범적 분석"], "인플레이션": ["물가", "물가상승"],
    "총수입": ["총지출", "매출액"], "무임승차자": ["무임승차 문제"], "선택 설계자": ["선택 설계"],
    "생애주기": ["생애주기 가설"], "실업": ["실직"], "재무": ["금융"], "인덱스펀드": ["ETF"],
    "법정지급준비율": ["지급준비제도"], "총수요곡선": ["총수요"], "총공급곡선": ["총공급"],
    "제로 하한": ["제로금리", "유동성 함정"], "따라잡기 효과": ["수렴"], "사회보장세": ["사회보험료"],
    "경직적 임금이론": ["임금 경직성"], "경직적 가격이론": ["가격 경직성"],
    "유인": ["동기"], "생산성": ["노동생산성"], "경제모형": ["모형"], "청지기직": ["청지기 윤리"],
    "오염배출권 거래": ["탄소배출권"], "정액세": ["인두세"], "개인소득세": ["종합소득세"],
    "소비세": ["부가가치세"], "행정 부담": ["납세 협력 비용"], "차별": ["임금차별", "노동시장 차별"],
    "금융중개기관": ["금융기관"], "뮤추얼펀드": ["펀드"], "불황": ["대공황"], "명목환율": ["환율"],
    "승수효과": ["승수"], "내향적 정책": ["보호주의 정책", "수입대체 정책"],
    "외향적 정책": ["개방 정책", "수출주도 정책"], "준칙 대 재량": ["준칙", "재량", "정책 준칙"],
    "자동 시스템과 반성 시스템": ["자동 시스템", "반성 시스템"],
    "상충관계": ["공짜 점심"], "맞대응 전략": ["눈에는 눈"]
  };
  const shownAlias = x => {
    const hide = new Set((HIDE[x.t] || []).map(norm));
    return (x.alias || []).filter(a => !hide.has(norm(a)) && norm(a) !== norm(x.t));
  };
  window.__HIDE = HIDE;

  const fieldOf = x => FIELDS.find(f => f.key === x.big) || FIELDS[0];
  const inCat = c => TERMS.filter(x => x.cat === c);

  // ---------- 목록 ----------
  let field = "미시", tag = "", query = "";
  const lists = { fields: $("fields"), tags: $("tags"), list: $("list") };

  function drawFields() {
    lists.fields.innerHTML = FIELDS.map(f =>
      `<button role="tab" aria-selected="${f.key === field}" data-field="${f.key}">${f.name}<span class="en">${f.en}</span></button>`).join("");
    const f = FIELDS.find(f => f.key === field);
    $("field-about").textContent = f.about;
    lists.tags.innerHTML = `<a class="tag" href="#분야/${f.key}" aria-pressed="${!tag}">전체</a>` +
      f.cats.filter(c => inCat(c).length).map(c => `<a class="tag" href="#주제/${encodeURIComponent(c)}" aria-pressed="${tag === c}">#${esc(c)}</a>`).join("");
  }

  const item = x => `<a class="item" href="${href(x.t)}"><b>${esc(x.t)}</b><span class="en">${esc(x.en)}</span><p>${esc(x.one)}</p></a>`;

  function drawList() {
    let html = "", n = 0;
    if (query) {
      const q = norm(query);
      const hits = TERMS.filter(x => [x.t, x.en, (x.alias || []).join(" "), x.one, x.d].some(v => norm(v).includes(q)));
      n = hits.length;
      html = hits.length ? `<div class="items">${hits.map(item).join("")}</div>`
        : `<p class="empty">"${esc(query)}"(이)가 들어간 용어가 아직 없습니다. 다른 말로 찾아보십시오.</p>`;
      $("count").textContent = `"${query}" 검색 결과 ${n}개`;
    } else {
      const f = FIELDS.find(f => f.key === field);
      const cats = tag ? [tag] : f.cats;
      cats.forEach(c => {
        const xs = inCat(c);
        if (!xs.length) return;
        n += xs.length;
        html += `<h2 class="group-title">#${esc(c)}</h2><div class="items">${xs.map(item).join("")}</div>`;
      });
      $("count").textContent = `${tag ? "#" + tag : f.name} 용어 ${n}개`;
    }
    lists.list.innerHTML = html;
  }

  lists.fields.addEventListener("click", e => {
    const b = e.target.closest("[data-field]");
    if (b) location.hash = "분야/" + b.dataset.field;
  });

  // ---------- 용어 화면 ----------
  // 표지: 용어와 맞는 사진이 있으면 사진(js/photo-map.js), 없으면 신문 제목 같은 글자 표지
  const PHOTO_BY_SRC = {};
  Object.values(PHOTOS).forEach(list => list.forEach(p => { PHOTO_BY_SRC[p.src] = p; }));
  function photoFor(x) {
    const p = PHOTO_BY_SRC[(window.PHOTO_MAP || {})[x.t]];
    if (!p) {
      const f = fieldOf(x);
      return `<div class="textcover">
        <p class="tc-kicker"><b><a href="#분야/${f.key}">${esc(f.name)}</a></b><a href="#주제/${encodeURIComponent(x.cat)}">#${esc(x.cat)}</a><em>S.M 경제용어 사전</em></p>
        <h1 class="tc-head">${esc(x.t)}</h1>
        <p class="tc-en">${esc(x.en)}${shownAlias(x).length ? ` · 다른 이름: ${shownAlias(x).map(esc).join(", ")}` : ""}</p>
      </div>`;
    }
    return `<img src="${esc(p.src)}" alt="${esc(p.alt || x.cat)}" loading="eager">
      <figcaption>사진: ${esc(p.by)} · <a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.license)}</a> · 위키미디어 공용</figcaption>`;
  }

  function showTerm(x) {
    const f = fieldOf(x);
    const p = (window.PLUS || {})[x.t] || {};
    const steps = [];
    const link = t => { const y = find(t); return y && y !== x ? `<a href="${href(y.t)}">${esc(y.t)}</a>` : esc(t); };

    const v = (window.V3 || {})[x.t] || {};
    // 01 궁금증: 질문 하나
    const ask = v.ask || (p.talk && p.talk[0] && p.talk[0][1]);
    if (ask) steps.push(["궁금증", `<div class="talk"><div class="say q"><span class="who">질문</span><p>${esc(ask)}</p></div></div>`]);
    // 02 핵심 정의 (+ 그래프, 수식)
    const g = x.graph && GRAPHS[x.graph];
    steps.push(["핵심 정의", `<p class="one">${esc(x.one)}</p><p>${esc(p.easy || x.d)}</p>` +
      (g ? `<figure class="graph"><figcaption>그래프로 보기: ${esc(g.title)}</figcaption>${g.svg()}` +
        (x.graphNote ? `<div class="read"><b>그래프 읽는 법</b>${esc(x.graphNote)}</div>` : "") + `</figure>` : "") +
      (x.math ? `<p class="math">${esc(x.math)}</p>` : "")]);
    // 03 비슷한 개념과 비교
    if ((p.vs || []).length) steps.push(["비슷한 개념과 비교", p.vs.map(c =>
      `<div class="vs"><p class="vs-head"><b>${esc(x.t)}</b><span>↔</span><b>${link(c.t)}</b></p><p>${esc(c.diff)}</p></div>`).join("")]);
    // 04 실제 사례 (소제목별)
    const cases = (v.cases || []).length ? v.cases : (p.life || []).map(b => ({ h: "", b }));
    if (cases.length) steps.push(["실제 사례", cases.map(c =>
      `<div class="case">${c.h ? `<h3>${esc(c.h)}</h3>` : ""}<p>${esc(c.b)}</p></div>`).join("")]);
    // 05 판단 기준 (마무리)
    if ((v.judge || []).length) steps.push(["판단 기준", `<ul class="judge">${v.judge.map(j => `<li>${esc(j)}</li>`).join("")}</ul>`]);

    // 관련 용어 (번호 없이 끝에)
    const rel = (x.rel || []).map(find).filter((y, i, a) => y && y !== x && a.indexOf(y) === i);
    const relHtml = rel.length ? `<div class="rels"><span class="rels-label">관련 용어</span>${rel.map(y => `<a class="tag" href="${href(y.t)}">${esc(y.t)}</a>`).join("")}</div>` : "";

    const same = inCat(x.cat), i = same.indexOf(x);
    const prev = same[i - 1], next = same[i + 1];

    $("term").innerHTML = `
      <nav class="crumbs" aria-label="위치"><a href="#분야/${f.key}">경제용어 사전</a> › <a href="#분야/${f.key}">${f.name}</a> › <a href="#주제/${encodeURIComponent(x.cat)}">#${esc(x.cat)}</a></nav>
      <figure class="cover">${photoFor(x)}</figure>
      <div class="term-body">
        <header class="term-head">
          <h1>${esc(x.t)}</h1>
          <p class="en">${esc(x.en)}${shownAlias(x).length ? ` · 다른 이름: ${shownAlias(x).map(esc).join(", ")}` : ""}</p>
          <p class="hash"><a href="#분야/${f.key}">#${f.name}</a><a href="#주제/${encodeURIComponent(x.cat)}">#${esc(x.cat)}</a></p>
        </header>
        ${steps.map((s, k) => `<section class="step"><h2><span class="no">${String(k + 1).padStart(2, "0")}</span>${s[0]}</h2>${s[1]}</section>`).join("")}
        <footer class="term-foot">
          ${relHtml}
          <a class="news-link" href="https://news.google.com/search?q=${encodeURIComponent(x.t)}&hl=ko&gl=KR&ceid=KR:ko" target="_blank" rel="noopener">뉴스에서 ‘${esc(x.t)}’ 찾아보기 ↗</a>
          <div class="pager">
            ${prev ? `<a href="${href(prev.t)}"><small>← 이전 용어</small>${esc(prev.t)}</a>` : "<span></span>"}
            ${next ? `<a class="next" href="${href(next.t)}"><small>다음 용어 →</small>${esc(next.t)}</a>` : "<span></span>"}
          </div>
        </footer>
      </div>`;
    $("term").classList.toggle("has-textcover", !!$("term").querySelector(".textcover"));
    $("browse").hidden = true;
    $("term").hidden = false;
    document.title = `${x.t} · 경제용어 사전 · S.M`;
    window.scrollTo(0, 0);
  }

  // ---------- 검색과 추천 ----------
  const q = $("q"), suggest = $("suggest");
  let picks = [], active = -1;
  function candidates(s) {
    const n = norm(s);
    if (!n) return [];
    const out = [];
    const add = (x, why) => { if (x && !out.some(o => o.x === x)) out.push({ x, why }); };
    TERMS.filter(x => norm(x.t).startsWith(n)).forEach(x => add(x, ""));
    TERMS.filter(x => norm(x.t).includes(n)).forEach(x => add(x, ""));
    for (const [k, x] of byName) if (k.includes(n) && norm(x.t) !== k) add(x, "다른 이름·영어");
    return out.slice(0, 8);
  }
  function openSuggest() {
    picks = candidates(q.value); active = -1;
    if (!picks.length) return closeSuggest();
    suggest.innerHTML = picks.map((c, i) =>
      `<li role="option" id="opt${i}" aria-selected="false" data-i="${i}"><b>${esc(c.x.t)}</b><span class="why">${esc(c.why || "#" + c.x.cat)}</span></li>`).join("");
    suggest.hidden = false; q.setAttribute("aria-expanded", "true");
  }
  function closeSuggest() { suggest.hidden = true; q.setAttribute("aria-expanded", "false"); q.removeAttribute("aria-activedescendant"); }
  function move(d) {
    if (suggest.hidden) return openSuggest();
    active = (active + d + picks.length) % picks.length;
    suggest.querySelectorAll("li").forEach((li, i) => li.setAttribute("aria-selected", i === active));
    q.setAttribute("aria-activedescendant", "opt" + active);
  }
  q.addEventListener("input", () => { openSuggest(); if (!q.value.trim() && query) { query = ""; drawList(); } });
  q.addEventListener("keydown", e => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Escape") closeSuggest();
  });
  q.addEventListener("blur", () => setTimeout(closeSuggest, 120));
  suggest.addEventListener("mousedown", e => {
    const li = e.target.closest("li");
    if (li) { e.preventDefault(); closeSuggest(); location.hash = encodeURIComponent(picks[+li.dataset.i].x.t); }
  });
  $("ask").addEventListener("submit", e => {
    e.preventDefault();
    closeSuggest();
    const pick = active >= 0 ? picks[active].x : find(q.value) || (candidates(q.value).length === 1 ? candidates(q.value)[0].x : null);
    if (pick) { location.hash = encodeURIComponent(pick.t); return; }
    query = q.value.trim();
    drawList();
    $("count").scrollIntoView({ block: "start", behavior: "smooth" });
  });

  // ---------- 주소에 따라 화면 고르기 ----------
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h.startsWith("분야/")) { field = h.slice(3) === "거시" ? "거시" : "미시"; tag = ""; }
    else if (h.startsWith("주제/")) {
      const c = h.slice(3), f = FIELDS.find(f => f.cats.includes(c));
      if (f) { field = f.key; tag = c; }
    } else if (h) {
      const x = find(h);
      if (x) return showTerm(x);
    }
    query = ""; q.value = "";
    $("term").hidden = true;
    $("browse").hidden = false;
    document.title = "경제용어 사전 · S.M";
    drawFields(); drawList();
    if (h) $("fields").scrollIntoView({ block: "start" });
  }
  window.addEventListener("hashchange", route);
  $("lead").textContent = `경제 용어 ${TERMS.length}개를 하나씩 깊이 풀었습니다. 궁금한 용어를 찾거나 분야별로 둘러보십시오.`;
  route();
})();
