/* In Tune 1. File order is the stable page ID, including a blank and a repeated scan. */
const InTune = (() => {
  const route = '#reading/in-tune-1';
  const key = 'wordflow.in-tune-1.';
  const label = (tr, en) => lang === 'tr' ? tr : en;
  const active = () => location.hash.split('/')[1] === 'in-tune-1';
  const compact = window.matchMedia('(max-width: 1140px)');
  let book, page, mode, preferred, query, panel, results, search, controls, stage, field;
  const zoom = { scan: 100, text: 100 };
  const read = () => book || (book = readJsonScript('in-tune-data'));
  const valid = n => Number.isInteger(n) && n >= 1 && n <= read().pages.length;
  function saved() {
    const n = Number(Store.read(key + 'page'));
    return valid(n) ? n : 1;
  }
  const pageName = n => label('Sayfa ', 'Page ') + n;
  const section = n => book.contents.filter(item => item.page <= n).pop();
  const title = item => item[lang] || item.en;
  const fullTitle = item => (item.lesson ? label(item.lesson + '. ders', 'Lesson ' + item.lesson) + ' · ' : '') + title(item);
  const printed = n => n <= 11 || n === 81 ? null : n - (n < 81 ? 11 : 13);
  const clean = value => normalize(value).trim().replace(/\s+/g, ' ');

  function scan(n, alt) {
    const image = h('img', { alt, width: 697, height: 902, decoding: 'async' });
    const frame = h('div', { class: 'tune-scan' }, image);
    image.addEventListener('error', () => {
      if (!alt) { frame.hidden = true; return; }
      const retry = button(label('Tekrar dene', 'Try again'), null, paint);
      frame.replaceWith(h('div', { class: 'tune-note', role: 'alert' },
        h('p', { text: label('Görsel yüklenemedi. Metin görünümünü kullanabilirsin.', 'Image unavailable. You can switch to text view.') }), retry));
    });
    image.src = 'books/in-tune-1/' + String(n).padStart(3, '0') + '.jpg';
    return frame;
  }
  function renderLink() {
    const n = saved();
    const resume = n > 1;
    const first = read().contents.find(item => item.lesson === 1).page;
    $('#in-tune-link').replaceChildren(
      scan(1, ''),
      h('div', { class: 'tune-details' },
        h('span', { class: 'tune-kicker', text: label('İngilizce ders kitabı', 'English textbook') }),
        h('h2', { lang: 'en', text: 'In Tune 1' }),
        h('p', { text: 'Manuel C. R. dos Santos' }),
        h('strong', { text: label('20 ders · 6 şarkı · 158 sayfa', '20 lessons · 6 songs · 158 pages') })),
      h('div', { class: 'tune-start row' },
        h('a', { class: 'button primary', href: route }, icon('book'),
          resume ? label('Devam et', 'Continue') + ' · ' + n : label('Kitabı aç', 'Open book')),
        h('a', { class: 'button', href: route + '/' + (resume ? 1 : first) },
          resume ? label('Kapağa git', 'Go to cover') : label('İlk derse geç', 'Go to lesson 1'), icon('arrow'))));
  }
  function button(name, symbol, action) {
    const btn = h('button', { type: 'button', class: 'tune-btn', 'aria-label': name, title: name }, symbol ? icon(symbol) : name);
    btn.addEventListener('click', action);
    return btn;
  }
  function highlight(value) {
    if (!query) return [value];
    const parts = [];
    const base = clean(value);
    let pos = 0, at;
    while ((at = base.indexOf(query, pos)) !== -1) {
      parts.push(value.slice(pos, at), h('mark', { text: value.slice(at, at + query.length) }));
      pos = at + query.length;
    }
    parts.push(value.slice(pos));
    return parts;
  }
  function currentLink() {
    const target = query ? page : section(page).page;
    const current = $('[aria-current]', results);
    const next = $('[data-page="' + target + '"]', results);
    if (current === next) return;
    if (current) current.removeAttribute('aria-current');
    if (!next) return;
    next.setAttribute('aria-current', 'page');
    const top = next.offsetTop, bottom = top + next.offsetHeight;
    if (top < results.scrollTop || bottom > results.scrollTop + results.clientHeight) {
      results.scrollTop = Math.max(0, top - results.clientHeight / 3);
    }
  }
  function list() {
    query = clean(search.value);
    const links = [];
    function link(n, name, detail) {
      const btn = h('button', { type: 'button', class: 'tune-entry', 'data-page': n },
        h('span', {}, name), h('small', { text: n, 'aria-label': pageName(n) }), detail);
      btn.addEventListener('click', () => {
        if (query && book.pages[n - 1].length) preferred = 'text';
        go(n);
        if (compact.matches) $('#in-tune-title').focus({ preventScroll: true });
        if (query) $('mark', stage)?.scrollIntoView({ block: 'center' });
      });
      links.push(btn);
    }
    if (query) {
      book.pages.forEach((lines, i) => {
        const item = section(i + 1);
        const hit = lines.find(line => clean(line).includes(query));
        if (!hit && !(item.page === i + 1 && clean(fullTitle(item)).includes(query))) return;
        let snippet;
        if (hit) {
          const at = clean(hit).indexOf(query), from = Math.max(0, at - 32), to = at + query.length + 60;
          snippet = h('span', { class: 'tune-snippet', lang: 'en' }, highlight((from ? '…' : '') + hit.slice(from, to) + (to < hit.length ? '…' : '')));
        }
        link(i + 1, fullTitle(item), snippet);
      });
    } else {
      for (const item of book.contents) {
        const badge = item.lesson ? String(item.lesson).padStart(2, '0') : item.song ? '♫' : null;
        link(item.page, [badge && h('b', { text: badge }), title(item)]);
      }
    }
    $('#tune-count').textContent = query
      ? (links.length ? links.length + label(' sayfada bulundu', ' matching pages') : label('Sonuç bulunamadı', 'No results'))
      : label('İçindekiler', 'Contents');
    results.replaceChildren(...links);
    results.scrollTop = 0;
    currentLink();
  }
  function togglePanel(visible) {
    panel.hidden = !visible;
    controls.menu.setAttribute('aria-expanded', String(visible));
    if (visible) {
      list();
      if (compact.matches) window.scrollTo(0, 0);
    }
  }
  function resize() {
    const size = zoom[mode];
    controls.smaller.disabled = size <= (mode === 'scan' ? 100 : 75);
    controls.larger.disabled = size >= (mode === 'scan' ? 300 : 200);
    controls.reset.textContent = size + '%';
    stage.style.setProperty('--scan-width', zoom.scan + '%');
    stage.style.setProperty('--type-size', (zoom.text * .0125) + 'rem');
  }
  function transcript(lines) {
    const article = h('article', { class: 'tune-text', lang: 'en' });
    const note = h('p', { class: 'tune-note', text: label(
      'Metinde aktarım hataları olabilir. Çizimler, tablolar ve özgün baskı için Sayfa’yı aç.',
      'Transcription may contain errors. Open Page for the original print, illustrations and tables.') });
    for (const line of lines) {
      const heading = /^[A-Z][A-Z0-9 '’(),?+−-]{2,54}$/.test(line) ||
        /^(?:(?:About )?(?:Mini-)?(?:Conversation|Prologue)(?: \d+)?|New Words|Test Yourself(?:: Answers)?|Grammar Summary|Reading|About the Reading|Talk About Yourself|Your Turn|Writing|Song|Vocabulary|Index|Contents)$/i.test(line);
      const speaker = line.match(/^(?:\d+\. )?[A-Z][A-Z.'’ &-]{0,32}:\s+/);
      const row = h(heading ? 'h3' : 'p', {});
      const match = query ? clean(line).indexOf(query) : -1;
      if (speaker && (match < 0 || match >= speaker[0].length)) {
        row.append(h('strong', { text: speaker[0] }), ...highlight(line.slice(speaker[0].length)));
      } else row.append(...highlight(line));
      article.append(row);
    }
    const tools = h('div', { class: 'tune-player row' });
    if (Speech.supported) tools.append(...Reading.createPlayer({ paragraphs: lines.map(line => [line]) }));
    return h('div', { class: 'tune-paper' }, note, tools, article);
  }
  function paint() {
    Speech.stop();
    const lines = book.pages[page - 1];
    const name = fullTitle(section(page)), number = printed(page);
    document.title = 'In Tune 1 · ' + pageName(page) + ' · WordFlow';
    $('#tune-location').textContent = name + (number ? label(' · Kitap s. ', ' · Book p. ') + number : '');
    field.value = page;
    controls.prev.disabled = page === 1;
    controls.next.disabled = page === book.pages.length;
    const mobileLesson = window.matchMedia('(max-width: 540px)').matches &&
      book.contents.some(item => item.lesson && item.page === page);
    mode = lines.length ? preferred || (mobileLesson ? 'text' : 'scan') : 'scan';
    controls.text.disabled = !lines.length;
    for (const id of ['text', 'scan']) controls[id].setAttribute('aria-pressed', String(id === mode));
    stage.replaceChildren();
    if (page === 24) {
      stage.append(h('div', { class: 'tune-note', text: label(
        'Baskıda 2. konuşma iki kez yer alıyor. 3. konuşmanın alıştırması PDF’nin 26. sayfasında.',
        'The printed book repeats conversation 2. The exercise for conversation 3 is on PDF page 26.') }));
    }
    if (page === 81 || page === 82) {
      const message = page === 81
        ? label('PDF’de bu sayfa boş. Kitabın 70. sayfası PDF’de 83. sayfada.', 'Blank scan. Book page 70 starts on PDF page 83.')
        : label('Kitabın 69. sayfası PDF’de ikinci kez taranmış.', 'Book page 69 appears twice in the PDF.');
      stage.append(h('div', { class: 'tune-note' }, message, ' ', button(label('Kitap s. 70’e geç', 'Go to book page 70'), null, () => go(83))));
    }
    if (mode === 'text') stage.append(transcript(lines));
    else stage.append(h('div', { class: 'tune-pan', tabindex: '0', role: 'region', 'aria-label': pageName(page) },
      scan(page, 'In Tune 1 · ' + name + ' · ' + pageName(page))));
    resize();
    currentLink();
  }
  function go(n) {
    if (!valid(n)) { field.value = page; return; }
    if (compact.matches) togglePanel(false);
    page = n;
    Store.write(key + 'page', String(page));
    history.replaceState(history.state, '', route + '/' + page);
    paint();
    window.scrollTo(0, 0);
  }
  function open() {
    const total = read().pages.length;
    const requested = Number(location.hash.split('/')[2]);
    page = valid(requested) ? requested : saved();
    preferred = null;
    query = '';
    const menuTitle = label('İçindekiler ve arama', 'Contents and search');
    const find = label('Kitapta ara', 'Search book');
    search = h('input', { type: 'search', placeholder: find, 'aria-label': find, maxlength: 100 });
    search.addEventListener('input', () => {
      list();
      if (mode === 'text') paint();
    });
    results = h('div', { class: 'tune-results' });
    panel = h('nav', { id: 'tune-panel', 'aria-label': menuTitle },
      h('label', { class: 'tune-search' }, icon('search'), search),
      h('div', { class: 'tune-caption' }, h('span', { id: 'tune-count', role: 'status' }), 'PDF'), results);
    field = h('input', { type: 'number', 'aria-label': label('PDF sayfası', 'PDF page'), min: 1, max: total, required: true, inputmode: 'numeric', enterkeyhint: 'go' });
    field.addEventListener('focus', () => field.select());
    const jump = h('form', { class: 'tune-jump' }, field, ' / ' + total);
    jump.addEventListener('submit', event => {
      event.preventDefault();
      go(field.valueAsNumber);
      field.blur();
    });
    function change(view) {
      preferred = view;
      if (compact.matches) togglePanel(false);
      if (mode === view) return;
      paint();
      window.scrollTo(0, 0);
    }
    controls = {
      menu: button(menuTitle, 'search', () => togglePanel(panel.hidden)),
      scan: button(label('Sayfa', 'Page'), null, () => change('scan')),
      text: button(label('Metin', 'Text'), null, () => change('text')),
      prev: button(label('Önceki sayfa', 'Previous page'), 'prev', () => go(page - 1)),
      next: button(label('Sonraki sayfa', 'Next page'), 'next', () => go(page + 1)),
      smaller: button(label('Küçült', 'Zoom out'), null, () => { zoom[mode] -= 25; resize(); }),
      reset: button(label('Boyutu sıfırla', 'Reset size'), null, () => { zoom[mode] = 100; resize(); }),
      larger: button(label('Büyüt', 'Zoom in'), 'plus', () => { zoom[mode] += 25; resize(); })
    };
    controls.smaller.textContent = '−';
    controls.menu.setAttribute('aria-controls', 'tune-panel');
    controls.menu.append(h('span', { text: label('İçindekiler', 'Contents') }),
      h('span', { class: 'tune-compact-label', text: label('Dersler', 'Lessons') }));
    const bar = h('div', { class: 'tune-bar' },
      h('div', { class: 'tune-group tune-back' },
        h('a', { class: 'tune-btn', href: '#reading', 'aria-label': t('nav.reading'), title: t('nav.reading') }, icon('arrow-left')),
        h('h1', { id: 'in-tune-title', tabindex: '-1', lang: 'en', text: 'In Tune 1' })),
      controls.menu,
      h('div', { class: 'tune-group tune-mode' }, controls.scan, controls.text),
      h('div', { class: 'tune-group tune-pager' }, controls.prev, jump, controls.next),
      h('div', { class: 'tune-group tune-zoom' }, controls.smaller, controls.reset, controls.larger));
    stage = h('div', { class: 'tune-stage' });
    $('#in-tune-reader').replaceChildren(bar, h('div', { class: 'tune-layout' }, panel,
      h('div', { class: 'tune-main' }, h('h2', { id: 'tune-location', 'aria-live': 'polite' }), stage)));
    togglePanel(!compact.matches);
    go(page);
  }
  compact.addEventListener('change', () => {
    if (panel && active()) togglePanel(!compact.matches);
  });
  return { active, renderLink, open };
})();
