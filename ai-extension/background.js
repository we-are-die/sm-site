// S.M 경제 도우미 — 백그라운드(서비스 워커)
// 단축키나 오른쪽 클릭 메뉴로 시작하면, 페이지에 팝업을 띄우고
// Claude API(웹 검색 포함)에 물어본 답을 조각조각 팝업으로 보냅니다.

const API_URL = "https://api.anthropic.com/v1/messages";
const DEFAULT_MODEL = "claude-opus-5-5";
const MAX_RESUMES = 3; // 검색이 길어져 잠시 멈추면(pause_turn) 이어서 받는 횟수

const SYSTEM_PROMPT = `당신은 중고등학생 경제 동아리 S.M(Selfish Market)이 만든 'S.M 도우미'입니다.
사용자는 웹페이지에서 궁금한 부분에 밑줄을 긋고, 작은 댓글 칸에 질문을 남깁니다. 당신은 그 댓글에 답글을 다는 도우미입니다.

질문이 있을 때
- 그 질문에 바로 답합니다. 인사말이나 질문을 되풀이하는 말 없이 첫 문장부터 답입니다.
- 밑줄 친 부분이 쓰인 글(주변 문장)의 맥락에 맞춰 설명합니다.
- 3~6문장 안팎으로 짧게 씁니다. 원인과 결과가 중요하면 화살표(→) 한 줄로 흐름을 보여 줍니다.

질문이 비어 있을 때(기본 설명)
아래 네 부분을 이 제목 그대로 씁니다. 출처는 쓰지 않습니다(프로그램이 자동으로 붙입니다).
## 정의
한두 문장으로 뜻을 밝힙니다.
## 원리
원인에서 결과로 이어지는 흐름을 화살표(→) 한 줄로 보이고, 한두 문장으로 풉니다.
## 예시
한국이나 세계에서 실제로 있었던 사례 하나를 듭니다.
## 최근 상황
웹 검색으로 확인한 최근 소식을 날짜와 함께 두세 문장으로 씁니다.

이어지는 질문은 앞의 대화를 바탕으로 답합니다.

공통 규칙
- 최근 수치, 뉴스, 확실하지 않은 사실은 웹 검색으로 확인한 뒤 씁니다. 검색하기 전에는 아무 말도 쓰지 않습니다.
- 확인하지 못한 숫자나 사건은 쓰지 않습니다. 사례는 실제로 있었던 일만 쓰고, 지어낸 장면은 쓰지 않습니다.
- 말투는 합니다체(~입니다, ~했습니다)입니다.
- 책, 교과서, 논문을 인용하지 않습니다. 다른 매체의 문장을 그대로 옮기지 않습니다.
- 굵게(**)는 핵심어에만 아껴 쓰고, 표는 쓰지 않습니다.
- 밑줄 친 말이 경제와 관계없으면 뜻을 짧게 밝히고, 경제와 닿는 지점이 있으면 덧붙입니다.`;

// ---------- 시작 경로: 단축키, 오른쪽 클릭 메뉴, 아이콘 ----------

chrome.runtime.onInstalled.addListener(async (details) => {
  chrome.contextMenus.create({
    id: "sm-explain",
    title: "S.M 도우미에게 ‘%s’ 묻기",
    contexts: ["selection"]
  });
  if (details.reason === "install") chrome.runtime.openOptionsPage();
});

chrome.commands.onCommand.addListener((command, tab) => {
  if (command === "explain-selection" && tab) startOnTab(tab.id);
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "sm-explain" && tab) startOnTab(tab.id);
});

chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());

async function startOnTab(tabId) {
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });
    await chrome.scripting.executeScript({ target: { tabId }, func: () => window.__smAI && window.__smAI.toggle() });
  } catch (e) {
    // chrome:// 페이지, 웹 스토어처럼 확장이 들어갈 수 없는 페이지입니다.
    console.warn("S.M 경제 도우미를 이 페이지에서 열 수 없습니다:", e);
  }
}

// ---------- 팝업과의 연결 ----------

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== "sm-ask") return;
  const ctrl = new AbortController();
  const convo = { messages: [], container: null }; // 댓글 칸 하나의 대화
  port.onDisconnect.addListener(() => ctrl.abort());
  port.onMessage.addListener(async (msg) => {
    if (msg.type === "open-options") { chrome.runtime.openOptionsPage(); return; }
    if (msg.type !== "ask") return;
    try {
      await answer(msg, convo, port, ctrl.signal);
    } catch (e) {
      if (ctrl.signal.aborted) return;
      safePost(port, { type: "error", message: friendlyError(e) });
    }
  });
});

function safePost(port, msg) {
  try { port.postMessage(msg); } catch (_) { /* 팝업이 이미 닫혔습니다 */ }
}

function friendlyError(e) {
  if (e && e.status === 401) return "API 키가 맞지 않습니다. 확장 설정에서 키를 다시 확인해 주십시오.";
  if (e && e.status === 403) return "이 API 키로는 요청할 권한이 없습니다. 키의 권한을 확인해 주십시오.";
  if (e && e.status === 429) return "요청이 너무 많습니다. 잠시 뒤에 다시 시도해 주십시오.";
  if (e && (e.status === 529 || e.status === 503)) return "AI 서버가 붐빕니다. 잠시 뒤에 다시 시도해 주십시오.";
  if (e && e.status === 400) return "요청 형식에 문제가 있습니다: " + (e.detail || "");
  if (e && e.name === "TypeError") return "인터넷 연결을 확인해 주십시오.";
  return (e && e.message) || "알 수 없는 오류가 났습니다.";
}

// ---------- Claude API 호출 (스트리밍 + 웹 검색) ----------

async function answer({ term, context, question }, convo, port, signal) {
  const { apiKey, model } = await chrome.storage.local.get(["apiKey", "model"]);
  if (!apiKey) {
    safePost(port, { type: "need-key" });
    return;
  }

  const ask = (question || "").trim();
  let userText;
  if (convo.messages.length === 0) {
    userText = `밑줄 친 부분: ${term}`;
    if (context && context.trim() && context.trim() !== term) userText += `\n\n주변 문장: ${context.trim()}`;
    userText += ask ? `\n\n질문: ${ask}` : "\n\n질문: (비어 있음, 기본 설명을 해 주십시오)";
  } else {
    userText = ask || "기본 설명(정의, 원리, 예시, 최근 상황)을 해 주십시오.";
  }

  // 실패하면 대화가 꼬이지 않게, 성공했을 때만 기록에 넣습니다.
  const messages = [...convo.messages, { role: "user", content: userText }];
  const turnBlocks = [];
  let offset = 0; // 멈췄다 이어질 때 블록 번호가 겹치지 않게 합니다

  for (let round = 0; round <= MAX_RESUMES; round++) {
    const body = {
      model: model || DEFAULT_MODEL,
      max_tokens: 16000,
      stream: true,
      system: SYSTEM_PROMPT,
      output_config: { effort: "low" },
      fallbacks: "default",
      tools: [{
        type: "web_search_20260318",
        name: "web_search",
        max_uses: 3,
        user_location: { type: "approximate", country: "KR", timezone: "Asia/Seoul" }
      }],
      messages: turnBlocks.length ? [...messages, { role: "assistant", content: turnBlocks }] : messages
    };
    if (convo.container) body.container = convo.container;

    const res = await fetch(API_URL, {
      method: "POST",
      signal,
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2026-10-21",
        "anthropic-beta": "server-side-fallback-2026-07-01",
        "anthropic-dangerous-direct-browser-access": "true"
      },
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      const err = new Error("HTTP " + res.status);
      err.status = res.status;
      try { err.detail = (await res.json()).error.message; } catch (_) {}
      throw err;
    }

    const base = offset;
    const result = await readStream(res.body, (ev) => {
      if (typeof ev.index === "number") ev.index += base;
      safePost(port, ev);
    });
    offset += result.count;
    if (result.container) convo.container = result.container;
    turnBlocks.push(...result.content);

    if (result.stopReason === "pause_turn") continue; // 검색이 길어져 잠시 멈췄습니다. 이어서 받습니다.
    if (result.stopReason === "refusal") {
      safePost(port, { type: "error", message: "이 내용은 AI가 답하지 않기로 했습니다. 다른 질문으로 시도해 주십시오." });
      return;
    }
    convo.messages = [...messages, { role: "assistant", content: turnBlocks }];
    safePost(port, { type: "done", stopReason: result.stopReason });
    return;
  }
  safePost(port, { type: "done", stopReason: "pause_turn" });
}

// SSE 스트림을 읽어 내용 블록을 다시 조립합니다.
// 팝업에는 글자 조각, 검색어, 출처를 그때그때 보냅니다.
async function readStream(stream, emit) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  const blocks = [];
  const partialJson = {};
  let buf = "";
  let stopReason = null;
  let container = null;

  const handle = (data) => {
    let ev;
    try { ev = JSON.parse(data); } catch (_) { return; }
    switch (ev.type) {
      case "message_start":
        if (ev.message && ev.message.container) container = ev.message.container.id || null;
        break;
      case "content_block_start": {
        const b = structuredClone(ev.content_block);
        blocks[ev.index] = b;
        if (b.type === "text") emit({ type: "block-start", index: ev.index });
        else if (b.type !== "thinking" && b.type !== "redacted_thinking") emit({ type: "tool", index: ev.index });
        if (b.type === "web_search_tool_result" && Array.isArray(b.content)) {
          emit({ type: "results", results: b.content.filter((r) => r.type === "web_search_result").map((r) => ({ url: r.url, title: r.title })) });
        }
        break;
      }
      case "content_block_delta": {
        const b = blocks[ev.index];
        const d = ev.delta;
        if (!b || !d) break;
        if (d.type === "text_delta") {
          b.text = (b.text || "") + d.text;
          emit({ type: "text", index: ev.index, text: d.text });
        } else if (d.type === "citations_delta") {
          (b.citations = b.citations || []).push(d.citation);
          emit({ type: "cite", index: ev.index, url: d.citation.url, title: d.citation.title });
        } else if (d.type === "input_json_delta") {
          partialJson[ev.index] = (partialJson[ev.index] || "") + d.partial_json;
        } else if (d.type === "thinking_delta") {
          b.thinking = (b.thinking || "") + d.thinking;
        } else if (d.type === "signature_delta") {
          b.signature = d.signature;
        }
        break;
      }
      case "content_block_stop": {
        const b = blocks[ev.index];
        if (b && partialJson[ev.index] !== undefined) {
          try { b.input = JSON.parse(partialJson[ev.index] || "{}"); } catch (_) { b.input = {}; }
          if (b.type === "server_tool_use" && b.name === "web_search" && b.input.query) {
            emit({ type: "searching", query: b.input.query });
          }
        }
        if (b && b.type === "text") emit({ type: "block-stop", index: ev.index });
        break;
      }
      case "message_delta":
        if (ev.delta && ev.delta.stop_reason) stopReason = ev.delta.stop_reason;
        if (ev.delta && ev.delta.container) container = ev.delta.container.id || container;
        break;
      case "error": {
        const err = new Error((ev.error && ev.error.message) || "스트림 오류");
        if (ev.error && ev.error.type === "overloaded_error") err.status = 529;
        throw err;
      }
    }
  };

  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let cut;
    while ((cut = buf.indexOf("\n\n")) !== -1) {
      const chunk = buf.slice(0, cut);
      buf = buf.slice(cut + 2);
      const data = chunk.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trimStart()).join("\n");
      if (data) handle(data);
    }
  }
  return { stopReason, container, content: blocks.filter(Boolean), count: blocks.length };
}

// 테스트용(브라우저 밖에서 불러올 때)
if (typeof module !== "undefined") module.exports = { readStream, SYSTEM_PROMPT };
