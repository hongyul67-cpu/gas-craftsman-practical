'use strict';
/* 주차 설명·시범 장과 주차 확인 연습을 수업 화면에 잇는다. gas-weeks.js 다음, 수업 안쪽 슬라이드 스크립트보다 먼저 실행된다.
   - 기존 장(「2차시 · 3~4주」) 뒤에 그 주들의 설명 장(없던 것만)과 시범 장(그 주 유인물의 받는 자료 + 예제)을 끼운다.
   - 기존 장의 머리표는 「3주(다음 주까지) · 2차시」처럼 주를 앞으로 옮겨 바꿔 이동 띠의 ?w=N 이 그 주 첫 장을 찾게 한다.
   - #practice 에 주마다 두 문항. 한 번 고르면 바로 채점하고 다시 고를 수 없다.
   - 슬라이드 아래에 지금 보는 주의 유인물·연습·보충지·파일 과제 단추. */
(() => {
  const W = window.gasWeeks;
  if (!W) return;
  const MOD = W.mods[location.pathname.split('/').pop() || ''];
  if (!MOD) return;
  const [m, a, b] = MOD, pad = w => String(w).padStart(2, '0');
  const box = document.getElementById('slides');
  if (!box) return;
  const range = t => { const r = t.match(/(\d+)\s*(?:~\s*(\d+))?주/); return r ? [+r[1], +(r[2] || r[1])] : null; };

  const css = document.createElement('style');
  css.textContent = '.slide.wk figure{margin:.5rem auto}.slide.wk svg{max-width:100%;height:auto}.slide.wk table{border-collapse:collapse;width:100%!important;margin:.4rem 0}'
    + '.slide.wk td,.slide.wk th{border:1px solid #b9c4c9;padding:.2rem .4rem}.slide.wk td.hd-blank{min-width:2.5em;height:1.6em}.slide.wk .hd-two{display:grid;gap:.6rem;align-items:start}'
    + '.slide.wk .wk-ref{background:#fff;border:1px solid #c8d2d6;border-radius:.4rem;padding:.5rem;margin:.4rem 0}.slide.wk .hd-cap{font-weight:700;margin:0 0 .3rem}'
    + '.wk-links{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.7rem}.wk-links a,.wk-sheets a{font-weight:650}'
    + '#practice .wk-q{border-top:1px solid #d5dde0;padding-top:.6rem;margin-top:.6rem}#practice .wk-q.now{background:#f3f8fb}'
    + '#practice .row{display:flex;flex-wrap:wrap;gap:.4rem;margin:.3rem 0}#practice button.ok{background:#e3f4e6;border-color:#2f7d3b;color:#1d5527;opacity:1}'
    + '#practice button.no{background:#fbe7e5;border-color:#b3392f;color:#8a241c;opacity:1}'
    + '.slide.wk .wk-ref,.slide.wk .wk-ex{overflow-x:auto}.slide.wk td,.slide.wk th{word-break:keep-all}'
    + '@media(max-width:820px){.slide.wk .hd-two{grid-template-columns:1fr!important}.slide.wk figure{width:auto!important}.slide.wk div[style*="display:flex"]{display:block!important}.slide.wk .hd-two figure svg,.slide.wk div[style*="display:flex"] figure svg{display:block;width:100%;max-width:420px;margin:0 auto}.slide.wk table{font-size:.86em}.slide.wk td,.slide.wk th{padding:.15rem .25rem}}'
    + '.wk-swipe{display:none}@media screen and (max-width:760px){.slide.wk .wk-swipe.on{display:block;margin:.2rem 0;font-size:.85rem;color:#4a5f68}'
    + '.slide.wk .wk-wide.wk-over{overflow-x:auto;padding-bottom:.3rem}.slide.wk .wk-wide.wk-over svg{width:var(--ww);max-width:none}}'
    + '@media print{#practice,.wk-links,.wk-sheets{display:none!important}}';
  document.head.append(css);

  /* A4 폭으로 그린 그림은 폰 폭에 맞추면 글자가 6px 안팎이 된다 → 폰에서는 읽을 크기로 두고, 자리보다 넓으면 그림만 옆으로 밀어 본다 */
  const wideFigs = s => s.querySelectorAll('figure').forEach(f => {
    const g = f.querySelector('svg'), vb = g && g.viewBox.baseVal.width; if (!g || vb < 400) return;
    const w = Math.round(vb * .914); f.classList.add('wk-wide'); f.style.setProperty('--ww', w + 'px');
    const p = document.createElement('p'); p.className = 'wk-swipe'; p.textContent = '↔ 그림을 옆으로 밀어 끝까지 보세요.'; f.before(p);
    new ResizeObserver(() => { if (f.clientWidth) { const o = f.clientWidth < w - 1; f.classList.toggle('wk-over', o); p.classList.toggle('on', o); } }).observe(f);
  });
  const mk = (week, kind, x) => {
    const s = document.createElement('article'); s.className = 'slide wk'; s.hidden = true;
    const small = document.createElement('small'); small.textContent = x.h.split(' · ')[0] + (kind === 'demo' ? '' : ' · 설명');
    const h = document.createElement('h3'); h.textContent = x.h.split(' · ').slice(1).join(' · ');
    s.append(small, h); s.insertAdjacentHTML('beforeend', x.html); wideFigs(s); s.dataset.week = week;
    return s;
  };
  const orig = Array.from(box.querySelectorAll('article.slide'));
  orig.forEach(s => {
    const sm = s.querySelector('small'); if (!sm) return;
    const r = range(sm.textContent); if (!r) return;
    s.dataset.week = r[0];
    /* 「3차시 · 3~4주」 → 「3주(다음 주까지) · 3차시」: 주를 앞에 두어 새 장(「4주 · 설명」)과 같은 꼴로 */
    const wk = r[1] > r[0] ? r[0] + '주(다음 주까지)' : r[0] + '주';
    const rest = sm.textContent.replace(/\s*·?\s*\d+\s*(?:~\s*\d+\s*)?주\s*·?\s*/, ' ').trim();
    sm.textContent = rest ? wk + ' · ' + rest : wk;
    let at = s;
    for (let w = Math.max(r[0], a); w <= Math.min(r[1], b); w++) {
      if (w > r[0] && W.extra[w]) { const e = mk(w, 'extra', W.extra[w]); at.after(e); at = e; }
      if (W.demo[w]) { const d = mk(w, 'demo', W.demo[w]); at.after(d); at = d; }
    }
  });

  /* 이번 주 자료 단추 */
  const strip = document.createElement('nav'); strip.className = 'wk-links'; strip.setAttribute('aria-label', '이번 주 자료');
  (box.querySelector('.controls') || box.lastElementChild).after(strip);

  /* 주차 확인 연습 */
  const weeks = []; for (let w = a; w <= b; w++) weeks.push(w);
  const sec = document.createElement('section'); sec.id = 'practice';
  sec.innerHTML = '<h2>주차별 확인 연습</h2><p>주마다 두 문항입니다. 한 번 고르면 바로 채점되고 다시 고를 수 없습니다. 틀린 문항은 해설을 읽고 그 주 유인물로 돌아가세요.</p><div class="wk-list"></div>';
  const list = sec.querySelector('.wk-list'), groups = {};
  for (const w of weeks) {
    const g = document.createElement('div'); g.className = 'wk-q'; groups[w] = g;
    const h = document.createElement('h3'); h.textContent = w + '주 확인 연습'; g.append(h);
    const go = document.createElement('p');
    go.innerHTML = `<a href="handout/w${pad(w)}.html">${w}주 유인물</a> · <a href="handout/m${m}-plus.html">보충지 ${m}</a>`; g.append(go);
    (W.practice[w] || []).forEach((p, i) => {
      const item = document.createElement('div');
      const q = document.createElement('p'), qb = document.createElement('b'); qb.textContent = (i + 1) + '. ' + p.q; q.append(qb); item.append(q);
      const row = document.createElement('div'); row.className = 'row'; item.append(row);
      const out = document.createElement('p'); out.setAttribute('role', 'status');
      p.o.forEach((o, k) => {
        const btn = document.createElement('button'); btn.type = 'button'; btn.textContent = o;
        btn.onclick = () => {
          row.querySelectorAll('button').forEach((x, j) => { x.disabled = true; if (j === p.k) x.classList.add('ok'); });
          if (k !== p.k) btn.classList.add('no');
          out.textContent = (k === p.k ? '맞았습니다. ' : '아쉬워요. 정답은 「' + p.o[p.k] + '」. ') + p.why;
        };
        row.append(btn);
      });
      item.append(out); g.append(item);
    });
    list.append(g);
  }
  (document.getElementById('worksheet') || box).before(sec);
  const nav = document.querySelector('main > header nav');
  if (nav) {
    const pr = document.createElement('a'); pr.href = '#practice'; pr.textContent = '주차 확인 연습'; nav.append(pr);
    const hw = document.createElement('p'); hw.className = 'wk-sheets';
    hw.innerHTML = '주차 유인물(A4) ' + weeks.map(w => `<a href="handout/w${pad(w)}.html">${w}주</a>`).join(' · ') + ` · <a href="handout/m${m}-plus.html">보충지 ${m}</a>`;
    nav.after(hw);
  }

  function setWeek(w) {
    strip.innerHTML = `<a href="handout/w${pad(w)}.html">${w}주 유인물</a><a href="#practice">${w}주 확인 연습</a><a href="handout/m${m}-plus.html">보충지 ${m}</a><a href="#assignment">파일 과제</a>`;
    for (const k in groups) groups[k].classList.toggle('now', +k === w);
    if (groups[w] && list.firstElementChild !== groups[w]) list.prepend(groups[w]);
  }
  function sync() {
    const v = Array.from(box.querySelectorAll('article.slide')).find(s => !s.hidden);
    const w = v && +v.dataset.week;
    if (w) setWeek(Math.min(Math.max(w, a), b));
  }
  const pos = document.getElementById('position');
  if (pos) new MutationObserver(sync).observe(pos, {childList: true, characterData: true, subtree: true});
  const qw = parseInt(new URLSearchParams(location.search).get('w'), 10);
  setWeek(qw >= a && qw <= b ? qw : a);


  function addFilmPlayback(container) {
    if (!container) return;
    for (const [index, video] of [...container.querySelectorAll('video')].entries()) {
      const figure = video.closest('figure');
      if (!figure || figure.querySelector('.gas-film-play')) continue;
      const button = document.createElement('button'), state = document.createElement('span');
      const name = '영상 ' + String.fromCharCode(65 + index);
      button.type = 'button'; button.className = 'gas-film-play'; button.textContent = name + ' 처음부터 재생';
      state.setAttribute('role','status');
      button.onclick = async () => {
        try {
          video.currentTime = 0;
          await video.play();
          state.textContent = name + ' 재생 중';
        } catch (error) {
          state.textContent = '영상을 열 수 없습니다. 아래 장면 기록에서 같은 시각을 확인하세요.';
        }
      };
      video.after(button, state);
    }
  }

  // 교사가 보는 원자료와 학생이 기록할 근거를 같은 장에 둔다.
  const stages = [...box.querySelectorAll('article.slide')];
  const evidence = [...document.querySelectorAll('#worksheet .evidence')];
  const model = document.querySelector('#worksheet .model');
  const cardFor = week => evidence.find(card => {
    const span = range(card.querySelector('b')?.textContent || '');
    return span && week >= span[0] && week <= span[1];
  });
  // 설명 장은 영상 A·B, 시범 장은 각 주의 유인물과 동일한 가상 자료를 다룬다.
  const reviewByWeek = {
  "12": [
    [
      "영상 A에서 T-12의 L은 09:10:00과 09:10:02에 각각 어떻게 보이나요?",
      "09:10:00에는 L이 꺼져 있고 09:10:02에는 켜져 있습니다. 09:10:04에도 켜진 모습입니다."
    ],
    [
      "영상 E에서 T-50의 L이 처음 켜져 보이는 시각과 다시 꺼져 보이는 시각은 언제인가요?",
      "처음 점등이 보이는 시각은 13:00:02, 뒤에 소등이 보이는 시각은 13:00:06입니다. 장면 사이의 정확한 전환 시각은 이 띠만으로 정할 수 없습니다."
    ]
  ],
  "13": [
    [
      "카드와 영상 A의 식별번호가 T-12로 같아도 카드의 20 °C를 09:10:02의 값으로 적을 수 있나요?",
      "카드에 T-12와 20 °C가 있지만 그 온도를 기록한 시각은 없습니다. 영상 시각과 일치하는 값으로 적는 것은 보류합니다."
    ],
    [
      "필답 카드 R-1의 물질표에 적힌 가상 물질명과 상태를 근거 문장으로 말해 보세요.",
      "R-1 물질표에 따르면 T-50의 가상 물질은 누리이고 상태는 기체입니다. 표시등의 기능은 이 물질표로 알 수 없습니다."
    ]
  ],
  "14": [
    [
      "영상 A에서 짝의 해설 ㉠과 ㉡ 중 어느 쪽이 09:10:02의 관찰과 맞나요?",
      "㉠입니다. T-12의 L이 켜진 것은 화면에서 보입니다. ㉡이 주장한 고장 여부는 이 장의 자료만으로 알 수 없습니다."
    ],
    [
      "E의 해설 ㉯ 중 영상만으로 확인할 수 없는 부분을 고치면 어떻게 되나요?",
      "13:00:02 T-50의 L이 켜진 것으로 고칩니다. 정지 여부는 확인되지 않아 별도 기록이 필요합니다."
    ]
  ],
  "15": [
    [
      "T-12의 계측 기록 K는 09:10:02 장면보다 얼마나 앞서며, 값 12 kPa를 그 장면에 옮겨도 될까요?",
      "09:08:00의 기록이 2분 2초 앞섭니다. 09:10:02에 해당하는 계측 기록이 없어서 그 값은 미확인입니다."
    ],
    [
      "영상 E의 13:00:02와 기록 K-5에서 같은 항목과 다른 항목을 하나씩 찾으세요.",
      "장치는 모두 T-50입니다. K-5의 시각 12:57:30은 2분 32초 앞서므로 E의 장면과 같은 시각의 기록이 아닙니다."
    ]
  ],
  "16": [
    [
      "영상 B의 09:20:00과 09:20:02에 식별판에서 직접 읽을 수 있는 글자는 어떻게 다른가요?",
      "처음에는 T-21을 읽습니다. 2초 뒤에는 T- 뒤가 가려져 T-??로 기록합니다. 같은 번호일 것이라는 생각은 추정으로 구분합니다."
    ],
    [
      "영상 G의 첫 장면과 첨부표의 장치 번호는 어떻게 다른가요?",
      "15:10:00의 화면은 T-70이고 첨부표에는 T-71이 적혀 있습니다. 뒤 두 장면은 식별판이 가려져 번호를 확인할 수 없습니다."
    ]
  ],
  "17": [
    [
      "짝이 말한 “T-22가 정지했다”는 해석을 확인하려면 어떤 두 자료가 더 필요할까요?",
      "09:20:04의 식별판이 보이는 원장면과 그 시각 해당 장치의 운전 기록이 필요합니다. L 소등만으로 장치 번호나 정지를 판단하지 않습니다."
    ],
    [
      "영상 G의 15:10:04에 식별판만 새로 보여 T-71로 확인된다면 해석 ㉮에서 무엇을 더 확인해야 할까요?",
      "번호는 확인되지만 정지 여부는 남습니다. 같은 시각 T-71의 기록에서도 정지가 확인될 때 두 내용을 함께 받아들입니다."
    ]
  ]
};
  function addReview(stage, week, index, prompt) {
    const pair = reviewByWeek[week]?.[stage.classList.contains('wk') ? 1 : 0];
    if (!pair) return;
    const parent = prompt.closest('p') || prompt;
    parent.remove();
    const area = document.createElement('div');
    area.className = 'gas-review-box';
    const question = document.createElement('p');
    question.className = 'prompt';
    question.textContent = pair[0];
    const reason = document.createElement('p');
    reason.className = 'gas-review-reason';
    reason.textContent = pair[1];
    const controls = document.createElement('div');
    controls.append(question);
    function toggle(host, target, name, after, id) {
      const button = document.createElement('button');
      button.type = 'button';
      target.id = 'gas-review-' + index + '-' + id;
      button.setAttribute('aria-controls', target.id);
      const show = open => {
        target.hidden = !open;
        button.setAttribute('aria-expanded', String(open));
        button.textContent = open ? after : name;
      };
      show(false);
      button.addEventListener('click', () => {
        show(target.hidden);
        if (target.hidden && id === 'q') hideReason(false);
      });
      host.append(button, target);
      return show;
    }
    const hideReason = toggle(controls, reason, '근거 보기', '근거 닫기', 'why');
    toggle(area, controls, '같이 복습하자', '복습 닫기', 'q');
    stage.append(area);
  }
  const reviewStyle = document.createElement('style');
  reviewStyle.textContent = '.gas-review-box{margin:.8rem 0;overflow-wrap:anywhere}.gas-review-box [hidden]{display:none!important}.gas-review-box button{font:inherit;font-weight:700;background:#126760;color:#fff;border:0;border-radius:.45rem;min-height:44px;padding:.5rem .85rem}.gas-review-box .prompt{font-weight:700}.gas-review-reason{border-left:4px solid #126760;padding:.5rem .8rem;background:#eef7f4;color:#183432}@media print{.gas-review-box{display:none}}';
  document.head.append(reviewStyle);
  for (const [index, stage] of stages.entries()) {
    const week = +stage.dataset.week;
    if (!week) continue;
    const heading = stage.querySelector('h3');
    let prompt = [...stage.querySelectorAll(':scope > p b, .prompt')].at(-1);
    if (!prompt) {
      prompt = document.createElement('p');
      prompt.textContent = '시범에서 읽은 자료 한 항목과 그 항목이 있는 위치를 짝에게 말해 보세요.';
      stage.append(prompt);
    }
    prompt.classList.add('prompt');
    if (!stage.classList.contains('wk') && model) {
      const panel = document.createElement('aside');
      panel.className = 'gas-stage-evidence';
      const sample = model.cloneNode(true);
      sample.querySelectorAll('button,[role="status"]').forEach(node => node.remove());
      addFilmPlayback(sample);
      panel.append(sample);
      const card = cardFor(week);
      if (card) {
        const copy = card.cloneNode(true);
        copy.removeAttribute('id'); copy.hidden = false; panel.append(copy);
      }
      // 사진 대신 제공되는 장면 기록을 인쇄할 때도 그 시각을 읽을 수 있다.
      if (sample.querySelector('video') && week !== 12 && week < 16) {
        const first = cardFor(12);
        if (first) { const copy=first.cloneNode(true);copy.removeAttribute('id');copy.hidden=false;panel.append(copy); }
      }
      stage.append(panel);
    }
    addReview(stage, week, index, prompt);
  }
  const params = new URLSearchParams(location.search);
  function mountStage() {
    if (!window.SlideActivity || !box.isConnected) return;
    const stage = stages.find(item => !item.hidden);
    if (!stage || stage.querySelector(':scope > .slide-activity-nav')) return;
    const idx = stages.indexOf(stage), week=+stage.dataset.week;
    const title=stage.querySelector('h3').textContent.trim(), question=stage.querySelector('.prompt').textContent.trim();
    const target = new URL(location.pathname, location.href);
    target.searchParams.set('slide', String(idx+1));target.hash='slides';
    // 학생에게는 해당 장의 원자료와 같은 질문을 주고, 시범 풀이와 교사 해설은 제외한다.
    const source=[...stage.querySelectorAll(':scope > .wk-ref, :scope > .gas-stage-evidence')];
    const opened=window.SlideActivity.mount({
      title, source, questions:[question,'원자료에서 짝이 다시 찾을 수 있도록 행·사진 위치 또는 영상 시각을 기록하세요.'],
      items:[{label:'응용 · 이 주의 짝 실습',url:'handout/class-w'+pad(week)+'.html#practice'},
        {label:'응용 · 이 주의 유인물',url:'handout/w'+pad(week)+'.html'},
        {label:'응용 · 단원 보충지',url:'handout/m'+m+'-plus.html'},
        {label:'원래 단원별 교재 목차',url:'https://hongyul67-cpu.github.io/gas-craftsman-master/?bp-order=1'}],
      url:target.href, key:'gas/'+location.pathname.split('/').at(-1)+'/'+(idx+1),
      anchor:stage.lastElementChild, where:'afterend',
      current:params.get('slide')===String(idx+1)
    });
    if (opened) addFilmPlayback(document.getElementById('slide-activity-record'));
  }
  function startStage() {
    const requested=Number(params.get('slide'));
    if (Number.isInteger(requested) && requested>=1 && requested<=stages.length) window.showSlide(requested-1);
    mountStage();
    if (pos && box.isConnected) new MutationObserver(mountStage).observe(pos,{childList:true,characterData:true,subtree:true});
  }
  const stageStyle=document.createElement('style');
  stageStyle.textContent='.gas-stage-evidence{margin:.75rem 0}.gas-stage-evidence img{max-width:100%;height:auto}.gas-stage-evidence video{width:min(100%,300px)}@media print{body.slide-activity-page main#slide-activity-record{display:block!important}body.slide-activity-page .gas-stage-evidence video{display:none}body.slide-activity-page .model,body.slide-activity-page .evidence{margin:2mm 0;padding:2mm}body.slide-activity-page .gas-stage-evidence img{max-height:65mm;object-fit:contain}}';
  stageStyle.textContent += `
    body.slide-activity-page #slide-activity-record .hd-two{display:grid;gap:.6em;align-items:start}
    body.slide-activity-page #slide-activity-record .hd-two>*{min-width:0}
    body.slide-activity-page #slide-activity-record table{width:100%;border-collapse:collapse;overflow-wrap:anywhere}
    @media screen and (max-width:820px){
      body.slide-activity-page #slide-activity-record{padding:.3rem}
      body.slide-activity-page #slide-activity-record section{min-width:0;padding:.6rem;overflow-wrap:anywhere}
      body.slide-activity-page #slide-activity-record .hd-two{grid-template-columns:minmax(0,1fr)!important}
      body.slide-activity-page #slide-activity-record .wk-wide{max-width:100%;overflow-x:auto}
      body.slide-activity-page #slide-activity-record th,body.slide-activity-page #slide-activity-record td{padding:.2em;word-break:normal}
      body.slide-activity-page #slide-activity-record figure{max-width:100%;overflow-x:auto}
    }
    @media print{
      body.slide-activity-page #slide-activity-record{padding:0;margin:0;font:10pt/1.3 "Malgun Gothic",sans-serif}
      body.slide-activity-page #slide-activity-record h1{font-size:15pt;margin:0 0 2mm}
      body.slide-activity-page #slide-activity-record section{padding:2mm;margin:2mm 0;border-radius:1mm}
      body.slide-activity-page #slide-activity-record p{margin:1.5mm 0}
      body.slide-activity-page #slide-activity-record th,body.slide-activity-page #slide-activity-record td{padding:.8mm 1.2mm}
      body.slide-activity-page #slide-activity-record .wk-swipe{display:none}
    }`;
  document.head.append(stageStyle);
  function attachStage() {
    if (window.SlideActivity) {startStage();return;}
    const script=document.createElement('script');
    script.src=['file:'].includes(location.protocol)||['localhost','127.0.0.1'].includes(location.hostname)?'../links/slide-activity.js':'https://hongyul67-cpu.github.io/links/slide-activity.js';
    script.onload=startStage;document.head.append(script);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attachStage,{once:true});else attachStage();
})();
