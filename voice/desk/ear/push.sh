#!/bin/bash
# 목소리 가지에 올리고, 이 커밋의 작업이 끝날 때까지 기다렸다가 받는다   push.sh "말" [기다릴 분] [작업 이름]
cd /home/claude/work/vox && git add -A && git -c user.name='jaeyoung0258-cmd' -c user.email='267803349+jaeyoung0258-cmd@users.noreply.github.com' commit -q -m "$1" || { echo "커밋할 것이 없다"; exit 1; }
for i in 1 2 3; do git push -q origin HEAD:voice-1950 && break; git pull -q --rebase origin voice-1950; done
H=$(git rev-parse HEAD); W=${3:-voice-1950}; echo "올림 $(git log --oneline -1)"
for i in $(seq 1 $(( ${2:-9} * 4 ))); do sleep 15; s=$(gh run list -R jaeyoung0258-cmd/check-six -w $W -c $H -L 1 --json status -q '.[0].status' 2>/dev/null); if [ "$s" = completed ]; then sleep 2; git fetch -q origin voice-1950; git reset -q --hard FETCH_HEAD; echo "받음 $(git log --oneline -1)"; exit 0; fi; done; echo "아직"
