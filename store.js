(() => {
  'use strict';
  const root = document.body.dataset.root || '/';
  const local = path => /^(https?:)?\/\//.test(path) ? path : root.replace(/\/$/, '') + '/' + String(path).replace(/^\//, '');
  const imageCdn = document.querySelector('meta[name="store-image-cdn"]');
  const media = value => {
    const original = local(value);
    if (!imageCdn) return original;
    const url = new URL(original, location.href);
    if (url.origin !== location.origin || !/\.(?:avif|gif|ico|jpe?g|png|svg|webp)$/i.test(url.pathname)) return original;
    const prefix = imageCdn.dataset.root;
    const resource = url.pathname.startsWith(prefix) ? url.pathname.slice(prefix.length) : url.pathname.replace(/^\//, '');
    return imageCdn.content + '/' + resource + url.search + url.hash;
  };
  const banner = document.querySelector('.store-masthead[data-background-cdn]');
  if (banner && banner.dataset.backgroundCdn !== banner.dataset.backgroundOrigin) {
    const check = new Image();
    check.onerror = () => { banner.style.backgroundImage = 'url(' + JSON.stringify(banner.dataset.backgroundOrigin) + ')'; };
    check.src = banner.dataset.backgroundCdn;
  }
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const detailRail = document.querySelector('.detail-rail');
  const globalHeader = document.querySelector('#header');
  if (detailRail && globalHeader) {
    const updateStickyTop = () => {
      const pinned = ['fixed','sticky'].includes(getComputedStyle(globalHeader).position);
      const height = pinned ? globalHeader.getBoundingClientRect().height : 0;
      detailRail.style.setProperty('--store-sticky-top', (height + 16) + 'px');
    };
    new ResizeObserver(updateStickyTop).observe(globalHeader);
    updateStickyTop();
  }
  const ad = document.querySelector('.product-ad[data-ad-enabled="true"]');
  if (ad) {
    const desktop = matchMedia('(min-width:761px)');
    const loadAd = () => {
      if (!desktop.matches || ad.dataset.requested) return;
      const slot = ad.querySelector('ins');
      if (!slot || slot.getBoundingClientRect().width <= 0) return;
      ad.dataset.requested = 'true';
      const script = document.createElement('script');
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(slot.dataset.adClient);
      script.onload = () => { try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch { ad.dataset.status = 'unavailable'; } };
      script.onerror = () => { ad.dataset.status = 'unavailable'; };
      document.head.append(script);
    };
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) loadAd();
    }, {rootMargin:'100px'});
    observer.observe(ad);
    desktop.addEventListener('change', () => {
      const box = ad.getBoundingClientRect();
      if (box.top < innerHeight + 100 && box.bottom > 0) loadAd();
    });
  }
  const safe = value => { try { const u = new URL(value, location.href); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; } };
  const slides = [...document.querySelectorAll('.feature-slide')];
  let slide = 0;
  function showSlide(index) {
    slide = (index + slides.length) % slides.length;
    slides.forEach((el,i) => el.hidden = i !== slide);
    document.querySelectorAll('[data-slide]').forEach((el,i) => el.setAttribute('aria-pressed', String(i === slide)));
  }
  document.querySelectorAll('[data-slide]').forEach(el => el.addEventListener('click', () => showSlide(Number(el.dataset.slide))));
  document.querySelectorAll('[data-slide-step]').forEach(el => el.addEventListener('click', () => showSlide(slide + Number(el.dataset.slideStep))));

  // Homepage sections are single-row previews; category pages keep all results.
  if (document.querySelector('.feature-carousel')) {
    const previews = [...document.querySelectorAll('.store-content > section > .product-grid')];
    const fitPreviews = () => {
      for (const grid of previews) {
        const columns = getComputedStyle(grid).gridTemplateColumns.split(/\s+/).length;
        [...grid.children].forEach((card, index) => { card.hidden = index >= columns; });
      }
    };
    fitPreviews();
    let previewResize;
    addEventListener('resize', () => {
      clearTimeout(previewResize);
      previewResize = setTimeout(fitPreviews, 120);
    });
  }

  const catalog = document.querySelector('[data-catalog]');
  const filterPanel = document.querySelector('.catalog-filter-panel');
  if (filterPanel) {
    const mobile = matchMedia('(max-width:760px)');
    const setFilterLayout = () => { filterPanel.open = !mobile.matches; };
    setFilterLayout();
    mobile.addEventListener('change', setFilterLayout);
  }
  if (catalog) enhanceCatalog().catch(() => {
    document.querySelector('.result-count').textContent = '筛选暂不可用，以下为本分类全部商品。';
  });
  async function enhanceCatalog() {
    const response = await fetch(document.body.dataset.productsUrl);
    if (!response.ok) throw new Error('Catalog unavailable');
    const products = await response.json();
    const toolbar = document.querySelector('#catalog-toolbar');
    const filters = document.querySelector('#catalog-filters');
    const results = document.querySelector('.catalog-products');
    const pagination = document.querySelector('.catalog-pagination');
    const count = document.querySelector('.result-count');
    const pageSize = 12;
    function render() {
      const params = new URLSearchParams(location.search);
      for (const form of [toolbar,filters]) for (const input of form.elements) {
        if (input.name) input.value = params.get(input.name) || (input.name === 'sort' ? 'created' : '');
      }
      const q = (params.get('q') || '').trim().toLocaleLowerCase();
      const min = params.get('min') === null || params.get('min') === '' ? null : Number(params.get('min'));
      const max = params.get('max') === null || params.get('max') === '' ? null : Number(params.get('max'));
      const series = params.get('series') || '';
      const sort = params.get('sort') || 'created';
      const matches = products.filter(p => (!catalog.dataset.category || p.type === catalog.dataset.category)
        && (!q || [p.id,p.name,p.type,p.summary,p.series].join(' ').toLocaleLowerCase().includes(q))
        && (!series || p.series === series)
        && (min === null || (p.price_value !== null && p.price_value >= min))
        && (max === null || (p.price_value !== null && p.price_value <= max)));
      matches.sort((a,b) => {
        if (sort.startsWith('price-')) {
          if (a.price_value === null) return b.price_value === null ? 0 : 1;
          if (b.price_value === null) return -1;
          return (a.price_value - b.price_value) * (sort === 'price-desc' ? -1 : 1);
        }
        if (sort === 'id') return a.id.localeCompare(b.id, 'zh-CN', {numeric:true});
        const key = sort === 'updated' ? 'updated' : 'created';
        return b[key].localeCompare(a[key]) || a.id.localeCompare(b.id, 'zh-CN', {numeric:true});
      });
      const total = Math.max(1,Math.ceil(matches.length / pageSize));
      const page = Math.max(1,Math.min(total,Math.floor(Number(params.get('page')) || 1)));
      count.textContent = `共 ${matches.length} 款商品 · 第 ${page} / ${total} 页`;
      results.innerHTML = matches.slice((page-1)*pageSize,page*pageSize).map(p => `<article class="product-card" data-product-id="${esc(p.id)}"><a class="product-cover" href="${esc(local(p.path))}">${p.cover && safe(media(p.cover)) ? `<img loading="lazy" src="${esc(media(p.cover))}" alt="${esc(p.name)}">` : `<span class="cover-placeholder">✿<small>${esc(p.type)}</small></span>`}<span class="cover-category">${esc(p.type)}</span></a><div class="product-copy"><h3><a href="${esc(local(p.path))}">${esc(p.name)}</a></h3><p class="product-meta">#${esc(p.id)} <span>${esc(p.version)}</span></p><p class="product-summary">${esc(p.summary)}</p><p class="product-series">${esc(p.series || '适用系列请查看详情')}</p><div class="product-bottom"><strong class="price">${esc(p.price || '价格请咨询')}</strong><a class="small-button" href="${esc(local(p.path))}">详情 →</a></div></div></article>`).join('') || '<div class="empty-state">没有符合条件的商品。<br>请调整关键词或清除筛选。</div>';
      function pageLink(n,label) { const next = new URLSearchParams(params); next.set('page',n); return `<a data-page="${n}" href="?${esc(next.toString())}" ${n === page ? 'aria-current="page"' : ''}>${label}</a>`; }
      const pages = [...new Set([1,total,page-2,page-1,page,page+1,page+2])].filter(n => n>0 && n<=total).sort((a,b)=>a-b);
      pagination.innerHTML = (page>1 ? pageLink(page-1,'上一页') : '') + pages.map((n,i) => (i && n-pages[i-1]>1 ? '<span>…</span>' : '') + pageLink(n,n)).join('') + (page<total ? pageLink(page+1,'下一页') : '');
    }
    function update(resetPage = true) {
      const url = new URL(location.href);
      for (const form of [toolbar,filters]) for (const [key,value] of new FormData(form)) value ? url.searchParams.set(key,value) : url.searchParams.delete(key);
      if (resetPage) url.searchParams.delete('page');
      history.pushState(null,'',url); render();
    }
    toolbar.addEventListener('submit',e => { e.preventDefault(); update(); });
    filters.addEventListener('submit',e => { e.preventDefault(); update(); });
    toolbar.elements.sort.addEventListener('change',() => update());
    let searchTimer;
    toolbar.elements.q.addEventListener('input',() => { clearTimeout(searchTimer); searchTimer=setTimeout(() => update(),200); });
    filters.addEventListener('reset',e => { e.preventDefault(); const url = new URL(location.href); for (const k of ['series','min','max','page']) url.searchParams.delete(k); history.pushState(null,'',url); render(); });
    pagination.addEventListener('click',e => { const a=e.target.closest('a'); if(!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); history.pushState(null,'',a.href); render(); catalog.querySelector('.catalog-heading').scrollIntoView({block:'start'}); });
    addEventListener('popstate',render);
    render();
  }

  const article = document.querySelector('.markdown-body');
  if (!article) return;
  const toc = document.querySelector('.article-sections');
  article.querySelectorAll('h2').forEach((heading,i) => { if (!heading.id) heading.id='section-'+i; const a=document.createElement('a'); a.href='#'+encodeURIComponent(heading.id); a.textContent=heading.textContent.replace(/^0x[0-9a-f]+\s*/i,''); toc.append(a); });
  article.querySelectorAll('table').forEach(table => { const wrapper=document.createElement('div'); wrapper.className='table-scroll'; wrapper.tabIndex=0; wrapper.setAttribute('role','region'); wrapper.setAttribute('aria-label','商品说明表格，可横向滚动'); table.before(wrapper); wrapper.append(table); });
  const gallery = document.querySelector('.product-gallery');
  if (gallery) {
    const stage=gallery.querySelector('.gallery-stage');
    const thumbs=gallery.querySelector('.gallery-thumbnails');
    const media=[...stage.querySelectorAll('img'),...article.querySelectorAll('img,video,iframe')].filter(el => {
      if (el.tagName === 'IFRAME') return /^(https?:)?\/\//.test(el.getAttribute('src') || '');
      if (el.closest('table')) return false;
      return true;
    });
    const seen=new Set();
    media.filter(el => {const key=el.currentSrc || el.src;if (!key || seen.has(key)) return false;seen.add(key);return true;}).forEach((media,i) => {
      const button=document.createElement('button');button.type='button';button.setAttribute('aria-label',`查看${media.tagName==='IMG'?'图片':'视频'} ${i+1}`);button.setAttribute('aria-pressed',String(i===0));
      if(media.tagName==='IMG'){const image=document.createElement('img');image.src=media.currentSrc || media.src;image.alt='';image.loading='lazy';button.append(image);}else button.textContent='▶ 演示视频';
      button.addEventListener('click',() => {const next=media.cloneNode(true);if(next.tagName==='IFRAME'){next.setAttribute('title','商品演示视频');next.setAttribute('allowfullscreen','');}if(next.tagName==='VIDEO')next.controls=true;stage.replaceChildren(next);thumbs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));});thumbs.append(button);
    });
  }
  const dialog=document.createElement('dialog');dialog.className='image-dialog';const close=document.createElement('button');close.type='button';close.textContent='关闭 ×';close.addEventListener('click',()=>dialog.close());const preview=document.createElement('img');dialog.append(close,preview);document.body.append(dialog);dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  function openImage(img){preview.src=img.currentSrc || img.src;preview.alt=img.alt;dialog.showModal();}
  article.querySelectorAll('img').forEach(img=>{img.tabIndex=0;img.setAttribute('role','button');img.setAttribute('aria-label','放大查看 '+(img.alt || '图片'));img.addEventListener('click',()=>openImage(img));img.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openImage(img);}});});
})();
