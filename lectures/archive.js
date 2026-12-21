(() => {
  const filters = [...document.querySelectorAll('.filter[data-topic]')];
  const cards = [...document.querySelectorAll('.archive-grid [data-topics]')];
  const desired = new URLSearchParams(location.search).get('topic') || 'all';
  const selected = filters.find(a => a.dataset.topic === desired) || filters[0];
  if (!selected) return;
  const topic = selected.dataset.topic;
  filters.forEach(a => {
    if (a === selected) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
  let count = 0;
  for (const card of cards) {
    const show = topic === 'all' || card.dataset.topics.split(/\s+/).includes(topic);
    card.hidden = !show;
    if (show) count++;
  }
  document.getElementById('result-count').textContent =
    (topic === 'all' ? '전체' : selected.textContent.trim()) + ' · 강연 ' + count + '개';
  document.getElementById('empty').hidden = count !== 0;
})();
