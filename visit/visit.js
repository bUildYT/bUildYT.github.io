// the same worlds.json the add-on reads: newest first
fetch('worlds.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : { worlds: [] }).then(d => {
  const ws = (d.worlds || []).filter(w => w.name && w.blend).sort((a, b) => (b.added || '').localeCompare(a.added || ''));
  if (!ws.length) return;
  const g = document.getElementById('grid');
  g.innerHTML = '';
  for (const w of ws) {
    const el = document.createElement('div');
    el.className = 'w';
    const img = document.createElement('img');
    img.loading = 'lazy'; img.alt = ''; if (w.thumb) img.src = w.thumb;
    const t = document.createElement('div');
    t.textContent = w.name;
    const s = document.createElement('small');
    s.textContent = 'by ' + (w.author || '?');
    t.appendChild(s);
    el.append(img, t);
    g.appendChild(el);
  }
}).catch(() => {});
