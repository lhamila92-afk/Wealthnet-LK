/* =====================================================================
   WealthNet LK — Main Script
   ===================================================================== */

// ── Module-level state ─────────────────────────────────────────────
let currentLang = localStorage.getItem('cv_lang') || 'en';
let allArticles = [];
let activeCategory = 'All';

// ── Category master list ───────────────────────────────────────────
const CATEGORIES = [
  { en: 'All', si: 'සියල්ල', icon: '🌐' },
  { en: 'Financial Literacy & Trading Education', si: 'Finance & Trading', icon: '📈' },
  { en: 'Future Tech & AI Skills', si: 'AI & Tech', icon: '🤖' },
  { en: 'Digital Productivity', si: 'Productivity', icon: '⚡' },
];

// ════════════════════════════════════════════════════════════════════
// Boot
// ════════════════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {

  // ── Language button ──────────────────────────────────────────────
  const langBtn = document.getElementById('lang-toggle-btn');
  const langLabel = document.getElementById('lang-label');
  if (langLabel) langLabel.textContent = currentLang.toUpperCase();

  if (langBtn) {
    langBtn.addEventListener('click', () => {
      currentLang = (currentLang === 'en') ? 'si' : 'en';
      localStorage.setItem('cv_lang', currentLang);
      if (langLabel) langLabel.textContent = currentLang.toUpperCase();
      refreshUI();
    });
  }

  // ── Fetch data ───────────────────────────────────────────────────
  fetch('data.json')
    .then(r => r.json())
    .then(data => {
      allArticles = data;
      refreshUI();
    })
    .catch(err => console.error('Error loading data:', err));

  // ── Mobile menu ──────────────────────────────────────────────────
  const mobileBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  if (mobileBtn && mobileMenu) {
    mobileBtn.addEventListener('click', () => {
      const hidden = mobileMenu.classList.toggle('hidden');
      mobileBtn.setAttribute('aria-expanded', String(!hidden));
    });
  }

  // ── Search overlay ───────────────────────────────────────────────
  const searchToggle = document.getElementById('search-toggle-btn');
  const searchOverlay = document.getElementById('search-overlay');
  const searchClose = document.getElementById('search-close-btn');
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');

  const openSearch = () => { searchOverlay.classList.remove('hidden'); searchOverlay.classList.add('flex'); searchInput?.focus(); };
  const closeSearch = () => { searchOverlay.classList.add('hidden'); searchOverlay.classList.remove('flex'); if (searchInput) searchInput.value = ''; if (searchResults) searchResults.innerHTML = ''; };

  searchToggle?.addEventListener('click', openSearch);
  searchClose?.addEventListener('click', closeSearch);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSearch(); });

  if (searchInput && searchResults) {
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.toLowerCase().trim();
      if (!q) { searchResults.innerHTML = ''; return; }
      const hits = allArticles.filter(p => {
        const t = (p.title[currentLang] || p.title.en).toLowerCase();
        const d = (p.description[currentLang] || p.description.en).toLowerCase();
        return t.includes(q) || d.includes(q);
      });
      searchResults.innerHTML = hits.length
        ? hits.map(p => `
            <a href="article.html?id=${encodeURIComponent(p.id)}"
               class="flex items-center gap-3 p-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-all">
              <img src="${p.imageUrl}" class="w-12 h-12 rounded-lg object-cover flex-shrink-0">
              <div>
                <span class="text-brand-400 text-xs font-semibold block">${getCategoryLabel(p.category)}</span>
                <span class="text-white text-sm font-semibold">${p.title[currentLang] || p.title.en}</span>
              </div>
            </a>`).join('')
        : `<p class="text-slate-500 text-center py-4">${currentLang === 'si' ? 'ප්‍රතිඵල නොමැත' : 'No results found.'}</p>`;
    });
  }

  // ── Back-to-top ──────────────────────────────────────────────────
  const btt = document.getElementById('back-to-top');
  if (btt) {
    window.addEventListener('scroll', () => {
      btt.classList.toggle('opacity-0', window.scrollY <= 400);
      btt.classList.toggle('translate-y-4', window.scrollY <= 400);
      btt.classList.toggle('pointer-events-none', window.scrollY <= 400);
    });
    btt.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  // ── Newsletter ───────────────────────────────────────────────────
  const nlForm = document.getElementById('newsletter-form');
  if (nlForm) {
    nlForm.addEventListener('submit', e => {
      e.preventDefault();
      showToast(currentLang === 'si' ? 'ස්තූතියි! Subscribe කරා 🎉' : 'Thanks! You are subscribed 🎉');
      nlForm.reset();
    });
  }

  // ── Crypto ticker ────────────────────────────────────────────────
  const TICK = [
    { sym: 'BTC', price: '$94,320', change: '+2.4%', up: true },
    { sym: 'ETH', price: '$3,541', change: '+1.8%', up: true },
    { sym: 'BNB', price: '$612', change: '-0.5%', up: false },
    { sym: 'SOL', price: '$178', change: '+4.2%', up: true },
    { sym: 'XRP', price: '$0.63', change: '+1.1%', up: true },
    { sym: 'ADA', price: '$0.71', change: '-0.9%', up: false },
    { sym: 'DOGE', price: '$0.183', change: '+3.5%', up: true },
    { sym: 'MATIC', price: '$1.03', change: '-1.2%', up: false },
  ];
  const track = document.getElementById('ticker-track');
  if (track) {
    track.innerHTML = [...TICK, ...TICK].map(c => `
      <span class="inline-flex items-center gap-1.5 px-4 text-xs font-semibold">
        <span class="text-slate-300">${c.sym}</span>
        <span class="text-white">${c.price}</span>
        <span class="${c.up ? 'text-emerald-400' : 'text-red-400'}">${c.change}</span>
      </span><span class="text-slate-700 px-1">|</span>`).join('');
  }
});

// ════════════════════════════════════════════════════════════════════
// Central UI refresh — called on load AND on every language toggle
// ════════════════════════════════════════════════════════════════════
function refreshUI() {
  applyStaticTranslations();
  renderCategoryFilters();
  renderPopularTags();
  renderFooterCategories();

  const grid = document.getElementById('articles-grid');
  const featured = document.getElementById('featured-grid');
  if (grid) renderHome(grid);
  if (featured) renderFeatured(featured);
}

// ════════════════════════════════════════════════════════════════════
// Static text translations
// ════════════════════════════════════════════════════════════════════
function applyStaticTranslations() {
  const T = {
    en: {
      'nav.home': 'Home',
      'nav.categories': 'Categories',
      'nav.trending': 'Articles',
      'hero.headline': 'Your Gateway to Smart Investing & Digital Success',
      'hero.subheadline': 'Finance, Trading Education, AI Skills & Productivity — all in one place, in your language.',
      'section.categories': 'Browse by Category',
      'section.trending': 'Latest Articles',
      'btn.loadMore': 'Load More Articles',
      'widget.newsletter.title': 'Stay Ahead of the Curve',
      'widget.newsletter.desc': 'Get our weekly digest — Finance, AI & Productivity tips, free.',
      'widget.newsletter.btn': 'Subscribe Free',
      'widget.tags': 'Popular Topics',
      'footer.tagline': 'Financial Literacy, Trading Education, Future Tech & Digital Productivity — in simple language.',
      'footer.topics': 'Topics',
      'footer.legal': 'Legal',
      'footer.disclaimer': 'Disclaimer',
      'footer.privacy': 'Privacy Policy',
      'footer.terms': 'Terms & Disclaimer',
      'footer.about': 'About Us',
      'footer.contact': 'Contact Us',
      'footer.copyright': '© 2026 WealthNet LK. All rights reserved.',
      'footer.risk': 'Content is for educational purposes only. Not financial advice.',
    },
    si: {
      'nav.home': 'මුල් පිටුව',
      'nav.categories': 'කාණ්ඩ',
      'nav.trending': 'ලිපි',
      'hero.headline': 'ස්මාර්ට් ආයෝජනය සහ ඩිජිටල් සාර්ථකත්වය සඳහා ඔබේ මාර්ගය',
      'hero.subheadline': 'මූල්‍ය දැනුම, Trading, AI Skills සහ Digital Productivity — ඔක්කොම, සරල සිංහලෙන්.',
      'section.categories': 'කාණ්ඩය අනුව සොයන්න',
      'section.trending': 'අලුත්ම ලිපි',
      'btn.loadMore': 'තවත් ලිපි බලන්න',
      'widget.newsletter.title': 'නවතම Updates නොමිලේ ලබාගන්න',
      'widget.newsletter.desc': 'මූල්‍ය, AI සහ Productivity Tips සතිපතා ඔබේ ඊමේල් වලට.',
      'widget.newsletter.btn': 'නොමිලේ Subscribe වන්න',
      'widget.tags': 'ජනප්‍රිය මාතෘකා',
      'footer.tagline': 'මූල්‍ය දැනුම, Trading, AI Skills සහ Digital Productivity — සරල සිංහලෙන්.',
      'footer.topics': 'මාතෘකා',
      'footer.legal': 'නීතිමය',
      'footer.disclaimer': 'වගකීම් ප්‍රතික්ෂේප',
      'footer.privacy': 'රහස්‍යතා ප්‍රතිපත්තිය',
      'footer.terms': 'නියමයන් සහ වගකීම්',
      'footer.about': 'අප ගැන',
      'footer.contact': 'සම්බන්ධ වන්න',
      'footer.copyright': '© 2026 WealthNet LK. සියලු හිමිකම් ඇවිරිණි.',
      'footer.risk': 'මෙම අන්තර්ගතය අධ්‍යාපනික අරමුණු සඳහා පමණි. මූල්‍ය උපදෙස් නොවේ.',
    }
  };

  const t = T[currentLang] || T.en;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    if (t[key] !== undefined) el.textContent = t[key];
  });

  const si = document.getElementById('search-input');
  if (si) si.placeholder = currentLang === 'si' ? 'ලිපි සොයන්න...' : 'Search articles...';
}

// ════════════════════════════════════════════════════════════════════
// Category filter buttons
// ════════════════════════════════════════════════════════════════════
function renderCategoryFilters() {
  const container = document.getElementById('category-filters');
  if (!container) return;
  container.innerHTML = '';

  CATEGORIES.forEach(cat => {
    const isActive = cat.en === activeCategory;
    const btn = document.createElement('button');
    btn.className = `flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 border
      ${isActive
        ? 'bg-brand-600 border-brand-500 text-white shadow-lg shadow-brand-600/30'
        : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white hover:border-slate-600'}`;
    btn.innerHTML = `<span>${cat.icon}</span><span>${currentLang === 'si' ? cat.si : cat.en}</span>`;
    btn.setAttribute('aria-pressed', String(isActive));
    btn.addEventListener('click', () => {
      activeCategory = cat.en;
      renderCategoryFilters();
      const grid = document.getElementById('articles-grid');
      if (grid) renderHome(grid);
    });
    container.appendChild(btn);
  });
}

// ════════════════════════════════════════════════════════════════════
// Home — articles grid
// ════════════════════════════════════════════════════════════════════
function renderHome(container) {
  container.innerHTML = '';

  const filtered = (activeCategory === 'All')
    ? allArticles
    : allArticles.filter(p => p.category === activeCategory);

  const countEl = document.getElementById('article-count');
  if (countEl) countEl.textContent = currentLang === 'si'
    ? `ලිපි ${filtered.length}ක්` : `${filtered.length} Articles`;

  if (filtered.length === 0) {
    container.innerHTML = `<div class="col-span-2 text-center py-16 text-slate-500">
      <div class="text-4xl mb-3">📭</div>
      <p>${currentLang === 'si' ? 'ලිපි නොමැත — ළඟදීම එනවා!' : 'No articles yet — coming soon!'}</p>
    </div>`;
    return;
  }

  filtered.forEach(post => {
    const title = post.title[currentLang] || post.title.en;
    const desc = post.description[currentLang] || post.description.en;
    const readLabel = currentLang === 'si' ? 'ලිපිය කියවන්න' : 'Read Article';
    const catLabel = getCategoryLabel(post.category);
    const catIcon = getCategoryIcon(post.category);

    const card = document.createElement('article');
    card.className = 'group bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 hover:border-brand-700/50 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-900/30 flex flex-col';
    card.innerHTML = `
      <div class="overflow-hidden aspect-video bg-slate-800 relative">
        <img src="${post.imageUrl}" alt="${title}" class="w-full h-full object-cover transform group-hover:scale-105 transition duration-500" loading="lazy">
        <div class="absolute inset-0 bg-gradient-to-t from-slate-950/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
      </div>
      <div class="p-5 flex flex-col flex-grow">
        <div class="flex items-center gap-2 mb-3">
          <span class="px-2.5 py-1 rounded-full bg-brand-500/10 text-brand-400 text-xs font-bold border border-brand-500/20 flex items-center gap-1">
            ${catIcon} ${catLabel}
          </span>
        </div>
        <h3 class="text-base font-bold text-white mb-2 leading-snug group-hover:text-brand-300 transition-colors line-clamp-2">${title}</h3>
        <p class="text-slate-400 text-sm mb-4 flex-grow leading-relaxed line-clamp-3">${desc}</p>
        <div class="flex justify-between items-center text-slate-500 text-xs mb-4">
          <span>📅 ${post.date}</span>
          <span>⏱ ${post.readTime}</span>
        </div>
        <a href="article.html?id=${encodeURIComponent(post.id)}"
           class="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-500 hover:to-brand-600 text-white font-semibold py-2.5 px-4 rounded-xl w-full text-center transition-all duration-200 text-sm shadow-lg shadow-brand-700/20">
          ${readLabel}
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
        </a>
      </div>`;
    container.appendChild(card);
  });
}

// ════════════════════════════════════════════════════════════════════
// Featured hero grid
// ════════════════════════════════════════════════════════════════════
function renderFeatured(container) {
  if (!allArticles.length) return;
  container.innerHTML = '';

  const featured = allArticles[0];
  const featTitle = featured.title[currentLang] || featured.title.en;
  const featDesc = featured.description[currentLang] || featured.description.en;
  const readLabel = currentLang === 'si' ? 'ලිපිය කියවන්න' : 'Read Article';

  const mainCard = document.createElement('article');
  mainCard.className = 'lg:col-span-2 group relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 hover:border-brand-700/50 transition-all duration-300';
  mainCard.innerHTML = `
    <div class="relative h-72 sm:h-80 lg:h-96 overflow-hidden">
      <img src="${featured.imageUrl}" alt="${featTitle}" class="w-full h-full object-cover transform group-hover:scale-105 transition duration-700" loading="eager">
      <div class="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent"></div>
      <div class="absolute top-4 left-4">
        <span class="px-3 py-1 rounded-full bg-amber-500 text-slate-900 text-xs font-black uppercase tracking-wider">
          ⭐ Featured
        </span>
      </div>
    </div>
    <div class="p-6">
      <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brand-500/10 text-brand-400 text-xs font-bold uppercase border border-brand-500/20 mb-3">
        ${getCategoryIcon(featured.category)} ${getCategoryLabel(featured.category)}
      </span>
      <h2 class="text-xl sm:text-2xl font-extrabold text-white mb-3 leading-tight group-hover:text-brand-300 transition-colors">${featTitle}</h2>
      <p class="text-slate-400 text-sm mb-4 leading-relaxed line-clamp-2">${featDesc}</p>
      <div class="flex items-center justify-between">
        <span class="text-slate-500 text-xs">📅 ${featured.date} &bull; ⏱ ${featured.readTime}</span>
        <a href="article.html?id=${encodeURIComponent(featured.id)}"
           class="inline-flex items-center gap-1.5 text-brand-400 hover:text-brand-300 text-sm font-semibold transition-colors">
          ${readLabel}
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7-7 7"/></svg>
        </a>
      </div>
    </div>`;
  container.appendChild(mainCard);

  const sideCol = document.createElement('div');
  sideCol.className = 'flex flex-col gap-5';

  allArticles.slice(1, 3).forEach(post => {
    const t = post.title[currentLang] || post.title.en;
    const d = post.description[currentLang] || post.description.en;
    const sc = document.createElement('article');
    sc.className = 'group flex gap-4 p-4 bg-slate-900 rounded-2xl border border-slate-800 hover:border-brand-700/50 hover:bg-slate-800/80 transition-all duration-200';
    sc.innerHTML = `
      <img src="${post.imageUrl}" alt="${t}" class="w-24 h-24 rounded-xl object-cover flex-shrink-0 bg-slate-700" loading="lazy">
      <div class="min-w-0 flex flex-col justify-between">
        <div>
          <span class="text-brand-400 text-xs font-semibold flex items-center gap-1">${getCategoryIcon(post.category)} ${getCategoryLabel(post.category)}</span>
          <h3 class="text-sm font-bold text-white mt-0.5 leading-snug group-hover:text-brand-300 transition-colors line-clamp-2">${t}</h3>
          <p class="text-slate-500 text-xs mt-1 line-clamp-2">${d}</p>
        </div>
        <a href="article.html?id=${encodeURIComponent(post.id)}"
           class="text-brand-400 hover:text-brand-300 text-xs font-semibold mt-2 inline-flex items-center gap-1 transition-colors">
          ${readLabel}
          <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7-7 7"/></svg>
        </a>
      </div>`;
    sideCol.appendChild(sc);
  });
  container.appendChild(sideCol);
}

// ════════════════════════════════════════════════════════════════════
// Article page renderer (used by article.html via article.js)
// ════════════════════════════════════════════════════════════════════
function renderArticle(data, lang, container) {
  const urlParams = new URLSearchParams(window.location.search);
  const postId = urlParams.get('id');
  const post = data.find(p => p.id === postId);

  if (!post) {
    container.innerHTML = `<h1 class="text-white text-2xl text-center mt-10">ලිපිය හමු නොවීය / Article Not Found</h1>`;
    return;
  }

  const title = post.title[lang] || post.title.en;
  const rawContent = post.content[lang] || post.content.en;

  document.title = title + ' | WealthNet LK';

  container.innerHTML = `
    <img src="${post.imageUrl}" alt="${title}" class="w-full h-64 md:h-96 object-cover rounded-3xl mb-8 shadow-md">
    <div class="flex flex-wrap justify-between items-center mb-6 gap-3">
      <span class="px-3 py-1.5 rounded-full bg-brand-500/10 text-brand-400 text-sm font-bold uppercase border border-brand-500/20">
        ${getCategoryIcon(post.category)} ${post.category}
      </span>
      <span class="text-slate-400 text-sm">📅 ${post.date} &bull; ⏱ ${post.readTime}</span>
    </div>
    <h1 class="text-3xl md:text-5xl font-extrabold text-white mb-10 leading-tight">${title}</h1>
    <div class="prose prose-invert prose-lg max-w-none">${rawContent}</div>`;
}

// ════════════════════════════════════════════════════════════════════
// Popular tags sidebar
// ════════════════════════════════════════════════════════════════════
function renderPopularTags() {
  const container = document.getElementById('popular-tags');
  if (!container) return;
  const tags = [...new Set(allArticles.map(p => p.category))];
  container.innerHTML = tags.map(tag => `
    <button onclick="filterByTag('${tag}')"
            class="px-3 py-1 rounded-full bg-slate-800 hover:bg-brand-600 border border-slate-700 hover:border-brand-500 text-slate-400 hover:text-white text-xs font-semibold transition-all duration-200">
      ${getCategoryIcon(tag)} ${getCategoryLabel(tag)}
    </button>`).join('');
}

// ════════════════════════════════════════════════════════════════════
// Footer category links
// ════════════════════════════════════════════════════════════════════
function renderFooterCategories() {
  const container = document.getElementById('footer-categories');
  if (!container) return;
  const cats = CATEGORIES.filter(c => c.en !== 'All');
  container.innerHTML = cats.map(cat => `
    <li>
      <a href="#categories" onclick="filterByTag('${cat.en}')"
         class="hover:text-white transition-colors duration-200">
        ${cat.icon} ${currentLang === 'si' ? cat.si : cat.en}
      </a>
    </li>`).join('');
}

// ════════════════════════════════════════════════════════════════════
// Helpers
// ════════════════════════════════════════════════════════════════════
function filterByTag(category) {
  activeCategory = category;
  renderCategoryFilters();
  const grid = document.getElementById('articles-grid');
  if (grid) renderHome(grid);
  document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' });
}

function getCategoryLabel(category) {
  const match = CATEGORIES.find(c => c.en === category);
  if (!match) return category;
  return currentLang === 'si' ? match.si : match.en;
}

function getCategoryIcon(category) {
  if (category.includes('Financial') || category.includes('Trading')) return '📈';
  if (category.includes('AI') || category.includes('Tech')) return '🤖';
  if (category.includes('Productivity')) return '⚡';
  return '📌';
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.remove('opacity-0', 'translate-y-2', 'pointer-events-none');
  setTimeout(() => toast.classList.add('opacity-0', 'translate-y-2', 'pointer-events-none'), 3000);
}