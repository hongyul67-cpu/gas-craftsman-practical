# -*- coding: utf-8 -*-
"""_작업/가스기능사 전사/_src/실기/  →  data/bank.js · data/photos/*.webp · learn.js

    python build_bank.py

먼저 전사 폴더에서 python 검수-실기.py 를 돌려 _src/실기/문항/_검수.json 을 만들어 둔다(중복·법령·유출 표시).

  필답형  pt-1·pt-2 유형별 215 · p100 100선 · pd-* 기출 8회 96   → ✍️ 필답형
  동영상  vd-2015 … vd-2020 (해마다 40) · vd-2021-1 … vd-2022-4 (회차마다 12) → 🎬 동영상
  배우기  배우기/s1.js (다시 쓴 글 — 공개)                         → learn.js 로 그대로 복사

칸 이름을 짧게 줄인다.
  i 아이디 · s 묶음 · n 책 문제 번호 · p 책 쪽 · q 발문 · b 상자 글 · a 정답 줄 배열 · nd 써야 할 개수
  e 보충 설명(>>>) · k 채점 핵심어 · ph 사진 이름 · d 같은 문제면 먼저 나온 아이디 · l 법령 메모 · lk 사진에 답 글자

사진은 교재 사진이라 data/photos/ (커밋 안 함)에 WebP 로 줄여 두고, build_lock.py 가 p/*.bin 으로 잠근다.
"""
import io, os, re, json, sys, glob, shutil, datetime, hashlib
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
HERE = os.path.dirname(os.path.abspath(__file__))
SRC  = os.path.join(HERE, "..", "_작업", "가스기능사 전사", "_src", "실기")
OUT  = os.path.join(HERE, "data", "bank.js")
PH   = os.path.join(HERE, "data", "photos")
MAXW, Q = 1100, 78                 # 사진: 폭 1,100px 넘으면 줄이고 WebP 품질 78


def webp(name):
    """PNG → WebP. 이미 있고 원본보다 새것이면 건너뛴다."""
    src = os.path.join(SRC, "사진", name)
    stem = os.path.splitext(name)[0]
    dst = os.path.join(PH, stem + ".webp")
    if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(src):
        im = Image.open(src).convert("RGB")
        if im.width > MAXW:
            im = im.resize((MAXW, round(im.height * MAXW / im.width)), Image.LANCZOS)
        im.save(dst, "WEBP", quality=Q, method=6)
    return stem + ".webp"


def row(it, sk, chk):
    k = chk.get(it["id"])
    assert k, (it["id"], "_검수.json 에 없음 — python 검수-실기.py 를 다시 돌리세요")
    assert it.get("a"), (it["id"], "정답 없음")
    r = {"i": it["id"], "s": sk, "n": it["no"], "p": it["page"], "q": it["q"], "a": it["a"],
         "k": it.get("keys") or []}
    if it.get("box"):
        r["b"] = it["box"]
    if it.get("need"):
        r["nd"] = it["need"]
    if it.get("why"):
        r["e"] = it["why"]
    ph = list(it.get("photo") or [])
    if it.get("fig"):
        ph.append(it["fig"])
    if ph:
        r["ph"] = [webp(x) for x in ph]
    if k.get("dupOf"):
        r["d"] = k["dupOf"]
    if k.get("lawCheck"):
        r["l"] = k["lawCheck"]
    if k.get("leak"):
        r["lk"] = 1
    return r


def load(name):
    return json.load(io.open(os.path.join(SRC, "문항", name + ".json"), encoding="utf-8"))


def main():
    os.makedirs(PH, exist_ok=True)
    chk = json.load(io.open(os.path.join(SRC, "문항", "_검수.json"), encoding="utf-8"))
    sets, bank = [], []

    def add(key, kind, grp, title, items):
        sets.append({"k": key, "kind": kind, "g": grp, "t": title, "ids": [r["i"] for r in items]})
        bank.extend(items)

    # ✍️ 필답형 ① 유형별 — 유형마다 한 묶음
    for f in ("pt-1", "pt-2"):
        d = load(f)
        by = {}
        for it in d["items"]:
            by.setdefault(it["topic"], []).append(it)
        for tp, its in by.items():
            m = re.match(r"유형 (\d+)", tp)
            key = "pt%s" % m.group(1)
            add(key, "필답형", "유형별", tp, [row(it, key, chk) for it in its])
    # ② 예상문제 100선 — 20문항씩 다섯 묶음
    d = load("p100")
    its = d["items"]
    assert len(its) == 100
    for c in range(5):
        key = "p100-%d" % (c + 1)
        add(key, "필답형", "100선", "%d~%d번" % (c * 20 + 1, c * 20 + 20),
            [row(it, key, chk) for it in its[c * 20:(c + 1) * 20]])
    # ③ 필답형 기출 2021·2022 — 회차마다
    for f in sorted(glob.glob(os.path.join(SRC, "문항", "pd-*.json"))):
        k = os.path.basename(f)[:-5]
        d = load(k)
        y, h = k.split("-")[1:]
        add(k, "필답형", "기출", "%s년 %s회" % (y, h), [row(it, k, chk) for it in d["items"]])
    # 🎬 동영상 — 2015~2020 은 한 해, 2021·2022 는 회차마다
    for f in sorted(glob.glob(os.path.join(SRC, "문항", "vd-*.json"))):
        k = os.path.basename(f)[:-5]
        d = load(k)
        parts = k.split("-")[1:]
        t = "%s년" % parts[0] + (" %s회" % parts[1] if len(parts) > 1 else "")
        add(k, "동영상", "연도", t, [row(it, k, chk) for it in d["items"]])

    ids = [r["i"] for r in bank]
    assert len(ids) == len(set(ids)), "아이디 겹침"
    for r in bank:
        if r.get("d"):
            assert r["d"] in ids, (r["i"], r["d"])


    # 교재 원문은 그대로 둔다. 로컬 검증본의 보완 항목만 적용한다.
    override_path = os.path.join(HERE, '_scratch', 'reviewed-bank.json')
    if os.path.isfile(override_path):
        with io.open(override_path, encoding='utf-8') as src:
            reviewed = json.load(src)
        for item in bank:
            change = reviewed.get(item['i'])
            if change:
                digest = hashlib.sha256(json.dumps(item, ensure_ascii=False, separators=(',', ':')).encode('utf-8')).hexdigest()
                if digest != change['base']:
                    raise ValueError('원문 변경으로 다시 확인할 문항 ' + item['i'])
                item.update(change['delta'])
    built = datetime.date.today().isoformat()
    js = ("/* 자동 생성 — build_bank.py. 손으로 고치지 마세요. 교재 문항이라 커밋 금지(.gitignore) */\n"
          "window.GAS_PBUILT = %s;\nwindow.GAS_PSETS = %s;\nwindow.GAS_PBANK = %s;\n"
          % (json.dumps(built), json.dumps(sets, ensure_ascii=False, separators=(",", ":")),
             json.dumps(bank, ensure_ascii=False, separators=(",", ":"))))
    io.open(OUT, "w", encoding="utf-8").write(js)

    # 사진 폴더 정리 — 이제 안 쓰는 WebP 는 지운다
    used = {x for r in bank for x in r.get("ph", [])}
    for f in glob.glob(os.path.join(PH, "*.webp")):
        if os.path.basename(f) not in used:
            os.remove(f)

    # 배우기 — 다시 쓴 글이라 공개(그대로 복사)
    shutil.copyfile(os.path.join(SRC, "배우기", "s1.js"), os.path.join(HERE, "learn.js"))

    nk = {}
    for r in bank:
        kind = next(s["kind"] for s in sets if s["k"] == r["s"])
        nk[kind] = nk.get(kind, 0) + 1
    size = sum(os.path.getsize(os.path.join(PH, x)) for x in used)
    print("  묶음 %d · 문항 %d (%s) · 같은 문제 d %d · 법령 l %d · 유출 lk %d"
          % (len(sets), len(bank), " · ".join("%s %d" % kv for kv in nk.items()),
             sum(1 for r in bank if r.get("d")), sum(1 for r in bank if r.get("l")),
             sum(1 for r in bank if r.get("lk"))))
    print("  사진 %d장 %.1fMB → data/photos/ · bank.js %dKB · learn.js 복사" % (len(used), size / 1e6, os.path.getsize(OUT) // 1024))


if __name__ == "__main__":
    main()
