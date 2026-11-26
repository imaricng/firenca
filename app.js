(() => {
  'use strict';

  /* ---------- 0. Hero seamless 30s timelapse pacing ---------- */
  const heroVideo = document.getElementById('hero-video');
  if (heroVideo) {
    const applyPace = () => { heroVideo.playbackRate = 0.5; };
    applyPace();
    heroVideo.addEventListener('loadedmetadata', applyPace);
    heroVideo.addEventListener('play', applyPace);
  }

  /* ---------- 1. Header scroll state & mobile nav ---------- */
  const header = document.querySelector('.site-header');
  if (header && !header.classList.contains('site-header--solid')) {
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  const navToggle = document.getElementById('nav-toggle');
  const siteNav = document.getElementById('site-nav');
  if (navToggle && siteNav) {
    navToggle.addEventListener('click', () => {
      const open = siteNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    siteNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        siteNav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- 2. Turner-style "Što želite izgraditi?" 3-column drawer ---------- */
  const drawer = document.getElementById('build-drawer');
  const backdrop = document.getElementById('drawer-backdrop');
  const openBtns = document.querySelectorAll('[data-open-drawer]');
  const closeBtn = document.getElementById('drawer-close');
  let lastFocused = null;

  const setDrawer = (open) => {
    if (!drawer || !backdrop) return;
    drawer.classList.toggle('is-open', open);
    backdrop.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
    openBtns.forEach((b) => b.setAttribute('aria-expanded', String(open)));
    if (open) {
      lastFocused = document.activeElement;
      const firstLink = drawer.querySelector('a, button');
      if (firstLink) setTimeout(() => firstLink.focus(), 120);
    } else if (lastFocused) {
      lastFocused.focus();
    }
  };

  openBtns.forEach((btn) => btn.addEventListener('click', () => setDrawer(true)));
  if (closeBtn) closeBtn.addEventListener('click', () => setDrawer(false));
  if (backdrop) backdrop.addEventListener('click', () => setDrawer(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer?.classList.contains('is-open')) setDrawer(false);
  });
  if (drawer) {
    drawer.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', () => setDrawer(false));
    });
  }

  /* ---------- 3. Shared Accessible Form Validation Helper ---------- */
  const initAccessibleForm = (form) => {
    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.classList.add('visually-hidden');
    document.body.append(announcer);

    let timer;
    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');

    const sync = (el, announce = false, force = false) => {
      if (!el.matches?.('input, select, textarea')) return;
      const invalid = force
        ? !el.validity.valid
        : supportsUserInvalid
          ? el.matches(':user-invalid')
          : el.classList.contains('user-invalid-fallback');
      if (invalid) {
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        if (announce && el.dataset.error) {
          const msg = document.getElementById(el.dataset.error)?.textContent?.trim();
          if (msg) {
            clearTimeout(timer);
            announcer.textContent = '';
            timer = setTimeout(() => { announcer.textContent = msg; }, 400);
          }
        }
      } else {
        el.classList.remove('user-invalid-fallback');
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
      }
    };

    form.querySelectorAll('input, select, textarea').forEach((el) => el.setAttribute('aria-invalid', 'false'));
    form.addEventListener('blur', (e) => sync(e.target, true, !supportsUserInvalid), true);
    form.addEventListener('input', (e) => sync(e.target, false, !supportsUserInvalid));
    form.addEventListener('change', (e) => sync(e.target, true, !supportsUserInvalid));

    return () => {
      const hp = form.querySelector('input[name="website_hp"]');
      if (hp && hp.value.trim() !== '') return false;
      const req = Array.from(form.querySelectorAll('[required]'));
      let firstBad = null;
      for (const el of req) {
        if (!el.validity.valid) {
          if (!firstBad) firstBad = el;
          el.classList.add('user-invalid-fallback');
          sync(el, false, true);
        }
      }
      if (firstBad) {
        firstBad.focus();
        return false;
      }
      return true;
    };
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  /* ---------- 4. Project Inquiry Form (projekt.html) ---------- */
  const projectForm = document.getElementById('projekt-form');
  if (projectForm) {
    const validate = initAccessibleForm(projectForm);
    const fileInput = document.getElementById('prilozi');
    const fileList = document.getElementById('file-list');
    const statusEl = document.getElementById('form-status');

    const getProjectData = () => {
      const fd = new FormData(projectForm);
      const files = Array.from(fileInput?.files || []).map((f) => `${f.name} (${formatSize(f.size)})`);
      return {
        model: fd.get('model_suradnje') || 'Po dogovoru',
        radovi: fd.getAll('radovi'),
        objekt: fd.get('vrsta_objekta') || '',
        regija: fd.get('regija') || '',
        mjesto: (fd.get('mjesto') || '').toString().trim(),
        povrsina: (fd.get('povrsina_m2') || '').toString().trim(),
        etaze: fd.get('etaze') || '',
        pocetak: fd.get('pocetak_radova') || '',
        dokumentacija: fd.getAll('dokumentacija'),
        ime: (fd.get('ime') || '').toString().trim(),
        telefon: (fd.get('telefon') || '').toString().trim(),
        email: (fd.get('email') || '').toString().trim(),
        opis: (fd.get('opis') || '').toString().trim(),
        files
      };
    };

    const renderProjectSummary = () => {
      if (fileInput && fileList) {
        fileList.innerHTML = '';
        Array.from(fileInput.files || []).forEach((f) => {
          const li = document.createElement('li');
          li.innerHTML = `<span></span><span class="nums"></span>`;
          li.children[0].textContent = f.name;
          li.children[1].textContent = formatSize(f.size);
          fileList.append(li);
        });
      }
      const d = getProjectData();
      const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
      set('sum-model', d.model);
      set('sum-radovi', d.radovi.length ? d.radovi.join(', ') : 'Po dogovoru');
      set('sum-objekt', d.objekt || 'Nije odabrano');
      set('sum-lokacija', [d.mjesto, d.regija].filter(Boolean).join(', ') || 'Cijela Hrvatska');
      set('sum-povrsina', d.povrsina ? `${d.povrsina} m²` : 'Po dogovoru');
      set('sum-pocetak', d.pocetak || 'Po dogovoru');
      set('sum-doc', d.dokumentacija.length ? d.dokumentacija.join(', ') : 'Nije označeno');
      set('sum-prilozi', d.files.length ? `${d.files.length} datoteka` : 'Bez priloga');
    };

    const buildProjectText = (d) => [
      'UPIT ZA PROJEKT | FIRENCA D.O.O.',
      '',
      `Model suradnje: ${d.model}`,
      `Potrebni radovi: ${d.radovi.length ? d.radovi.join(', ') : 'Po dogovoru'}`,
      `Vrsta objekta: ${d.objekt || 'Nije navedeno'}`,
      `Lokacija gradilišta: ${[d.mjesto, d.regija].filter(Boolean).join(', ') || 'Hrvatska'}`,
      `Okvirna površina: ${d.povrsina ? `${d.povrsina} m²` : 'Po dogovoru'}`,
      `Broj etaža: ${d.etaze || 'Po dogovoru'}`,
      `Željeni početak: ${d.pocetak || 'Po dogovoru'}`,
      `Dokumentacija: ${d.dokumentacija.length ? d.dokumentacija.join(', ') : 'Nije označeno'}`,
      `Priložene datoteke: ${d.files.length ? d.files.join('; ') : 'Nema'}`,
      '',
      `Naručitelj: ${d.ime}`,
      `Telefon: ${d.telefon}`,
      `E-mail: ${d.email}`,
      d.opis ? `\nOpis projekta:\n${d.opis}` : ''
    ].filter((l) => l !== '').join('\n');

    projectForm.addEventListener('input', renderProjectSummary);
    projectForm.addEventListener('change', renderProjectSummary);
    renderProjectSummary();

    projectForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validate()) {
        statusEl.textContent = 'Molimo ispunite označena obvezna polja.';
        return;
      }
      const d = getProjectData();
      const subj = encodeURIComponent(`Upit za ponudu: ${d.objekt} (${d.mjesto})`);
      const body = encodeURIComponent(buildProjectText(d));
      statusEl.textContent = d.files.length
        ? 'Otvaramo e-mail klijent s ispunjenim upitom. Ne zaboravite priložiti odabrane datoteke.'
        : 'Otvaramo e-mail klijent s ispunjenim upitom za Firenca d.o.o.';
      window.location.href = `mailto:zovko.daniel2@gmail.com?subject=${subj}&body=${body}`;
    });

    document.getElementById('send-whatsapp')?.addEventListener('click', () => {
      if (!validate()) {
        statusEl.textContent = 'Molimo ispunite označena obvezna polja.';
        return;
      }
      const d = getProjectData();
      statusEl.textContent = 'Otvaramo WhatsApp s pripremljenim upitom.';
      window.open(`https://wa.me/385997569518?text=${encodeURIComponent(buildProjectText(d))}`, '_blank', 'noopener,noreferrer');
    });

    document.getElementById('copy-summary')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(buildProjectText(getProjectData()));
        statusEl.textContent = 'Sažetak upita kopiran je u međuspremnik.';
      } catch {
        statusEl.textContent = 'Kopiranje nije podržano u ovom pregledniku.';
      }
    });
  }

  /* ---------- 5. Career Application Form (karijera.html) ---------- */
  const careerForm = document.getElementById('karijera-form');
  if (careerForm) {
    const validate = initAccessibleForm(careerForm);
    const roleCards = document.querySelectorAll('.role-card');
    const roleSelect = document.getElementById('pozicija');
    const cvInput = document.getElementById('cv-file');
    const cvList = document.getElementById('cv-list');
    const statusEl = document.getElementById('career-status');

    roleCards.forEach((card) => {
      card.addEventListener('click', () => {
        roleCards.forEach((c) => c.classList.remove('is-selected'));
        card.classList.add('is-selected');
        if (roleSelect && card.dataset.role) {
          roleSelect.value = card.dataset.role;
          roleSelect.dispatchEvent(new Event('change', { bubbles: true }));
        }
        careerForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    if (cvInput && cvList) {
      cvInput.addEventListener('change', () => {
        cvList.innerHTML = '';
        Array.from(cvInput.files || []).forEach((f) => {
          const li = document.createElement('li');
          li.innerHTML = `<span></span><span class="nums"></span>`;
          li.children[0].textContent = f.name;
          li.children[1].textContent = formatSize(f.size);
          cvList.append(li);
        });
      });
    }

    const buildCareerText = () => {
      const fd = new FormData(careerForm);
      const dozvole = fd.getAll('dozvole');
      const files = Array.from(cvInput?.files || []).map((f) => `${f.name} (${formatSize(f.size)})`);
      return [
        'PRIJAVA ZA POSAO | FIRENCA D.O.O.',
        '',
        `Radno mjesto: ${fd.get('pozicija') || ''}`,
        `Iskustvo: ${fd.get('iskustvo') || ''}`,
        `Terenski rad: ${fd.get('teren') || ''}`,
        `Mjesto prebivališta: ${(fd.get('grad') || '').toString().trim()}`,
        `Dozvole i certifikati: ${dozvole.length ? dozvole.join(', ') : 'Nije označeno'}`,
        `Priloženi životopis (CV): ${files.length ? files.join('; ') : 'Nema'}`,
        '',
        `Kandidat: ${(fd.get('ime') || '').toString().trim()}`,
        `Telefon: ${(fd.get('telefon') || '').toString().trim()}`,
        `E-mail: ${(fd.get('email') || '').toString().trim()}`,
        fd.get('poruka') ? `\nKratko predstavljanje:\n${fd.get('poruka')}` : ''
      ].filter((l) => l !== '').join('\n');
    };

    careerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validate()) {
        statusEl.textContent = 'Molimo ispunite označena obvezna polja.';
        return;
      }
      const fd = new FormData(careerForm);
      const subj = encodeURIComponent(`Prijava za posao: ${fd.get('pozicija')} — ${fd.get('ime')}`);
      statusEl.textContent = 'Otvaramo e-mail klijent s vašom prijavom za posao.';
      window.location.href = `mailto:zovko.daniel2@gmail.com?subject=${subj}&body=${encodeURIComponent(buildCareerText())}`;
    });

    document.getElementById('career-whatsapp')?.addEventListener('click', () => {
      if (!validate()) {
        statusEl.textContent = 'Molimo ispunite označena obvezna polja.';
        return;
      }
      statusEl.textContent = 'Otvaramo WhatsApp s vašom prijavom za posao.';
      window.open(`https://wa.me/385997569518?text=${encodeURIComponent(buildCareerText())}`, '_blank', 'noopener,noreferrer');
    });
  }
})();
