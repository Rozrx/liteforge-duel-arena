#!/bin/bash
# Penjadwal settle Prediction tiap menit dari sesi utama Ryu,
# sampai Cloudflare Worker cron (workers/pred-settle-cron)
# terdeploy. Endpoint idempoten + klaim global 1x/40 detik.
while true; do
  curl -sS -m 50 -X POST -H 'content-type: application/json' -d '{}' \
    https://liteforge-duel-arena.pages.dev/api/pred/settle-sweep \
    >> "$HOME/workspace/litvm-duel-naga/pred-settle-loop.log" 2>&1
  echo " $(date -Is)" >> "$HOME/workspace/litvm-duel-naga/pred-settle-loop.log"
  sleep 60
done
