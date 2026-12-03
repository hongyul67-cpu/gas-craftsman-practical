# -*- coding: utf-8 -*-
"""data/bank.js · data/photos/*.webp (평문 교재 문항·사진)  ->  bank.enc · p/*.bin (AES-GCM 암호 잠금)

    python build_lock.py                # _weekly/secret.json 의 교사용 암호를 씀
    python build_lock.py --pw <암호>    # 암호를 바꿀 때만

잠금 방식은 가스기능사 필기 CBT(스마트공장 필기 CBT 를 본뜬 것)와 같다.
  교사용 — 문구형, 만료 없음. 열면 그 주 학생 코드가 화면에 나온다.
  학생용 — 8자리 숫자, 그 주 월요일 ~ 다음 월요일 7일만. 기간은 암호문 '안에' 들어 있다.
  본문은 임의의 내용키(CK)로 한 번 암호화하고, CK 를 암호마다 따로 감싼다.

사진은 따로 잠근다 (실기 동영상 문제 336장 · 약 9MB).
  사진 열쇠(PK)는 data/photo.key 에 두고(커밋 안 함) 문제은행 본문 안에 같이 넣는다.
  → 암호를 푼 사람만 PK 를 얻고, 화면이 사진을 볼 때마다 p/<이름>.bin 을 받아 푼다.
  PK 를 빌드마다 바꾸지 않는 까닭 — 바꾸면 사진 336장이 매번 새 파일이 되어 저장소가 불어난다.
  바뀐 사진만 다시 잠근다(data/photo.manifest.json 에 사진마다 지문을 적어 둠).

주의: 평문 data/bank.js · data/photos/ · data/photo.key 는 .gitignore 에 있다. 절대 커밋하지 말 것.
      암호를 이 스크립트에 적어 두지 말 것 — 공개 저장소에 그대로 남는다.
"""
import io, os, json, gzip, base64, argparse, sys, secrets, subprocess, tempfile, hashlib, glob
from datetime import date
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "_weekly"))
import weekly                                   # 도구 공용 주간 코드
SRC = os.path.join(HERE, "data", "bank.js")
PHS = os.path.join(HERE, "data", "photos")
PKF = os.path.join(HERE, "data", "photo.key")
MAN = os.path.join(HERE, "data", "photo.manifest.json")
OUT = os.path.join(HERE, "bank.enc")
PDIR = os.path.join(HERE, "p")
ITER = 200_000


def read_bank():
    """bank.js 는 window.GAS_P* 에 값을 넣는다. node 에 window 가 없으므로 껍데기를 만들어 준다."""
    js = io.open(SRC, encoding="utf-8").read()
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as f:
        f.write("var window = {};\n")
        f.write(js)
        f.write("\nprocess.stdout.write(JSON.stringify({built:window.GAS_PBUILT,"
                "sets:window.GAS_PSETS,bank:window.GAS_PBANK}));\n")
        tmp = f.name
    try:
        r = subprocess.run(["node", tmp], capture_output=True, text=True, encoding="utf-8")
        if r.returncode:
            raise SystemExit("node 평가 실패:\n" + r.stderr)
        return json.loads(r.stdout)
    finally:
        os.remove(tmp)


def photo_key():
    if os.path.exists(PKF):
        return base64.b64decode(io.open(PKF, encoding="ascii").read().strip())
    k = secrets.token_bytes(32)
    io.open(PKF, "w", encoding="ascii").write(base64.b64encode(k).decode())
    return k


def lock_photos(PK, used):
    """바뀐 사진만 p/<이름>.bin 으로 잠근다. 안 쓰는 .bin 은 지운다."""
    os.makedirs(PDIR, exist_ok=True)
    man = json.load(io.open(MAN, encoding="utf-8")) if os.path.exists(MAN) else {}
    pk_id = hashlib.sha256(PK).hexdigest()[:12]          # 열쇠가 바뀌면 전부 다시
    if man.get("_pk") != pk_id:
        man = {"_pk": pk_id}
    n_new = 0
    for name in sorted(used):
        raw = io.open(os.path.join(PHS, name), "rb").read()
        h = hashlib.sha256(raw).hexdigest()
        dst = os.path.join(PDIR, os.path.splitext(name)[0] + ".bin")
        if man.get(name) == h and os.path.exists(dst):
            continue
        nonce = secrets.token_bytes(12)
        io.open(dst, "wb").write(nonce + AESGCM(PK).encrypt(nonce, raw, None))
        man[name] = h
        n_new += 1
    keep = {os.path.splitext(n)[0] + ".bin" for n in used}
    n_del = 0
    for f in glob.glob(os.path.join(PDIR, "*.bin")):
        if os.path.basename(f) not in keep:
            os.remove(f); n_del += 1
    for n in [k for k in man if k != "_pk" and k not in used]:
        del man[n]
    io.open(MAN, "w", encoding="utf-8").write(json.dumps(man, indent=0))
    return n_new, n_del


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pw", help="교사용 암호(만료 없음). 생략하면 _weekly/secret.json 의 teacher_pw")
    a = ap.parse_args()

    if not os.path.exists(SRC):
        raise SystemExit("data/bank.js 가 없습니다 — 먼저 python build_bank.py 를 돌리세요")

    cfg = weekly.load()
    if not a.pw:
        a.pw = cfg.get("teacher_pw")
        if not a.pw:
            raise SystemExit("교사용 암호가 없습니다 — --pw 로 주거나 _weekly/secret.json 에 넣으세요")
    start = date.fromisoformat(cfg["epoch"])
    nweeks = cfg["weeks"]

    j = read_bank()
    PK = photo_key()
    used = {x for r in j["bank"] for x in r.get("ph", [])}
    n_new, n_del = lock_photos(PK, used)
    j["pk"] = base64.b64encode(PK).decode()               # 사진 열쇠는 잠긴 본문 안에만

    raw = json.dumps(j, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    gz = gzip.compress(raw, 9)

    CK = secrets.token_bytes(32)
    nonce = secrets.token_bytes(12)
    body = nonce + AESGCM(CK).encrypt(nonce, gz, None)

    salt = secrets.token_bytes(16)
    MASTER = base64.b64decode(cfg["secret"])             # 도구 공용 — 새로 만들지 않는다

    def derive(p):
        return PBKDF2HMAC(algorithm=hashes.SHA256(), length=32,
                          salt=salt, iterations=ITER).derive(p.encode("utf-8"))

    def wrap(p, info):
        iv = secrets.token_bytes(12)
        blob = AESGCM(derive(p)).encrypt(iv, json.dumps(info).encode("utf-8"), None)
        return {"iv": base64.b64encode(iv).decode(),
                "blob": base64.b64encode(blob).decode()}

    ck_b64 = base64.b64encode(CK).decode()
    keys = [wrap(a.pw, {"ck": ck_b64, "exp": None, "role": "teacher", "label": "교사용",
                        "ms": base64.b64encode(MASTER).decode(),
                        "epoch": start.isoformat(), "weeks": nweeks,
                        "prefix": cfg["prefix"]})]

    print("  키 감싸기 — 교사용 1개 + 학생용 %d주치 ..." % nweeks, end="", flush=True)
    sheet = weekly.weeks(cfg)
    for n, d0, d1, c in sheet:
        keys.append(wrap(c, {"ck": ck_b64, "nbf": d0.isoformat(), "exp": d1.isoformat(),
                             "role": "student", "label": d0.isoformat()}))
    # 학기 교사 코드(동료 선생님용) — 시크릿 없이 그 학기 학생 코드 표만 (_weekly/weekly.py, 작업지시-학기교사코드.md)
    sems = weekly.teacher_sems(cfg)
    for c, info in sems:
        keys.append(wrap(c, dict(info, ck=ck_b64)))
    print(" 완료 (+ 학기 교사 코드 %d학기)" % len(sems))
    secrets.SystemRandom().shuffle(keys)                 # 어느 것이 교사용인지 감춘다

    n_bank = len(j["bank"])
    io.open(OUT, "w", encoding="utf-8").write(json.dumps({
        "v": 2, "cipher": "AES-GCM", "gz": True, "n": n_bank,
        "kdf": {"name": "PBKDF2", "hash": "SHA-256", "iter": ITER,
                "salt": base64.b64encode(salt).decode()},
        "data": base64.b64encode(body).decode(),
        "keys": keys,
    }))

    cur = weekly.this_week(cfg)
    print("  문제은행 %d문항 · 원본 %dKB -> gzip %dKB -> bank.enc %dKB"
          % (n_bank, len(raw) // 1024, len(gz) // 1024, os.path.getsize(OUT) // 1024))
    print("  사진 %d장 → p/*.bin (새로 잠금 %d · 지움 %d)" % (len(used), n_new, n_del))
    print("")
    print("  교사용 암호 : (secret.json 의 teacher_pw — 화면에 찍지 않음)" if not ap.parse_args().pw
          else "  교사용 암호 : --pw 로 준 것")
    print("  학생 코드   : %d주치  %s ~ %s  (도구 공용)" % (nweeks, start, sheet[-1][2]))
    if cur:
        print("  이번 주 코드: %s %s   (%s ~ %s)" % (cur[3][:4], cur[3][4:], cur[1], cur[2]))


if __name__ == "__main__":
    main()
