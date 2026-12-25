# S.M 사이트 인수인계 (2026-12-21 최찬규 → 김현성, 2026-12-22 GitHub로 옮김)

이 폴더는 S.M(Selfish Market) 사이트의 원본 파일 전체입니다. 이 파일을 먼저 읽고 이어서 작업하면 됩니다.
Claude에게 처음 말할 때: "HANDOFF.md 읽고 이 사이트 이어서 작업해줘."

## 한눈에 보기

| 항목 | 내용 |
| --- | --- |
| 팀 | S.M(Selfish Market) · 김현성, 최찬규 |
| 활동 | 드리미학교 2026-2 3P 창의활동 |
| 발표 | 2026-12-26, 사이트를 소개하는 단순 발표(심사 아님) |
| 사이트 주소 | https://we-are-die.github.io/sm-site/ (GitHub Pages, 공개) |
| 원본 저장소 | https://github.com/we-are-die/sm-site (GitHub 조직 we-are-die, 공개) |
| 예전 주소 | 최찬규 계정의 Claude 사이트(https://claude.ai/artifact/FNNnhxZj17fBTxASLYCi1K)는 2026-12-22부터 쓰지 않습니다. 여기서 고친 내용은 GitHub 사이트에 반영되지 않습니다. |
| 만든 방법 | Claude로 만든 정적 웹사이트(HTML·CSS·자바스크립트). 빌드 과정 없음 |

## 사이트 구성

메뉴는 네 개이며, 순서와 이름은 `js/layout.js`의 MENU 목록 한 곳에서 바꿉니다.

| 메뉴 | 파일 | 내용 | 상태 |
| --- | --- | --- | --- |
| 홈 | index.html (+ js/home.js, css/home.css) | 마을 공동 목초지 실험, 죄수의 딜레마, 사이트 안내 | 완성 |
| 경제용어 사전 | dictionary.html (+ js/dictionary.js, css/dictionary.css) | 용어 421개 검색, 5단계로 읽는 사전 | 완성 |
| 카드뉴스 | cards.html (+ js/cardnews.js) | 경제 개념 카드뉴스 10편 계획 | 1편(기회비용)만 완성, 2~10편은 제목과 정의만 |
| 활동 소개 | about.html | 탐구 질문, 두 갈래 탐구, 흐름, 읽은 자료, 평가 기준, 팀 | 완성 |

최찬규가 뺀 것: 홈 첫 화면(큰 제목 영역), 독서노트 탭, 홈의 팀 소개, 용어 화면의 '나온 곳' 줄. 예전 파일은 최찬규 컴퓨터의 보관 폴더에만 있고 이 압축 파일에는 넣지 않았습니다.

## 콘텐츠 원칙 (반드시 지킬 것)

1. 말투는 합니다체입니다. "~입니다, ~했습니다", 질문은 "~까요?". "~해요, ~이에요"는 쓰지 않습니다.
2. 사례는 한국과 세계의 실제 사례만 씁니다. "아빠의 치킨집" 같은 지어낸 장면은 쓰지 않습니다.
3. 숫자와 사실을 지어내지 않습니다. 확인되지 않은 통계, 날짜, 뉴스는 넣지 않습니다.
4. 다른 매체의 글을 가져오지 않습니다. 특히 어피티(uppity.co.kr) 경제사전은 형식만 참고하고 문장은 베끼거나 바꿔 쓰지 않습니다.
5. 기업을 잘못한 쪽으로 쓸 때는 법원 판결이나 공정거래위원회 처분처럼 널리 알려진 사건만 씁니다.

## 경제용어 사전

화면에는 용어 421개(미시 218개, 거시 203개)가 나옵니다. 데이터에는 422개가 있지만 '청지기직' 하나는 화면에서 뺍니다(`js/dictionary.js`의 DROP 목록). 용어를 검색하거나 분야·주제로 찾아 들어가면 용어마다 같은 5단계 순서로 읽힙니다.

1. 궁금증: 질문 하나로 시작합니다.
2. 핵심 정의: 한 줄 정의와 쉬운 설명. 해당하는 용어에는 그래프(42종)가 붙습니다.
3. 비슷한 개념과 비교: 헷갈리는 용어와의 차이(예: 인플레이션과 디플레이션).
4. 실제 사례: 소제목을 단 한국과 세계의 실제 사례.
5. 판단 기준: 이 개념이 맞는지 가려내는 기준 세 가지.

그 아래에 관련 용어, 구글 뉴스 검색 링크, 이전/다음 용어가 붙습니다. 맨 위 사진은 위키미디어 공용 사진이며 출처가 함께 표시됩니다.

| 고칠 내용 | 파일 | 칸 이름 |
| --- | --- | --- |
| 용어 이름, 영어, 분야, 주제, 한 줄 정의, 그래프, 관련 용어 | `js/terms/a-*.js` ~ `i-*.js` | t, en, big, cat, one, graph, graphNote, rel |
| 쉬운 설명, 비교 | `js/terms/plus-a.js` ~ `plus-i.js` | easy, vs |
| 궁금증 질문, 실제 사례, 판단 기준 | `js/terms/v3-a.js` ~ `v3-i.js` | ask, cases(h 소제목, b 본문), judge |
| 다른 이름(검색용 별칭) | `js/terms/extra.js` | 별칭 목록 |
| 그래프 그림 | `js/graphs.js` | 그래프 42종 |
| 사진과 출처 | `img/photos/`, `img/photos/credits.js` | 주제별 사진 3장씩 |
| 화면을 그리는 코드 | `js/dictionary.js` | 손볼 일이 거의 없음 |

`a-*.js` 파일에는 예전 설명(d, how, bg 같은 칸)이 해요체로 남아 있지만 화면에는 나오지 않습니다. ch 칸의 "맨큐 1장" 같은 장 표시도 화면에 나오지 않습니다.

## AI 도우미 크롬 확장

(2026-12-25) 사이트에서 AI 도우미 메뉴와 페이지(`helper.html`)를 뺐습니다. 확장 코드(`ai-extension/`)와 설치 파일(`sm-ai-extension.zip`)은 저장소에 남아 있습니다.

S.M 도우미는 어느 사이트에서나 궁금한 부분에 밑줄을 긋고 질문하면 답해 주는 크롬 확장입니다. 코드는 다 만들었지만, 실제 API 키로 끝까지 돌려 본 적은 아직 없습니다.

쓰는 방법:
1. Alt+Shift+E(맥은 Option+Shift+E)를 누르면 밑줄 모드가 켜집니다.
2. 궁금한 부분을 드래그하면 형광펜 밑줄이 그어지고 작은 댓글 칸이 열립니다.
3. 질문을 쓰거나 빠른 질문 버튼(기본 설명, 쉽게 설명, 왜 그럴까?, 실제 사례, 최근 소식)을 누릅니다.
4. 도우미가 웹 검색을 한 뒤 답하고, 끝에 출처 링크를 답니다.
5. Esc를 누르면 댓글 칸이 닫히고, 한 번 더 누르면 밑줄 모드가 꺼집니다.

질문을 비우고 보내면 정의 → 원리(원인→결과) → 예시 → 최근 상황 → 출처 순서로 기본 설명을 합니다.

| 파일 | 하는 일 |
| --- | --- |
| `ai-extension/manifest.json` | 확장 이름, 권한, 단축키 |
| `ai-extension/background.js` | Claude API 호출, 웹 검색, 대화 기록. 답변 규칙(SYSTEM_PROMPT)이 여기 있음 |
| `ai-extension/content.js` | 페이지 위의 밑줄과 댓글 칸 화면 |
| `ai-extension/options.html`, `options.js` | 설정 화면(API 키, 모델 고르기, 연결 시험) |
| `ai-extension/icons/` | 아이콘 |
| `sm-ai-extension.zip` | 위 파일을 묶은 설치 파일 |

설치: 크롬에서 chrome://extensions → 개발자 모드 켜기 → '압축해제된 확장 프로그램을 로드합니다' → 압축을 푼 폴더 선택.
비용: Anthropic API 키가 필요하고 질문할 때마다 그 키의 계정에 요금이 나갑니다. 키는 남에게 보여 주거나 사이트에 올리지 않습니다.

## 파일 구조와 디자인 규칙

정적 사이트라서 파일을 고치면 그대로 화면에 반영됩니다. 글만 바꿀 때는 대부분 데이터 파일(`js/terms/`, `js/cardnews.js`)만 고치면 됩니다.

```
sm-site/
├─ index.html · dictionary.html · cards.html · about.html
├─ css/   site.css(공통) · home.css · dictionary.css
├─ js/    layout.js(메뉴·꼬리말) · dictionary.js · graphs.js · cardnews.js · home.js
│  └─ terms/   용어 데이터 28개 파일
├─ img/photos/   사진 69장 + credits.js(출처)
├─ ai-extension/   크롬 확장 코드
├─ sm-ai-extension.zip   확장 설치 파일 (사이트에서 연결하는 곳은 없습니다)
├─ HANDOFF.md   이 문서
└─ .gitignore · .nojekyll   GitHub용 설정 파일. 지우지 않습니다.
```

- 모든 경로는 `css/site.css`처럼 상대 경로로 씁니다. `/css/site.css`처럼 `/`로 시작하면 GitHub 사이트 주소(`/sm-site/` 아래)에서 깨집니다.
- `ai-extension/` 안의 파일을 고치면 `sm-ai-extension.zip`도 다시 묶어야 방문자가 새 버전을 받습니다.

- 밝은 종이 느낌의 테마 하나만 씁니다. 다크 모드는 없습니다.
- 색은 `css/site.css` 맨 위의 이름 붙은 색만 씁니다.

| 이름 | 색 | 쓰는 곳 |
| --- | --- | --- |
| --paper | #fbf6ea | 바탕 |
| --ink | #1f1c17 | 글자 |
| --line | #e2d8c2 | 테두리 |
| --mark | #ffe066 | 형광펜 강조 |
| --order | #1f6b4b | 초록, 질서·협력 쪽 |
| --collapse | #b5442c | 붉은색, 붕괴·경고 쪽 |

- 자주 쓰는 틀: `.wrap`(가운데 폭), `.page-top`(페이지 머리), `.band`(띠 구역), `.box`(상자, `.box.order`·`.box.collapse`), `.btn`(버튼).
- 한국어 줄바꿈이 단어 중간에서 끊기지 않도록 `word-break: keep-all`을 씁니다.

## 진행 중이거나 남은 일

- [ ] 홈, 카드뉴스, 활동 소개의 말투를 합니다체로 바꿀지 정하기. 사전과 AI 도우미는 이미 합니다체입니다.
- [ ] AI 도우미를 실제 API 키로 시험하기. 뉴스 기사 2~3개에 밑줄을 긋고 질문해 답의 순서, 말투, 출처 링크를 확인합니다.
- [ ] 발표 준비: 어느 페이지를 어떤 순서로 보여 줄지 정하기.
- [ ] (선택) 카드뉴스 2~10편 만들기: 비교우위, 수요와 공급, 외부효과, 공공재와 공유자원, 죄수의 딜레마, GDP, 인플레이션, 실업, 주식. 제목과 정의는 `js/cardnews.js`에 있습니다.
- [ ] (선택) '생산과비용', '노동시장·실업' 주제의 어울리지 않는 사진 바꾸기.
- [ ] (선택) 활동 소개의 팀 소개 다듬기.
- [x] (2026-12-22) 사이트를 GitHub Pages로 옮김. AI 도우미 페이지의 '설치 파일 받기' 버튼이 Claude 밖에서도 `sm-ai-extension.zip`을 바로 내려받도록 고침(`helper.html`, `css/site.css`의 `[hidden]` 규칙).

## 함께 작업하는 방법 (2026-12-22부터 GitHub)

원본은 GitHub 저장소 `we-are-die/sm-site` 하나입니다. 구글 드라이브의 'S.M 사이트 원본 (2026-12-21)' 폴더와 zip 파일은 예전 사본이므로 더 고치지 않습니다.

처음 한 번:
1. GitHub 계정을 만들고 **Settings → Emails**에서 **Keep my email addresses private**와 **Block command line pushes that expose my email**를 켭니다. 켜지 않으면 실제 이메일이 공개 기록에 남습니다.
2. 조직 we-are-die의 초대(메일 또는 github.com 알림)를 수락합니다.
3. GitHub Desktop을 설치하고 로그인합니다. **Settings → Git**의 Email이 `…@users.noreply.github.com` 주소인지 확인합니다.
4. **File → Clone repository**에서 `we-are-die/sm-site`를 고릅니다. 이 폴더가 작업 폴더입니다. 클라우드 동기화 폴더(iCloud의 '문서'·'데스크탑', 구글 드라이브) 밖에 두는 것이 안전합니다.

고칠 때마다:
1. GitHub Desktop에서 **Fetch origin**을 누르고, **Pull origin**이 보이면 누릅니다. 상대가 올린 최신 내용을 먼저 받습니다.
2. 작업 폴더를 VS Code에서 열고 Claude Code에게 "HANDOFF.md 읽고 이어서 작업해줘"라고 말한 뒤 고칠 내용을 말합니다.
3. `index.html`을 브라우저로 열어 확인합니다.
4. GitHub Desktop 왼쪽 아래 **Summary**에 고친 내용을 짧게 쓰고 **Commit to main**을 누릅니다.
5. **Push origin**을 누릅니다. 1~2분 뒤 사이트 주소에 반영됩니다.

주의할 점:
- 두 사람이 같은 파일을 동시에 고치면 나중에 올리는 쪽에 충돌이 납니다. 내용이 사라지지는 않지만 정리가 번거로우므로 맡을 페이지를 나눠 정합니다. 예를 들어 김현성은 카드뉴스, 최찬규는 홈과 활동 소개를 맡습니다.
- 저장소와 사이트는 모두 공개 상태입니다. API 키, 이메일, 전화번호 같은 개인 정보는 파일에 넣지 않습니다.
- 잘못 올린 경우에도 GitHub Desktop의 **History** 탭에서 이전 상태로 되돌릴 수 있습니다.
