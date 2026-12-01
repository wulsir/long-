#!/bin/sh
# 平台重新啟動時的進入點：先把開發伺服器拉起來（已經在跑就直接離開）。
cd "$(dirname "$0")" || exit 1
if curl -sf -o /dev/null --max-time 1 http://127.0.0.1:8080/; then
  exit 0
fi
npm run dev >/tmp/dev-server.log 2>&1 &
exit 0
