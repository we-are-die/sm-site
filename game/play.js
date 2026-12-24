/* 참가 화면: 각자의 맥북에서 선택하고 거래합니다 */
"use strict";

let PID = new URLSearchParams(location.search).get("pid") || localStorage.getItem("sm-game-pid") || "";
let S = null;          // 마지막 상태
let actionKey = "";    // 행동 칸을 다시 그릴지 정하는 열쇠 (입력 중인 값이 지워지지 않게)
let hideSecret = false;

async function join(e) {
  e.preventDefault();
  const name = $("nick").value.trim();
  if (!name) return toast("별명을 적어 주세요.", true);
  const r = await api("/api/join", { name, pid: PID });
  if (r.error) return toast(r.error, true);
  PID = r.pid;
  localStorage.setItem("sm-game-pid", PID);
  poll();
}

async function send(body) {
  const r = await api("/api/act", Object.assign({ pid: PID }, body));
  if (r.error) toast(r.error, true);
  else if (r.msg) toast(r.msg);
  actionKey = "";
  poll();
  return r;
}

async function poll() {
  try {
    S = await api("/api/state?pid=" + encodeURIComponent(PID));
    C = S.consts;
    render();
    $("offline").hidden = true;
  } catch (e) {
    $("offline").hidden = false;
  }
}
setInterval(poll, 1000);
poll();

function render() {
  const s = S;
  $("bar").innerHTML = s.state === "play" || s.state === "end"
    ? `<span class="tag">${s.village ? esc(s.village.name) : "고대 마을"}</span>
       <span>${s.state === "end" ? "게임 끝" : `<b>${s.turn}</b> / ${s.turns}턴 · ${esc(s.step_ko)}`}</span>
       ${s.state === "play" ? `<span class="timer${s.remain <= 10 ? " hurry" : ""}">${s.paused ? "일시정지" : s.remain + "초"}</span>` : ""}`
    : `<span class="tag">고대 공동체 대역사</span><span>모이는 중</span>`;

  if (!s.me) return show("join");
  if (s.state === "lobby" || s.waiting || !s.village) {
    $("lobby-me").textContent = s.me.name;
    $("lobby-list").innerHTML = s.lobby.map((n) => `<li>${esc(n)}</li>`).join("");
    $("lobby-note").textContent = s.waiting
      ? "지금 판이 진행 중입니다. 다음 판부터 함께할 수 있습니다."
      : "진행자가 시작 버튼을 누르면 역할이 무작위로 정해집니다.";
    return show("lobby");
  }
  show("game");
  renderMe();
  renderVillage();
  renderAction();
}

function show(id) {
  ["join", "lobby", "game"].forEach((x) => { $(x).hidden = x !== id; });
}

function renderMe() {
  const p = S.player, v = S.village;
  const inv = RES.map((r) => `<li class="${p.inv[r] ? "" : "zero"}"><span>${ICON[r]}</span>${esc(rk(r))}<b>${p.inv[r]}</b></li>`).join("");
  const food = p.inv.grain + p.inv.fish;
  $("me").innerHTML = `
    <div class="me-head"><small>${esc(S.me.name)} 님의 역할</small><h2>${esc(p.role_ko)}</h2>
      <p class="small">${roleText(p.role)}</p></div>
    ${p.amb ? `<div class="secret${hideSecret ? " hide" : ""}">
        <button type="button" class="link" id="toggle-secret">${hideSecret ? "숨은 역할 보기" : "가리기"}</button>
        <div class="secret-in"><b>당신은 야심가입니다</b>
        <p>비밀 목표: <b>${esc(p.goal.name)}</b>. ${esc(p.goal.text)}</p>
        <p class="small">대성전이 완공되지 않고 비밀 목표를 이루면 승리합니다. 굶는 사람이 나오면 당신도 패배합니다. 이 화면을 다른 사람에게 보여 주지 마세요.</p></div></div>` : ""}
    <h3>내 창고 <small>재산 ${p.wealth}</small></h3>
    <ul class="inv">${inv}</ul>
    <p class="small ${food < 1 ? "warn" : "muted"}">매 턴 끝에 식량(물고기 먼저, 그다음 곡물) 1을 먹습니다. ${food < 1 ? "지금 식량이 없습니다!" : `식량 ${food}`}</p>
    ${p.no_trade ? `<p class="warn small">지목되어 이번 턴에는 거래할 수 없습니다.</p>` : ""}`;
  const t = $("toggle-secret");
  if (t) t.onclick = () => { hideSecret = !hideSecret; renderMe(); };
}

function roleText(role) {
  return {
    farmer: `곡물 ${C.FARM}을 만듭니다. 도구를 쓰면 2배입니다. 마을의 식량을 책임집니다.`,
    miner: `돌과 나무를 합쳐 ${C.MINE}개 캡니다. 도구를 쓰면 2배입니다.`,
    crafter: `나무 1로 도구 1, 돌 1로 가공 석재 1을 만듭니다. 한 턴에 ${C.CRAFT}번, 도구를 쓰면 2배입니다.`,
    merchant: `외부 도시와 교역해 곡물로 특산품을 얻습니다. 한 턴에 ${C.TRADE_BATCH}번, 도구를 쓰면 2배입니다.`,
  }[role];
}

function renderVillage() {
  const v = S.village;
  $("village").innerHTML = `${cardHTML(v)}${riverHTML(v)}${buildHTML(v)}
    <h3>마을 규칙</h3>${rulesHTML(v)}
    <h3>마을 사람들</h3>
    <ul class="members">${v.members.map((m) => `<li class="${m.done ? "done" : ""}"><b>${esc(m.name)}</b>${m.bot ? "<small>컴퓨터</small>" : ""}<span>${esc(m.role_ko)}</span>${m.caught != null ? `<em>🐟${m.caught} · 낸 것 ${m.gave}</em>` : ""}${m.done ? "<i>✓</i>" : ""}</li>`).join("")}</ul>
    <h3>마을 소식</h3>${logHTML(v)}`;
}

function renderAction() {
  const v = S.village, p = S.player;
  if (S.state === "end" || v.over) {
    const key = "end-" + S.game_id;
    if (actionKey !== key) { actionKey = key; $("action").innerHTML = resultHTML(v, S.me.id) + `<p class="note">원리를 보여 주려고 단순하게 만든 마을입니다.</p>`; }
    return;
  }
  const key = [S.game_id, S.turn, S.step, p.done].join("|");
  if (S.step === "trade" && !p.done) renderOffers();
  if (actionKey === key) return;
  actionKey = key;
  const el = $("action");
  if (p.done) {
    const canUndo = S.step !== "oracle";
    el.innerHTML = `<div class="wait"><h2>${esc(S.step_ko)}</h2>
      ${mySummary(v, p)}
      <p>선택을 마쳤습니다. 다른 사람을 기다리는 중입니다.</p>
      ${canUndo ? `<p class="small muted">모두 마치거나 시간이 끝나기 전까지는 바꿀 수 있습니다.</p><button class="btn ghost" id="undo">← 선택 바꾸기</button>` : ""}
      ${producedHTML(v, S.turn)}</div>`;
    if (canUndo) $("undo").onclick = () => send({ kind: "undo" });
    return;
  }
  const f = { oracle: stepOracle, produce: stepProduce, trade: stepTrade, build: stepBuild, meeting: stepMeeting }[S.step];
  if (f) f(el, v, p);
  if (S.step === "trade") renderOffers();
}

/* 1. 신탁과 계절 */
function stepOracle(el, v) {
  el.innerHTML = `<h2>1. 신탁과 계절</h2>${cardHTML(v)}
    <p>이번 턴에 일어날 일을 확인했으면 아래 버튼을 누르세요.</p>
    <button class="btn" id="ok">확인했습니다</button>`;
  $("ok").onclick = () => send({ kind: "ready" });
}

/* 2. 생산과 가공 */
function stepProduce(el, v, p) {
  const prev = p.choice || p.prev || {};
  const pv = (k, d) => (prev.kind === "work" && prev[k] != null ? prev[k] : d);
  const hasTool = p.inv.tool > 0;
  let work = "";
  if (p.role === "farmer") work = `<p>곡물 <b data-cap>${C.FARM}</b>을 만듭니다.${v.card && v.card.id === "drought" ? " (가뭄: 절반)" : ""}${v.card && v.card.id === "harvest" ? " (풍년: +2)" : ""}</p>`;
  if (p.role === "miner") work = `<label class="row">돌 <input type="number" id="a" min="0" value="${pv("a", Math.floor(C.MINE / 2))}"> 개, 나머지는 나무 (합계 <b data-cap>${C.MINE}</b>)</label>`;
  if (p.role === "crafter") work = `<label class="row">🔨 도구 만들기 <input type="number" id="a" min="0" value="${pv("a", Math.min(2, p.inv.wood))}"> 번 <small>(나무 ${p.inv.wood} 있음)</small></label>
     <label class="row">🧱 석재 다듬기 <input type="number" id="b" min="0" value="${pv("b", Math.min(2, p.inv.stone))}"> 번 <small>(돌 ${p.inv.stone} 있음)</small></label>
     <p class="small muted">합계 <b data-cap>${C.CRAFT}</b>번까지</p>`;
  if (p.role === "merchant") work = `<label class="row">교역 <input type="number" id="a" min="0" value="${pv("a", C.TRADE_BATCH)}"> 번 <small>(최대 <b data-cap>${C.TRADE_BATCH}</b>번)</small></label>
     <p class="small muted">교역 1번 = 곡물 ${v.merchant_cost} → 💎 특산품 1. 지금 곡물 ${p.inv.grain}</p>`;
  el.innerHTML = `<h2>2. 생산과 가공</h2>
    <p>내 일을 할지, 강에서 고기를 잡을지 고르세요. 누가 무엇을 골랐는지는 다른 사람에게 보이지 않습니다.</p>
    <label class="choice"><input type="radio" name="k" value="work" ${prev.kind !== "fish" ? "checked" : ""}> <b>내 일 하기</b> (${esc(p.role_ko)})</label>
    <div class="sub">${work}
      <label class="row"><input type="checkbox" id="tool" ${hasTool ? (pv("tool", true) ? "checked" : "") : "disabled"}> 도구 1개를 써서 생산량 2배 ${hasTool ? `(도구 ${p.inv.tool} 있음)` : "(도구 없음)"}</label></div>
    <label class="choice ${v.fishing_allowed ? "" : "off"}"><input type="radio" name="k" value="fish" ${prev.kind === "fish" && v.fishing_allowed ? "checked" : ""} ${v.fishing_allowed ? "" : "disabled"}> <b>고기 잡기</b> ${v.fishing_allowed ? "" : "(오늘은 강 쉬는 날)"}</label>
    <div class="sub"><label class="row">🐟 <input type="number" id="n" min="1" max="${v.fish_cap}" value="${Math.min(v.fish_cap, prev.n || v.fish_cap)}"> 마리 (한 사람 최대 ${v.fish_cap}, 강에 ${v.fish})</label>
      <p class="small muted">물고기 1마리는 곡물 1처럼 먹을 수 있습니다. 강은 모두의 것입니다.</p></div>
    <div class="preview" id="pre"></div>
    <button class="btn" id="go">이렇게 하겠습니다</button>`;
  const read = () => {
    const k = el.querySelector("input[name=k]:checked").value;
    const num = (id) => ($(id) ? +$(id).value || 0 : 0);
    return k === "fish" ? { kind: "fish", n: num("n") } : { kind: "work", tool: $("tool").checked, a: num("a"), b: num("b") };
  };
  const upd = () => { $("pre").innerHTML = `<b>예상 결과</b> ${previewProduce(v, p, read())}`; };
  el.querySelectorAll("input").forEach((i) => { i.addEventListener("input", upd); i.addEventListener("change", upd); });
  upd();
  $("go").onclick = () => send({ kind: "produce", choice: read() });
}

/* 3. 광장 거래 */
function stepTrade(el, v, p) {
  const opts = RES.map((r) => `<option value="${r}">${ICON[r]} ${esc(rk(r))}</option>`).join("");
  const who = v.members.filter((m) => m.id !== S.me.id)
    .map((m) => `<option value="${m.id}">${esc(m.name)} (${esc(m.role_ko)})</option>`).join("");
  el.innerHTML = `<h2>3. 광장 거래</h2>
    <p>"줄 것"과 "받을 것"을 적어 제안하고, 상대가 수락하면 바뀝니다. 가격은 정해 두지 않았습니다. 말로 흥정해도 됩니다.</p>
    ${p.no_trade ? `<p class="warn">지목되어 이번 턴에는 거래할 수 없습니다.</p>` : `
    <form id="offer" class="offer-form">
      <label>누구에게 <select id="to"><option value="all">광장 전체</option>${who}</select></label>
      <label>줄 것 <select id="gr">${opts}</select><input type="number" id="gn" min="1" value="1"></label>
      <label>받을 것 <select id="wr">${opts}</select><input type="number" id="wn" min="1" value="1"></label>
      <button class="btn small">제안하기</button>
    </form>`}
    <div id="offers"></div>
    <button class="btn ghost" id="fin">거래를 마쳤습니다</button>`;
  if ($("wr")) $("wr").value = "tool";
  if ($("offer")) $("offer").onsubmit = (e) => {
    e.preventDefault();
    send({ kind: "offer", to: $("to").value, give_res: $("gr").value, give_n: +$("gn").value, get_res: $("wr").value, get_n: +$("wn").value });
  };
  $("fin").onclick = () => send({ kind: "trade_done" });
}

function renderOffers() {
  const box = $("offers");
  if (!box) return;
  const v = S.village;
  const name = (id) => (v.members.find((m) => m.id === id) || { name: "?" }).name;
  const mine = v.offers.filter((o) => o.from === S.me.id);
  const theirs = v.offers.filter((o) => o.from !== S.me.id);
  const row = (o, btn) => `<li><span><b>${esc(name(o.from))}</b>${o.to === "all" ? " → 광장" : ` → <b>${esc(name(o.to))}</b>`}:
    ${item(o.give[0], o.give[1])} 주고 ${item(o.get[0], o.get[1])} 받기</span>${btn}</li>`;
  const html = `<h3>받은 제안</h3>${theirs.length ? `<ul class="offers">${theirs.map((o) => row(o, `<button class="btn small" data-acc="${o.id}">수락</button>`)).join("")}</ul>` : `<p class="small muted">아직 없습니다.</p>`}
    <h3>내 제안</h3>${mine.length ? `<ul class="offers">${mine.map((o) => row(o, `<button class="btn small ghost" data-cancel="${o.id}">취소</button>`)).join("")}</ul>` : `<p class="small muted">없습니다.</p>`}
    <h3>이번 턴 거래</h3>${(() => { const t = v.trades.filter((x) => x.turn === S.turn); return t.length ? `<ul class="offers done">${t.map((x) => `<li>${esc(x.a)} ${item(x.give[0], x.give[1])} ↔ ${esc(x.b)} ${item(x.get[0], x.get[1])}</li>`).join("")}</ul>` : `<p class="small muted">없습니다.</p>`; })()}`;
  if (box.dataset.html === html) return;
  box.dataset.html = html;
  box.innerHTML = html;
  box.querySelectorAll("[data-acc]").forEach((b) => { b.onclick = () => send({ kind: "accept", id: b.dataset.acc }); });
  box.querySelectorAll("[data-cancel]").forEach((b) => { b.onclick = () => send({ kind: "cancel", id: b.dataset.cancel }); });
}

/* 4. 건축과 결산 */
function stepBuild(el, v, p) {
  const rows = RES.filter((r) => p.inv[r] > 0).map((r) => {
    const left = v.remaining[r];
    const hint = left ? `건축에 ${left} 더 필요` : (["grain", "fish"].includes(r) && v.built >= 1 ? "곡물 창고에 저장" : "지금 단계엔 필요 없음 (다음 단계에 쓰임)");
    return `<label class="row give"><span>${ICON[r]} ${esc(rk(r))} <small>(${p.inv[r]} 있음)</small></span>
      <input type="number" min="0" max="${p.inv[r]}" value="${((p.choice || {}).give || {})[r] || 0}" data-r="${r}"><small class="muted">${hint}</small></label>`;
  }).join("");
  el.innerHTML = `<h2>4. 건축과 결산</h2>
    <p>건축에 낼 자원을 정하세요. 내지 않은 것은 내 창고에 남아 내 재산이 됩니다. 모두가 남이 내기만 기다리면 공사가 멈춥니다.</p>
    ${rows || `<p class="muted">낼 자원이 없습니다.</p>`}
    <p class="small muted">턴이 끝나면 식량 1을 먹습니다. 먹을 식량 1개는 자동으로 남겨 둡니다.</p>
    <button class="btn" id="go">이만큼 내겠습니다</button>`;
  $("go").onclick = () => {
    const g = {};
    el.querySelectorAll("[data-r]").forEach((i) => { const n = +i.value || 0; if (n > 0) g[i.dataset.r] = n; });
    send({ kind: "build", give: g });
  };
}

/* 마을 회의 */
function stepMeeting(el, v, p) {
  const R = C.RULES;
  const myVote = p.vote || "none";
  const opts = Object.keys(R).map((k) => `<label class="choice"><input type="radio" name="rule" value="${k}" ${k === myVote ? "checked" : ""}> <b>${esc(R[k][0])}</b> <small>${esc(R[k][1])}</small></label>`).join("");
  const who = v.members.filter((m) => m.id !== S.me.id).map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join("");
  el.innerHTML = `<h2>마을 회의</h2>
    <p>모닥불 앞에 모였습니다. 정부가 없는 마을에서 규칙 하나를 투표로 정합니다. 가장 많은 표를 받은 규칙이 다음 턴부터 적용됩니다.</p>
    ${opts}
    ${v.is_last_meeting ? `<div class="accuse"><h3>의심과 지목</h3>
      <p class="small">야심가라고 생각하는 사람을 한 명 고를 수 있습니다. 과반수가 같은 사람을 고르면 지목됩니다. 맞히면 그 사람 창고의 절반이 건축에 쓰이고, 틀리면 그 사람은 다음 턴에 거래할 수 없습니다.</p>
      <select id="acc"><option value="">지목하지 않음</option>${who}</select></div>` : ""}
    <button class="btn" id="go">투표하기</button>`;
  if ($("acc") && p.accuse) $("acc").value = p.accuse;
  $("go").onclick = () => {
    const vote = el.querySelector("input[name=rule]:checked").value;
    send({ kind: "meeting", vote, accuse: $("acc") ? $("acc").value : "" });
  };
}

$("join-form").onsubmit = join;

/* 생산 예상 결과 (서버 계산과 같은 규칙, 확정 전 미리 보기) */
function previewProduce(v, p, c) {
  const inv = p.inv, card = (v.card || {}).id;
  if (c.kind === "fish") {
    if (!v.fishing_allowed) return "오늘은 고기를 잡을 수 없습니다.";
    const n = Math.max(0, Math.min(c.n, v.fish_cap));
    return `${item("fish", "+" + Math.min(n, v.fish))} <span class="small muted">(다른 사람이 먼저 잡아 강이 비면 덜 잡힙니다)</span>`;
  }
  const useTool = c.tool && inv.tool > 0, m = useTool ? 2 : 1;
  const out = [];
  if (useTool) out.push(item("tool", "-1"));
  if (p.role === "farmer") {
    let g = C.FARM * m; if (card === "drought") g = Math.floor(g / 2); if (card === "harvest") g += 2;
    out.push(item("grain", "+" + g));
  } else if (p.role === "miner") {
    const cap = C.MINE * m, s = Math.max(0, Math.min(c.a, cap));
    out.push(item("stone", "+" + s), item("wood", "+" + (cap - s)));
  } else if (p.role === "crafter") {
    const cap = C.CRAFT * m, a = Math.max(0, Math.min(c.a, inv.wood, cap)), b = Math.max(0, Math.min(c.b, inv.stone, cap - a));
    if (a) out.push(item("wood", "-" + a), item("tool", "+" + a));
    if (b) out.push(item("stone", "-" + b), item("cut", "+" + b));
    if (c.a + c.b > cap) out.push(`<span class="warn">합계 ${cap}번까지만 됩니다</span>`);
  } else if (p.role === "merchant") {
    const cost = v.merchant_cost, spare = inv.grain - (inv.fish > 0 ? 0 : 1);
    const k = Math.max(0, Math.min(c.a, C.TRADE_BATCH * m, Math.floor(Math.max(0, spare) / cost)));
    out.push(item("grain", "-" + k * cost), item("spec", "+" + k));
    if (k < c.a) out.push(`<span class="small muted">(먹을 곡물 1개는 남겨서 ${k}번만)</span>`);
  }
  return out.join(" ");
}

/* 고른 내용 요약 (기다리는 화면) */
function mySummary(v, p) {
  const c = p.choice || {};
  if (S.step === "produce") return `<div class="preview"><b>내 선택</b> ${c.kind === "fish" ? `고기 잡기 ${c.n}마리` : "내 일 하기"} · ${previewProduce(v, p, c.kind ? c : { kind: "work" })}</div>`;
  if (S.step === "build") {
    const g = Object.entries(c.give || {}).filter(([, n]) => n > 0);
    return `<div class="preview"><b>건축에 낼 것</b> ${g.length ? g.map(([r, n]) => item(r, n)).join(" ") : "없음"}</div>`;
  }
  if (S.step === "meeting") {
    const name = (id) => (v.members.find((m) => m.id === id) || {}).name;
    return `<div class="preview"><b>내 투표</b> ${esc((C.RULES[p.vote] || ["-"])[0])}${p.accuse ? ` · 지목: ${esc(name(p.accuse))}` : ""}</div>`;
  }
  return "";
}
