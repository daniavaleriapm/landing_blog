// Página pública de una landing creada en el CMS: secciones y tarjetas con el tema elegido
(() => {
  const slug = (location.pathname.match(/^\/l\/([^/]+)/) || [])[1], root = document.getElementById('secs'), title = document.getElementById('blogTitle');
  const t = s => Rich.plain(s);
  const vid = u => { const v = u && Rich.video(u); if (!v) return ''; return `<div class="vid">${v.kind === 'embed' ? `<iframe src="${v.src}" loading="lazy" allowfullscreen title="Video" allow="encrypted-media; picture-in-picture; fullscreen"></iframe>` : `<video src="${v.src}" controls preload="metadata"></video>`}</div>`; };
  const card = c => `<article class="post">${c.image ? `<div class="shot"><img src="${t(c.image)}" alt=""></div>` : ''}<h3>${t(c.title)}</h3><div class="txt">${t(c.text)}</div>${vid(c.video)}</article>`;
  addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.type === 'theme') Themes.apply(e.data.theme); });
  API.req('/public/landings/' + slug).then(r => {
    title.textContent = r.title; document.title = r.title; Themes.apply(r.theme);
    document.getElementById('secNav').innerHTML = r.sections.length > 1 ? r.sections.map((s, i) => `<a class="chip" href="#sec-${i}">${t(s.title)}</a>`).join('') : '';
    root.innerHTML = r.sections.length ? r.sections.map((s, i) => `<section class="sec" id="sec-${i}"><h2>${t(s.title)}</h2><div class="txt">${t(s.text)}</div>${vid(s.video)}${s.cards.length ? `<div class="feed">${s.cards.map(card).join('')}</div>` : ''}</section>`).join('') : '<p class="empty">Esta landing todavía no tiene secciones.</p>';
  }).catch(e => { title.textContent = e.status === 404 ? 'Esta página no existe' : 'No se pudo cargar la página'; })
    .then(() => document.documentElement.classList.add('ready'));
})();
