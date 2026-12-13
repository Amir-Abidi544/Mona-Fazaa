document.addEventListener('DOMContentLoaded', () => {

    // ── Auto-capture English text from HTML ──
    // English is the "source of truth" in the HTML.
    // On load, we save original English text so it can be restored later.
    const originalEnglish = {};
    const originalMeta = {
        title: document.title,
        description: document.querySelector('meta[name="description"]')?.getAttribute('content') || ''
    };

    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
            originalEnglish[key] = el.placeholder;
        } else if (el.hasAttribute('placeholder')) {
            originalEnglish[key] = el.getAttribute('placeholder');
        } else {
            originalEnglish[key] = el.innerHTML;
        }
    });

    // ── Set Language ──
    const setLanguage = (lang) => {
        document.documentElement.lang = lang;
        localStorage.setItem('preferredLanguage', lang);

        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');

            // For English → use original HTML text
            // For French  → use translations.js
            const text = (lang === 'en')
                ? originalEnglish[key]
                : (translations.fr && translations.fr[key]) || originalEnglish[key];

            if (!text) return;

            if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                el.placeholder = text;
            } else if (el.hasAttribute('placeholder')) {
                el.setAttribute('placeholder', text);
            } else {
                el.innerHTML = text;
            }
        });

        // Update document title and meta description
        if (lang === 'en') {
            document.title = originalMeta.title;
            const metaDesc = document.querySelector('meta[name="description"]');
            if (metaDesc) metaDesc.setAttribute('content', originalMeta.description);
        } else {
            if (translations.fr.title) document.title = translations.fr.title;
            const metaDesc = document.querySelector('meta[name="description"]');
            if (metaDesc && translations.fr.description) {
                metaDesc.setAttribute('content', translations.fr.description);
            }
        }

        // Update active state of language buttons
        document.querySelectorAll('.lang-btn').forEach(btn => {
            const active = btn.getAttribute('data-lang') === lang;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', active);
        });

        // Location follows the language: English → Malta, French → Tunis
        document.querySelectorAll('[data-lang-only]').forEach(el => {
            el.hidden = el.getAttribute('data-lang-only') !== lang;
        });

        // WhatsApp follows the language too; concern rows pre-fill a message
        const waNumber = { en: '35677418079', fr: '21655590905' }[lang];
        const waIntro = {
            en: "Hello, I'd like a consultation for: ",
            fr: 'Bonjour, je souhaite une consultation pour : '
        }[lang];
        document.querySelectorAll('[data-wa]').forEach(a => {
            let url = `https://wa.me/${waNumber}`;
            if (a.hasAttribute('data-wa-topic')) {
                const topic = a.querySelector('.concern-name')?.textContent.trim();
                if (topic) url += `?text=${encodeURIComponent(waIntro + topic.toLowerCase())}`;
            }
            a.href = url;
        });
    };

    // Language switcher initialization
    const savedLang = localStorage.getItem('preferredLanguage') || 'en';
    setLanguage(savedLang);

    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const lang = btn.getAttribute('data-lang');
            setLanguage(lang);
        });
    });


    // ── Header & Mobile Menu ──
    const hamburger = document.getElementById('hamburger');
    const mobileMenu = document.getElementById('mobileMenu');
    const header = document.getElementById('header');

    if (hamburger && mobileMenu) {
        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('active');
            mobileMenu.classList.toggle('hidden');
        });

        document.querySelectorAll('#mobileMenu a').forEach(link => {
            link.addEventListener('click', () => {
                hamburger.classList.remove('active');
                mobileMenu.classList.add('hidden');
            });
        });
    }

    // ── Sticky Header + Scroll-to-Top ──
    const scrollTopBtn = document.getElementById('scrollTop');

    window.addEventListener('scroll', () => {
        const y = window.scrollY;

        // Header shrink
        if (header) header.classList.toggle('is-scrolled', y > 24);

        // Scroll-to-top
        if (scrollTopBtn) {
            scrollTopBtn.classList.toggle('visible', y > 500);
        }
    });

    if (scrollTopBtn) {
        scrollTopBtn.addEventListener('click', (e) => {
            e.preventDefault();
            window.scrollTo({ top: 0 });
        });
    }

    // ── Reviews Carousel ──
    const reviewBox = document.getElementById('reviewCarousel');
    if (reviewBox) {
        const slides = reviewBox.querySelectorAll('.review-slide');
        const dots = reviewBox.querySelectorAll('.review-dots span');
        const counter = document.getElementById('reviewCount');
        const pad = (n) => String(n).padStart(2, '0');
        let current = 0;

        const go = (dir) => {
            const next = (current + dir + slides.length) % slides.length;
            reviewBox.style.setProperty('--dir', dir);
            slides.forEach(sl => sl.classList.remove('is-leaving'));
            slides[current].classList.remove('is-active');
            slides[current].classList.add('is-leaving');
            slides[current].setAttribute('aria-hidden', 'true');
            slides[next].classList.add('is-active');
            slides[next].removeAttribute('aria-hidden');
            dots.forEach((d, i) => d.classList.toggle('is-active', i === next));
            if (counter) counter.textContent = `${pad(next + 1)} / ${pad(slides.length)}`;
            current = next;
        };

        document.getElementById('prevReview')?.addEventListener('click', () => go(-1));
        document.getElementById('nextReview')?.addEventListener('click', () => go(1));

        reviewBox.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') go(-1);
            if (e.key === 'ArrowRight') go(1);
        });

        let startX = null;
        reviewBox.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
        reviewBox.addEventListener('touchend', (e) => {
            if (startX === null) return;
            const dx = e.changedTouches[0].clientX - startX;
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
            startX = null;
        });
    }

    // ── Results Carousel ──
    const carousel = document.getElementById('resultsCarousel');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const progress = document.getElementById('resultsProgress');
    const count = document.getElementById('resultsCount');

    if (carousel && prevBtn && nextBtn) {
        const items = carousel.querySelectorAll('.result-item');
        const pad = (n) => String(n).padStart(2, '0');
        const step = () => (items[0]?.offsetWidth || 360) + parseFloat(getComputedStyle(carousel).columnGap || 16);

        nextBtn.addEventListener('click', () => carousel.scrollBy({ left: step() }));
        prevBtn.addEventListener('click', () => carousel.scrollBy({ left: -step() }));

        const update = () => {
            const max = carousel.scrollWidth - carousel.clientWidth;
            const ratio = max > 0 ? carousel.scrollLeft / max : 1;
            const visible = Math.max(1, Math.round(carousel.clientWidth / step()));
            const first = Math.min(items.length, Math.round(carousel.scrollLeft / step()) + 1);
            const last = Math.min(items.length, first + visible - 1);
            if (progress) progress.style.transform = `scaleX(${Math.max(visible / items.length, ratio)})`;
            if (count) count.textContent = `${pad(last)} / ${pad(items.length)}`;
            prevBtn.disabled = carousel.scrollLeft <= 2;
            nextBtn.disabled = carousel.scrollLeft >= max - 2;
        };
        carousel.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        update();
    }

    // ── Scroll Reveal Animation ──
    const revealElements = document.querySelectorAll('.scroll-reveal');

    if (revealElements.length > 0) {
        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -60px 0px'
        });

        revealElements.forEach(el => revealObserver.observe(el));
    }
});
