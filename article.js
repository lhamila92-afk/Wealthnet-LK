/**
 * article.js — CryptoVision Article Page Controller
 *
 * Responsibilities:
 *  1. Parse article ID from URL query string
 *  2. Fetch article data from data.json using Fetch API
 *  3. Render all article content (title, body, meta)
 *  4. Dynamically inject SEO meta tags (title, description, OG, Twitter)
 *  5. Generate and inject JSON-LD Article Schema Markup
 *  6. Build Table of Contents from article h2 headings
 *  7. Scroll progress bar
 *  8. Active ToC highlighting on scroll
 *  9. Social share buttons (Twitter, Telegram, Copy Link)
 * 10. Related articles section
 * 11. Prev / Next navigation
 * 12. Crypto price ticker
 * 13. i18n (EN / SI) language toggle
 * 14. Back-to-top, toast, back-to-top
 */

'use strict';

// ============================================================
// 1. i18n — Article Page Translations
// ============================================================
const TRANSLATIONS = {
    en: {
        'nav.home': 'Home',
        'nav.categories': 'Categories',
        'nav.trending': 'Trending',
        'nav.back': 'Back',
        'article.share': 'Share:',
        'article.prev': 'Previous',
        'article.next': 'Next',
        'article.related': 'Related Articles',
        'article.toc': 'Contents',
        'article.minRead': 'min read',
        'footer.copyright': '© 2026 CryptoVision. All rights reserved.',
        'footer.risk': 'Crypto investing involves significant risk. Not financial advice.',
        'toast.copied': '✓ Link copied!',
    },
    si: {
        'nav.home': 'මුල් පිටුව',
        'nav.categories': 'වර්ග',
        'nav.trending': 'ජනප්‍රිය',
        'nav.back': 'ආපසු',
        'article.share': 'Share:',
        'article.prev': 'පෙර ලිපිය',
        'article.next': 'ඊළඟ ලිපිය',
        'article.related': 'සම්බන්ධිත ලිපි',
        'article.toc': 'අන්තර්ගතය',
        'article.minRead': 'මිනිත්තු කියවීම',
        'footer.copyright': '© 2026 CryptoVision. සියලු හිමිකම් ඇවිරිණි.',
        'footer.risk': 'Crypto ආයෝජනය සැලකිය යුතු අවදානමක් ඇත. මෙය මූල්‍ය උපදෙස් නොවේ.',
        'toast.copied': '✓ Link පිටපත් කළා!',
    },
};

// ============================================================
// 2. Application State
// ============================================================
const State = {
    lang: localStorage.getItem('cv_lang') || 'en',
    article: null,
    allArticles: [],
};

// ============================================================
// 3. Helpers
// ============================================================

function t(key) {
    return TRANSLATIONS[State.lang]?.[key] ?? TRANSLATIONS.en[key] ?? key;
}

function applyTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        el.textContent = t(el.dataset.i18n);
    });
    const langLabel = document.getElementById('lang-label');
    if (langLabel) langLabel.textContent = State.lang.toUpperCase();
    document.documentElement.lang = State.lang === 'si' ? 'si' : 'en';
}

function toggleLanguage() {
    State.lang = State.lang === 'en' ? 'si' : 'en';
    localStorage.setItem('cv_lang', State.lang);
    applyTranslations();
    // Re-render article content in new language without refetching
    if (State.article) renderArticleContent(State.article);
}

function formatDate(isoDate) {
    const d = new Date(isoDate);
    const opts = { year: 'numeric', month: 'long', day: 'numeric' };
    return d.toLocaleDateString(State.lang === 'si' ? 'si-LK' : 'en-US', opts);
}

function formatReadTime(mins) {
    return `${mins} ${t('article.minRead')}`;
}

function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

// ============================================================
// 4. URL Parameter Parsing
// ============================================================

/**
 * Get the article ID from the URL query string.
 * Example URL: article.html?id=btc-halving-2024-impact
 * @returns {string|null}
 */
function getArticleIdFromURL() {
    const params = new URLSearchParams(window.location.search);
    return params.get('id');
}

// ============================================================
// 5. Data Fetching
// ============================================================

async function fetchAllArticles() {
    const res = await fetch('data.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
}

// ============================================================
// 6. SEO Meta Tag Injection
// ============================================================

/**
 * Dynamically inject all SEO and social meta tags for this article.
 * This maximizes SEO performance and social media share appearance.
 * @param {Object} article
 */
function injectMetaTags(article) {
    const lang = State.lang;
    const title = article.title[lang] || article.title.en;
    const desc = article.description?.[lang] || article.description?.en || '';
    const url = `https://cryptovision.example.com/article.html?id=${encodeURIComponent(article.id)}`;
    const image = article.imageUrl;
    const dateISO = new Date(article.date).toISOString();

    // Page title
    document.title = `${title} | CryptoVision`;

    // Standard meta
    setMeta('id', 'meta-title', 'textContent', `${title} | CryptoVision`);
    setMeta('id', 'meta-desc', 'content', desc);
    setMeta('id', 'meta-canonical', 'href', url, true);

    // Open Graph
    setMeta('id', 'og-title', 'content', title);
    setMeta('id', 'og-desc', 'content', desc);
    setMeta('id', 'og-image', 'content', image);
    setMeta('id', 'og-url', 'content', url);

    // Twitter
    setMeta('id', 'tw-title', 'content', title);
    setMeta('id', 'tw-desc', 'content', desc);

    // Article-specific OG (publication date, section)
    setMetaByProp('article:published_time', dateISO);
    setMetaByProp('article:section', article.category);

    // Language attribute
    document.documentElement.lang = lang === 'si' ? 'si' : 'en';
}

function setMeta(attrType, attrValue, prop, value, isLink = false) {
    const el = document.getElementById(attrValue);
    if (!el) return;
    el[prop] = value;
}

function setMetaByProp(property, content) {
    const el = document.querySelector(`meta[property="${property}"]`);
    if (el) el.setAttribute('content', content);
}

// ============================================================
// 7. JSON-LD Article Schema Markup
// ============================================================

/**
 * Generate and inject JSON-LD structured data for Google Rich Snippets.
 * Implements: Article, BreadcrumbList schema.
 * @param {Object} article
 */
function injectJSONLD(article) {
    const lang = State.lang;
    const title = article.title[lang] || article.title.en;
    const desc = article.description?.[lang] || article.description?.en || '';
    const url = `https://cryptovision.example.com/article.html?id=${encodeURIComponent(article.id)}`;

    const articleSchema = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        'headline': title,
        'description': desc,
        'image': [article.imageUrl],
        'datePublished': new Date(article.date).toISOString(),
        'dateModified': new Date(article.date).toISOString(),
        'author': {
            '@type': 'Organization',
            'name': 'CryptoVision Editorial',
            'url': 'https://cryptovision.example.com/',
        },
        'publisher': {
            '@type': 'Organization',
            'name': 'CryptoVision',
            'url': 'https://cryptovision.example.com/',
            'logo': {
                '@type': 'ImageObject',
                'url': 'https://cryptovision.example.com/logo.png',
            },
        },
        'mainEntityOfPage': { '@type': 'WebPage', '@id': url },
        'articleSection': article.category,
        'timeRequired': `PT${article.readTime}M`,
        'inLanguage': lang === 'si' ? 'si' : 'en',
        'keywords': ['crypto', 'trading', 'blockchain', article.category.toLowerCase()],
    };

    // BreadcrumbList schema
    const breadcrumbSchema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        'itemListElement': [
            { '@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': 'https://cryptovision.example.com/' },
            { '@type': 'ListItem', 'position': 2, 'name': article.category, 'item': `https://cryptovision.example.com/?cat=${encodeURIComponent(article.category)}` },
            { '@type': 'ListItem', 'position': 3, 'name': title, 'item': url },
        ],
    };

    // Inject as combined graph
    const schemaEl = document.getElementById('article-schema');
    if (schemaEl) {
        schemaEl.textContent = JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': [articleSchema, breadcrumbSchema],
        });
    }
}

// ============================================================
// 8. Table of Contents Builder
// ============================================================

/**
 * Extract h2 headings from article body and build a linked ToC.
 * Also enables active-state scroll tracking via IntersectionObserver.
 */
function buildTableOfContents() {
    const tocList = document.getElementById('toc-list');
    const articleEl = document.getElementById('article-body');
    if (!tocList || !articleEl) return;

    const headings = articleEl.querySelectorAll('h2');
    if (headings.length === 0) {
        document.getElementById('toc-widget')?.classList.add('hidden');
        return;
    }

    document.getElementById('toc-widget')?.classList.remove('hidden');

    // Assign IDs to headings for anchor linking
    headings.forEach((h, i) => {
        if (!h.id) {
            h.id = `section-${i}-${h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
        }
    });

    tocList.innerHTML = Array.from(headings).map(h => `
    <a href="#${h.id}" class="toc-link" data-target="${h.id}">
      ${h.textContent}
    </a>
  `).join('');

    // IntersectionObserver for active heading highlighting
    const tocLinks = tocList.querySelectorAll('.toc-link');
    const observer = new IntersectionObserver(
        entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    tocLinks.forEach(lnk => lnk.classList.remove('active'));
                    const activeLink = tocList.querySelector(`[data-target="${entry.target.id}"]`);
                    if (activeLink) activeLink.classList.add('active');
                }
            });
        },
        { rootMargin: '-20% 0px -70% 0px', threshold: 0 }
    );

    headings.forEach(h => observer.observe(h));

    // Smooth scroll on ToC click
    tocLinks.forEach(link => {
        link.addEventListener('click', e => {
            e.preventDefault();
            const target = document.getElementById(link.dataset.target);
            if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });
}

// ============================================================
// 9. Scroll Progress Bar
// ============================================================

/**
 * Update the reading progress bar based on scroll position within the article.
 */
function initScrollProgressBar() {
    const bar = document.getElementById('scroll-progress-bar');
    const article = document.getElementById('article-content-wrapper');
    if (!bar || !article) return;

    const updateProgress = () => {
        const articleRect = article.getBoundingClientRect();
        const articleTop = article.offsetTop;
        const articleH = article.offsetHeight;
        const scrolled = window.scrollY - articleTop;
        const total = articleH - window.innerHeight;
        const progress = Math.min(Math.max((scrolled / total) * 100, 0), 100);

        bar.style.width = `${progress}%`;
        bar.setAttribute('aria-valuenow', Math.round(progress));
    };

    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
}

// ============================================================
// 10. Social Share Buttons
// ============================================================

function initShareButtons(article) {
    const title = article.title[State.lang] || article.title.en;
    const url = window.location.href;

    const twitterBtn = document.getElementById('share-twitter');
    const telegramBtn = document.getElementById('share-telegram');
    const copyBtn = document.getElementById('share-copy');

    if (twitterBtn) {
        twitterBtn.addEventListener('click', () => {
            const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}&via=CryptoVisionBlog`;
            window.open(twitterUrl, '_blank', 'noopener,noreferrer,width=600,height=400');
        });
    }

    if (telegramBtn) {
        telegramBtn.addEventListener('click', () => {
            const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`;
            window.open(telegramUrl, '_blank', 'noopener,noreferrer');
        });
    }

    if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(url);
                showToast(t('toast.copied'));
            } catch {
                // Fallback for older browsers
                const el = document.createElement('textarea');
                el.value = url;
                document.body.appendChild(el);
                el.select();
                document.execCommand('copy');
                document.body.removeChild(el);
                showToast(t('toast.copied'));
            }
        });
    }
}

// ============================================================
// 11. Article Tags Renderer
// ============================================================

function renderArticleTags(article) {
    const container = document.getElementById('article-tags');
    if (!container) return;
    const tags = ['Crypto', 'Trading', article.category, 'Blockchain', 'DeFi'].filter(Boolean);
    container.innerHTML = tags.map(tag =>
        `<a href="index.html?cat=${encodeURIComponent(article.category)}" class="tag-chip">${tag}</a>`
    ).join('');
}

// ============================================================
// 12. Related Articles
// ============================================================

/**
 * Show related articles from the same category (excluding current).
 * @param {Object} article    — Current article
 * @param {Array}  allArticles — All articles
 */
function renderRelatedArticles(article, allArticles) {
    const container = document.getElementById('related-articles');
    if (!container) return;

    const related = allArticles
        .filter(a => a.id !== article.id && a.category === article.category)
        .slice(0, 2);

    // Fallback: show any 2 if same category gives nothing
    const fallback = related.length > 0
        ? related
        : allArticles.filter(a => a.id !== article.id).slice(0, 2);

    container.innerHTML = fallback.map(a => {
        const title = a.title[State.lang] || a.title.en;
        return `
      <a href="article.html?id=${encodeURIComponent(a.id)}" class="group flex gap-4 p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-brand-700/50 hover:bg-slate-800 transition-all duration-200">
        <img src="${a.imageUrl}" alt="${title}" loading="lazy" class="w-20 h-20 rounded-lg object-cover flex-shrink-0 bg-slate-700" />
        <div class="min-w-0">
          <span class="text-xs text-brand-400 font-semibold">${a.category}</span>
          <h3 class="text-sm font-semibold text-slate-200 group-hover:text-white mt-0.5 line-clamp-2 leading-snug transition-colors">${title}</h3>
          <span class="text-xs text-slate-500 mt-1 block">${formatReadTime(a.readTime)}</span>
        </div>
      </a>
    `;
    }).join('');
}

// ============================================================
// 13. Prev / Next Navigation
// ============================================================

function renderPrevNext(article, allArticles) {
    const idx = allArticles.findIndex(a => a.id === article.id);
    const prev = allArticles[idx + 1];
    const next = allArticles[idx - 1];

    const prevLink = document.getElementById('prev-article-link');
    const nextLink = document.getElementById('next-article-link');
    const prevTitle = document.getElementById('prev-article-title');
    const nextTitle = document.getElementById('next-article-title');

    if (prev && prevLink && prevTitle) {
        prevLink.href = `article.html?id=${encodeURIComponent(prev.id)}`;
        prevTitle.textContent = prev.title[State.lang] || prev.title.en;
        prevLink.classList.remove('hidden');
        prevLink.classList.add('flex');
    }

    if (next && nextLink && nextTitle) {
        nextLink.href = `article.html?id=${encodeURIComponent(next.id)}`;
        nextTitle.textContent = next.title[State.lang] || next.title.en;
        nextLink.classList.remove('hidden');
        nextLink.classList.add('flex');
    }
}

// ============================================================
// 14. Main Article Content Renderer
// ============================================================

/**
 * Populate the article page with all content from the article object.
 * Called on initial load AND when language is toggled.
 * @param {Object} article
 */
function renderArticleContent(article) {
    const lang = State.lang;
    const title = article.title[lang] || article.title.en;
    const body = article.content?.[lang] || article.content?.en || '<p>Content unavailable.</p>';

    // Headings & breadcrumb
    const titleEl = document.getElementById('article-title');
    const breadCat = document.getElementById('breadcrumb-category');
    const breadTitle = document.getElementById('breadcrumb-title');
    const catBadge = document.getElementById('article-category-badge');
    const readTimeEl = document.getElementById('article-read-time');
    const dateEl = document.getElementById('article-date');
    const imgEl = document.getElementById('article-image');
    const bodyEl = document.getElementById('article-body');

    if (titleEl) titleEl.textContent = title;
    if (breadCat) breadCat.textContent = article.category;
    if (breadTitle) breadTitle.textContent = title;
    if (catBadge) catBadge.textContent = article.category;
    if (readTimeEl) readTimeEl.textContent = formatReadTime(article.readTime);
    if (dateEl) {
        dateEl.textContent = formatDate(article.date);
        dateEl.setAttribute('datetime', article.date);
    }
    if (imgEl) {
        imgEl.src = article.imageUrl;
        imgEl.alt = title;
    }
    if (bodyEl) {
        // The content from data.json is trusted HTML
        bodyEl.innerHTML = body;
    }

    // Update SEO & Schema on language toggle too
    injectMetaTags(article);
    injectJSONLD(article);

    // Rebuild ToC (headings may differ per language)
    buildTableOfContents();
    renderArticleTags(article);
}

// ============================================================
// 15. Crypto Price Ticker (same as homepage)
// ============================================================

async function initTicker() {
    const tickerTrack = document.getElementById('ticker-track');
    if (!tickerTrack) return;

    const fallback = [
        { symbol: 'BTC', price: 95420.00, change: 2.15 },
        { symbol: 'ETH', price: 3580.50, change: 1.87 },
        { symbol: 'SOL', price: 182.30, change: -0.94 },
        { symbol: 'BNB', price: 412.80, change: 0.62 },
        { symbol: 'ADA', price: 1.24, change: 3.14 },
        { symbol: 'AVAX', price: 38.90, change: -1.22 },
        { symbol: 'LINK', price: 18.40, change: -0.78 },
        { symbol: 'UNI', price: 11.20, change: 0.45 },
    ];

    const renderTicker = (prices) => {
        const doubled = [...prices, ...prices];
        tickerTrack.innerHTML = doubled.map(c => `
      <span class="ticker-item">
        <span class="ticker-symbol">${c.symbol}</span>
        <span class="ticker-price">$${Number(c.price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        <span class="ticker-change ${c.change >= 0 ? 'up' : 'down'}">${c.change >= 0 ? '▲' : '▼'} ${Math.abs(c.change).toFixed(2)}%</span>
      </span>
    `).join('');
    };

    renderTicker(fallback);

    try {
        const ids = 'bitcoin,ethereum,solana,binancecoin,cardano,avalanche-2,chainlink,uniswap';
        const res = await fetch(
            `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`,
            { signal: AbortSignal.timeout(5000) }
        );
        if (!res.ok) throw new Error('API error');
        const data = await res.json();
        const symbolMap = { bitcoin: 'BTC', ethereum: 'ETH', solana: 'SOL', binancecoin: 'BNB', cardano: 'ADA', 'avalanche-2': 'AVAX', chainlink: 'LINK', uniswap: 'UNI' };
        const live = Object.entries(data).map(([id, v]) => ({ symbol: symbolMap[id] || id.toUpperCase(), price: v.usd, change: v.usd_24h_change ?? 0 }));
        renderTicker(live);
    } catch { /* use fallback */ }
}

// ============================================================
// 16. Back-to-Top
// ============================================================

function initBackToTop() {
    const btn = document.getElementById('back-to-top');
    if (!btn) return;
    window.addEventListener('scroll', () => {
        btn.classList.toggle('visible', window.scrollY > 400);
    }, { passive: true });
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

// ============================================================
// 17. 404 / Error Rendering
// ============================================================

function renderErrorState() {
    const loadingEl = document.getElementById('article-loading');
    if (loadingEl) {
        loadingEl.innerHTML = `
      <div class="text-center px-4">
        <div class="text-6xl mb-4">🔍</div>
        <h1 class="text-2xl font-bold text-white mb-2">Article Not Found</h1>
        <p class="text-slate-400 mb-6">The article you're looking for doesn't exist or has been moved.</p>
        <a href="index.html" class="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold transition-all">
          ← Back to Home
        </a>
      </div>
    `;
    }
}

// ============================================================
// 18. Application Bootstrap
// ============================================================

async function init() {
    // Apply initial i18n
    applyTranslations();

    // Language toggle button
    const langBtn = document.getElementById('lang-toggle-btn');
    if (langBtn) langBtn.addEventListener('click', toggleLanguage);

    // Back-to-top
    initBackToTop();

    // Crypto ticker
    initTicker();

    // Scroll progress bar
    initScrollProgressBar();

    // Get article ID from URL
    const articleId = getArticleIdFromURL();
    if (!articleId) {
        renderErrorState();
        return;
    }

    // Fetch all articles (needed for related, prev/next, and nav)
    let allArticles = [];
    try {
        allArticles = await fetchAllArticles();
    } catch (err) {
        console.error('[CryptoVision] Failed to fetch data.json:', err);
        renderErrorState();
        return;
    }

    State.allArticles = allArticles;

    // Find the specific article
    const article = allArticles.find(a => a.id === articleId);
    if (!article) {
        renderErrorState();
        return;
    }

    State.article = article;

    // Show content, hide loader
    const loadingEl = document.getElementById('article-loading');
    const wrapperEl = document.getElementById('article-content-wrapper');
    if (loadingEl) loadingEl.classList.add('hidden');
    if (wrapperEl) wrapperEl.classList.remove('hidden');

    // Render everything
    renderArticleContent(article);
    injectMetaTags(article);
    injectJSONLD(article);
    buildTableOfContents();
    renderRelatedArticles(article, allArticles);
    renderPrevNext(article, allArticles);
    initShareButtons(article);
}

// Run on DOMContentLoaded
document.addEventListener('DOMContentLoaded', init);
