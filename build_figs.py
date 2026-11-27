"""figs.js 의 「가져온 그림」 구역을 가스기능사 마스터의 최신 figs.js 로 다시 채운다.

    python build_figs.py

figs.js 는 세 덩어리다 (스마트공장 필기 CBT 의 build_figs.py 와 같은 방식).
  ① 새로 그린 그림 (/*@@NEW@@*/ … /*@@END NEW@@*/)  — 손으로 고친다
  ② 가져온 그림   (/*@@COPY …@@*/ … /*@@END COPY@@*/) — 이 스크립트가 덮어쓴다(손대지 말 것)
  ③ 문항 ↔ 그림 대응표 QFIG (/*@@QFIG@@*/ … /*@@END QFIG@@*/) — 손으로 고친다

가져올 그림은 따로 적지 않는다 — QFIG 에 적힌 키 가운데 'p1-' 'p2-' 'p3-' 로 시작하는 것(마스터 그림)만 가져온다.
마스터 figs.js 는 window.GAS_FIGS_RAW · window.FIGS 를 쓰므로, 통째로 함수 하나로 감싸
그 둘을 함수 안 변수로 바꿔 넣는다(이 도구의 FIGS 를 덮어쓰지 않게).
"""
import os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(HERE, 'figs.js')
SRC = os.path.join(ROOT, '가스기능사 마스터', 'figs.js')


def picked(cur):
    m = re.search(r'/\*@@QFIG@@\*/(.*?)/\*@@END QFIG@@\*/', cur, flags=re.S)
    if not m:
        sys.exit('figs.js 에 /*@@QFIG@@*/ 자리가 없습니다')
    return sorted(set(k for k in re.findall(r"'([a-z0-9-]+)'\s*:", m.group(1)) if re.match(r'p[123]-', k)))


def copy_block(keys):
    src = open(SRC, encoding='utf-8').read()
    if 'var FIGS = window.FIGS =' not in src or 'window.GAS_FIGS_RAW' not in src:
        sys.exit('원본 모양이 달라졌습니다: ' + SRC)
    body = src.replace('var FIGS = window.FIGS =', 'return', 1).replace('window.GAS_FIGS_RAW', 'GAS_RAW')
    have = set(re.findall(r"add\('(p[123]-[a-z0-9-]+)'", src))
    miss = [k for k in keys if k not in have]
    if miss:
        sys.exit('마스터에 없는 그림: ' + ', '.join(miss))
    return '\n'.join([
        '/*@@COPY — build_figs.py 가 채운다. 손대지 말 것@@*/',
        '/* ── 복사본: 가스기능사 마스터/figs.js (그림 %d장 가운데 %d장을 쓴다) ── */' % (len(have), len(keys)),
        'var GAS_MASTER_FIGS = (function () {\nvar GAS_RAW = [];\n%s\n})();' % body.rstrip(),
        '''(function () {
  var PICK = %s;
  PICK.forEach(function (k) {
    var e = GAS_MASTER_FIGS && GAS_MASTER_FIGS[k];
    if (e && !FIGS[k]) FIGS[k] = { cap: e.cap, draw: e.draw };
    else if (!e && window.console) console.warn('[figs.js] 가져올 그림 없음: ' + k);
  });
})();''' % ('[' + ', '.join("'%s'" % k for k in keys) + ']'),
        '/*@@END COPY@@*/'])


def main():
    cur = open(OUT, encoding='utf-8').read()
    keys = picked(cur)
    new = re.sub(r'/\*@@COPY.*?/\*@@END COPY@@\*/', lambda m: copy_block(keys), cur, flags=re.S)
    if '/*@@COPY' not in cur:
        sys.exit('figs.js 에 /*@@COPY@@*/ 자리가 없습니다')
    open(OUT, 'w', encoding='utf-8', newline='\n').write(new)
    print('figs.js 다시 구움 — 가져온 그림 %d장, 크기 %d KB' % (len(keys), len(new.encode('utf-8')) // 1024))


if __name__ == '__main__':
    main()
