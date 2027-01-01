import json,glob,os,sys,re
def parse(t):
    t=t[t.index('['):t.rindex(']')+1]; t=re.sub(r',\s*([}\]])',r'\1',t)
    try: return json.loads(t)
    except Exception: return [json.loads(re.sub(r',\s*}','}',m)) for m in re.findall(r'\{[^{}]*\}',t)]
if __name__=='__main__':
    for f in sorted(glob.glob(f'/home/claude/work/vox/voice/heard/{sys.argv[1]}*.json')):
        d=json.load(open(f)); print('##',os.path.basename(f)[:-5],d['model'],[w[:60] for w in d['why']][:3])
        try: a=parse(d['said'])
        except Exception as e: print(d['said'][:400]); continue
        a.sort(key=lambda r:-(r.get('acting',0)+r.get('fit',0)-r.get('synthetic',0)*.5-r.get('reading',0)*.5))
        for r in a: print('  ',re.sub(r'^(cb|wo|cast)_','',d['clips'][r['id']]['src']).ljust(18),'나이',r.get('age'),'배역',r.get('fit'),'연기',r.get('acting'),'낭독',r.get('reading'),'기계',r.get('synthetic'),'좋',r.get('best'),'나',r.get('worst'),r.get('timbre'),'|',(r.get('flaw') or '')[:110])
