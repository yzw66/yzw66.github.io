(() => {
  const root = document.documentElement;
  const header = document.querySelector('.site-header');
  const menuToggle = document.querySelector('.menu-toggle');
  const languageToggle = document.querySelector('.language-toggle');
  const themeToggle = document.querySelector('.theme-toggle');
  const themeLabel = document.querySelector('.theme-label');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const navLinks = [...document.querySelectorAll('.primary-nav a')];
  const filterButtons = [...document.querySelectorAll('.filter-button')];
  const groups = [...document.querySelectorAll('.publication-group')];
  const papers = [...document.querySelectorAll('.publication-item')];
  const sections = [...document.querySelectorAll('.section-anchor')];
  const language = () => root.dataset.language === 'zh' ? 'zh' : 'en';

  const persist = (key, value) => {
    try { localStorage.setItem(key, value); } catch (error) { /* Preferences still work for this visit. */ }
  };

  const updateControls = () => {
    const chinese = language() === 'zh';
    const dark = root.dataset.theme === 'dark';
    const menuOpen = header.classList.contains('menu-open');
    languageToggle.textContent = chinese ? 'EN' : '中文';
    languageToggle.setAttribute('aria-label', chinese ? 'Switch to English' : '切换到中文');
    themeLabel.textContent = chinese ? (dark ? '浅色' : '深色') : (dark ? 'Light' : 'Dark');
    themeToggle.setAttribute('aria-label', chinese ? (dark ? '切换到浅色主题' : '切换到深色主题') : (dark ? 'Switch to light theme' : 'Switch to dark theme'));
    themeToggle.setAttribute('aria-pressed', String(dark));
    menuToggle.setAttribute('aria-label', chinese ? (menuOpen ? '关闭导航' : '打开导航') : (menuOpen ? 'Close navigation' : 'Open navigation'));
    menuToggle.setAttribute('aria-expanded', String(menuOpen));
  };

  const setTheme = (theme, save = true) => {
    root.dataset.theme = theme === 'light' ? 'light' : 'dark';
    themeColor.setAttribute('content', root.dataset.theme === 'dark' ? '#0b1020' : '#ffffff');
    if (save) persist('site-theme', root.dataset.theme);
    updateControls();
  };

  const setLanguage = (next, save = true) => {
    root.dataset.language = next === 'zh' ? 'zh' : 'en';
    root.lang = language() === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-en][data-zh]').forEach((node) => {
      node.textContent = node.dataset[language()];
    });
    document.querySelectorAll('[data-alt-en][data-alt-zh]').forEach((node) => {
      node.setAttribute('alt', node.getAttribute(`data-alt-${language()}`));
    });
    document.title = language() === 'zh' ? '杨志伟 | 学术主页' : 'Zhiwei Yang | Academic Homepage';
    if (save) persist('site-language', language());
    updateControls();
  };

  const closeMenu = () => {
    header.classList.remove('menu-open');
    updateControls();
  };

  const updateActiveSection = () => {
    const threshold = header.getBoundingClientRect().height + 95;
    const atBottom = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    const current = atBottom ? sections[sections.length - 1].id : sections.reduce((active, section) => section.getBoundingClientRect().top <= threshold ? section.id : active, 'about-me');
    // The Publications navigation covers both selected work and the full list.
    const target = current === 'publications' ? 'selected-work' : current;
    navLinks.forEach((link) => {
      const active = link.dataset.section === target;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };

  // Build the bilingual filters from the tags on the featured papers.
  const areas = document.querySelector('.research-areas');
  const areaFilters = areas.querySelector('.area-filters');
  const leadPapers = [...document.querySelectorAll('.lead-paper')];
  const areaTags = [...document.querySelectorAll('.lead-paper .paper-topic')];
  const topics = new Map([['', { zh: '全部', papers: new Set(leadPapers) }]]);
  leadPapers.forEach((paper) => {
    paper.querySelectorAll('.paper-topic').forEach(({ dataset: { en, zh } }) => {
      if (!topics.has(en)) topics.set(en, { zh, papers: new Set() });
      topics.get(en).papers.add(paper);
    });
  });

  const filterArea = (key) => {
    const { papers: matches } = topics.get(key);
    leadPapers.forEach((paper) => { paper.hidden = !matches.has(paper); });
    topics.forEach(({ button }, name) => button.setAttribute('aria-pressed', String(name === key)));
    areaTags.forEach((tag) => tag.setAttribute('aria-pressed', String(tag.dataset.en === key)));
    areas.querySelector('.area-count').textContent = `${matches.size} / ${leadPapers.length}`;
    updateActiveSection();
  };

  topics.forEach((topic, key) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'area-button';
    button.setAttribute('aria-controls', 'lead-papers');
    const label = document.createElement('span');
    label.dataset.en = key || 'All';
    label.dataset.zh = topic.zh;
    const count = document.createElement('span');
    count.className = 'area-button-count';
    count.textContent = topic.papers.size;
    button.append(label, count);
    button.addEventListener('click', () => filterArea(key));
    topic.button = button;
    areaFilters.append(button);
  });
  areaTags.forEach((tag) => {
    tag.addEventListener('click', () => {
      filterArea(tag.dataset.en);
      topics.get(tag.dataset.en).button.focus({ preventScroll: true });
      areas.scrollIntoView({ block: 'start' });
    });
  });
  areas.hidden = false;

  const applyFilter = (filter) => {
    filterButtons.forEach((button) => {
      const active = button.dataset.filter === filter;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    papers.forEach((paper) => {
      paper.hidden = !(filter === 'all' || paper.dataset.year === filter || (filter === 'earlier' && Number(paper.dataset.year) < 2023));
    });
    groups.forEach((group) => {
      group.hidden = ![...group.querySelectorAll('.publication-item')].some((paper) => !paper.hidden);
    });
    document.querySelector('.count-value').textContent = String(papers.filter((paper) => !paper.hidden).length);
    updateActiveSection();
  };

  languageToggle.addEventListener('click', () => setLanguage(language() === 'en' ? 'zh' : 'en'));
  themeToggle.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));
  menuToggle.addEventListener('click', () => {
    header.classList.toggle('menu-open');
    updateControls();
  });
  navLinks.forEach((link) => link.addEventListener('click', closeMenu));
  document.querySelector('.home-link').addEventListener('click', closeMenu);
  filterButtons.forEach((button) => button.addEventListener('click', () => applyFilter(button.dataset.filter)));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && header.classList.contains('menu-open')) {
      closeMenu();
      menuToggle.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (!header.contains(event.target)) closeMenu();
  });
  window.matchMedia('(min-width: 701px)').addEventListener('change', closeMenu);
  let scheduled = false;
  window.addEventListener('scroll', () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      updateActiveSection();
      scheduled = false;
    });
  }, { passive: true });

  // Keep incoming links from the previous homepage version working.
  const legacySections = { '#overview': 'about-me', '#research': 'about-me', '#profile': 'about-me' };
  const resolveLegacySection = () => {
    const target = legacySections[location.hash];
    if (!target) return;
    history.replaceState(null, '', `#${target}`);
    document.getElementById(target).scrollIntoView();
  };
  window.addEventListener('hashchange', resolveLegacySection);

  // News and publication cards share one request per Hugging Face resource.
  const resources = [...document.querySelectorAll('[data-hf-resource]')];
  const refreshCounts = async (path) => {
    try {
      const response = await fetch(`https://huggingface.co/api/${path}`, { referrerPolicy: 'no-referrer' });
      if (!response.ok) return;
      const data = await response.json();
      resources.forEach((resource) => {
        if (resource.dataset.hfResource !== path) return;
        resource.querySelectorAll('[data-hf-count]').forEach((node) => {
          const count = data[node.dataset.hfCount];
          if (Number.isSafeInteger(count) && count >= 0) node.textContent = count.toLocaleString('en-US');
        });
      });
    } catch {
      // Keep the verified counts in the HTML when the Hub is unreachable.
    }
  };

  document.querySelector('.current-year').textContent = String(new Date().getFullYear());
  setTheme(root.dataset.theme, false);
  setLanguage(root.dataset.language, false);
  filterArea('');
  applyFilter('all');
  resolveLegacySection();
  new Set(resources.map((node) => node.dataset.hfResource)).forEach(refreshCounts);
})();
