"""녹음 파일마다, 그때 배역이 실제로 한 말. 기록에는 몇 번째인지가 없어서 길이로 맞춘다"""
import json,glob,os,re,soundfile as sf
V='/home/claude/work/vox/voice/live/'
def table(logs,pre=''):
    M={}
    for n in logs:
        L=json.load(open(f'/home/claude/work/rough/logs/{n}.json')); E={}
        for l in L:
            if 'id' in l: E.setdefault((l['job'],l['id']),[]).append([l['sec'],l.get('said') or '',l.get('take')])
        for (j,k),q in E.items():
            for p in sorted(glob.glob(f'{V}{j}/{k}_*.flac')):
                t=int(re.split(r'[_.]',os.path.basename(p))[1]); sec=round(sf.info(p).frames/24000,2); c=[e for e in q if e[2]==t] or sorted((e for e in q if abs(e[0]-sec)<.021),key=lambda e:abs(e[0]-sec))
                if c: M[f'{j}/{os.path.basename(p)}']=c[0][1].strip()
    return M
