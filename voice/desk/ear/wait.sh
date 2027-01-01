#!/bin/bash
# 목소리 가지에 새 결과가 올 때까지 기다린다 (초)
cd /home/claude/work/vox; H=$(git rev-parse HEAD); E=$((SECONDS+${1:-540})); while [ $SECONDS -lt $E ]; do git fetch -q origin voice-1950; if [ "$(git rev-parse FETCH_HEAD)" != "$H" ]; then git reset -q --hard FETCH_HEAD; echo "받음 $(git log --oneline -1)"; exit 0; fi; if [ "$(git rev-parse HEAD)" != "$H" ]; then echo "이미 받음"; exit 0; fi; sleep 10; done; echo 아직
