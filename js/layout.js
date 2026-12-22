// 모든 페이지에 같은 머리(메뉴)와 꼬리를 넣는다.
// 메뉴를 바꾸려면 MENU 목록만 고치면 된다.
const MENU = [
  ["index.html", "홈"],
  ["dictionary.html", "경제용어 사전"],
  ["cards.html", "카드뉴스"],
  ["helper.html", "AI 도우미"],
  ["about.html", "활동 소개"],
];
// 하위 페이지가 생기면 { "하위.html": "메뉴.html" } 로 메뉴에 불이 들어오게
const PARENT = {};

(function () {
  const here = location.pathname.split("/").pop() || "index.html";
  const active = PARENT[here] || here;
  const links = MENU.map(([href, label]) =>
    `<a href="${href}"${href === active ? ' aria-current="page"' : ""}>${label}</a>`).join("");

  document.body.insertAdjacentHTML("afterbegin", `
    <header class="top">
      <div class="wrap">
        <a class="brand" href="index.html">S.M<small>Selfish Market</small></a>
        <button class="menu-btn" aria-expanded="false" aria-controls="menu">메뉴</button>
        <nav class="menu" id="menu" aria-label="주 메뉴">${links}</nav>
      </div>
    </header>`);

  document.body.insertAdjacentHTML("beforeend", `
    <footer class="foot">
      <div class="wrap">
        <div><strong>S.M (Selfish Market)</strong> · 2026-2 드리미학교 3P 창의활동 · 김현성, 최찬규</div>
        <div>이 사이트의 내용은 팀이 읽은 책을 정리한 학습 노트입니다.</div>
      </div>
    </footer>`);

  // 오른쪽 아래 마스코트 (js/mascot.js)
  const mascot = document.createElement("script");
  mascot.src = "js/mascot.js";
  document.body.appendChild(mascot);

  const btn = document.querySelector(".menu-btn");
  const nav = document.getElementById("menu");
  btn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", open);
  });
})();
