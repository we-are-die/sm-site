/* 고대 공동체 대역사 게임: 참가 화면과 진행 화면이 함께 쓰는 도구 */
"use strict";

const ICON = { grain: "🌾", fish: "🐟", stone: "🪨", wood: "🪵", tool: "🔨", cut: "🧱", spec: "💎" };
const RES = ["grain", "fish", "stone", "wood", "tool", "cut", "spec"];
let C = {};   // 서버가 보내 주는 상수 (RES_KO 등)

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rk = (r) => (C.RES_KO || {})[r] || r;
const item = (r, n) => `<span class="item">${ICON[r]} ${esc(rk(r))}${n != null ? ` <b>${n}</b>` : ""}</span>`;

async function api(path, body) {
  const headers = {};
  const key = localStorage.getItem("sm-game-hostkey");
  if (key && path.startsWith("/api/host")) headers["X-Host-Key"] = key;   // 온라인 서버의 진행자 비밀번호
  const opt = { headers };
  if (body) { opt.method = "POST"; headers["Content-Type"] = "application/json"; opt.body = JSON.stringify(body); }
  const r = await fetch(path, opt);
  return r.json();
}

function toast(msg, bad) {
  let t = $("toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; document.body.append(t); }
  t.textContent = msg;
  t.className = "show" + (bad ? " bad" : "");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { t.className = ""; }, 3200);
}

/* 강: 물고기 막대와 회복선 */
function riverHTML(v, big) {
  const pct = Math.round((v.fish / v.K) * 100);
  const line = Math.round((v.line / v.K) * 100);
  const low = v.fish < v.line;
  return `<div class="river${big ? " big" : ""}${low ? " low" : ""}">
    <div class="river-head"><b>모두의 강</b><span>물고기 <b>${v.fish}</b> / ${v.K}</span></div>
    <div class="river-bar"><i style="width:${pct}%"></i><em style="left:${line}%"><span>회복선 ${v.line}</span></em></div>
    <p class="small">${v.fish <= 0 ? "강이 비었습니다. 물고기는 다시 돌아오지 않습니다." :
      low ? "회복선 아래입니다. 물고기가 느리게 늘어납니다." : "회복선 위에서는 물고기가 빠르게 늘어납니다."}</p>
  </div>`;
}

/* 건축: 단계와 남은 자원 */
function buildHTML(v) {
  const stages = C.STAGES || [];
  const steps = stages.map((st, i) => {
    const cls = i < v.built ? "done" : i === v.built ? "now" : "";
    return `<li class="${cls}"><b>${i + 1}단계</b> ${esc(st.name)}<small>${v.deadlines ? v.deadlines[i] + "턴까지" : ""}${v.built_turn && v.built_turn[i] ? ` · ${v.built_turn[i]}턴 완공` : ""}</small></li>`;
  }).join("");
  let need = "";
  if (v.built < 3) {
    need = `<div class="need">${Object.keys(v.stage_need).map((r) => {
      const tot = v.stage_need[r], left = v.remaining[r], have = tot - left;
      return `<div class="need-row"><span>${ICON[r]} ${esc(rk(r))}</span><div class="need-bar"><i style="width:${Math.round(have / tot * 100)}%"></i></div><b>${have}/${tot}</b></div>`;
    }).join("")}</div>`;
  } else {
    need = `<p class="win-line">대성전 완공!</p>`;
  }
  return `<div class="build"><div class="build-head"><b>마을 건축</b>${v.built >= 1 ? `<span>곡물 창고 식량 <b>${v.granary}</b></span>` : ""}</div>
    <ol class="stages">${steps}</ol>${need}</div>`;
}

function rulesHTML(v) {
  if (!v.rules.length) return `<p class="small muted">아직 정한 규칙이 없습니다.</p>`;
  return `<ul class="rules">${v.rules.map((r) => `<li><b>${esc(r.name)}</b> ${esc(r.text)}</li>`).join("")}</ul>`;
}

function cardHTML(v) {
  if (!v.card) return "";
  return `<div class="oracle"><small>이번 턴의 신탁</small><b>${esc(v.card.name)}</b><p>${esc(v.card.text)}</p></div>`;
}

function producedHTML(v, turn) {
  const pr = v.produced;
  if (!pr || pr.turn !== turn) return "";
  const made = RES.filter((r) => pr.made[r]).map((r) => item(r, "+" + pr.made[r])).join(" ");
  return `<div class="produced"><b>이번 턴 마을 전체 생산</b><div>${made || "없음"}</div>
    <p class="small muted">누가 무엇을 골랐는지는 숨기고 합계만 보여 줍니다. 고기잡이를 고른 사람 ${pr.fishers}명.</p></div>`;
}

function logHTML(v) {
  return `<ul class="log">${v.log.slice().reverse().map((l) => `<li><span>${l.turn}턴</span>${esc(l.text)}</li>`).join("")}</ul>`;
}

/* 작은 꺾은선 그래프 */
function lineChart(hist, key, color, label, max) {
  const W = 300, H = 120, P = 22;
  const xs = hist.map((h) => h.turn);
  const ys = hist.map((h) => h[key]);
  const top = max || Math.max(1, ...ys);
  const last = Math.max(1, xs[xs.length - 1] || 1);
  const X = (t) => P + (W - P - 8) * (t / last);
  const Y = (y) => H - P - (H - P - 10) * (y / top);
  const d = hist.map((h, i) => `${i ? "L" : "M"}${X(h.turn).toFixed(1)},${Y(h[key]).toFixed(1)}`).join(" ");
  const dots = hist.map((h) => `<circle cx="${X(h.turn).toFixed(1)}" cy="${Y(h[key]).toFixed(1)}" r="2.6" fill="${color}"/>`).join("");
  return `<figure class="chart"><figcaption>${esc(label)}</figcaption>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
      <path d="M${P},10 V${H - P} H${W - 8}" fill="none" stroke="#b9ad97"/>
      <text x="${P - 4}" y="14" text-anchor="end" font-size="10" fill="#7a705f">${top}</text>
      <text x="${P - 4}" y="${H - P}" text-anchor="end" font-size="10" fill="#7a705f">0</text>
      <text x="${W - 8}" y="${H - 6}" text-anchor="end" font-size="10" fill="#7a705f">${last}턴</text>
      <path d="${d}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round"/>${dots}
    </svg></figure>`;
}

/* 결과 화면 */
function resultHTML(v, meId) {
  const R = v.result;
  if (!R) return "";
  const rows = R.rows.map((r) => `<tr class="${r.id === meId ? "me" : ""}">
      <td>${esc(r.name)}${r.bot ? " <small>(컴퓨터)</small>" : ""}</td><td>${esc(r.role)}</td>
      <td>${r.amb ? `<b class="amb">야심가</b><br><small>${esc(r.goal)} ${r.goal_met ? "달성" : "실패"}${r.amb_win ? " · 야심가 승리" : ""}</small>` : ""}</td>
      <td>${r.caught}</td><td>${r.gave}</td><td>${r.wealth}</td><td><b>${r.counted}</b></td></tr>`).join("");
  const me = R.rows.find((r) => r.id === meId);
  const before = v.hist.filter((h) => h.turn >= 1 && h.turn <= (v.meetings ? v.meetings[0] : 3));
  const after = v.hist.filter((h) => h.turn > (v.meetings ? v.meetings[0] : 3));
  const avg = (a, k) => a.length ? (a.reduce((s, h) => s + h[k], 0) / a.length).toFixed(1) : "-";
  const rules = v.meeting.map((m) => `${m.turn}턴 회의: <b>${esc((C.RULES[m.rule] || [m.rule])[0])}</b>`).join(" · ") || "회의 없음";
  const rates = {};
  v.trades.forEach((t) => {
    const k = `${ICON[t.give[0]]}${rk(t.give[0])} ${t.give[1]} ↔ ${ICON[t.get[0]]}${rk(t.get[0])} ${t.get[1]}`;
    rates[k] = (rates[k] || 0) + 1;
  });
  const rateList = Object.keys(rates).length
    ? `<ul class="rates">${Object.entries(rates).map(([k, n]) => `<li>${esc(k)}${n > 1 ? ` <small>×${n}</small>` : ""}</li>`).join("")}</ul>`
    : `<p class="small muted">거래가 없었습니다.</p>`;
  const ambRows = R.rows.filter((r) => r.amb);
  return `<section class="result">
    <div class="result-head ${R.win ? "win" : "lose"}">
      <small>${esc(v.name)}</small>
      <h2>${R.win ? "마을이 대성전을 완공했습니다" : "마을이 목표를 이루지 못했습니다"}</h2>
      <p>${esc(R.reason)}</p>
    </div>
    <h3>마을의 ${v.hist.length - 1}턴</h3>
    <div class="charts">
      ${lineChart(v.hist, "fish", "#2f6f8f", "강의 물고기", v.K)}
      ${lineChart(v.hist, "food", "#6a8b2f", "마을 전체 식량")}
      ${lineChart(v.hist, "build", "#b5532c", "건축 진행 (단계)", 3)}
    </div>
    <div class="cols">
      <div><h3>교환 비율</h3><p class="small muted">가격은 정해 두지 않았습니다. 여러분의 거래가 곧 가격이었습니다.</p>${rateList}</div>
      <div><h3>규칙의 효과</h3><p>${rules}</p>
        <p>첫 회의 전 한 턴 평균 고기잡이 <b>${avg(before, "caught")}</b>마리 → 회의 뒤 <b>${avg(after, "caught")}</b>마리</p>
        <p>첫 회의 전 한 턴 평균 건축 기여 <b>${avg(before, "gave")}</b>개 → 회의 뒤 <b>${avg(after, "gave")}</b>개</p></div>
    </div>
    ${me ? `<div class="me-vs"><div><small>내 창고 재산</small><b>${me.wealth}</b><span>${me.counted ? "인정됨" : "마을이 패배해 인정되지 않음"}</span></div>
      <div><small>마을 건축 진행</small><b>${v.built}/3단계</b><span>${R.win ? "완공" : "미완공"}</span></div></div>` : ""}
    <h3>야심가 공개</h3>
    ${ambRows.length ? `<p>${ambRows.map((r) => `<b>${esc(r.name)}</b> (${esc(r.goal)} ${r.goal_met ? "달성" : "실패"})`).join(", ")}</p>
      <p>야심가가 가진 재산 <b>${R.amb_share}</b> · 나머지 사람 평균 <b>${R.rest_avg}</b>. 마을을 흔든 것은 한 사람이었을까요, 모두였을까요?</p>`
      : `<p class="small muted">이번 판에는 야심가가 없었습니다.</p>`}
    ${v.accused ? `<p class="small">6턴 지목: ${esc(v.accused.name)} 님 → ${v.accused.hit ? "맞혔습니다" : "틀렸습니다"}</p>` : ""}
    <h3>모두의 결과</h3>
    <div class="table-wrap"><table><thead><tr><th>이름</th><th>역할</th><th>숨은 역할</th><th>잡은 물고기</th><th>건축에 낸 것</th><th>창고 재산</th><th>인정된 재산</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="bridge">이 게임은 S.M의 탐구 질문으로 이어집니다. <b>규칙이 없는 곳에서 사람들은 어떻게 질서를 만들까?</b></p>
  </section>`;
}
