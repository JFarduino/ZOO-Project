/*
 * ZOO-Project documentation - "Savanna Docs" behaviour.
 * Progressive enhancement only: every page stays readable without it.
 *  - moves the "Version / Last updated" line under the page title;
 *  - adds a header bar with a Copy button to each code block;
 *  - opens the documentation tree from the Menu button on small screens;
 *  - keeps "On this page" open on wide screens and marks the current section.
 */
(function () {
  'use strict';

  var doc = document.querySelector('.zd-main .document');

  /* Version / Last updated line, right under the H1. */
  var meta = document.querySelector('.zd-meta');
  var h1 = doc && doc.querySelector('h1');
  if (meta && h1) {
    h1.insertAdjacentElement('afterend', meta);
  }

  /* One polite live region for short announcements. */
  var live = document.createElement('span');
  live.className = 'zd-sr';
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  document.body.appendChild(live);
  function announce(text) {
    live.textContent = '';
    window.setTimeout(function () { live.textContent = text; }, 50);
  }

  /* ---------- Code blocks ---------- */

  var LANGS = {
    apache: 'Apache config', apacheconf: 'Apache config', bash: 'Shell',
    c: 'C', 'c++': 'C++', cfg: 'INI', console: 'Terminal', cpp: 'C++',
    csharp: 'C#', css: 'CSS', cwl: 'CWL', default: 'Code', diff: 'Diff',
    docker: 'Dockerfile', dockerfile: 'Dockerfile', fortran: 'Fortran',
    go: 'Go', guess: 'Code', html: 'HTML', http: 'HTTP', ini: 'INI',
    java: 'Java', javascript: 'JavaScript', jinja: 'Jinja', js: 'JavaScript',
    json: 'JSON', make: 'Makefile', makefile: 'Makefile', nginx: 'Nginx config',
    none: 'Text', perl: 'Perl', php: 'PHP', py: 'Python', python: 'Python',
    python3: 'Python', r: 'R', ruby: 'Ruby', rust: 'Rust', sh: 'Shell',
    shell: 'Shell', sql: 'SQL', text: 'Text', ts: 'TypeScript',
    typescript: 'TypeScript', xml: 'XML', yaml: 'YAML', yml: 'YAML'
  };

  function languageOf(block) {
    var match = /(?:^|\s)highlight-([^\s]+)/.exec(block.className);
    if (!match) { return 'Code'; }
    var key = match[1].toLowerCase();
    return LANGS[key] || key.charAt(0).toUpperCase() + key.slice(1);
  }

  function codeText(pre) {
    var clone = pre.cloneNode(true);
    clone.querySelectorAll('.linenos, .gp').forEach(function (node) { node.remove(); });
    return clone.textContent.replace(/\n$/, '');
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      area.remove();
      if (ok) { resolve(); } else { reject(new Error('copy failed')); }
    });
  }

  if (doc) {
    doc.querySelectorAll('div[class^="highlight-"], div[class*=" highlight-"]').forEach(function (block) {
      var pre = block.querySelector('pre');
      if (!pre || block.querySelector('.zd-code-head')) { return; }

      var label = languageOf(block);
      var isFile = false;
      var wrapper = block.parentElement;
      var caption = wrapper && wrapper.classList.contains('literal-block-wrapper') &&
        wrapper.querySelector(':scope > .code-block-caption .caption-text');
      if (caption && caption.textContent.trim()) {
        label = caption.textContent.trim();
        isFile = /\.[a-z0-9]+$/i.test(label);
        wrapper.classList.add('has-head');
      }

      var head = document.createElement('div');
      head.className = 'zd-code-head';
      var name = document.createElement('span');
      name.className = 'zd-code-name' + (isFile ? ' is-file' : '');
      name.textContent = label;
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'zd-copy';
      button.textContent = 'Copy';
      button.setAttribute('aria-label', 'Copy code' + (label !== 'Code' ? ' (' + label + ')' : ''));
      head.appendChild(name);
      head.appendChild(button);
      block.insertBefore(head, block.firstChild);

      var timer;
      button.addEventListener('click', function () {
        copyText(codeText(pre)).then(function () {
          button.textContent = 'Copied';
          announce('Code copied to the clipboard');
        }, function () {
          button.textContent = 'Press Ctrl+C';
          var range = document.createRange();
          range.selectNodeContents(pre);
          var selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
          announce('Copy failed, the code is selected');
        });
        window.clearTimeout(timer);
        timer = window.setTimeout(function () { button.textContent = 'Copy'; }, 2000);
      });
    });
  }

  /* ---------- Documentation tree on small screens ---------- */

  var menuButton = document.querySelector('.zd-menu-btn');
  var nav = document.getElementById('zd-nav');
  if (menuButton && nav) {
    var setMenu = function (open) {
      nav.classList.toggle('is-open', open);
      menuButton.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    menuButton.addEventListener('click', function () {
      setMenu(!nav.classList.contains('is-open'));
    });
    nav.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setMenu(false);
        menuButton.focus();
      }
    });

    /* Wide screens: bring the current page into view inside the sticky tree. */
    var current = nav.querySelector('a.current');
    if (current && nav.scrollHeight > nav.clientHeight) {
      nav.scrollTop = Math.max(0, current.offsetTop - nav.clientHeight / 3);
    }
  }

  /* ---------- On this page ---------- */

  var onPage = document.querySelector('.zd-onpage');
  if (onPage) {
    var wide = window.matchMedia('(min-width: 1200px)');
    var summary = onPage.querySelector('summary');
    var syncOnPage = function () {
      onPage.open = wide.matches;
      summary.tabIndex = wide.matches ? -1 : 0;
    };
    syncOnPage();
    if (wide.addEventListener) { wide.addEventListener('change', syncOnPage); }
    else if (wide.addListener) { wide.addListener(syncOnPage); }
    summary.addEventListener('click', function (event) {
      if (wide.matches) { event.preventDefault(); }
    });

    /* Mark the section currently read. */
    var links = Array.prototype.slice.call(onPage.querySelectorAll('.zd-toc a[href^="#"]'))
      .filter(function (link) { return link.getAttribute('href').length > 1; });
    var targets = links.map(function (link) {
      var id = decodeURIComponent(link.getAttribute('href').slice(1));
      var section = document.getElementById(id);
      return section && (section.querySelector('h1, h2, h3, h4, h5, h6') || section);
    });
    var active = null;
    var ticking = false;
    var spy = function () {
      ticking = false;
      var index = -1;
      for (var i = 0; i < targets.length; i++) {
        if (targets[i] && targets[i].getBoundingClientRect().top <= 120) { index = i; }
      }
      var link = index >= 0 ? links[index] : null;
      if (link !== active) {
        if (active) { active.classList.remove('is-active'); active.removeAttribute('aria-current'); }
        if (link) { link.classList.add('is-active'); link.setAttribute('aria-current', 'location'); }
        active = link;
      }
    };
    if (links.length) {
      window.addEventListener('scroll', function () {
        if (!ticking) { ticking = true; window.requestAnimationFrame(spy); }
      }, { passive: true });
      spy();
    }
  }
}());
