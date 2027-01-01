"""배역별 후보를 한 번에 들려주고 견주게 한다"""
import sys,json,os
sys.path.insert(0,'/home/claude/work/ear'); from join import join
M=['gemini-helium','gemini-4-helium','gemini-4-hydrogen','gemini-3.8-flash','gemini-3.7-flash','gemini-3.6-flash','gemini-3.5-flash','gemini-3-flash-preview']
RUB="""너는 한국 전쟁영화의 까다로운 음향감독이다. 좋게 말하지 말고 들리는 대로, 녹음끼리 견주어 차이를 벌려서 점수를 준다. 같은 점수를 여럿에게 주지 않는다. 극장에 걸 수 있는 진짜 배우의 연기가 100이다.
JSON 배열만 낸다. 녹음마다 {"id":글자,"age":들리는 나이(수),"timbre":음색 몇 마디,"fit":0~100 이 배역에 어울리는 정도,"acting":0~100 진짜 사람이 그 상황에서 하는 말로 들리는 정도,"reading":0~100 책 읽는 티,"synthetic":0~100 기계 티,"best":제일 좋은 대사 번호,"worst":제일 나쁜 대사 번호,"flaw":가장 거슬리는 점 한 문장}"""
def ask(name,role,lines,clips): return {'name':name,'clips':clips,'ask':f"한국전쟁 공중전 영화의 배우 오디션 녹음이다. 배역: {role}\n녹음마다 한 사람이 같은 대사를 차례로 연기한다.\n"+'\n'.join(f'{n+1}) {l}' for n,l in enumerate(lines))+'\n'+RUB}
