const $ = (id) => document.getElementById(id);

function say(text, ok) {
  $("msg").textContent = text;
  $("msg").className = "msg " + (ok ? "ok" : "bad");
}

chrome.storage.local.get(["apiKey", "model"]).then(({ apiKey, model }) => {
  if (apiKey) $("key").value = apiKey;
  if (model) $("model").value = model;
});

chrome.commands.getAll().then((cmds) => {
  const c = cmds.find((x) => x.name === "explain-selection");
  if (c && c.shortcut) $("shortcut").textContent = `지금 단축키는 ${c.shortcut}입니다. chrome://extensions/shortcuts`;
});

$("save").addEventListener("click", async () => {
  const apiKey = $("key").value.trim();
  if (!apiKey) return say("API 키를 넣어 주십시오.", false);
  await chrome.storage.local.set({ apiKey, model: $("model").value });
  say("저장했습니다.", true);
});

// 아주 짧은 요청 하나로 키와 모델이 맞는지 확인합니다.
$("test").addEventListener("click", async () => {
  const apiKey = $("key").value.trim();
  if (!apiKey) return say("API 키를 넣어 주십시오.", false);
  say("확인하는 중입니다…", true);
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2026-10-21",
        "anthropic-dangerous-direct-browser-access": "true"
      },
      body: JSON.stringify({
        model: $("model").value,
        max_tokens: 256,
        output_config: { effort: "low" },
        messages: [{ role: "user", content: "'연결됨'이라고만 답하십시오." }]
      })
    });
    if (res.ok) return say("연결되었습니다. 저장을 누르면 바로 쓸 수 있습니다.", true);
    let detail = "";
    try { detail = (await res.json()).error.message; } catch (_) {}
    if (res.status === 401) return say("API 키가 맞지 않습니다.", false);
    say(`연결하지 못했습니다 (${res.status}) ${detail}`, false);
  } catch (e) {
    say("인터넷 연결을 확인해 주십시오.", false);
  }
});
