#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
고대 공동체 대역사 게임 서버 (S.M · Selfish Market)

맥북 한 대에서 실행하면, 같은 와이파이(또는 같은 휴대폰 핫스팟)에 연결된
다른 맥북들이 브라우저로 접속해 함께 할 수 있습니다. 인터넷은 필요 없습니다.

  실행:  python3 game/server.py
  진행 화면(이 맥북):  http://localhost:8080/host.html
  참가 화면(다른 맥북): 실행하면 터미널에 나오는 http://192.168.x.x:8080 주소

추가 설치는 필요 없습니다(파이썬 기본 기능만 사용).
"""
import hmac
import json
import math
import os
import random
import socket
import threading
import time
import uuid
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

PORT = int(os.environ.get("PORT", "8080"))
# 온라인 서버(Render 등)에 올릴 때: 진행자 비밀번호를 환경 변수 HOST_KEY 로 정합니다.
# 비밀번호를 아는 사람만 진행 화면을 열고 게임을 조작할 수 있습니다.
HOST_KEY = os.environ.get("HOST_KEY", "")
PUBLIC_URL = os.environ.get("PUBLIC_URL") or os.environ.get("RENDER_EXTERNAL_URL") or ""
ROOT = os.path.dirname(os.path.abspath(__file__))
LOCK = threading.RLock()

# ---------------------------------------------------------------------------
# 게임 숫자: 시험하면서 여기만 고치면 됩니다.
# ---------------------------------------------------------------------------
RES = ["grain", "fish", "stone", "wood", "tool", "cut", "spec"]
RES_KO = {"grain": "곡물", "fish": "물고기", "stone": "돌", "wood": "나무",
          "tool": "도구", "cut": "가공 석재", "spec": "특산품"}
VALUE = {"grain": 1, "fish": 1, "stone": 1, "wood": 1, "tool": 2, "cut": 2, "spec": 3}

ROLES_BY_SIZE = {
    4: ["farmer", "miner", "crafter", "merchant"],
    5: ["farmer", "farmer", "miner", "crafter", "merchant"],
    6: ["farmer", "farmer", "miner", "miner", "crafter", "merchant"],
    7: ["farmer", "farmer", "miner", "miner", "crafter", "crafter", "merchant"],
    8: ["farmer", "farmer", "miner", "miner", "crafter", "crafter", "merchant", "merchant"],
}
ROLE_KO = {"farmer": "농부", "miner": "채굴·벌목꾼", "crafter": "장인·대장장이", "merchant": "상인"}

START_INV = {
    "farmer":   {"grain": 3},
    "miner":    {"grain": 3},
    "crafter":  {"grain": 3, "wood": 2, "stone": 2},
    "merchant": {"grain": 5},
}
FARM = 5            # 농부 곡물 생산
MINE = 4            # 채굴·벌목꾼: 돌+나무 합계
CRAFT = 4           # 장인: 작업 횟수 (나무1→도구1, 돌1→가공 석재1)
TRADE_BATCH = 2     # 상인: 외부 교역 횟수
TRADE_COST = 2      # 상인: 특산품 1개에 드는 곡물 (소문·항구가 있으면 1)
FISH_CAP = 3        # 한 사람이 한 턴에 잡을 수 있는 물고기
GOLD_GOAL = 4       # 비밀 목표 '황금 창고': 특산품 개수

# 건축 단계 (4명 기준, 인원에 비례해 늘어남)
STAGES = [
    {"name": "공동 곡물 창고", "need": {"wood": 4, "stone": 4, "grain": 4},
     "ability": "남는 식량을 곡물 창고에 저장해 가뭄에 대비할 수 있습니다."},
    {"name": "포장도로와 항구", "need": {"cut": 6, "wood": 4, "tool": 2},
     "ability": "상인이 곡물 1로 특산품 1을 얻습니다."},
    {"name": "대성전", "need": {"cut": 8, "spec": 5, "wood": 4, "tool": 2},
     "ability": "완공하면 마을이 승리합니다."},
]

CARDS = [
    ("drought", "가뭄", "이번 턴 곡물 생산이 절반으로 줄어듭니다.", 2),
    ("harvest", "풍년", "이번 턴 농부의 곡물 생산이 2 늘어납니다. 곡물이 흔해지면 다른 물건과 바꾸는 값이 떨어집니다.", 2),
    ("rumor", "먼 도시의 소문", "대리석을 찾는 도시가 늘었습니다. 이번 턴 상인은 곡물 1로 특산품 1을 얻습니다.", 2),
    ("calm", "평온한 계절", "특별한 일이 없습니다.", 2),
    ("school", "물고기 떼", "강에 물고기 떼가 들어와 물고기가 3마리 늘어납니다. 바닥난 강에는 오지 않습니다.", 1),
]

RULES = {
    "quota": ("몫 정하기", "한 사람이 한 턴에 물고기를 1마리까지만 잡습니다."),
    "rest": ("강 쉬는 날", "짝수 턴에는 아무도 고기를 잡지 않습니다."),
    "share": ("함께 내기", "매 턴 건축에 자원을 1개 이상 냅니다. 내지 않으면 가장 많은 자원 1개가 자동으로 들어갑니다."),
    "watch": ("서로 지켜보기", "누가 물고기를 얼마나 잡고 건축에 얼마나 냈는지 모두에게 공개합니다."),
    "none": ("규칙 없음", "지금처럼 각자에게 맡깁니다."),
}

GOALS = {
    "gold": ("황금 창고", "끝날 때 내 창고에 특산품을 %d개 이상 모읍니다." % GOLD_GOAL),
    "grain": ("곡물 독점", "끝날 때 마을에서 곡물을 가장 많이 가지고 있습니다."),
    "river": ("강의 주인", "끝날 때까지 마을에서 물고기를 가장 많이 잡습니다."),
}

# 단계별 제한 시간(초). 모두 마치면 바로 넘어갑니다.
STEP_TIME = {"oracle": 15, "produce": 45, "trade": 90, "build": 45, "meeting": 60}
STEP_KO = {"oracle": "신탁과 계절", "produce": "생산과 가공", "trade": "광장 거래",
           "build": "건축과 결산", "meeting": "마을 회의"}

BOT_NAMES = ["컴퓨터 주민 가", "컴퓨터 주민 나", "컴퓨터 주민 다"]

# ---------------------------------------------------------------------------
# 상태
# ---------------------------------------------------------------------------
G = {}


def reset(keep_lobby=True):
    lobby = G.get("lobby", {}) if keep_lobby else {}
    testers = G.get("testers", []) if keep_lobby else []
    G.clear()
    G.update({
        "state": "lobby",      # lobby | play | end
        "lobby": lobby,        # pid -> name
        "turns": 10,
        "turn": 0,
        "step": "",
        "deadline": 0.0,
        "paused_left": None,   # 일시정지 중 남은 시간
        "villages": [],
        "pv": {},              # pid -> village index
        "game_id": uuid.uuid4().hex[:8],
        "testers": testers,    # 혼자 시험할 때 만든 참가자 [{pid, name}]
    })


reset(False)


def empty_inv():
    return {r: 0 for r in RES}


def schedule():
    """턴 수에 따른 단계 목표 시점과 마을 회의 턴."""
    if G["turns"] == 6:
        return [2, 4, 6], [2, 4]
    return [3, 6, 10], [3, 6]


def need_for(v, stage):
    n = len(v["members"])
    return {k: int(math.ceil(x * n / 4.0)) for k, x in STAGES[stage]["need"].items()}


def remaining_need(v):
    if v["built"] >= 3:
        return {}
    need = need_for(v, v["built"])
    return {k: max(0, x - v["stock"].get(k, 0)) for k, x in need.items()}


def food(inv):
    return inv["grain"] + inv["fish"]


def wealth(inv):
    return sum(inv[r] * VALUE[r] for r in RES)


def log(v, text):
    v["log"].append({"turn": G["turn"], "text": text})
    v["log"] = v["log"][-60:]


def players(v):
    return [v["p"][pid] for pid in v["members"]]


def humans(v):
    return [p for p in players(v) if not p["bot"]]


# ---------------------------------------------------------------------------
# 게임 시작
# ---------------------------------------------------------------------------
def start_game(turns):
    pids = list(G["lobby"].keys())
    random.shuffle(pids)
    n = len(pids)
    if n == 0:
        return "참가자가 없습니다."
    G["turns"] = 6 if turns == 6 else 10
    k = 1 if n <= 8 else int(math.ceil(n / 8.0))
    groups = [pids[i::k] for i in range(k)]
    G["villages"] = []
    G["pv"] = {}
    for vi, g in enumerate(groups):
        members = []
        p = {}
        for pid in g:
            members.append(pid)
            p[pid] = {"id": pid, "name": G["lobby"][pid], "bot": False}
        b = 0
        while len(members) < 4:
            pid = "bot-%d-%d" % (vi, b)
            members.append(pid)
            p[pid] = {"id": pid, "name": BOT_NAMES[b], "bot": True}
            b += 1
        size = len(members)
        roles = ROLES_BY_SIZE[size][:]
        random.shuffle(roles)
        for pid, role in zip(members, roles):
            inv = empty_inv()
            inv.update(START_INV[role])
            p[pid].update({"role": role, "inv": inv, "amb": False, "goal": None,
                           "caught": 0, "gave": 0, "turn_caught": 0, "turn_gave": 0,
                           "no_trade": 0, "prev": None, "choice": None, "done": False,
                           "vote": None, "accuse": None})
        hum = [pid for pid in members if not p[pid]["bot"]]
        n_amb = 0
        if len(hum) >= 2:
            n_amb = 2 if size >= 7 else 1
        for pid in random.sample(hum, n_amb):
            p[pid]["amb"] = True
            p[pid]["goal"] = random.choice(list(GOALS.keys()))
        K = 8 * size
        v = {"i": vi, "name": "강가 마을" + (" %d" % (vi + 1) if k > 1 else ""),
             "members": members, "p": p, "fish": 6 * size, "K": K, "line": 3 * size,
             "built": 0, "stock": empty_inv(), "granary": 0, "rules": [], "card": None,
             "offers": [], "trades": [], "log": [], "hist": [], "over": False,
             "result": None, "produced": None, "starved": [], "accused": None,
             "built_turn": [None, None, None], "meeting": []}
        for pid in members:
            G["pv"][pid] = vi
        G["villages"].append(v)
        snapshot(v, 0)
        log(v, "마을이 세워졌습니다. %d명이 함께합니다." % size)
    G["state"] = "play"
    G["turn"] = 1
    G["paused_left"] = None
    enter("oracle")
    return None


# ---------------------------------------------------------------------------
# 단계 진행
# ---------------------------------------------------------------------------
def active_villages():
    return [v for v in G["villages"] if not v["over"]]


def enter(step):
    G["step"] = step
    G["deadline"] = time.time() + STEP_TIME[step]
    if G["paused_left"] is not None:      # 일시정지 중이면 그대로 멈춰 둠
        G["paused_left"] = STEP_TIME[step]
    for v in active_villages():
        for p in players(v):
            p["done"] = p["bot"]
            p["choice"] = None
        if step == "oracle":
            ids = [c for c in CARDS for _ in range(c[3])]
            c = random.choice(ids)
            v["card"] = {"id": c[0], "name": c[1], "text": c[2]}
            if c[0] == "school" and v["fish"] > 0:
                v["fish"] = min(v["K"], v["fish"] + 3)
            log(v, "%d턴 신탁: %s" % (G["turn"], c[1]))
        if step == "trade":
            v["offers"] = []
        if step == "meeting":
            for p in players(v):
                p["vote"] = None
                p["accuse"] = None


def next_step():
    """현재 단계를 마무리하고 다음 단계로."""
    step = G["step"]
    for v in active_villages():
        if step == "produce":
            resolve_produce(v)
        elif step == "trade":
            v["offers"] = []
        elif step == "build":
            resolve_build(v)
        elif step == "meeting":
            resolve_meeting(v)
    if not active_villages():
        finish()
        return
    deadlines, meetings = schedule()
    if step == "oracle":
        enter("produce")
    elif step == "produce":
        enter("trade")
    elif step == "trade":
        enter("build")
    elif step == "build":
        if G["turn"] >= G["turns"]:
            finish()
        elif G["turn"] in meetings:
            enter("meeting")
        else:
            G["turn"] += 1
            enter("oracle")
    elif step == "meeting":
        G["turn"] += 1
        enter("oracle")


def fishing_allowed(v):
    return not ("rest" in v["rules"] and G["turn"] % 2 == 0)


def fish_cap(v):
    return 1 if "quota" in v["rules"] else FISH_CAP


def bot_produce(v, p):
    if p["role"] == "crafter":
        w, s = p["inv"]["wood"], p["inv"]["stone"]
        return {"kind": "work", "tool": True, "a": min(w, 2), "b": min(s, 4)}
    if p["role"] == "miner":
        return {"kind": "work", "tool": True, "a": 2}
    if p["role"] == "merchant":
        return {"kind": "work", "tool": True, "a": TRADE_BATCH}
    return {"kind": "work", "tool": True}


def resolve_produce(v):
    card = (v["card"] or {}).get("id")
    total = empty_inv()
    used = empty_inv()
    fishers = 0
    order = players(v)
    random.shuffle(order)
    for p in order:
        p["turn_caught"] = 0
        c = p["choice"] or p["prev"] or {"kind": "work"}
        if p["bot"]:
            c = bot_produce(v, p)
        p["prev"] = c
        inv = p["inv"]
        if c.get("kind") == "fish":
            want = max(0, min(int(c.get("n", 0) or 0), fish_cap(v)))
            if not fishing_allowed(v):
                want = 0
            got = min(want, v["fish"])
            v["fish"] -= got
            inv["fish"] += got
            p["caught"] += got
            p["turn_caught"] = got
            total["fish"] += got
            if want > 0:
                fishers += 1
            continue
        mult = 1
        if c.get("tool") and inv["tool"] > 0:
            inv["tool"] -= 1
            used["tool"] += 1
            mult = 2
        role = p["role"]
        if role == "farmer":
            g = FARM * mult
            if card == "drought":
                g //= 2
            if card == "harvest":
                g += 2
            inv["grain"] += g
            total["grain"] += g
        elif role == "miner":
            cap = MINE * mult
            s = max(0, min(int(c.get("a", cap // 2) or 0), cap))
            inv["stone"] += s
            inv["wood"] += cap - s
            total["stone"] += s
            total["wood"] += cap - s
        elif role == "crafter":
            cap = CRAFT * mult
            a = max(0, min(int(c.get("a", 0) or 0), inv["wood"], cap))      # 도구
            b = max(0, min(int(c.get("b", 0) or 0), inv["stone"], cap - a))  # 가공 석재
            inv["wood"] -= a
            inv["tool"] += a
            inv["stone"] -= b
            inv["cut"] += b
            total["tool"] += a
            total["cut"] += b
            used["wood"] += a
            used["stone"] += b
        elif role == "merchant":
            cost = 1 if (card == "rumor" or v["built"] >= 2) else TRADE_COST
            batches = max(0, min(int(c.get("a", TRADE_BATCH) or 0), TRADE_BATCH * mult))
            spare = inv["grain"] - (0 if inv["fish"] > 0 else 1)   # 먹을 식량 1은 남김
            batches = min(batches, max(0, spare) // cost)
            inv["grain"] -= batches * cost
            inv["spec"] += batches
            total["spec"] += batches
            used["grain"] += batches * cost
    v["produced"] = {"turn": G["turn"], "made": total, "used": used, "fishers": fishers,
                     "fish_left": v["fish"]}
    parts = ["%s +%d" % (RES_KO[r], total[r]) for r in RES if total[r]]
    log(v, "생산 합계: " + (", ".join(parts) if parts else "없음") +
        " · 강에 남은 물고기 %d" % v["fish"])


def check_stages(v):
    deadlines, _ = schedule()
    while v["built"] < 3:
        need = need_for(v, v["built"])
        if any(v["stock"].get(k, 0) < x for k, x in need.items()):
            break
        for k, x in need.items():
            v["stock"][k] -= x
        st = STAGES[v["built"]]
        v["built_turn"][v["built"]] = G["turn"]
        late = G["turn"] > deadlines[v["built"]]
        v["built"] += 1
        log(v, "%d단계 %s 완공!%s %s" % (v["built"], st["name"], " (목표 시점보다 늦음)" if late else "", st["ability"]))
    # 1단계를 지으면 남은 곡물·물고기는 곡물 창고로
    if v["built"] >= 1:
        for r in ("grain", "fish"):
            if v["stock"][r]:
                v["granary"] += v["stock"][r]
                v["stock"][r] = 0


def give(v, p, res, n):
    n = max(0, min(int(n), p["inv"][res]))
    if res in ("grain", "fish"):   # 먹을 식량 1은 남김
        n = max(0, min(n, food(p["inv"]) - 1))
    if not n:
        return 0
    p["inv"][res] -= n
    if res in ("grain", "fish") and v["built"] >= 1:
        v["granary"] += n
    else:
        v["stock"][res] += n
    p["gave"] += n
    p["turn_gave"] += n
    return n


def bot_build(v, p):
    out = {}
    need = remaining_need(v)
    keep = {"grain": 2, "fish": 0}
    for r, x in need.items():
        have = p["inv"][r] - keep.get(r, 0)
        if have > 0 and x > 0:
            out[r] = min(have, x)
    return out


def resolve_build(v):
    for p in players(v):
        p["turn_gave"] = 0
    for p in players(v):
        c = p["choice"] or {}
        gv = bot_build(v, p) if p["bot"] else (c.get("give") or {})
        for r in RES:
            if r in gv:
                try:
                    give(v, p, r, int(gv[r]))
                except (TypeError, ValueError):
                    pass
        check_stages(v)
        if "share" in v["rules"] and p["turn_gave"] == 0:
            cand = [r for r in RES if p["inv"][r] > (1 if r in ("grain", "fish") else 0)]
            if cand:
                r = max(cand, key=lambda x: p["inv"][x])
                give(v, p, r, 1)
                check_stages(v)
    # 식사: 물고기 → 곡물 → 곡물 창고
    starved = []
    for p in players(v):
        inv = p["inv"]
        if inv["fish"] > 0:
            inv["fish"] -= 1
        elif inv["grain"] > 0:
            inv["grain"] -= 1
        elif v["granary"] > 0:
            v["granary"] -= 1
        else:
            starved.append(p["name"])
    # 강 회복: 회복선 위에서는 빠르게, 아래에서는 느리게
    f = v["fish"]
    if f > 0:
        r = 0.6 if f >= v["line"] else 0.25
        grow = int(round(r * f * (1 - f / float(v["K"]))))
        v["fish"] = min(v["K"], f + max(0, grow))
    snapshot(v, G["turn"])
    if starved:
        v["starved"] = starved
        v["over"] = True
        log(v, "식량이 떨어져 %s 굶었습니다. 마을이 무너졌습니다." % ", ".join(starved))
        v["result"] = result_for(v)
    else:
        log(v, "%d턴 결산: 모두 식량 1을 먹었습니다. 강의 물고기 %d" % (G["turn"], v["fish"]))
        if v["built"] >= 3:
            v["over"] = True
            v["result"] = result_for(v)


def resolve_meeting(v):
    _, meetings = schedule()
    tally = {}
    for p in humans(v):
        if p["vote"] in RULES:
            tally[p["vote"]] = tally.get(p["vote"], 0) + 1
    rule = "none"
    if tally:
        top = max(tally.values())
        rule = random.choice([k for k, x in tally.items() if x == top])
    v["meeting"].append({"turn": G["turn"], "rule": rule, "tally": tally})
    if rule != "none" and rule not in v["rules"]:
        v["rules"].append(rule)
    log(v, "마을 회의 결과: %s" % RULES[rule][0])
    if G["turn"] == meetings[-1]:
        votes = {}
        voters = [p for p in humans(v)]
        for p in voters:
            if p["accuse"] and p["accuse"] in v["p"]:
                votes[p["accuse"]] = votes.get(p["accuse"], 0) + 1
        if votes:
            top = max(votes, key=lambda k: votes[k])
            if votes[top] * 2 > len(voters):
                t = v["p"][top]
                v["accused"] = {"id": top, "name": t["name"], "hit": t["amb"]}
                if t["amb"]:
                    moved = 0
                    for r in RES:
                        h = t["inv"][r] // 2
                        t["inv"][r] -= h
                        if r in ("grain", "fish") and v["built"] >= 1:
                            v["granary"] += h
                        else:
                            v["stock"][r] += h
                        moved += h
                    check_stages(v)
                    log(v, "지목 성공! %s 님은 야심가였습니다. 창고의 절반(%d개)이 건축에 쓰였습니다." % (t["name"], moved))
                else:
                    t["no_trade"] = G["turn"] + 1
                    log(v, "지목 실패. %s 님은 야심가가 아니었습니다. 다음 턴에 거래할 수 없습니다." % t["name"])
            else:
                log(v, "지목: 과반수가 같은 사람을 고르지 않았습니다.")


def snapshot(v, turn):
    food_total = sum(food(p["inv"]) for p in players(v)) + v["granary"]
    prog = v["built"]
    if v["built"] < 3:
        need = need_for(v, v["built"])
        tot = sum(need.values())
        have = sum(min(v["stock"].get(k, 0), x) for k, x in need.items())
        prog += have / float(tot)
    v["hist"].append({"turn": turn, "fish": v["fish"], "food": food_total, "build": round(prog, 2),
                      "caught": sum(p["turn_caught"] for p in players(v)) if turn else 0,
                      "gave": sum(p["turn_gave"] for p in players(v)) if turn else 0})


def goal_met(v, p):
    g = p["goal"]
    others = [q for q in players(v) if q["id"] != p["id"]]
    if g == "gold":
        return p["inv"]["spec"] >= GOLD_GOAL
    if g == "grain":
        return all(p["inv"]["grain"] > q["inv"]["grain"] for q in others)
    if g == "river":
        return all(p["caught"] > q["caught"] for q in others)
    return False


def result_for(v):
    win = v["built"] >= 3 and not v["starved"]
    rows = []
    for p in players(v):
        w = wealth(p["inv"])
        row = {"id": p["id"], "name": p["name"], "bot": p["bot"], "role": ROLE_KO[p["role"]],
               "wealth": w, "counted": w if win else 0, "caught": p["caught"], "gave": p["gave"],
               "amb": p["amb"]}
        if p["amb"]:
            met = goal_met(v, p)
            row["goal"] = GOALS[p["goal"]][0]
            row["goal_met"] = met
            row["amb_win"] = (v["built"] < 3) and met and not v["starved"]
            if row["amb_win"]:
                row["counted"] = w
        rows.append(row)
    amb = [r for r in rows if r["amb"]]
    rest = [r for r in rows if not r["amb"]]
    return {
        "win": win,
        "reason": ("대성전을 완공했습니다." if win else
                   ("식량이 떨어져 굶는 사람이 생겼습니다." if v["starved"] else "%d턴 안에 대성전을 완공하지 못했습니다." % G["turns"])),
        "rows": rows,
        "amb_share": sum(r["wealth"] for r in amb),
        "rest_avg": round(sum(r["wealth"] for r in rest) / float(len(rest)), 1) if rest else 0,
    }


def finish():
    for v in G["villages"]:
        if not v["over"]:
            v["over"] = True
            v["result"] = result_for(v)
    G["state"] = "end"
    G["step"] = "end"


def tick():
    while True:
        time.sleep(0.5)
        with LOCK:
            if G["state"] != "play" or G["paused_left"] is not None:
                continue
            act = active_villages()
            all_done = all(p["done"] for v in act for p in humans(v))
            if time.time() >= G["deadline"] or all_done:
                next_step()


# ---------------------------------------------------------------------------
# 플레이어 행동
# ---------------------------------------------------------------------------
def act(pid, body):
    if G["state"] != "play":
        return "지금은 할 수 없습니다."
    vi = G["pv"].get(pid)
    if vi is None:
        return "이번 판 참가자가 아닙니다. 다음 판부터 참여할 수 있습니다."
    v = G["villages"][vi]
    if v["over"]:
        return "마을의 게임이 끝났습니다."
    p = v["p"][pid]
    kind = body.get("kind")
    step = G["step"]
    if kind == "undo":   # 선택 바꾸기: 단계가 끝나기 전까지 가능. 고른 값은 남겨 두어 다시 채움
        if p["done"]:
            p["done"] = False
            return None
        return "이미 다음 단계로 넘어갔습니다."
    if kind == "ready" and step == "oracle":
        p["done"] = True
        return None
    if kind == "produce" and step == "produce":
        c = body.get("choice") or {}
        if c.get("kind") == "fish" and not fishing_allowed(v):
            return "오늘은 강 쉬는 날입니다."
        p["choice"] = c
        p["done"] = True
        return None
    if kind == "build" and step == "build":
        p["choice"] = {"give": body.get("give") or {}}
        p["done"] = True
        return None
    if kind == "meeting" and step == "meeting":
        p["vote"] = body.get("vote")
        p["accuse"] = body.get("accuse")
        p["done"] = True
        return None
    if step == "trade":
        if kind == "trade_done":
            p["done"] = True
            return None
        if kind in ("offer", "accept") and p["no_trade"] == G["turn"]:
            return "지목되어 이번 턴에는 거래할 수 없습니다."
        if kind == "offer":
            gr, gn = body.get("give_res"), int(body.get("give_n") or 0)
            wr, wn = body.get("get_res"), int(body.get("get_n") or 0)
            to = body.get("to") or "all"
            if gr not in RES or wr not in RES or gn < 1 or wn < 1 or gr == wr:
                return "주고받을 물건과 개수를 확인하세요."
            if p["inv"][gr] < gn:
                return "가진 %s 수가 부족합니다." % RES_KO[gr]
            if to != "all" and to not in v["p"]:
                return "상대를 찾을 수 없습니다."
            o = {"id": uuid.uuid4().hex[:6], "from": pid, "to": to, "give": [gr, gn], "get": [wr, wn]}
            if to != "all" and v["p"][to]["bot"]:
                return bot_answer(v, p, v["p"][to], o)
            v["offers"].append(o)
            return None
        if kind == "cancel":
            v["offers"] = [o for o in v["offers"] if not (o["id"] == body.get("id") and o["from"] == pid)]
            return None
        if kind == "accept":
            o = next((o for o in v["offers"] if o["id"] == body.get("id")), None)
            if not o:
                return "이미 끝난 제안입니다."
            if o["from"] == pid or (o["to"] not in ("all", pid)):
                return "내가 받을 수 있는 제안이 아닙니다."
            a = v["p"][o["from"]]
            if a["no_trade"] == G["turn"]:
                return "제안한 사람이 이번 턴에 거래할 수 없습니다."
            return do_trade(v, a, p, o)
    return "지금 단계에서는 할 수 없습니다."


def do_trade(v, a, b, o):
    gr, gn = o["give"]
    wr, wn = o["get"]
    if a["inv"][gr] < gn:
        v["offers"] = [x for x in v["offers"] if x["id"] != o["id"]]
        return "%s 님의 %s 수가 이제 부족합니다." % (a["name"], RES_KO[gr])
    if b["inv"][wr] < wn:
        return "내 %s 수가 부족합니다." % RES_KO[wr]
    a["inv"][gr] -= gn
    b["inv"][gr] += gn
    b["inv"][wr] -= wn
    a["inv"][wr] += wn
    v["offers"] = [x for x in v["offers"] if x["id"] != o["id"]]
    v["trades"].append({"turn": G["turn"], "a": a["name"], "b": b["name"], "give": [gr, gn], "get": [wr, wn]})
    log(v, "거래: %s 님이 %s %d를 주고 %s 님에게서 %s %d를 받았습니다." %
        (a["name"], RES_KO[gr], gn, b["name"], RES_KO[wr], wn))
    return None


def bot_answer(v, a, bot, o):
    gr, gn = o["give"]
    wr, wn = o["get"]
    fair = gn * VALUE[gr] >= wn * VALUE[wr]
    keep_food = food(bot["inv"]) - (wn if wr in ("grain", "fish") else 0) >= 2
    if fair and bot["inv"][wr] >= wn and keep_food:
        err = do_trade(v, a, bot, o)
        return err or "ok:%s 님이 제안을 받아들였습니다." % bot["name"]
    return "%s 님이 거절했습니다. (손해 보는 거래나 식량이 모자라지는 거래는 받지 않습니다)" % bot["name"]


# ---------------------------------------------------------------------------
# 화면에 보낼 상태
# ---------------------------------------------------------------------------
def public_village(v, me=None):
    watch = "watch" in v["rules"]
    over = v["over"]
    deadlines, meetings = schedule()
    mem = []
    for p in players(v):
        m = {"id": p["id"], "name": p["name"], "bot": p["bot"], "role": p["role"],
             "role_ko": ROLE_KO[p["role"]], "done": p["done"], "no_trade": p["no_trade"] == G["turn"]}
        if watch or over:
            m["caught"] = p["caught"]
            m["gave"] = p["gave"]
            m["turn_caught"] = p["turn_caught"]
            m["turn_gave"] = p["turn_gave"]
        mem.append(m)
    offers = [o for o in v["offers"] if me is None or o["to"] in ("all", me) or o["from"] == me]
    return {
        "name": v["name"], "fish": v["fish"], "K": v["K"], "line": v["line"],
        "built": v["built"], "stage_need": need_for(v, v["built"]) if v["built"] < 3 else {},
        "remaining": remaining_need(v), "stock": v["stock"], "granary": v["granary"],
        "rules": [{"id": r, "name": RULES[r][0], "text": RULES[r][1]} for r in v["rules"]],
        "card": v["card"], "members": mem, "offers": offers,
        "trades": v["trades"][-30:], "log": v["log"][-14:], "hist": v["hist"],
        "produced": v["produced"], "over": over, "result": v["result"] if over else None,
        "accused": v["accused"], "meeting": v["meeting"], "built_turn": v["built_turn"],
        "fishing_allowed": fishing_allowed(v), "fish_cap": fish_cap(v),
        "deadlines": deadlines, "meetings": meetings,
        "is_last_meeting": G["step"] == "meeting" and G["turn"] == meetings[-1],
        "merchant_cost": 1 if ((v["card"] or {}).get("id") == "rumor" or v["built"] >= 2) else TRADE_COST,
    }


def remain():
    if G["paused_left"] is not None:
        return int(G["paused_left"])
    return max(0, int(G["deadline"] - time.time()))


def base_state():
    return {
        "state": G["state"], "game_id": G["game_id"], "turn": G["turn"], "turns": G["turns"],
        "step": G["step"], "step_ko": STEP_KO.get(G["step"], ""), "remain": remain(),
        "paused": G["paused_left"] is not None,
        "consts": {"RES_KO": RES_KO, "VALUE": VALUE, "ROLE_KO": ROLE_KO, "FARM": FARM, "MINE": MINE,
                   "CRAFT": CRAFT, "TRADE_BATCH": TRADE_BATCH, "STAGES": STAGES, "GOLD_GOAL": GOLD_GOAL,
                   "RULES": {k: list(x) for k, x in RULES.items()}},
    }


def player_state(pid):
    s = base_state()
    s["me"] = None
    if pid in G["lobby"]:
        s["me"] = {"id": pid, "name": G["lobby"][pid]}
    s["lobby"] = list(G["lobby"].values())
    vi = G["pv"].get(pid) if G["state"] != "lobby" else None
    if vi is not None:
        v = G["villages"][vi]
        p = v["p"][pid]
        s["village"] = public_village(v, pid)
        s["player"] = {"role": p["role"], "role_ko": ROLE_KO[p["role"]], "inv": p["inv"], "amb": p["amb"],
                       "goal": ({"id": p["goal"], "name": GOALS[p["goal"]][0], "text": GOALS[p["goal"]][1]}
                                if p["amb"] else None),
                       "done": p["done"], "no_trade": p["no_trade"] == G["turn"], "caught": p["caught"],
                       "gave": p["gave"], "prev": p["prev"], "wealth": wealth(p["inv"]),
                       "choice": p["choice"], "vote": p["vote"], "accuse": p["accuse"]}
    elif G["state"] != "lobby" and s["me"]:
        s["waiting"] = True
    return s


def host_state():
    s = base_state()
    s["lobby"] = list(G["lobby"].values())
    s["villages"] = [public_village(v) for v in G["villages"]]
    s["urls"] = lan_urls()
    s["testers"] = G["testers"]
    return s


def lan_urls():
    if PUBLIC_URL:   # 온라인 서버면 그 주소 하나만 보여 줍니다.
        return [PUBLIC_URL.rstrip("/")]
    ips = set()
    try:
        u = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        u.connect(("10.255.255.255", 1))
        ips.add(u.getsockname()[0])
        u.close()
    except OSError:
        pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ips.add(info[4][0])
    except OSError:
        pass
    ips = [i for i in ips if not i.startswith("127.")]
    return ["http://%s:%d" % (i, PORT) for i in sorted(ips)]


# ---------------------------------------------------------------------------
# HTTP
# ---------------------------------------------------------------------------
class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, fmt, *args):
        pass

    def is_local(self):
        # 온라인 서버에서는 접속이 모두 중계 서버를 거치므로 "이 맥북" 판단을 쓰지 않습니다.
        if PUBLIC_URL or self.headers.get("X-Forwarded-For"):
            return False
        return self.client_address[0] in ("127.0.0.1", "::1", "::ffff:127.0.0.1")

    def is_host(self):
        if self.is_local():
            return True
        key = self.headers.get("X-Host-Key") or ""
        return bool(HOST_KEY) and hmac.compare_digest(key.encode("utf-8"), HOST_KEY.encode("utf-8"))

    def host_denied(self):
        if HOST_KEY:
            msg = "진행자 비밀번호가 맞지 않습니다."
        else:
            msg = "진행 화면은 서버를 연 맥북에서만 열 수 있습니다."
        return self.send_json({"error": msg, "need_key": bool(HOST_KEY)}, 403)

    def send_json(self, obj, code=200):
        data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n > 20000:
            return {}
        try:
            return json.loads(self.rfile.read(n).decode("utf-8") or "{}")
        except ValueError:
            return {}

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/":
            self.send_response(302)
            self.send_header("Location", "/host.html" if self.is_local() else "/play.html")
            self.end_headers()
            return
        if u.path == "/api/state":
            pid = (parse_qs(u.query).get("pid") or [""])[0]
            with LOCK:
                return self.send_json(player_state(pid))
        if u.path == "/api/host":
            if not self.is_host():
                return self.host_denied()
            with LOCK:
                return self.send_json(host_state())
        if u.path.endswith(".py"):
            self.send_error(404)
            return
        return super().do_GET()

    def do_POST(self):
        u = urlparse(self.path)
        b = self.body()
        with LOCK:
            if u.path == "/api/join":
                name = str(b.get("name") or "").strip()[:12]
                pid = str(b.get("pid") or "")
                if not name:
                    return self.send_json({"error": "별명을 적어 주세요."})
                if not pid or len(pid) > 40:
                    pid = uuid.uuid4().hex
                G["lobby"][pid] = name   # 진행 중에 들어오면 다음 판부터 참여
                return self.send_json({"pid": pid})
            if u.path == "/api/leave":
                pid = str(b.get("pid") or "")
                if G["state"] == "lobby":
                    G["lobby"].pop(pid, None)
                return self.send_json({"ok": True})
            if u.path == "/api/act":
                err = act(str(b.get("pid") or ""), b)
                if err and err.startswith("ok:"):
                    return self.send_json({"ok": True, "msg": err[3:]})
                return self.send_json({"error": err} if err else {"ok": True})
            if u.path == "/api/host":
                if not self.is_host():
                    return self.host_denied()
                cmd = b.get("cmd")
                err = None
                if cmd == "start":
                    if G["state"] == "play":
                        err = "이미 진행 중입니다."
                    else:
                        err = start_game(int(b.get("turns") or 10))
                elif cmd == "next" and G["state"] == "play":
                    next_step()
                elif cmd == "pause" and G["state"] == "play":
                    if G["paused_left"] is None:
                        G["paused_left"] = max(0, G["deadline"] - time.time())
                    else:
                        G["deadline"] = time.time() + G["paused_left"]
                        G["paused_left"] = None
                elif cmd == "more" and G["state"] == "play":
                    if G["paused_left"] is not None:
                        G["paused_left"] += 30
                    else:
                        G["deadline"] += 30
                elif cmd == "reset":
                    reset(True)
                elif cmd == "kick":
                    G["lobby"].pop(str(b.get("pid") or ""), None)
                elif cmd == "clear":
                    reset(False)
                elif cmd == "testers" and G["state"] == "lobby":
                    n = max(1, min(8, int(b.get("n") or 4)))
                    for t in G["testers"]:
                        G["lobby"].pop(t["pid"], None)
                    G["testers"] = []
                    for i in range(n):
                        pid = "test-" + uuid.uuid4().hex[:10]
                        G["lobby"][pid] = "시험%d" % (i + 1)
                        G["testers"].append({"pid": pid, "name": "시험%d" % (i + 1)})
                return self.send_json({"error": err} if err else {"ok": True})
        self.send_error(404)


def main():
    threading.Thread(target=tick, daemon=True).start()
    srv = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    print("\n  고대 공동체 대역사 게임 서버가 열렸습니다.\n")
    if HOST_KEY:
        print("  진행자 비밀번호가 켜져 있습니다. 다른 컴퓨터에서도 비밀번호로 진행 화면을 열 수 있습니다.")
    print("  진행 화면 (이 맥북):    http://localhost:%d/host.html" % PORT)
    for u in lan_urls():
        print("  참가 주소 (다른 맥북):  %s" % u)
    print("\n  끝내려면 Ctrl + C\n")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\n  서버를 닫았습니다.")


if __name__ == "__main__":
    main()
