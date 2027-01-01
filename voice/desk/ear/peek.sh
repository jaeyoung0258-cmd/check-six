#!/bin/bash
# 들은 대답만 먼저 받아 본다   peek.sh 머리 [기다릴 초]
cd /home/claude/work/vox; for i in $(seq 1 $(( ${2:-200} / 15 ))); do git fetch -q origin voice-1950; if git ls-tree --name-only FETCH_HEAD voice/heard/ | grep -q "/$1_\|/err_$1_"; then git checkout -q FETCH_HEAD -- voice/heard; git reset -q; echo 받음; exit 0; fi; sleep 15; done; echo 아직
