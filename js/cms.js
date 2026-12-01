// CMS de MiBlog: apartado Blog (publicaciones) y apartado Landing, ambos conectados a la API
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = d => { const x = new Date(d); return [x.getDate(), x.getMonth() + 1].map(n => String(n).padStart(2, '0')).join('/') + '/' + String(x.getFullYear()).slice(2); };
const say = t => { $('#status').textContent = t; };
const note = (m, t = 'AVISO') => { $('#dt').textContent = t; $('#dm').textContent = m; $('#dlg').showModal(); };
const resize = (file, max, jpg) => new Promise(ok => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => {
  const k = Math.min(1, max / im.width), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k;
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL(!jpg && file.type === 'image/png' ? 'image/png' : 'image/jpeg', .85)); }; im.src = r.result; }; r.readAsDataURL(file); });

// ---- Navegación: Estadísticas | Contenido | Ajustes (el contenido depende del sitio seleccionado) ----
const SUB = { blog: ['new', 'pub', 'draft', 'look'], landing: ['sections', 'look'], legacy: ['about', 'languages', 'events', 'projects'] };
let view = { g: 'stats', v: 'stats' };
function show(g, v) {
  const t = (cur() || {}).type || 'blog', list = g === 'content' ? SUB[t] : [g === 'stats' ? 'stats' : 'settings'];
  v = list.includes(v) ? v : list[0]; view = { g, v };
  $$('#main button').forEach(b => b.classList.toggle('on', b.dataset.g === g));
  $$('.sub').forEach(s => { s.hidden = !(g === 'content' && s.dataset.sub === t); });
  $$('.sub button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $$('.view').forEach(s => s.classList.toggle('show', s.id === 'v-' + v));
  $('main').classList.toggle('wide', v === 'look');
  history.replaceState(null, '', '#' + g + '/' + v);
  if (g === 'stats') loadStats();
}
$$('#main button').forEach(b => b.onclick = () => show(b.dataset.g));
$$('.sub button').forEach(b => b.onclick = () => show('content', b.dataset.v));
$('#out').onclick = () => { sessionStorage.removeItem('mb-token'); location.reload(); };

// ---- BLOG ----
const ed = $('#text'); let rg;
const getText = () => ed.textContent.trim() ? Rich.RT + Rich.clean(ed.innerHTML).trim() : '';
document.addEventListener('selectionchange', () => { const s = getSelection(); if (s.rangeCount && ed.contains(s.anchorNode)) rg = s.getRangeAt(0); });
function format(c, v) { ed.focus(); if (rg) { const s = getSelection(); s.removeAllRanges(); s.addRange(rg); } document.execCommand('styleWithCSS', false, true); document.execCommand(c, false, v); }
$$('.tb button').forEach(b => { b.onmousedown = e => e.preventDefault(); b.onclick = () => {
  if (b.dataset.c === 'video') {
    const u = (prompt('Pega el enlace del video (YouTube, Vimeo o un archivo .mp4)') || '').trim(); if (!u) return;
    if (!Rich.video(u)) return note('Ese enlace no sirve. Usa YouTube, Vimeo o un enlace https que termine en .mp4, .webm u .ogg.');
    return format('insertHTML', `<div data-video="${esc(u)}" contenteditable="false" class="vph">▶ Video: ${esc(u)}</div><div><br></div>`);
  }
  if (b.dataset.c !== 'link') return format(b.dataset.c);
  const u = prompt('Dirección del enlace (empieza con https://)'); if (u && /^(https?:|mailto:)/i.test(u.trim())) format('createLink', u.trim()); }; });
$('#fcolor').oninput = e => { $('#ca').style.color = e.target.value; format('foreColor', e.target.value); };
$('#fback').oninput = e => { $('#cb').style.color = e.target.value; format('hiliteColor', e.target.value); };
$('#fsize').onchange = e => { if (e.target.value) format('fontSize', e.target.value); e.target.value = ''; };
ed.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });
let img = '', edit = null, posts = [];
const FLD = { Título: 'title', Descripción: 'text', Imagen: 'drop' };
const missing = (p, full) => [!p.title && 'Título', full && !p.text && 'Descripción', full && !p.image && 'Imagen'].filter(Boolean);
const flag = m => { $$('.bad').forEach(e => e.classList.remove('bad')); m.forEach(n => $('#' + FLD[n]).classList.add('bad')); };
function clear() { edit = null; img = ''; $('#title').value = ''; $('#text').innerHTML = ''; $('#prev').hidden = true; $('#fname').textContent = 'Ninguna imagen seleccionada'; $('#ft').textContent = 'Nueva publicación'; $('#cancel').hidden = true; flag([]); }
function load(p) { show('content', 'new'); edit = p.id; img = p.image || ''; $('#title').value = p.title; $('#text').innerHTML = Rich.forEdit(p.text); $('#prev').src = img; $('#prev').hidden = !img; $('#fname').textContent = img ? 'Imagen actual' : 'Ninguna imagen seleccionada'; $('#ft').textContent = 'Editando publicación'; $('#cancel').hidden = false; }
function drawPosts() {
  for (const [st, box] of [['published', '#v-pub'], ['draft', '#v-draft']]) {
    const ps = posts.filter(p => p.status === st).sort((a, b) => b.date.localeCompare(a.date));
    $(box).innerHTML = ps.length ? ps.map(p => `<article class="item">${p.image ? `<img class="thumb" src="${esc(p.image)}" alt="">` : ''}<div class="info"><h3>${esc(p.title)}</h3><small>${fmt(p.date)} · ${st === 'published' ? '♥ ' + (p.hearts || 0) : 'borrador'}</small></div><div class="row"><button data-edit="${p.id}">Editar</button>${st === 'draft' ? `<button class="primary" data-pub="${p.id}">Publicar</button>` : ''}<button data-del="${p.id}">Borrar</button></div></article>`).join('') : '<p class="empty">No hay nada aquí todavía.</p>';
  }
  $('#cp').textContent = posts.filter(p => p.status === 'published').length; $('#cd').textContent = posts.filter(p => p.status === 'draft').length;
}
const refresh = async () => { if (cur().type !== 'blog') return; posts = await API.req('/posts' + bq(), {}, true); drawPosts(); };
async function submit(status) {
  const p = { title: $('#title').value.trim(), text: getText(), image: img }, m = missing(p, status === 'published');
  flag(m); if (m.length) return note('Falta completar: ' + m.join(', ') + '.');
  try {
    if (p.image.startsWith('data:')) p.image = await API.upload(p.image);
    await API.req((edit ? '/posts/' + edit : '/posts') + bq(), { method: edit ? 'PUT' : 'POST', body: { ...p, status } }, true);
    clear(); await refresh(); show('content', status === 'published' ? 'pub' : 'draft'); note(status === 'published' ? 'Tu publicación ya está en el blog.' : 'Borrador guardado.', 'LISTO');
  } catch (e) { note(e.message); }
}
document.addEventListener('click', async e => {
  const a = e.target.closest('[data-edit],[data-pub],[data-del]'); if (!a) return;
  const id = a.dataset.edit || a.dataset.pub || a.dataset.del, p = posts.find(x => x.id === id); if (!p) return;
  if (a.dataset.edit) return load(p);
  try {
    if (a.dataset.del) { if (!confirm('¿Borrar esta publicación?')) return; await API.req('/posts/' + id + bq(), { method: 'DELETE' }, true); return refresh(); }
    const m = missing(p, true); if (m.length) { load(p); flag(m); return note('Para publicar falta: ' + m.join(', ') + '.'); }
    await API.req('/posts/' + id + bq(), { method: 'PUT', body: { ...p, status: 'published' } }, true); await refresh(); show('content', 'pub'); note('Tu publicación ya está en el blog.', 'LISTO');
  } catch (err) { note(err.message); }
});
$('#file').onchange = async e => { const f = e.target.files[0]; if (!f) return; img = await resize(f, 900, true); $('#prev').src = img; $('#prev').hidden = false; $('#fname').textContent = f.name; $('#drop').classList.remove('bad'); };
['title', 'text'].forEach(i => $('#' + i).oninput = e => e.target.classList.remove('bad'));
$('#draft').onclick = () => submit('draft'); $('#pub').onclick = () => submit('published'); $('#cancel').onclick = clear;

// ---- LANDING (se guarda sola en la API) ----
const SCHEMA = {
  languages: { one: 'lenguaje', f: [['name', 'Nombre'], ['icon', 'Icono (opcional, PNG)', 'img', 320]], blank: { name: '', icon: '' } },
  events: { one: 'evento', f: [['title', 'Título'], ['text', 'Descripción', 'area'], ['image', 'Imagen', 'img', 900]], blank: { title: '', text: '', image: '' } },
  projects: { one: 'proyecto', f: [['title', 'Título'], ['text', 'Descripción', 'area'], ['image', 'Captura del proyecto', 'img', 1000], ['palette', 'Paleta de colores (opcional)', 'img', 700], ['card', 'Tarjeta del carrusel (opcional, si no, se arma sola)', 'img', 900]], blank: { title: '', text: '', image: '', palette: '', card: '' } }
};
let data, timer;
function save() { say('Guardando…'); clearTimeout(timer); timer = setTimeout(async () => { try { await MiBlogStore.save(data); say('Guardado ✔'); } catch (e) { say('No se pudo guardar: ' + e.message); } }, 700); }
function drawLanding() {
  $('#aboutText').value = data.about.text; $('#aboutPhoto').src = data.about.photo;
  for (const [key, sc] of Object.entries(SCHEMA)) {
    const box = $('#' + key); box.innerHTML = '';
    data[key].forEach((item, i) => {
      const card = document.createElement('div'); card.className = 'card';
      card.innerHTML = '<div class="bar"><button data-a="up">↑</button><button data-a="down">↓</button><button data-a="del">Eliminar</button></div>';
      sc.f.forEach(([k, label, type, max]) => {
        const l = document.createElement('label'); l.textContent = label;
        if (type === 'img') {
          const row = document.createElement('div'); row.className = 'row';
          const im = document.createElement('img'); im.className = 'thumb'; im.alt = ''; if (item[k]) im.src = item[k]; else im.hidden = true;
          const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
          inp.onchange = async () => { if (!inp.files[0]) return; const u = await resize(inp.files[0], max); item[k] = u; im.src = u; im.hidden = false; save(); };
          row.append(im, inp); l.append(row);
        } else {
          const inp = document.createElement(type === 'area' ? 'textarea' : 'input'); if (type === 'area') inp.rows = 3; else inp.type = 'text';
          inp.value = item[k]; inp.oninput = () => { item[k] = inp.value; save(); }; l.append(inp);
        }
        card.append(l);
      });
      card.querySelector('.bar').onclick = e => { const a = e.target.dataset.a; if (!a) return; const arr = data[key];
        if (a === 'del' && confirm('¿Eliminar este ' + sc.one + '?')) arr.splice(i, 1);
        else if (a === 'up' && i > 0) [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
        else if (a === 'down' && i < arr.length - 1) [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
        else return; save(); drawLanding(); };
      box.append(card);
    });
  }
}
$$('[data-add]').forEach(b => b.onclick = () => { const k = b.dataset.add; data[k].push({ ...SCHEMA[k].blank }); save(); drawLanding(); });
$('#aboutText').oninput = e => { data.about.text = e.target.value; save(); };
$('#aboutFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; const u = await resize(f, 700); data.about.photo = u; $('#aboutPhoto').src = u; save(); };

// ---- VARIOS BLOGS Y APARIENCIA ----
let blogs = [], blog = 'valeria', nbTpl = 'y2k', settings = { name: 'Valeria', panelPalette: '', followSite: true };
// Selector de plantillas y paletas con muestras de color
const sw = t => ['accent', 'bg', 'card', 'text', 'border'].map(k => `<i style="background:${t[k]}"></i>`).join('');
function chips(box, value, pick, none) {
  const one = (k, n, t) => `<button type="button" class="chip${k === value ? ' sel' : ''}" data-t="${k}" aria-pressed="${k === value}"><span class="swc">${sw(t)}</span><b>${esc(n)}</b></button>`;
  box.innerHTML = (none ? one('', 'Original (blanco, rosa y café)', { accent: '#d1538f', bg: '#ffffff', card: '#ffffff', text: '#6b4226', border: '#f6c3d9' }) : '') + Object.entries(Themes.templates).map(([k, t]) => one(k, t.name, t)).join('');
  box.onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; chips(box, b.dataset.t, pick, none); pick(b.dataset.t); };
}
// El panel toma los colores del blog seleccionado (o la paleta elegida en Ajustes)
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
function applyPanel() {
  const c = cur(), root = document.documentElement.style;
  const theme = settings.followSite !== false && c && c.type !== 'legacy' ? c.theme : settings.panelPalette ? { template: settings.panelPalette } : null;
  ['--rosa', '--suave', '--cafe', '--cafe2', '--pbg', '--pcard', '--onacc'].forEach(k => root.removeProperty(k));
  if (!theme || (theme.template === 'y2k' && !Object.keys(theme.tokens || {}).length)) return;
  const t = Themes.resolve(theme);
  [['--rosa', t.accent], ['--suave', t.border], ['--cafe', t.text], ['--cafe2', t.text], ['--pbg', t.bg], ['--pcard', t.card], ['--onacc', lum(t.accent) > .45 ? '#222' : '#fff']].forEach(([k, v]) => root.setProperty(k, v));
}
// Ajustes: nombre, paleta del panel y contraseña
function drawSettings() { $('#pname').textContent = settings.name; $('#stName').value = settings.name; $('#stFollow').checked = settings.followSite !== false; chips($('#stPal'), settings.panelPalette || '', t => { settings.panelPalette = t; applyPanel(); }, true); }
$('#stFollow').onchange = e => { settings.followSite = e.target.checked; applyPanel(); };
$('#stSave').onclick = async () => { try { settings = await API.req('/settings', { method: 'PUT', body: { name: $('#stName').value, panelPalette: settings.panelPalette, followSite: $('#stFollow').checked } }, true); drawSettings(); applyPanel(); note('Ajustes guardados.', 'LISTO'); } catch (e) { note(e.message); } };
$('#pwShow').onchange = e => { $('#pwCur').type = $('#pwNew').type = e.target.checked ? 'text' : 'password'; };
$('#pwSave').onclick = async () => { try { await API.req('/password', { method: 'PUT', body: { current: $('#pwCur').value, next: $('#pwNew').value } }, true); $('#pwCur').value = $('#pwNew').value = ''; note('Contraseña cambiada. Úsala la próxima vez que entres.', 'LISTO'); } catch (e) { note(e.message); } };
const cur = () => blogs.find(b => b.slug === blog) || blogs[0], bq = () => '?blog=' + encodeURIComponent(cur().type === 'blog' ? blog : 'valeria');
const fill = (sel, items) => { sel.innerHTML = items.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join(''); };
const TK = ['accent', 'bg', 'card', 'text', 'border'];
fill($('#lkTpl'), Object.entries(Themes.templates).map(([k, t]) => [k, t.name]));
fill($('#lkhf'), Themes.fonts.map(f => [f, f])); fill($('#lkbf'), Themes.fonts.map(f => [f, f]));
function setLook(t) { TK.forEach(k => { $('#lk' + k).value = t[k]; }); $('#lkhf').value = t.headingFont; $('#lkbf').value = t.bodyFont; $('#lkr').value = t.radius; }
const lookTheme = () => ({ template: $('#lkTpl').value, tokens: { ...Object.fromEntries(TK.map(k => [k, $('#lk' + k).value])), headingFont: $('#lkhf').value, bodyFont: $('#lkbf').value, radius: +$('#lkr').value }, decor });
const preview = () => { const w = $('#lkPrev').contentWindow; if (w) w.postMessage({ type: 'theme', theme: lookTheme() }, location.origin); };
function drawBlogs() { fill($('#blogSel'), blogs.map(b => [b.slug, b.title])); $('#blogSel').value = blog; const t = cur().type; $('#seeBlog').textContent = t === 'landing' ? 'Ver esta landing' : 'Ver blog'; $('#seeBlog').href = t === 'landing' ? '/l/' + blog : t === 'blog' && blog !== 'valeria' ? '/b/' + blog : '/blog.html'; }
function drawLook() {
  const b = cur(); if (!b) return;
  const t = Themes.resolve(b.theme); $('#lkTitle').value = b.title; $('#lkTpl').value = t.template; setLook(t); decor = { bg: '', bgMode: 'cover', stickers: [], ...((b.theme && b.theme.decor) || {}) }; drawDecor();
  const P = b.type === 'landing' ? '/l/' : '/b/'; $('#lkOpen').href = P + b.slug; $('#lkDel').hidden = b.slug === 'valeria'; $('#lkPrev').src = P + b.slug + '?preview=1';
}
async function saveBlog(theme) {
  try { const r = await API.req('/blogs/' + blog, { method: 'PUT', body: { title: $('#lkTitle').value, theme } }, true); Object.assign(cur(), r); drawBlogs(); drawLook(); note('Apariencia guardada.', 'LISTO'); }
  catch (e) { note(e.message); }
}
$('#lkTpl').onchange = () => { setLook(Themes.templates[$('#lkTpl').value]); preview(); };
$$('#v-look input[type=color], #v-look select:not(#lkTpl), #lkr').forEach(el => el.addEventListener('input', preview));
$('#lkSave').onclick = () => saveBlog(lookTheme());
$('#lkReset').onclick = () => saveBlog({ template: $('#lkTpl').value, tokens: {}, decor });
$('#lkDel').onclick = async () => { if (!confirm('¿Eliminar este blog y todas sus publicaciones?')) return; try { await API.req('/blogs/' + blog, { method: 'DELETE' }, true); blogs = blogs.filter(b => b.slug !== blog); blog = 'valeria'; drawBlogs(); clear(); await refresh(); drawLook(); } catch (e) { note(e.message); } };
$('#blogSel').onchange = async e => { blog = e.target.value; clear(); drawBlogs(); if (cur().type !== 'legacy') drawLook(); applyPanel(); show(view.g, view.v); try { await onSite(); } catch (err) { note(err.message); } };
$('#newBlog').onclick = () => { $('#nbTitle').value = $('#nbSlug').value = ''; $('#nbErr').textContent = ''; nbTpl = 'y2k'; chips($('#nbPal'), nbTpl, t => { nbTpl = t; }); $('#nbd').showModal(); };
$('#nbTitle').oninput = e => { $('#nbSlug').value = e.target.value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30); };
$('#nbOk').onclick = async e => {
  e.preventDefault();
  try {
    const nb = await API.req('/blogs', { method: 'POST', body: { title: $('#nbTitle').value, slug: $('#nbSlug').value, template: nbTpl, type: $('#nbType').value } }, true);
    blogs.splice(blogs.length - 1, 0, { type: 'blog', ...nb }); blog = nb.slug; $('#nbd').close(); drawBlogs(); clear(); ld = { sections: [] }; await onSite(); drawLook(); applyPanel(); show('content', nb.type === 'landing' ? 'sections' : 'look');
  } catch (err) { $('#nbErr').textContent = err.message; }
};

// Decoración de la plantilla: imagen de fondo y stickers
let decor = { bg: '', bgMode: 'cover', stickers: [] };
const POS = [['tl', 'Arriba izquierda'], ['tr', 'Arriba derecha'], ['ml', 'Centro izquierda'], ['mr', 'Centro derecha'], ['bl', 'Abajo izquierda'], ['br', 'Abajo derecha']];
function drawDecor() {
  $('#lkBgPrev').src = decor.bg || ''; $('#lkBgPrev').hidden = !decor.bg; $('#lkBgMode').value = decor.bgMode || 'cover';
  $('#lkSk').innerHTML = decor.stickers.map((s, i) => `<div class="row sk"><img class="thumb" src="${esc(s.src)}" alt=""><select data-sk="${i}" data-f="pos" aria-label="Posición">${POS.map(([v, l]) => `<option value="${v}"${s.pos === v ? ' selected' : ''}>${l}</option>`).join('')}</select><input type="range" min="30" max="300" value="${s.size}" data-sk="${i}" data-f="size" aria-label="Tamaño"><button type="button" data-skdel="${i}">Quitar</button></div>`).join('');
}
$('#lkSk').addEventListener('input', e => { const t = e.target, s = decor.stickers[t.dataset.sk]; if (s) { s[t.dataset.f] = t.dataset.f === 'size' ? +t.value : t.value; preview(); } });
$('#lkSk').addEventListener('click', e => { const i = e.target.dataset.skdel; if (i == null) return; decor.stickers.splice(i, 1); drawDecor(); preview(); });
const pickImg = async (file, max, jpg) => { try { return await API.upload(await resize(file, max, jpg)); } catch (e) { note(e.message); return null; } };
$('#lkBg').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const u = await pickImg(f, 1400, true); if (u) { decor.bg = u; drawDecor(); preview(); } };
$('#lkBgDel').onclick = () => { decor.bg = ''; drawDecor(); preview(); };
$('#lkBgMode').addEventListener('change', e => { decor.bgMode = e.target.value; preview(); });
$('#lkSkAdd').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (decor.stickers.length >= 6) return note('Máximo 6 stickers.'); const u = await pickImg(f, 240); if (u) { decor.stickers.push({ src: u, pos: 'tr', size: 100 }); drawDecor(); preview(); } };

// ---- LANDINGS NUEVAS: secciones con texto y video, y tarjetas ----
let ld = { sections: [] };
const onSite = () => (cur().type === 'landing' ? loadLanding() : refresh());
async function loadLanding() { try { ld = await API.req('/landings/' + blog, {}, true); } catch (e) { note(e.message); ld = { sections: [] }; } drawSecs(); }
function drawSecs() {
  $('#secOpen').href = '/l/' + blog;
  $('#secs').innerHTML = ld.sections.map((s, i) => `<div class="card"><div class="bar"><button data-a="up" data-s="${i}">↑</button><button data-a="down" data-s="${i}">↓</button><button data-a="del" data-s="${i}">Eliminar sección</button></div>
    <label>Nombre de la sección <input type="text" data-s="${i}" data-f="title" value="${esc(s.title)}" maxlength="80"></label>
    <label>Contenido <textarea rows="4" data-s="${i}" data-f="text" maxlength="3000">${esc(s.text)}</textarea></label>
    <label>Video (enlace de YouTube, Vimeo o .mp4) <input type="text" data-s="${i}" data-f="video" value="${esc(s.video)}"></label>
    ${s.cards.map((c, j) => `<div class="card"><div class="bar"><button data-a="cdel" data-s="${i}" data-c="${j}">Quitar tarjeta</button></div>
      <label>Título de la tarjeta <input type="text" data-s="${i}" data-c="${j}" data-f="title" value="${esc(c.title)}" maxlength="80"></label>
      <label>Texto <textarea rows="3" data-s="${i}" data-c="${j}" data-f="text" maxlength="1500">${esc(c.text)}</textarea></label>
      <label>Video (opcional) <input type="text" data-s="${i}" data-c="${j}" data-f="video" value="${esc(c.video)}"></label>
      <div class="row">${c.image ? `<img class="thumb" src="${esc(c.image)}" alt="">` : ''}<label class="btn" style="margin:0">Imagen<input type="file" accept="image/*" hidden data-s="${i}" data-c="${j}" data-f="image"></label></div></div>`).join('')}
    <button type="button" data-a="cadd" data-s="${i}">+ Agregar tarjeta</button></div>`).join('') || '<p class="empty">Todavía no hay secciones.</p>';
}
$('#secs').addEventListener('input', e => { const t = e.target, f = t.dataset.f; if (!f || t.type === 'file') return; const s = ld.sections[t.dataset.s]; (t.dataset.c != null ? s.cards[t.dataset.c] : s)[f] = t.value; });
$('#secs').addEventListener('change', async e => { const t = e.target; if (t.type !== 'file' || !t.files[0]) return; const u = await pickImg(t.files[0], 900, true); if (u) { ld.sections[t.dataset.s].cards[t.dataset.c].image = u; drawSecs(); } });
$('#secs').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, i = +b.dataset.s, arr = ld.sections;
  if (a === 'cadd') { if (arr[i].cards.length >= 12) return note('Máximo 12 tarjetas por sección.'); arr[i].cards.push({ title: '', text: '', image: '', video: '' }); }
  else if (a === 'cdel') arr[i].cards.splice(+b.dataset.c, 1);
  else if (a === 'del') { if (!confirm('¿Eliminar esta sección?')) return; arr.splice(i, 1); }
  else if (a === 'up' && i > 0) [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
  else if (a === 'down' && i < arr.length - 1) [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
  drawSecs();
});
$('#secAdd').onclick = () => { if (ld.sections.length >= 12) return note('Máximo 12 secciones.'); ld.sections.push({ title: 'Nueva sección', text: '', video: '', cards: [] }); drawSecs(); };
$('#secSave').onclick = async () => { try { ld = await API.req('/landings/' + blog, { method: 'PUT', body: ld }, true); drawSecs(); note('Landing guardada.', 'LISTO'); } catch (e) { note(e.message); } };

// ---- ESTADÍSTICAS ----
async function loadStats() {
  try {
    const c = cur(), isBlog = c.type === 'blog', s = await API.req('/stats?site=' + encodeURIComponent(isBlog ? 'b:' + blog : c.type === 'landing' ? 'l:' + blog : 'l:valeria'), {}, true);
    const last = s.days[s.days.length - 1], max = Math.max(1, ...s.days.map(d => d.views));
    const kpi = [['Vistas totales', s.total.views], ['Visitantes hoy', last.visitors], ['Vistas (14 días)', s.days.reduce((a, d) => a + d.views, 0)]];
    if (isBlog) kpi.push(['Corazones', s.posts.reduce((a, p) => a + p.hearts, 0)]);
    $('#stTitle').textContent = 'Estadísticas de ' + c.title;
    $('#kpis').innerHTML = kpi.map(([l, v]) => `<div class="kpi"><b>${v}</b><span>${l}</span></div>`).join('');
    $('#chart').innerHTML = s.days.map(d => `<div class="col" title="${d.date}: ${d.views} vistas"><div class="pair"><i class="b1" style="height:${d.views / max * 100}%"></i></div><small>${d.date.slice(8)}/${d.date.slice(5, 7)}</small></div>`).join('');
    $('#topPanel').hidden = !isBlog;
    $('#topposts').innerHTML = s.posts.length ? '<table><tr><th>Publicación</th><th>Vistas</th><th>♥</th></tr>' + s.posts.map(p => `<tr><td>${esc(p.title)}</td><td>${p.views}</td><td>${p.hearts}</td></tr>`).join('') + '</table>' : '<p class="empty">Aún no hay publicaciones.</p>';
  } catch (e) { say('No se pudieron cargar las estadísticas: ' + e.message); }
}
try { $('#skip').checked = !!localStorage.getItem('mb-skip'); } catch (e) {}
$('#skip').onchange = e => { try { e.target.checked ? localStorage.setItem('mb-skip', '1') : localStorage.removeItem('mb-skip'); } catch (err) {} };

// ---- Arranque: lo primero que se ve son las estadísticas del sitio seleccionado ----
(async () => {
  try {
    const [l, st] = await Promise.all([API.req('/blogs', {}, true), API.req('/settings', {}, true)]);
    blogs = [...l.map(b => ({ type: 'blog', ...b })), { slug: '@landing', title: 'Mi landing', type: 'legacy' }]; settings = st; blog = 'valeria';
    drawBlogs(); drawLook(); drawSettings(); applyPanel();
    const [g0, v0] = location.hash.slice(1).split('/'); show(['stats', 'content', 'settings'].includes(g0) ? g0 : 'stats', v0);
    await Promise.all([onSite(), MiBlogStore.load(true).then(d => { data = d; drawLanding(); })]);
    say('Conectado ✔ Los cambios se guardan en el servidor.');
  } catch (e) { say('No se pudo cargar: ' + e.message); }
})();
