// Texto con formato de las publicaciones: solo se permiten etiquetas, estilos y videos seguros
const Rich = {
  tags: 'B STRONG I EM U S SPAN A UL OL LI BR DIV P H3'.split(' '),
  props: ['color', 'background-color', 'font-size', 'text-align', 'font-weight', 'font-style', 'text-decoration', 'text-decoration-line'],
  // Videos: solo YouTube, Vimeo o un enlace https directo a .mp4/.webm/.ogg (no se suben archivos)
  video(u) {
    try {
      const x = new URL(String(u).trim()); if (x.protocol !== 'https:') return null;
      const h = x.hostname.replace(/^www\./, ''); let m = null;
      if (h === 'youtu.be') m = x.pathname.slice(1);
      else if (h === 'youtube.com' || h === 'm.youtube.com') m = x.searchParams.get('v') || (x.pathname.match(/^\/(?:embed|shorts)\/([\w-]{11})/) || [])[1];
      if (m && /^[\w-]{11}$/.test(m)) return { kind: 'embed', src: 'https://www.youtube-nocookie.com/embed/' + m };
      if (h === 'vimeo.com' && /^\/\d+/.test(x.pathname)) return { kind: 'embed', src: 'https://player.vimeo.com/video/' + x.pathname.slice(1).split('/')[0] };
      if (/\.(mp4|webm|ogg)$/i.test(x.pathname)) return { kind: 'file', src: x.href };
    } catch (e) {}
    return null;
  },
  clean(html) {
    const t = document.createElement('template'); t.innerHTML = html;
    const walk = n => {
      for (const c of [...n.childNodes]) {
        if (c.nodeType === 3) continue;
        if (c.nodeType !== 1) { c.remove(); continue; }
        walk(c);
        if (!this.tags.includes(c.tagName)) { /^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|SVG|MATH|NOSCRIPT|TEMPLATE|TEXTAREA|SELECT)$/.test(c.tagName) ? c.remove() : c.replaceWith(...c.childNodes); continue; }
        for (const a of [...c.attributes]) {
          if (a.name === 'style') {
            const ok = a.value.split(';').map(s => s.trim()).filter(s => { const [k, ...v] = s.split(':'), val = v.join(':').trim(); return this.props.includes(k.trim().toLowerCase()) && /^[#\w\s().,%-]+$/.test(val) && !/url|expression/i.test(val); });
            ok.length ? c.setAttribute('style', ok.join(';')) : c.removeAttribute('style');
          } else if (a.name === 'data-video' && c.tagName === 'DIV' && this.video(a.value)) c.textContent = '';
          else if (!(a.name === 'href' && c.tagName === 'A' && /^(https?:|mailto:)/i.test(a.value.trim()))) c.removeAttribute(a.name);
        }
        if (c.tagName === 'A') { c.target = '_blank'; c.rel = 'noopener noreferrer'; }
      }
    };
    walk(t.content); return t.innerHTML;
  },
  // El texto del editor se guarda con esta marca; las publicaciones viejas que empiezan con una etiqueta también cuentan como formato
  RT: '<!--rt-->',
  isHtml: s => s.startsWith('<!--rt-->') || /^\s*</.test(s),
  plain: s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])).replace(/\n/g, '<br>'),
  // Para mostrar: los videos se convierten en reproductor
  render(s) {
    s = String(s ?? ''); if (!Rich.isHtml(s)) return Rich.plain(s);
    const t = document.createElement('template'); t.innerHTML = Rich.clean(s);
    t.content.querySelectorAll('div[data-video]').forEach(d => {
      const v = Rich.video(d.dataset.video), w = document.createElement('div'); w.className = 'vid';
      const f = document.createElement(v.kind === 'embed' ? 'iframe' : 'video'); f.src = v.src;
      if (v.kind === 'embed') { f.loading = 'lazy'; f.allowFullscreen = true; f.title = 'Video'; f.setAttribute('allow', 'encrypted-media; picture-in-picture; fullscreen'); } else { f.controls = true; f.preload = 'metadata'; }
      w.appendChild(f); d.replaceWith(w);
    });
    return t.innerHTML;
  },
  // Para el editor: los videos se ven como una caja que no se puede editar
  forEdit(s) {
    s = String(s ?? ''); const t = document.createElement('template'); t.innerHTML = Rich.isHtml(s) ? Rich.clean(s) : Rich.plain(s);
    t.content.querySelectorAll('div[data-video]').forEach(d => { d.contentEditable = 'false'; d.className = 'vph'; d.textContent = '▶ Video: ' + d.dataset.video; });
    return t.innerHTML;
  }
};
