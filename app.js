(() => {
  'use strict';
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  one('#year').textContent = new Date().getFullYear();

  const preview = one('.showcase');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const scenes = all('.scene', preview);
  const controls = one('.demo-controls', preview);
  const playback = one('.playback', controls);
  const revenue = one('#revenue');
  let current = 0, paused = false;
  let frame, timer;
  const dots = scenes.map((scene, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label','Show ' + scene.dataset.name);
    dot.addEventListener('click', () => show(i));
    controls.append(dot);
    return dot;
  });

  function show(index) {
    current = index;
    scenes.forEach((scene,i) => {
      scene.hidden = i !== index;
      dots[i].setAttribute('aria-pressed',String(i === index));
    });
    one('.demo-name',controls).textContent = scenes[index].dataset.name;
    revenue.textContent = '84,500';
    syncPlayback();
  }
  function syncPlayback() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    const running = !paused && !document.hidden;
    preview.classList.toggle('playing', !paused && !motion.matches);
    preview.classList.toggle('suspended', !running);
    playback.setAttribute('aria-label',paused ? 'Play demos' : 'Pause demos');
    one('use',playback).setAttribute('href',paused ? '#i-play' : '#i-pause');
    if (!running) return;
    // Slide timing is independent of 3D effects and browser frame rate.
    timer = setTimeout(() => show((current + 1) % scenes.length), 4500);
    if (current === 0 && !motion.matches) {
      const start = performance.now();
      function count(now) {
        const progress = Math.min(1, Math.max(0,(now - start - 650)/1200));
        revenue.textContent = (82000 + Math.round(2500*progress)).toLocaleString('en-IN');
        if (progress < 1) frame = requestAnimationFrame(count);
      }
      frame = requestAnimationFrame(count);
    }
  }
  playback.addEventListener('click', () => {
    paused = !paused;
    show(current);
  });
  document.addEventListener('visibilitychange',syncPlayback);
  motion.addEventListener?.('change', () => {
    resetView();
    show(current);
  });
  function resetView() {
    preview.style.removeProperty('--yaw');
    preview.style.removeProperty('--pitch');
  }
  preview.addEventListener('pointermove', event => {
    if (motion.matches || paused || event.pointerType === 'touch') return;
    const rect = preview.getBoundingClientRect();
    preview.style.setProperty('--yaw', ((event.clientX - rect.left) / rect.width - .5) * 14 + 'deg');
    preview.style.setProperty('--pitch', (.5 - (event.clientY - rect.top) / rect.height) * 10 + 'deg');
  });
  preview.addEventListener('pointerleave', resetView);
  show(0);

  // The compact navigation closes on selection, outside click, or Escape.
  const nav = one('#nav');
  const menu = one('#menu');
  function showMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  menu.addEventListener('click', event => {
    const open = !nav.classList.contains('open');
    showMenu(open);
    if (open && event.detail === 0) one('a', nav).focus();
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) showMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      showMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (!nav.contains(event.target) && !menu.contains(event.target)) showMenu(false);
  });
  matchMedia('(max-width:940px)').addEventListener('change', () => showMenu(false));

  const links = all('a', nav);
  const sections = links.map(link => one(link.hash));
  let activeSection;
  function highlightSection() {
    document.body.classList.toggle('scrolled', scrollY > 32);
    const current = sections.findIndex(section => {
      const box = section.getBoundingClientRect();
      return box.top < innerHeight*.4 && box.bottom >= innerHeight*.4;
    });
    if (activeSection === current) return;
    activeSection = current;
    links.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', highlightSection, {passive:true});
  window.addEventListener('resize', highlightSection);
  highlightSection();

  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const entrances = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entrances.unobserve(entry.target);
        entry.target.classList.add('reveal');
      }
    });
    all('.tech li, .service, .steps li, .workbench, .contact-info, #brief').forEach(node => entrances.observe(node));
  }

  const dialog = one('#service-dialog');
  let opening;
  const service = one('#service');
  all('[data-service], [data-platform]').forEach(button => {
    button.addEventListener('click', () => {
      const offer = button.dataset.service ?? button.dataset.platform;
      const card = one('[data-service="' + offer + '"]').closest('article');
      const label = button.textContent.trim();
      one('#service-name').textContent = button.dataset.platform && offer === '1'
        ? label + ' apps' : one('[data-service]',card).textContent.trim();
      one('.service-icon',dialog).replaceChildren(one('svg',button.dataset.platform ? button : card).cloneNode(true));
      one('.features',dialog).replaceChildren(one('template',card).content.cloneNode(true));
      dialog.dataset.offer = offer;
      opening?.cancel();
      dialog.showModal();
      dialog.scrollTop = 0;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches && dialog.animate) {
        const from = button.getBoundingClientRect();
        const to = dialog.getBoundingClientRect();
        const x = from.left + from.width/2 - to.left - to.width/2;
        const y = from.top + from.height/2 - to.top - to.height/2;
        opening = dialog.animate([
          {transform:'translate('+x+'px,'+y+'px) scale(.24)',opacity:0},
          {transform:'translate(0,0) scale(1)',opacity:1}
        ], {duration:440,easing:'cubic-bezier(.2,.9,.24,1.08)'});
      }
    });
  });
  one('.close',dialog).addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  one('a',dialog).addEventListener('click', () => {
    service.value = dialog.dataset.offer;
    dialog.close();
  });

  // Local point-of-sale and sales pipeline examples.
  const demos = all('.chooser button');
  const screens = all('.demo-screen');
  const activeDemo = () => one('.chooser [aria-pressed="true"]');
  demos.forEach(button => button.addEventListener('click', () => {
    demos.forEach(control => control.setAttribute('aria-pressed',String(control === button)));
    screens.forEach(screen => screen.hidden = button.getAttribute('aria-controls') !== screen.id);
  }));
  one('#demo-quote').addEventListener('click', () => {
    service.value = activeDemo().dataset.offer;
  });

  const money = value => '₹' + value.toLocaleString('en-IN');
  const products = all('#billing .demo-row');
  const leads = all('#crm .demo-row');
  function updateBill() {
    const total = products.reduce((sum,row) => {
      const count = Number(one('output',row).value);
      one('[data-delta="-1"]',row).disabled = count === 0;
      one('[data-delta="1"]',row).disabled = count === 99;
      return sum + count * Number(row.dataset.price);
    },0);
    one('#bill').value = money(total);
  }
  all('.counter button').forEach(button => button.addEventListener('click', () => {
    const count = one('output',button.parentElement);
    count.value = Number(count.value) + Number(button.dataset.delta);
    updateBill();
  }));
  function updateSales() {
    const won = leads.filter(row => one('select',row).value === 'Won');
    one('#won').value = money(won.reduce((sum,row) => sum + Number(row.dataset.value),0));
  }
  one('#crm').addEventListener('change',updateSales);
  updateBill();
  updateSales();

  one('#reset').addEventListener('click', () => {
    const demo = activeDemo().getAttribute('aria-controls');
    if (demo === 'billing') {
      products.forEach(row => one('output',row).value = row.dataset.count);
      updateBill();
    } else if (demo === 'crm') {
      leads.forEach(row => one('select',row).value = one('option[selected]',row).value);
      updateSales();
    }
  });

  // Visitors explicitly send their draft from their email client or WhatsApp.
  const form = one('#brief');
  const status = one('#status');
  const hint = status.textContent;
  form.addEventListener('input', event => {
    event.target.setCustomValidity('');
    status.textContent = hint;
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    for (const field of [form.elements.name,form.elements.message]) {
      if (!field.value.trim()) {
        field.setCustomValidity('Please complete this field.');
        field.reportValidity();
        return;
      }
    }
    const name = form.elements.name.value.trim();
    const reply = form.elements.email.value.trim();
    const type = service.value ? service.selectedOptions[0].textContent : 'Custom project';
    const details = form.elements.message.value.trim();
    const brief = ['Hello Arcstratum,', '', 'I’d like a project quote.', 'Service: ' + type, details, '', name, reply].join('\n');
    const text = encodeURIComponent(brief);
    if (event.submitter?.value === 'whatsapp') {
      window.open(one('#whatsapp').href + '?text=' + text, '_blank', 'noopener,noreferrer');
      status.textContent = 'Tap Send in WhatsApp to finish. If it didn’t open, use the direct WhatsApp link.';
    } else {
      const subject = encodeURIComponent('Project enquiry — ' + type + ' — ' + name);
      location.href = one('#email').href + '?subject=' + subject + '&body=' + text;
      status.textContent = 'Send the draft in your email app. If it didn’t open, email ' + one('#email').textContent.trim() + ' or try WhatsApp.';
    }
  });
})();
