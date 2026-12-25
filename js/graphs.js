// 경제용어 사전 그래프: 교과서 그래프를 SVG로 직접 그린다.
// GRAPHS[id] = { title, svg() }. 좌표는 0~100 (왼쪽 아래가 원점).
(function () {
  const X0 = 96, Y0 = 262, XW = 300, YH = 236;
  const X = v => +(X0 + v / 100 * XW).toFixed(1);
  const Y = v => +(Y0 - v / 100 * YH).toFixed(1);
  const COL = { d: "#2f5d8a", s: "#b5442c", g: "#1f6b4b", k: "#1f1c17", m: "#57514a", a: "#ffe066" };

  const line = (x1, y1, x2, y2, c = "k", o = {}) =>
    `<line x1="${X(x1)}" y1="${Y(y1)}" x2="${X(x2)}" y2="${Y(y2)}" stroke="${COL[c] || c}" stroke-width="${o.w || 2.5}"${o.dash ? ' stroke-dasharray="5 5"' : ""}${o.arrow ? ' marker-end="url(#arr)"' : ""} stroke-linecap="round"/>`;
  const guide = (x, y) => line(x, 0, x, y, "m", { dash: 1, w: 1.2 }) + line(0, y, x, y, "m", { dash: 1, w: 1.2 });
  const text = (x, y, s, c = "k", a = "start", o = {}) =>
    `<text x="${X(x)}" y="${Y(y)}" fill="${COL[c] || c}" text-anchor="${a}" font-size="${o.size || 13}"${o.bold ? ' font-weight="700"' : ""}>${s}</text>`;
  const dot = (x, y, c = "k") => `<circle cx="${X(x)}" cy="${Y(y)}" r="4.5" fill="${COL[c] || c}"/>`;
  const poly = (pts, fill, op = .55) => `<polygon points="${pts.map(p => X(p[0]) + "," + Y(p[1])).join(" ")}" fill="${COL[fill] || fill}" fill-opacity="${op}"/>`;
  const curve = (f, a, b, c = "k", o = {}) => {
    const pts = [];
    for (let i = 0; i <= 60; i++) { const x = a + (b - a) * i / 60; pts.push(X(x) + "," + Y(f(x))); }
    return `<polyline points="${pts.join(" ")}" fill="none" stroke="${COL[c] || c}" stroke-width="${o.w || 2.5}"${o.dash ? ' stroke-dasharray="5 5"' : ""} stroke-linejoin="round"/>`;
  };
  const tx = (x, s) => text(x, -6.5, s, "m", "middle", { size: 12 });
  const ty = (y, s) => `<text x="${X0 - 8}" y="${Y(y) + 4}" fill="${COL.m}" text-anchor="end" font-size="12">${s}</text>`;
  const axes = (xl, yl) =>
    `<defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${COL.k}"/></marker></defs>` +
    `<line x1="${X0}" y1="${Y0}" x2="${X0}" y2="14" stroke="${COL.k}" stroke-width="2"/><line x1="${X0}" y1="${Y0}" x2="${X0 + XW + 6}" y2="${Y0}" stroke="${COL.k}" stroke-width="2"/>` +
    `<text x="${X0 + XW + 6}" y="${Y0 + 34}" text-anchor="end" font-size="13" fill="${COL.k}" font-weight="700">${xl}</text>` +
    `<text x="${X0 - 4}" y="8" text-anchor="start" font-size="13" fill="${COL.k}" font-weight="700">${yl}</text>`;
  const wrap = (body, xl = "수량", yl = "가격") =>
    `<svg viewBox="0 0 440 310" role="img" xmlns="http://www.w3.org/2000/svg" font-family="Pretendard Variable, Pretendard, sans-serif">${axes(xl, yl)}${body}</svg>`;
  const bracket = (x1, x2, y, s, c = "k") => line(x1, y, x2, y, c, { w: 2 }) + line(x1, y - 2, x1, y + 2, c, { w: 2 }) + line(x2, y - 2, x2, y + 2, c, { w: 2 }) + text((x1 + x2) / 2, y + 3.5, s, c, "middle", { bold: 1 });

  // 기본 수요·공급: D: y = 95 - 0.85x, S: y = 10 + 0.85x, 균형 (50, 52.5)
  const Df = x => 95 - 0.85 * x, Sf = x => 10 + 0.85 * x;
  const Dinv = y => (95 - y) / 0.85, Sinv = y => (y - 10) / 0.85;
  const DS = (dl = "수요 D", sl = "공급 S") =>
    line(0, Df(0), 95, Df(95), "d") + text(98, Df(95) - 8, dl, "d", "end") +
    line(0, Sf(0), 95, Sf(95), "s") + text(93, Sf(93) + 4, sl, "s", "end");

  // 비용곡선: VC = 30q - 0.6q² + 0.006q³, FC = 600
  const AVC = q => 30 - 0.6 * q + 0.006 * q * q;
  const MC = q => 30 - 1.2 * q + 0.018 * q * q;
  const ATC = q => AVC(q) + 600 / q;
  let qe = 10; for (let q = 10; q < 95; q += .1) if (ATC(q) < ATC(qe)) qe = q;

  const G = {
    ppf: { title: "생산가능곡선", svg: () => wrap(
      `<polyline points="${Array.from({ length: 61 }, (_, i) => { const a = i / 60 * Math.PI / 2; return X(85 * Math.sin(a)) + "," + Y(85 * Math.cos(a)); }).join(" ")}" fill="none" stroke="${COL.g}" stroke-width="2.5"/>` +
      dot(60, Math.sqrt(85 * 85 - 3600), "g") + text(62, Math.sqrt(85 * 85 - 3600) + 3, "A 효율적", "g") +
      dot(35, 40, "m") + text(37, 37, "B 비효율적", "m") +
      dot(75, 70, "s") + text(73, 77, "C 지금은 불가능", "s", "end") +
      "",
      "자동차 생산량", "컴퓨터 생산량") },

    demand: { title: "수요곡선", svg: () => wrap(
      line(5, Df(5), 95, Df(95), "d") + text(96, Df(95) - 1, "수요 D", "d") +
      dot(30, Df(30), "d") + guide(30, Df(30)) + tx(30, "Q₁") + ty(Df(30), "P₁") +
      dot(65, Df(65), "d") + guide(65, Df(65)) + tx(65, "Q₂") + ty(Df(65), "P₂") +
      line(33, Df(33) - 3, 61, Df(61) - 3, "k", { w: 1.5, arrow: 1 }) + text(50, Df(50) - 9, "값이 내리면 더 삽니다", "k", "middle", { size: 12 })) },

    supply: { title: "공급곡선", svg: () => wrap(
      line(5, Sf(5), 95, Sf(95), "s") + text(93, Sf(93) + 4, "공급 S", "s", "end") +
      dot(30, Sf(30), "s") + guide(30, Sf(30)) + tx(30, "Q₁") + ty(Sf(30), "P₁") +
      dot(70, Sf(70), "s") + guide(70, Sf(70)) + tx(70, "Q₂") + ty(Sf(70), "P₂") +
      line(34, Sf(34) + 5, 64, Sf(64) + 5, "k", { w: 1.5, arrow: 1 }) + text(44, Sf(44) + 12, "값이 오르면 더 팝니다", "k", "middle", { size: 12 })) },

    equilibrium: { title: "수요와 공급의 균형", svg: () => wrap(
      DS() + guide(50, 52.5) + dot(50, 52.5) + tx(50, "균형거래량 Q*") + ty(52.5, "P*") +
      text(53, 57, "균형", "k", "start", { bold: 1 })) },

    "surplus-shortage": { title: "초과공급과 초과수요", svg: () => wrap(
      DS() + line(0, 75, 100, 75, "m", { dash: 1, w: 1.2 }) + ty(75, "높은 값") +
      bracket(Dinv(75), Sinv(75), 75, "초과공급", "s") +
      line(0, 30, 100, 30, "m", { dash: 1, w: 1.2 }) + ty(30, "낮은 값") +
      bracket(Sinv(30), Dinv(30), 30, "초과수요", "d") + dot(50, 52.5)) },

    "demand-shift": { title: "수요곡선의 이동과 곡선 위의 이동", svg: () => wrap(
      line(5, Df(5), 85, Df(85), "d") + text(86, Df(85) - 1, "D₁", "d") +
      line(25, Df(5), 100, Df(80), "d", { dash: 1 }) + text(100, Df(80) + 5, "D₂", "d", "end") +
      line(40, Df(40), 58, Df(40), "k", { w: 1.5, arrow: 1 }) +
      dot(20, Df(20), "d") + dot(60, Df(60), "d") + line(23, Df(23) - 4, 57, Df(57) - 4, "m", { w: 1.2, arrow: 1 }) +
      text(100, 96, "검은 화살표: 수요 증가(곡선이 이동)", "k", "end", { size: 11 }) + text(100, 90, "회색 화살표: 가격 변화(곡선 위 이동)", "m", "end", { size: 11 })) },

    "supply-shift": { title: "공급곡선의 이동", svg: () => wrap(
      line(5, Df(5), 95, Df(95), "d") + text(96, Df(95) - 1, "D", "d") +
      line(5, Sf(5), 95, Sf(95), "s") + text(93, Sf(93) + 4, "S₁", "s", "end") +
      line(5, Sf(5) + 22, 75, Sf(75) + 22, "s", { dash: 1 }) + text(73, Sf(75) + 22, "S₂", "s", "end") +
      line(62, Sf(62), 49, Sf(62), "k", { w: 1.5, arrow: 1 }) + text(60, Sf(62) - 6, "공급 감소", "k", "middle", { size: 11 }) +
      dot(50, 52.5) + dot(37.1, Df(37.1), "s") + guide(37.1, Df(37.1)) + ty(Df(37.1), "P₂") + ty(52.5, "P₁") + guide(50, 52.5) + tx(37, "Q₂") + tx(50, "Q₁")) },

    elasticity: { title: "탄력적인 수요와 비탄력적인 수요", svg: () => wrap(
      line(40, 92, 60, 8, "d") + text(41, 93, "비탄력적", "d", "end", { size: 12 }) +
      line(5, 64, 95, 36, "g") + text(95, 31, "탄력적", "g", "end", { size: 12 }) +
      line(0, 50, 100, 50, "m", { dash: 1, w: 1 }) + line(0, 60, 100, 60, "m", { dash: 1, w: 1 }) + ty(50, "P₁") + ty(60, "P₂") +
      dot(50, 50) + dot(47.6, 60, "d") + dot(17.9, 60, "g") +
      text(30, 72, "값이 똑같이 올라도", "k", "middle", { size: 12 }) + text(30, 66, "탄력적이면 수요량이 크게 줄어듭니다", "k", "middle", { size: 12 })) },

    "elastic-extremes": { title: "완전비탄력적 수요와 완전탄력적 수요", svg: () => wrap(
      line(30, 5, 30, 95, "d") + text(32, 88, "완전비탄력적", "d", "start", { size: 12 }) + text(32, 82, "(값과 상관없이 같은 양)", "d", "start", { size: 11 }) +
      line(5, 40, 95, 40, "g") + text(94, 44, "완전탄력적", "g", "end", { size: 12 }) + text(94, 33, "(값이 조금만 올라도 수요가 0)", "g", "end", { size: 11 })) },

    revenue: { title: "총수입 = 가격 × 판매량", svg: () => wrap(
      poly([[0, 0], [40, 0], [40, Df(40)], [0, Df(40)]], "a", .7) +
      line(5, Df(5), 95, Df(95), "d") + text(96, Df(95) - 1, "D", "d") + dot(40, Df(40)) + tx(40, "Q") + ty(Df(40), "P") +
      text(20, 30, "총수입", "k", "middle", { bold: 1 }) + text(20, 24, "P × Q", "k", "middle")) },

    "price-ceiling": { title: "가격상한제", svg: () => wrap(
      DS() + line(0, 32, 100, 32, "k", { w: 2 }) + text(99, 35, "가격상한", "k", "end", { bold: 1 }) +
      bracket(Sinv(32), Dinv(32), 18, "물량 부족", "d") + line(Sinv(32), 32, Sinv(32), 18, "m", { dash: 1, w: 1 }) + line(Dinv(32), 32, Dinv(32), 18, "m", { dash: 1, w: 1 }) + dot(50, 52.5, "m")) },

    "price-floor": { title: "가격하한제", svg: () => wrap(
      DS() + line(0, 74, 100, 74, "k", { w: 2 }) + text(2, 77, "가격하한", "k", "start", { bold: 1 }) +
      bracket(Dinv(74), Sinv(74), 82, "남는 물량", "s") + line(Dinv(74), 74, Dinv(74), 82, "m", { dash: 1, w: 1 }) + line(Sinv(74), 74, Sinv(74), 82, "m", { dash: 1, w: 1 }) + dot(50, 52.5, "m")) },

    "tax-wedge": { title: "세금 쐐기와 조세귀착", svg: () => { const q = 85 / 1.7 - 25 / 1.7, pb = Df(q), ps = Sf(q); return wrap(
      DS() + line(q, ps, q, pb, "k", { w: 3 }) + text(q + 2, (pb + ps) / 2, "세금", "k", "start", { bold: 1 }) +
      guide(q, pb) + line(0, ps, q, ps, "m", { dash: 1, w: 1.2 }) + ty(pb, "구매자 값") + ty(ps, "판매자 값") + ty(52.5, "세금 전") + line(0, 52.5, 50, 52.5, "m", { dash: 1, w: 1 }) +
      dot(50, 52.5, "m") + tx(q, "세금 뒤 거래량")); } },

    welfare: { title: "소비자잉여와 생산자잉여", svg: () => wrap(
      poly([[0, 95], [0, 52.5], [50, 52.5]], "a", .8) + poly([[0, 52.5], [0, 10], [50, 52.5]], "g", .3) +
      DS() + dot(50, 52.5) + guide(50, 52.5) + ty(52.5, "가격") +
      text(14, 64, "소비자잉여", "k", "middle", { bold: 1, size: 12 }) + text(14, 41, "생산자잉여", "g", "middle", { bold: 1, size: 12 })) },

    deadweight: { title: "세금이 만드는 사중손실", svg: () => { const q = 60 / 1.7, pb = Df(q), ps = Sf(q); return wrap(
      poly([[0, pb], [q, pb], [q, ps], [0, ps]], "a", .7) + poly([[q, pb], [q, ps], [50, 52.5]], "s", .55) +
      DS() + text(q / 2, 52, "세수", "k", "middle", { bold: 1 }) + text(q + 4, 52, "사중손실", "s", "start", { bold: 1, size: 12 }) +
      ty(pb, "Pb") + ty(ps, "Ps") + tx(q, "세금 뒤") + tx(50, "세금 전") + line(50, 0, 50, 52.5, "m", { dash: 1, w: 1 })); } },

    laffer: { title: "래퍼곡선", svg: () => wrap(
      curve(x => 3.6 * x * (100 - x) / 100, 0, 100, "g") + dot(50, 90, "g") + text(50, 95, "세수가 가장 많은 세율", "g", "middle", { size: 12 }) +
      text(22, 40, "세율↑ → 세수↑", "k", "middle", { size: 12 }) + text(80, 40, "세율↑ → 세수↓", "s", "middle", { size: 12 }) + tx(0, "0%") + tx(100, "100%"),
      "세율", "세수") },

    "trade-import": { title: "세계가격이 낮으면 수입", svg: () => wrap(
      DS("국내 수요", "국내 공급") + line(0, 32, 100, 32, "k", { w: 2 }) + text(99, 35, "세계가격", "k", "end", { bold: 1 }) +
      bracket(Sinv(32), Dinv(32), 18, "수입", "d") + line(Sinv(32), 32, Sinv(32), 18, "m", { dash: 1, w: 1 }) + line(Dinv(32), 32, Dinv(32), 18, "m", { dash: 1, w: 1 }) + dot(50, 52.5, "m") + text(53, 55, "교역 전", "m", "start", { size: 11 })) },

    "trade-export": { title: "세계가격이 높으면 수출", svg: () => wrap(
      DS("국내 수요", "국내 공급") + line(0, 74, 100, 74, "k", { w: 2 }) + text(2, 77, "세계가격", "k", "start", { bold: 1 }) +
      bracket(Dinv(74), Sinv(74), 82, "수출", "s") + line(Dinv(74), 74, Dinv(74), 82, "m", { dash: 1, w: 1 }) + line(Sinv(74), 74, Sinv(74), 82, "m", { dash: 1, w: 1 }) + dot(50, 52.5, "m") + text(53, 50, "교역 전", "m", "start", { size: 11 })) },

    tariff: { title: "관세의 효과", svg: () => { const w = 28, t = 40; return wrap(
      poly([[Sinv(w), w], [Sinv(t), t], [Sinv(t), w]], "s", .5) + poly([[Dinv(t), t], [Dinv(w), w], [Dinv(t), w]], "s", .5) +
      poly([[Sinv(t), t], [Dinv(t), t], [Dinv(t), w], [Sinv(t), w]], "a", .7) +
      DS("국내 수요", "국내 공급") + line(0, w, 100, w, "k", { w: 1.8 }) + line(0, t, 100, t, "k", { w: 1.8, dash: 1 }) +
      ty(w, "세계가격") + ty(t, "세계가격+관세") + text((Sinv(t) + Dinv(t)) / 2, 33, "관세 수입", "k", "middle", { size: 11, bold: 1 }) +
      text(50, 12, "빨간 삼각형 두 개 = 사중손실", "s", "middle", { size: 12 })); } },

    "externality-neg": { title: "부정적 외부효과", svg: () => wrap(
      DS("수요(사적 가치)", "") + text(99, Sf(95) - 9, "공급(사적 비용)", "s", "end") + line(5, Sf(5) + 22, 80, Sf(80) + 22, "s", { dash: 1 }) + text(60, 93, "사회적 비용", "s", "end", { bold: 1 }) +
      dot(50, 52.5, "m") + text(51, -6.5, "시장", "m", "start", { size: 12 }) + line(50, 0, 50, 52.5, "m", { dash: 1, w: 1 }) +
      dot(37.1, Df(37.1), "g") + text(36, -6.5, "적정", "g", "end", { size: 12 }) + line(37.1, 0, 37.1, Df(37.1), "g", { dash: 1, w: 1 }) +
      text(51, 18, "시장은 너무 많이 만듭니다", "m", "start", { size: 11 })) },

    "externality-pos": { title: "긍정적 외부효과", svg: () => wrap(
      DS("수요(사적 가치)", "공급(사회적 비용)") + line(20, Df(0), 100, Df(80), "d", { dash: 1 }) +
      text(62, Df(42) + 6, "사회적 가치", "d", "start", { bold: 1 }) +
      dot(50, 52.5, "m") + text(49, -6.5, "시장", "m", "end", { size: 12 }) + line(50, 0, 50, 52.5, "m", { dash: 1, w: 1 }) +
      dot(64.9, Sf(64.9), "g") + text(66, -6.5, "적정", "g", "start", { size: 12 }) + line(64.9, 0, 64.9, Sf(64.9), "g", { dash: 1, w: 1 }) +
      text(8, 18, "시장은 너무 적게 만듭니다", "m", "start", { size: 11 })) },

    "production-fn": { title: "생산함수와 한계생산 체감", svg: () => wrap(
      curve(x => 92 * (1 - Math.exp(-x / 32)), 0, 100, "g") +
      line(10, 92 * (1 - Math.exp(-10 / 32)), 20, 92 * (1 - Math.exp(-10 / 32)), "m", { w: 1.2 }) + line(20, 92 * (1 - Math.exp(-10 / 32)), 20, 92 * (1 - Math.exp(-20 / 32)), "d", { w: 2 }) +
      line(70, 92 * (1 - Math.exp(-70 / 32)), 80, 92 * (1 - Math.exp(-70 / 32)), "m", { w: 1.2 }) + line(80, 92 * (1 - Math.exp(-70 / 32)), 80, 92 * (1 - Math.exp(-80 / 32)), "d", { w: 2 }) +
      text(22, 34, "처음 한 명: 많이 늘어납니다", "d", "start", { size: 12 }) + text(98, 68, "나중 한 명: 조금 늘어납니다", "d", "end", { size: 12 }),
      "노동자 수", "생산량") },

    "cost-curves": { title: "비용곡선: 한계비용, 평균총비용, 평균가변비용", svg: () => wrap(
      curve(MC, 12, 92, "s") + text(91, Math.min(98, MC(92)) - 2, "MC", "s", "end", { bold: 1 }) +
      curve(q => Math.min(100, ATC(q)), 9, 96, "d") + text(97, ATC(96) + 1, "ATC", "d", "start", { bold: 1 }) +
      curve(AVC, 9, 96, "g") + text(97, AVC(96) - 3, "AVC", "g", "start", { bold: 1 }) +
      dot(qe, ATC(qe)) + guide(qe, ATC(qe)) + tx(qe, "효율적 생산규모") + dot(50, AVC(50), "g"),
      "생산량", "비용") },

    lrac: { title: "장기평균비용곡선", svg: () => { const f = x => x < 38 ? 30 + 0.04 * (38 - x) ** 2 : x > 62 ? 30 + 0.04 * (x - 62) ** 2 : 30; return wrap(
      curve(f, 5, 95, "d") + line(38, 0, 38, 30, "m", { dash: 1, w: 1 }) + line(62, 0, 62, 30, "m", { dash: 1, w: 1 }) +
      text(20, 18, "규모의 경제", "g", "middle", { size: 12, bold: 1 }) + text(50, 18, "수익 불변", "k", "middle", { size: 12, bold: 1 }) + text(80, 18, "규모의 비경제", "s", "middle", { size: 12, bold: 1 }) +
      text(95, f(95) - 4, "장기 ATC", "d", "end", { size: 12 }),
      "생산량", "평균비용"); } },

    "competitive-firm": { title: "경쟁기업의 이윤 극대화", svg: () => { const p = 40, q = (1.2 + Math.sqrt(1.44 + 4 * 0.018 * (p - 30))) / 0.036; return wrap(
      poly([[0, p], [q, p], [q, ATC(q)], [0, ATC(q)]], "a", .7) +
      curve(MC, 12, 92, "s") + text(91, Math.min(98, MC(92)) - 2, "MC", "s", "end", { bold: 1 }) +
      curve(q => Math.min(100, ATC(q)), 9, 96, "d") + text(97, ATC(96) + 1, "ATC", "d", "start", { bold: 1 }) +
      line(0, p, 100, p, "g") + text(99, p + 3, "P = MR = AR", "g", "end", { bold: 1, size: 12 }) +
      dot(q, p) + line(q, 0, q, p, "m", { dash: 1, w: 1 }) + tx(q, "MC = P인 생산량") + text(q / 2, (p + ATC(q)) / 2 - 1.5, "이윤", "k", "middle", { size: 12, bold: 1 }),
      "생산량", "가격·비용"); } },

    monopoly: { title: "독점기업의 가격과 사중손실", svg: () => wrap(
      poly([[40, 58], [40, 26], [80, 26]], "s", .45) +
      line(0, 90, 100, 10, "d") + text(100, 4, "수요 D", "d", "end") + line(0, 90, 56, 0, "g") + text(55, 5, "MR", "g", "start", { bold: 1 }) +
      line(0, 26, 100, 26, "s") + text(99, 29, "MC", "s", "end", { bold: 1 }) +
      dot(40, 58) + guide(40, 58) + ty(58, "독점가격") + tx(40, "독점 생산량") + tx(80, "효율적 생산량") + line(80, 0, 80, 26, "m", { dash: 1, w: 1 }) +
      text(50, 31, "사중손실", "s", "start", { size: 12, bold: 1 })) },

    "budget-indiff": { title: "예산제약선과 무차별곡선", svg: () => wrap(
      line(0, 80, 80, 0, "k") + text(62, 23, "예산제약선", "k", "start", { size: 12 }) +
      curve(x => 1600 / x, 20, 80, "d") + text(80, 22, "I₂", "d", "start") +
      curve(x => 900 / x, 11.5, 90, "d", { dash: 1 }) + text(90, 12, "I₁", "d", "start") +
      curve(x => 2500 / x, 26, 95, "m", { dash: 1 }) + text(95, 29, "I₃(살 수 없음)", "m", "end", { size: 11 }) +
      dot(40, 40, "s") + text(42, 43, "최적점", "s", "start", { bold: 1 }),
      "피자 수량", "콜라 수량") },

    "labor-market": { title: "노동시장의 균형", svg: () => wrap(
      DS("노동수요(한계생산가치)", "노동공급") + dot(50, 52.5) + guide(50, 52.5) + ty(52.5, "균형임금") + tx(50, "고용량"),
      "노동량", "임금") },

    "loanable-funds": { title: "대부자금시장", svg: () => wrap(
      DS("수요(투자)", "공급(저축)") + dot(50, 52.5) + guide(50, 52.5) + ty(52.5, "r*") + tx(50, "대부자금량"),
      "대부자금의 양", "실질이자율") },

    "crowding-out": { title: "정부 적자와 구축효과", svg: () => wrap(
      line(0, Df(0), 95, Df(95), "d") + text(98, Df(95) - 8, "수요(투자)", "d", "end") +
      line(5, Sf(5), 95, Sf(95), "s") + text(93, Sf(93) + 4, "S₁", "s", "end") +
      line(5, Sf(5) + 22, 75, Sf(75) + 22, "s", { dash: 1 }) + text(73, Sf(75) + 22, "S₂(정부 적자)", "s", "end") +
      dot(50, 52.5) + dot(37.1, Df(37.1), "s") + ty(52.5, "r₁") + ty(Df(37.1), "r₂") + guide(37.1, Df(37.1)) + line(0, 52.5, 50, 52.5, "m", { dash: 1, w: 1 }) +
      text(3, 96, "이자율↑ → 민간 투자↓", "k", "start", { size: 12 }),
      "대부자금의 양", "실질이자율") },

    phillips: { title: "단기 필립스곡선", svg: () => { const f = x => 2500 / (x + 20) - 15; return wrap(
      curve(f, 5, 95, "d") + dot(20, f(20)) + text(22, f(20) + 3, "A 실업 낮음·물가 빨리 오름", "k", "start", { size: 12 }) +
      dot(70, f(70)) + text(70, f(70) - 9, "B 실업 높음·물가 천천히", "k", "middle", { size: 12 }),
      "실업률", "인플레이션율"); } },

    "phillips-lr": { title: "장기 필립스곡선", svg: () => { const f = (x, s) => 2500 / (x + 20) - 20 + s; return wrap(
      line(45, 4, 45, 96, "s", { w: 3 }) + text(46, 92, "장기 필립스곡선", "s", "start", { bold: 1, size: 12 }) + tx(45, "자연실업률") +
      curve(x => f(x, 0), 10, 95, "d") + curve(x => f(x, 30), 12, 95, "d", { dash: 1 }) +
      text(97, f(95, 0) + 5, "단기(기대 낮음)", "d", "end", { size: 11 }) + text(97, f(95, 30) + 5, "단기(기대 높음)", "d", "end", { size: 11 }),
      "실업률", "인플레이션율"); } },

    "ad-as": { title: "총수요와 총공급", svg: () => wrap(
      line(5, Df(5), 95, Df(95), "d") + text(96, Df(95) - 1, "AD", "d", "start", { bold: 1 }) +
      line(5, Sf(5) * .5 + 26, 95, Sf(95) * .5 + 26, "s") + text(95, Sf(95) * .5 + 30, "단기 AS", "s", "end", { bold: 1 }) +
      line(50, 5, 50, 96, "g") + text(51, 93, "장기 AS", "g", "start", { bold: 1 }) +
      dot(50, 52.5) + ty(52.5, "물가") + tx(50, "자연산출량"),
      "생산량", "물가") },

    stagflation: { title: "총공급 감소와 스태그플레이션", svg: () => { const s1 = x => 0.425 * x + 31.25, s2 = x => 0.425 * x + 51.25; const x2 = (95 - 51.25) / 1.275; return wrap(
      line(5, Df(5), 95, Df(95), "d") + text(96, Df(95) - 1, "AD", "d", "start", { bold: 1 }) +
      line(5, s1(5), 95, s1(95), "s") + text(95, s1(95) - 6, "AS₁", "s", "end", { bold: 1 }) +
      line(5, s2(5), 85, s2(85), "s", { dash: 1 }) + text(84, s2(85) + 3, "AS₂", "s", "end", { bold: 1 }) +
      dot(50, 52.5) + dot(x2, Df(x2), "s") + guide(x2, Df(x2)) + ty(Df(x2), "P₂") + ty(52.5, "P₁") + line(0, 52.5, 50, 52.5, "m", { dash: 1, w: 1 }) + line(50, 0, 50, 52.5, "m", { dash: 1, w: 1 }) +
      tx(x2, "Y₂") + tx(50, "Y₁") + text(70, 18, "생산↓ 물가↑", "s", "middle", { bold: 1 }),
      "생산량", "물가"); } },

    "ad-shift": { title: "총수요 감소와 경기침체", svg: () => { const s = x => 0.425 * x + 31.25, d2 = x => 75 - 0.85 * x; const x2 = (75 - 31.25) / 1.275; return wrap(
      line(5, Df(5), 95, Df(95), "d") + text(96, Df(95) - 1, "AD₁", "d", "start", { bold: 1 }) +
      line(5, d2(5), 85, d2(85), "d", { dash: 1 }) + text(85, d2(85) - 4, "AD₂", "d", "start", { bold: 1 }) +
      line(5, s(5), 95, s(95), "s") + text(95, s(95) - 6, "단기 AS", "s", "end", { bold: 1 }) +
      line(50, 5, 50, 96, "g") + text(51, 93, "장기 AS", "g", "start", { bold: 1 }) +
      dot(50, 52.5) + dot(x2, d2(x2), "d") + guide(x2, d2(x2)) + tx(x2, "Y₂") + tx(50, "Y₁") + text(18, 14, "생산↓ 물가↓", "d", "middle", { bold: 1 }),
      "생산량", "물가"); } },

    "liquidity-pref": { title: "유동성 선호와 이자율", svg: () => wrap(
      curve(x => 1800 / (x + 8) - 8, 8, 96, "d") + text(95, 1800 / 104 - 4, "화폐수요", "d", "end", { size: 12 }) +
      line(45, 4, 45, 96, "s") + text(46, 93, "화폐공급₁", "s", "start", { size: 12 }) +
      line(65, 4, 65, 96, "s", { dash: 1 }) + text(66, 93, "화폐공급₂", "s", "start", { size: 12 }) +
      dot(45, 1800 / 53 - 8) + dot(65, 1800 / 73 - 8, "s") + ty(1800 / 53 - 8, "r₁") + ty(1800 / 73 - 8, "r₂") +
      line(0, 1800 / 53 - 8, 45, 1800 / 53 - 8, "m", { dash: 1, w: 1 }) + line(0, 1800 / 73 - 8, 65, 1800 / 73 - 8, "m", { dash: 1, w: 1 }) +
      line(47, 62, 62, 62, "k", { w: 1.5, arrow: 1 }),
      "화폐의 양", "이자율") },

    "keynesian-cross": { title: "케인스의 교차모형", svg: () => wrap(
      line(0, 0, 95, 95, "m", { w: 2 }) + text(93, 97, "45도선(지출 = 소득)", "m", "end", { size: 12 }) +
      line(0, 25, 95, 25 + 0.6 * 95, "g") + text(3, 18, "계획된 지출", "g", "start", { bold: 1, size: 12 }) +
      dot(62.5, 62.5) + guide(62.5, 62.5) + tx(62.5, "균형소득"),
      "소득 Y", "지출 E") },

    "business-cycle": { title: "경기변동", svg: () => wrap(
      line(0, 22, 100, 78, "m", { dash: 1, w: 1.5 }) + text(2, 13, "점선: 장기 추세", "m", "start", { size: 12 }) +
      curve(x => 22 + 0.56 * x + 9 * Math.sin(x / 7.5), 0, 100, "d") +
      text(4.4 * 7.5 * 0 + 11.8, 22 + 0.56 * 11.8 + 9 + 4, "확장·호황", "g", "middle", { size: 12, bold: 1 }) +
      text(35.3, 22 + 0.56 * 35.3 - 9 - 7, "침체", "s", "middle", { size: 12, bold: 1 }) +
      text(82.4, 22 + 0.56 * 82.4 - 9 - 7, "침체", "s", "middle", { size: 12, bold: 1 }),
      "시간", "실질GDP") },

    "money-market": { title: "통화량 증가와 화폐의 가치", svg: () => wrap(
      curve(x => 1800 / (x + 8) - 8, 8, 96, "d") + text(95, 1800 / 104 - 4, "화폐수요", "d", "end", { size: 12 }) +
      line(40, 4, 40, 96, "s") + text(41, 93, "통화량₁", "s", "start", { size: 12 }) +
      line(65, 4, 65, 96, "s", { dash: 1 }) + text(66, 93, "통화량₂", "s", "start", { size: 12 }) +
      dot(40, 1800 / 48 - 8) + dot(65, 1800 / 73 - 8, "s") +
      text(70, 62, "돈이 많아지면", "k", "start", { size: 12 }) + text(70, 56, "돈의 가치↓ = 물가↑", "k", "start", { size: 12, bold: 1 }),
      "화폐의 양", "화폐의 가치(1/P)") },

    "fx-market": { title: "외환시장과 실질환율", svg: () => wrap(
      line(0, Df(0), 95, Df(95), "d") + text(98, Df(95) - 8, "수요(순수출)", "d", "end") +
      line(50, 4, 50, 96, "s") + text(51, 93, "공급(순자본유출)", "s", "start", { size: 12 }) +
      dot(50, 52.5) + ty(52.5, "균형") + line(0, 52.5, 50, 52.5, "m", { dash: 1, w: 1 }),
      "외환시장의 원화 거래량", "실질환율") },

    lorenz: { title: "로렌츠 곡선", svg: () => wrap(
      poly([[0, 0]].concat(Array.from({ length: 21 }, (_, i) => [i * 5, i * 5])).concat(Array.from({ length: 21 }, (_, i) => [100 - i * 5, 100 * Math.pow((100 - i * 5) / 100, 2.3)])), "a", .7) +
      line(0, 0, 100, 100, "m", { w: 2 }) + text(60, 70, "완전 평등선", "m", "end", { size: 12 }) +
      curve(x => 100 * Math.pow(x / 100, 2.3), 0, 100, "s") + text(80, 40, "실제 소득분배", "s", "start", { size: 12, bold: 1 }) +
      text(58, 46, "불평등", "k", "middle", { size: 12 }),
      "인구 누적 비율(가난한 쪽부터)", "소득 누적 비율") },

    rule70: { title: "복리 성장과 70의 법칙", svg: () => { const g = r => t => 10 * Math.pow(1 + r, t) * 1.6; return wrap(
      curve(t => g(.07)(t * .35), 0, 76, "g") + text(74, g(.07)(26.6), "연 7%", "g", "end", { bold: 1 }) +
      curve(t => g(.02)(t * .35), 0, 100, "d") + text(98, g(.02)(35) + 4, "연 2%", "d", "end", { bold: 1 }) +
      dot(10 / .35, 32, "g") + guide(10 / .35, 32) + tx(10 / .35, "10년") + ty(32, "두 배") + ty(16, "처음") +
      text(45, 80, "70 ÷ 7 = 10년이면 두 배", "k", "middle", { bold: 1 }),
      "시간(년)", "금액"); } },
  };
  window.GRAPHS = G;
})();
