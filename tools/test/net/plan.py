#!/usr/bin/env python3
"""job.json 의 시험마다 host 와 guest 를 한 대씩 맡긴다(two.py). "crew": 4 가 있으면 host, g1, g2, g3 네 대에 맡긴다(crew.py). 방 번호는 실행 번호로 만들어 모두 같은 방에 간다"""
import hashlib, json, os, sys
J = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'job.json'), encoding='utf8')); ABC = '23456789abcdefghjkmnpqrstuvwxyz'
def code(k): h = hashlib.sha256(f'{sys.argv[1]}/{k}'.encode()).digest(); return ''.join(ABC[v % len(ABC)] for v in h[:6])
def men(q): late = [a.split('=')[1] for a in q.get('more', '').split() if a.startswith('late=')]; return ['host', *[f'g{i}' for i in range(1, q['crew'])], *late] if 'crew' in q else ['host', 'guest']
print('matrix=' + json.dumps({'include': [{**q, 'more': q.get('more', '') + (f" crew={q['crew']}" if 'crew' in q else ''), 'url': q.get('url', J['url']), 'code': code(q['name']), 'who': w} for q in J['cases'] for w in men(q)]}))
