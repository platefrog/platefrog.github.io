    let CONFIG = null;
    let mode = "snapshot";
    const slides = [...document.querySelectorAll('.slide')];
    let idx = 0;

    function renderSlide() {
      slides.forEach((s, i) => s.classList.toggle('active', i === idx));
      document.getElementById('pageNum').textContent = `${idx + 1} / ${slides.length}`;
      document.getElementById('slide-picker').value = String(idx);
      document.getElementById('slide-progress').value = idx + 1;
      document.getElementById('prev-btn').disabled = idx === 0;
      document.getElementById('next-btn').disabled = idx === slides.length - 1;
      slides[idx].scrollTop = 0;
      document.getElementById('deck').scrollTop = 0;
    }
    function next() { idx = Math.min(slides.length - 1, idx + 1); renderSlide(); }
    function prev() { idx = Math.max(0, idx - 1); renderSlide(); }

    const picker = document.getElementById('slide-picker');
    slides.forEach((slide,i) => picker.add(new Option((i+1)+'. '+slide.dataset.title, i)));
    picker.addEventListener('change', () => { idx = Number(picker.value); renderSlide(); });
    document.getElementById('slide-progress').max = slides.length;
    renderSlide();
    const compactTools = matchMedia('(max-width: 920px) and (orientation: portrait), (max-width: 730px)');
    function syncToolsLayout(){document.getElementById('tools-menu').open = !compactTools.matches;}
    compactTools.addEventListener('change',syncToolsLayout);
    syncToolsLayout();
    async function toggleFullscreen() {
      try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
      catch (_) { document.getElementById('fullscreen-note').textContent = '이 브라우저에서는 전체 화면을 지원하지 않습니다.'; }
    }
    document.addEventListener('fullscreenchange', () => {document.getElementById('full-btn').textContent = document.fullscreenElement ? '전체 화면 종료' : '전체 화면';});
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && document.getElementById('qrModal').classList.contains('open')) toggleQR(false);
      if (document.body.classList.contains('quiz-mode') || /INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName)) return;
      if (e.key === 'Home') { e.preventDefault(); idx=0; renderSlide(); }
      if (e.key === 'End') { e.preventDefault(); idx=slides.length-1; renderSlide(); }
    });
    const tabData = [
      ['자료 찾기', '상호를 출발점으로 AB·AC·AD와 BA·CA·DA 사례를 찾아 줘. 실제 용례와 비교를 위해 만든 표현을 구별해 줘.'],
      ['가설 세우기', '각 구성에 ‘의’를 넣어 해석이 달라지는 경우를 나눠 줘. 상호의 친숙도, 결합 유형, 문맥의 영향을 구별해 가설을 세워 줘.'],
      ['반례 찾기', '같은 설명이 상호가 아닌 ‘갈비 생각’ 같은 표현에서도 성립하는지 반례를 찾아 줘.']
    ];
    function showTab(n) {
      document.querySelectorAll('.tab').forEach((t, i) => t.classList.toggle('active', i === n));
      const panel=document.getElementById('tab-content');
      panel.querySelector('h3').textContent=tabData[n][0];
      panel.querySelector('p').textContent=tabData[n][1];
    }

    function toggleQR(force) {
      const m = document.getElementById('qrModal');
      const open = force !== undefined ? force : !m.classList.contains('open');
      m.classList.toggle('open', open); m.setAttribute('aria-hidden', String(!open));
      if (open) {
        const target = 'https://platefrog.github.io/lectures/2027-knu/#quiz';
        const link = document.getElementById('qrUrl'); link.textContent = target; link.href = target;
        document.getElementById('qrImg').src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAASgAAAEoCAAAAADObDPFAAADZElEQVR42u3dW47bMBAEQDLI/a/MnECYFyXsBtW/iW1tgQQa0pjeZ0kmfxCAAgUKFChQAgoUKFCgQIESUKBAgQIFSkCBAgUKFChQAgoUKFC/LX+j/7Cbb3ySrz/B51Xnt6bXa0XZeqBAgQIloG71qGqf2cP3eepV1b5163qtKFsPFChQoEDJtEdFvaPbW271preu14oCBQoUKFCg5FaPupWoP0V9ajf7kBUFChQoUKAE1G/pUafYk1bQr9bH/cmKAgUKFChQoORWj5rOfUe96Klv7eB9z6XrtaJAgQIFCpSAut2j9vCDTrFXRa+Pvg+4rShbDxQoUAIK1LvZXz8fy859V+eljhVl64ECBUpAgfo25fOjou/RrWSvOcHnneb1RD1sNa/XirL1QIECBQqUVHtU1J+qc+PZufNu74nmqKwoWw8UKFCgBNTXPSqaQ8o+f4ten+1f2def5t9lRdl6oECBAgVKohpRPc/yqc9Un/dVzz2o9qIzvH4rytYDBQoUKFASZHyeefQcrnqfqDo3Hl3PaV6HFWXrgQIFChQoiWrI9DyoW/eX3pqPysb9KFsPFChQoARUMeX5qO68Ubf3dM89yP4+n/koWw8UKFCgBNRbPWon//32nFP1eqJ591P8u6woWw8UKFCgQMm0R3XnlNZDj4m+b5edB9+Xrtt8lK0HChQoUAKqmX3rPlL3e3LrUk/K3l/yfT1bDxQoUKAE1KWU70dlzxuP7kNle9tqvk/2+s1H2XqgQIECJaDe6lFR36nOdz/1oupzvO7v9HX7mBUFChQoUKBASbVHVeeTpv0q+znVfjXtU1YUKFCgQIECJdUelT2/cjqPXv1/07ktK8rWAwUKFCgB9XaPmp5r2T1n86kfdc9hmJ67YEWBAgUKFChQUu1R1d6RPdcg+3nV53rV339x7oGtBwoUKFAC6u0etZK9ZtrLTtCXqnNRT33OirL1QIECBUpAfd2jqumeN7War5v+vrEVZeuBAgUKlID6KT2q24+y959uz7dbUaBAgQIFSkC91aOqz8Wq53Z2zzGv/n6x86NsPVCgQIESUF/1qH35g2/NWT2930n2OHPmth4oUKBACahu/TgMrChQoECBAiWgQIECBQoUKAEFChQoUKAEFChQoECBAiWgQIECBer/zD88d7RzFbUbSAAAAABJRU5ErkJggg==';
      }
    }

