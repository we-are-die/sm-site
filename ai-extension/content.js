// S.M 도우미 — 밑줄 모드와 댓글 칸
// 단축키로 밑줄 모드를 켜고, 궁금한 부분을 드래그하면 형광펜 밑줄과 작은 댓글 칸이 생깁니다.
// 댓글 칸에 질문을 쓰면 도우미가 그 자리에서 답하고, 이어서 더 물을 수 있습니다.
(() => {
  if (window.__smAI) return;

  const CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.layer { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.ul { position: absolute; pointer-events: none; border-radius: 2px;
  background: linear-gradient(transparent 58%, rgba(255,224,102,.85) 58%);
  box-shadow: inset 0 -2px 0 #e0b400; }
.card { position: absolute; width: 340px; display: flex; flex-direction: column;
  background: #fffdf7; color: #1f1c17; border: 1px solid #e2d8c2; border-radius: 16px;
  box-shadow: 0 16px 40px rgba(31,28,23,.2), 0 2px 6px rgba(31,28,23,.08);
  font: 14px/1.65 "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif;
  word-break: keep-all; overflow-wrap: anywhere; }
.card::before { content: ""; position: absolute; top: -7px; left: var(--tip, 22px); width: 12px; height: 12px;
  background: #fbf6ea; border-left: 1px solid #e2d8c2; border-top: 1px solid #e2d8c2; transform: rotate(45deg); }
.head { display: flex; align-items: center; gap: 8px; padding: 10px 10px 8px 14px; background: #fbf6ea;
  border-bottom: 1px solid #efe6d2; border-radius: 16px 16px 0 0; }
.av { flex: none; width: 24px; height: 24px; border-radius: 50%; background: #1f6b4b; color: #fffdf7;
  font-size: 9px; font-weight: 800; display: grid; place-items: center; letter-spacing: -.02em; }
.who { flex: 1; font-size: 13px; font-weight: 800; }
.x { flex: none; width: 26px; height: 26px; border: 0; border-radius: 50%; background: transparent;
  color: #6b6455; font-size: 17px; line-height: 26px; cursor: pointer; }
.x:hover { background: #efe6d2; color: #1f1c17; }
.quote { margin: 10px 14px 0; padding: 2px 0 2px 10px; border-left: 3px solid #e0b400; color: #5d5648;
  font-size: 13px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.thread { max-height: min(52vh, 460px); overflow-y: auto; padding: 4px 14px 2px; }
.thread:empty { display: none; }
.q { margin: 12px 0 0 auto; width: fit-content; max-width: 88%; background: #1f6b4b; color: #fffdf7;
  padding: 7px 12px; border-radius: 14px 14px 4px 14px; font-weight: 600; white-space: pre-wrap; }
.a { margin: 10px 0 4px; }
.status { display: flex; align-items: center; gap: 8px; color: #6b6455; font-size: 12.5px; margin: 6px 0; }
.dot { width: 7px; height: 7px; border-radius: 50%; background: #1f6b4b; animation: pulse 1s ease-in-out infinite; }
@keyframes pulse { 50% { opacity: .25; } }
h3 { margin: 12px 0 2px; font-size: 12.5px; font-weight: 800; color: #1f6b4b; }
p { margin: 0 0 6px; }
ul { margin: 0 0 6px; padding-left: 18px; }
strong { font-weight: 800; background: linear-gradient(transparent 60%, #ffe066 60%); }
.flow { background: #dcefe3; border-radius: 10px; padding: 5px 10px; font-weight: 700; }
sup a { color: #1f6b4b; font-size: 10px; font-weight: 800; text-decoration: none; padding: 0 1px; }
.src { margin: 8px 0 2px; padding-top: 8px; border-top: 1px dashed #e2d8c2; font-size: 12px; }
.src b { color: #1f6b4b; }
.src ol { margin: 2px 0 0; padding-left: 18px; }
.src a { color: #1f6b4b; text-decoration: none; }
.src a:hover { text-decoration: underline; }
.src .host { color: #8a8270; }
.err { padding: 8px 10px; border-radius: 10px; background: #f6ded5; color: #b5442c; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 14px 0; }
.chips[hidden] { display: none; }
.chip { border: 1px solid #cfe3d6; background: #f1f8f3; color: #1f6b4b; border-radius: 999px;
  padding: 3px 10px; font: inherit; font-size: 12.5px; font-weight: 700; cursor: pointer; }
.chip:hover { background: #dcefe3; }
.box { display: flex; align-items: flex-end; gap: 8px; margin: 10px 14px 12px; padding: 6px 6px 6px 12px;
  border: 1px solid #e2d8c2; border-radius: 14px; background: #fff; }
.box:focus-within { border-color: #1f6b4b; box-shadow: 0 0 0 3px #dcefe3; }
textarea { flex: 1; border: 0; outline: 0; resize: none; background: transparent; color: #1f1c17;
  font: inherit; line-height: 1.5; padding: 4px 0; max-height: 120px; min-height: 24px; }
textarea::placeholder { color: #a39b88; }
.send { flex: none; width: 32px; height: 32px; border: 0; border-radius: 50%; background: #1f6b4b; color: #fffdf7;
  font-size: 16px; font-weight: 800; cursor: pointer; }
.send:disabled { background: #cfc6b2; cursor: default; }
.btn { margin-top: 6px; border: 0; border-radius: 999px; padding: 6px 12px; background: #1f6b4b;
  color: #fffdf7; font: inherit; font-weight: 700; cursor: pointer; }
.toast { position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%); display: flex; align-items: center; gap: 10px;
  background: #1f1c17; color: #fffdf7; border-radius: 999px; padding: 9px 10px 9px 16px; white-space: nowrap;
  font: 600 13.5px/1.4 "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif;
  box-shadow: 0 10px 30px rgba(0,0,0,.25); }
.toast .pen { width: 18px; height: 6px; border-radius: 2px; background: #ffe066; }
.toast kbd { font: 700 11.5px/1 ui-monospace, monospace; background: #3a352d; border-radius: 5px; padding: 3px 6px; }
.toast button { border: 0; border-radius: 999px; background: #3a352d; color: #fffdf7; font: inherit; font-size: 12.5px;
  padding: 4px 10px; cursor: pointer; }
`;

  const CHIPS = [
    ["기본 설명", ""],
    ["쉽게 설명", "중학생도 알 수 있게 쉽게 풀어서 설명해 주십시오."],
    ["왜 그럴까?", "왜 그런 일이 생기는지 원인과 결과로 설명해 주십시오."],
    ["실제 사례", "실제로 있었던 사례를 들어 주십시오."],
    ["최근 소식", "이것과 관련된 최근 소식을 알려 주십시오."]
  ];

  let host = null, root = null, layer = null, toast = null;
  let mode = false;
  let card = null; // 지금 열린 댓글 칸

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = (u) => /^https?:\/\//i.test(u || "") ? u : "#";
  const hostOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch (_) { return ""; } };

  // 아주 작은 마크다운 변환: 제목(##), 목록(-), 굵게(**), 화살표 줄, 출처 번호
  function render(md, sources) {
    const lines = md.replace(/\r/g, "").split("\n");
    let html = "", list = false;
    const inline = (t) => esc(t)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/⟦(\d+)⟧/g, (_, n) => {
        const s = sources[Number(n) - 1];
        return s ? `<sup><a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener">[${n}]</a></sup>` : "";
      });
    for (const raw of lines) {
      const line = raw.trim();
      const h = line.match(/^#{1,4}\s*(.+)$/);
      const li = line.match(/^[-*•]\s+(.+)$/);
      if (list && !li) { html += "</ul>"; list = false; }
      if (h) html += `<h3>${esc(h[1].replace(/\*\*/g, "").trim())}</h3>`;
      else if (li) { if (!list) { html += "<ul>"; list = true; } html += `<li>${inline(li[1])}</li>`; }
      else if (line) html += line.includes("→") && line.length < 140 ? `<p class="flow">${inline(line)}</p>` : `<p>${inline(line)}</p>`;
    }
    if (list) html += "</ul>";
    return html;
  }

  // ---------- 화면 틀 ----------

  function ensureHost() {
    if (host && host.isConnected) return;
    host = document.createElement("div");
    host.id = "sm-ai-host";
    host.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;z-index:2147483647;";
    root = host.attachShadow({ mode: "closed" });
    root.innerHTML = `<style>${CSS}</style><div class="layer"></div>`;
    layer = root.querySelector(".layer");
    document.documentElement.appendChild(host);
  }

  const inHost = (e) => host && e.composedPath().includes(host);

  // 페이지의 단축키가 댓글 입력을 가로채지 않게 막습니다.
  function guardKeys(el) {
    for (const t of ["keydown", "keypress", "keyup", "input"]) el.addEventListener(t, (e) => e.stopPropagation());
  }

  // ---------- 밑줄 모드 ----------

  function setMode(on) {
    mode = on;
    ensureHost();
    document.documentElement.classList.toggle("sm-underline-mode", on);
    if (!document.getElementById("sm-underline-style")) {
      const st = document.createElement("style");
      st.id = "sm-underline-style";
      st.textContent = "html.sm-underline-mode, html.sm-underline-mode * { cursor: text !important; }";
      document.documentElement.appendChild(st);
    }
    if (on && !toast) {
      toast = document.createElement("div");
      toast.className = "toast";
      toast.innerHTML = `<span class="pen"></span>밑줄 모드 · 궁금한 부분을 드래그하십시오 <kbd>Esc</kbd><button>끝내기</button>`;
      toast.querySelector("button").addEventListener("click", () => { closeCard(); setMode(false); });
      root.appendChild(toast);
    }
    if (!on && toast) { toast.remove(); toast = null; }
  }

  function toggle() {
    const sel = window.getSelection();
    const picked = sel && sel.rangeCount && sel.toString().trim();
    if (picked) {
      // 이미 골라 둔 글자가 있으면 바로 댓글 칸을 엽니다.
      setMode(true);
      openCard(sel.getRangeAt(0).cloneRange());
      return;
    }
    if (mode) closeCard();
    setMode(!mode);
  }

  document.addEventListener("mouseup", (e) => {
    if (!mode || inHost(e) || e.button !== 0) return;
    setTimeout(() => {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount || !sel.toString().trim()) return;
      openCard(sel.getRangeAt(0).cloneRange());
    }, 0);
  }, true);

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || (!mode && !card)) return;
    if (card) closeCard(); else setMode(false);
  }, true);

  // ---------- 밑줄과 댓글 칸 ----------

  function contextOf(range, term) {
    let node = range.commonAncestorContainer;
    if (node.nodeType === 3) node = node.parentElement;
    while (node && node.parentElement && (node.innerText || "").length < 120) node = node.parentElement;
    const text = node ? (node.innerText || "").replace(/\s+/g, " ") : "";
    const at = text.indexOf(term);
    return at >= 0 ? text.slice(Math.max(0, at - 200), at + term.length + 200) : text.slice(0, 400);
  }

  function closeCard() {
    if (!card) return;
    if (card.port) { try { card.port.disconnect(); } catch (_) {} }
    card.el.remove();
    card.marks.forEach((m) => m.remove());
    card = null;
  }

  function openCard(range) {
    ensureHost();
    closeCard();
    const term = range.toString().replace(/\s+/g, " ").trim();
    if (!term) return;
    const context = contextOf(range, term);
    const sx = window.scrollX, sy = window.scrollY;

    // 형광펜 밑줄
    const rects = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
    const marks = rects.map((r) => {
      const m = document.createElement("div");
      m.className = "ul";
      Object.assign(m.style, { left: r.left + sx + "px", top: r.top + sy + "px", width: r.width + "px", height: r.height + "px" });
      layer.appendChild(m);
      return m;
    });
    window.getSelection().removeAllRanges();

    // 댓글 칸: 밑줄 끝 바로 아래
    const last = rects[rects.length - 1] || range.getBoundingClientRect();
    const W = Math.min(340, window.innerWidth - 24);
    const left = Math.max(sx + 12, Math.min(last.left + sx - 18, sx + window.innerWidth - W - 12));
    const tip = Math.max(14, Math.min(W - 26, last.left + sx - left + 4));
    const el = document.createElement("div");
    el.className = "card";
    el.style.cssText = `left:${left}px;top:${last.bottom + sy + 12}px;width:${W}px;--tip:${tip}px`;
    el.innerHTML = `
      <div class="head"><span class="av">S.M</span><span class="who">S.M 도우미</span><button class="x" aria-label="닫기">×</button></div>
      <div class="quote"></div>
      <div class="thread"></div>
      <div class="chips">${CHIPS.map(([l], i) => `<button class="chip" data-i="${i}">${l}</button>`).join("")}</div>
      <div class="box"><textarea rows="1" placeholder="궁금한 점을 적어 주십시오…"></textarea><button class="send" aria-label="보내기">↑</button></div>`;
    layer.appendChild(el);
    const $ = (s) => el.querySelector(s);
    $(".quote").textContent = term;
    card = { el, port: null, marks, busy: false, term, context };

    const ta = $("textarea");
    guardKeys(ta);
    const grow = () => { ta.style.height = "auto"; ta.style.height = Math.min(120, ta.scrollHeight) + "px"; };
    ta.addEventListener("input", grow);
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(ta.value); }
      if (e.key === "Escape") { e.preventDefault(); closeCard(); }
    });
    $(".send").addEventListener("click", () => send(ta.value));
    $(".x").addEventListener("click", closeCard);
    el.querySelectorAll(".chip").forEach((b) => b.addEventListener("click", () => send(CHIPS[b.dataset.i][1], CHIPS[b.dataset.i][0])));

    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    setTimeout(() => ta.focus(), 30);
  }

  // ---------- 질문 보내기와 답 그리기 ----------

  function send(text, label) {
    if (!card || card.busy) return;
    const c = card, $ = (s) => c.el.querySelector(s);
    const question = (text || "").trim();
    const ta = $("textarea");
    ta.value = ""; ta.style.height = "auto";
    c.busy = true;
    $(".send").disabled = true;
    $(".chips").hidden = true;
    ta.placeholder = "답을 쓰는 중입니다…";

    const thread = $(".thread");
    const q = document.createElement("div");
    q.className = "q";
    q.textContent = label || question || "기본 설명을 보여 주십시오";
    const box = document.createElement("div");
    box.className = "a";
    box.innerHTML = `<div class="status"><span class="dot"></span><span class="msg">생각하는 중입니다…</span></div><div class="out"></div><div class="src" hidden></div>`;
    thread.append(q, box);
    thread.scrollTop = thread.scrollHeight;

    const st = { blocks: [], cites: {}, sources: [], results: [], lastTool: -1, done: false, raf: 0 };
    const numOf = (url, title) => {
      let i = st.sources.findIndex((s) => s.url === url);
      if (i < 0) { st.sources.push({ url, title }); i = st.sources.length - 1; }
      return i + 1;
    };
    const status = (msg) => {
      const s = box.querySelector(".status");
      if (!s) return;
      if (msg === null) s.remove(); else s.querySelector(".msg").textContent = msg;
    };
    const draw = () => {
      st.raf = 0;
      // 검색 전에 쓴 군말은 빼고, 마지막 검색 뒤에 쓴 글만 답으로 보여 줍니다.
      let text = st.blocks.map((b, i) => (b !== undefined && i > st.lastTool ? b : "")).join("");
      if (st.done && !text.trim()) text = st.blocks.filter((b) => b !== undefined).join("");
      box.querySelector(".out").innerHTML = render(text, st.sources);
      const list = st.sources.length ? st.sources : (st.done ? st.results.slice(0, 3) : []);
      const src = box.querySelector(".src");
      if (list.length) {
        src.hidden = false;
        src.innerHTML = `<b>${st.sources.length ? "출처" : "참고한 검색 결과"}</b><ol>${list.map((s) =>
          `<li><a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener">${esc(s.title || s.url)}</a> <span class="host">${esc(hostOf(s.url))}</span></li>`).join("")}</ol>`;
      }
      if (thread.scrollHeight - thread.scrollTop - thread.clientHeight < 80) thread.scrollTop = thread.scrollHeight;
    };
    const redraw = () => { if (!st.raf) st.raf = requestAnimationFrame(draw); };
    const finish = () => {
      c.busy = false;
      $(".send").disabled = false;
      ta.placeholder = "이어서 물어보십시오…";
      ta.focus();
    };

    if (!c.port) {
      c.port = chrome.runtime.connect({ name: "sm-ask" });
      c.port.onDisconnect.addListener(() => { c.port = null; });
    }
    const port = c.port;
    const onMsg = (m) => {
      switch (m.type) {
        case "searching": status(`검색 중: ${m.query}`); break;
        case "tool": st.lastTool = Math.max(st.lastTool, m.index); redraw(); break;
        case "results": m.results.forEach((r) => { if (!st.results.some((x) => x.url === r.url)) st.results.push(r); }); break;
        case "block-start": st.blocks[m.index] = st.blocks[m.index] || ""; status("답을 쓰는 중입니다…"); break;
        case "text": st.blocks[m.index] = (st.blocks[m.index] || "") + m.text; redraw(); break;
        case "cite": (st.cites[m.index] = st.cites[m.index] || []).push(numOf(m.url, m.title)); break;
        case "block-stop": {
          const ns = [...new Set(st.cites[m.index] || [])];
          if (ns.length) st.blocks[m.index] = (st.blocks[m.index] || "").replace(/\s+$/, "") + ns.map((n) => `⟦${n}⟧`).join("");
          redraw();
          break;
        }
        case "done":
          st.done = true; status(null); draw();
          if (m.stopReason === "max_tokens" || m.stopReason === "pause_turn") {
            box.insertAdjacentHTML("beforeend", `<p class="err">답이 길어 중간에 끊겼습니다. 다시 물어봐 주십시오.</p>`);
          }
          port.onMessage.removeListener(onMsg); finish();
          break;
        case "need-key":
          status(null);
          box.querySelector(".out").innerHTML = `<p class="err">아직 API 키가 없습니다. 설정에서 키를 넣으면 바로 쓸 수 있습니다.</p><button class="btn">설정 열기</button>`;
          box.querySelector(".btn").addEventListener("click", () => port.postMessage({ type: "open-options" }));
          port.onMessage.removeListener(onMsg); finish();
          break;
        case "error":
          st.done = true; status(null); draw();
          box.insertAdjacentHTML("beforeend", `<p class="err">${esc(m.message)}</p>`);
          port.onMessage.removeListener(onMsg); finish();
          break;
      }
    };
    port.onMessage.addListener(onMsg);
    port.postMessage({ type: "ask", term: c.term, context: c.context, question });
  }

  window.__smAI = { toggle, close: () => { closeCard(); setMode(false); }, _render: render };
})();
