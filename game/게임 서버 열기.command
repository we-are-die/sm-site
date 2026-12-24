#!/bin/bash
# 더블클릭하면 게임 서버가 열리고 진행 화면이 뜹니다. 끝낼 때는 이 창을 닫으세요.
cd "$(dirname "$0")"
(sleep 1.5; open "http://localhost:8080/host.html") &
python3 server.py
