"""시험이 여는 페이지를 "전에도 왔던 사람"으로 만든다. 처음 온 사람에게 뜨는 콜사인 창(signui.js)과 첫 비행(school.js)이 다른 시험을 가로막지 않게 한다
import 하기만 하면 된다. 처음 온 사람으로 열려면 new_context(first=True), hands.py 의 Phone(b, first=True)"""
from playwright.sync_api import Browser
SEEN = "localStorage.getItem('dogfight-first') ?? localStorage.setItem('dogfight-first', '{\"name\":1,\"fly\":\"skip\"}');"
def _seen(f):
    def g(s, *a, first=False, **k): c = f(s, *a, **k); first or c.add_init_script('try {' + SEEN + '} catch {}'); return c
    return g
if not getattr(Browser, 'seen_', False): Browser.new_context = _seen(Browser.new_context); Browser.seen_ = True
