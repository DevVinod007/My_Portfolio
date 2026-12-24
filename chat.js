(() => {
  'use strict';
  const find = selector => document.querySelector(selector);
  const panel = find('#project-chat');
  const popup = find('#chat-popup');
  const launch = find('#chat-launch');
  const inline = find('#assistant');
  const form = find('#chat-form');
  const input = find('#chat-question');
  const log = find('#chat-log');
  const suggestions = find('#chat-actions');
  const state = find('#chat-state');
  const text = node => node.textContent.trim();
  const services = [...document.querySelectorAll('.service')].map(card => {
    const details = card.querySelector('template').content;
    return {
      name: text(card.querySelector('[data-service]')),
      summary: text(card.querySelector('p')),
      detail: text(details.querySelector('p')),
      features: [...details.querySelectorAll('li')].map(text)
    };
  });
  const contact = {
    email: text(find('#email')),
    phone: text(find('#contact a[href^="tel:"]'))
  };
  const advisor = createAdvisor(services, [...document.querySelectorAll('#faq details p')].map(text), contact);

  // Load weights from this site only on first use. Direct service questions
  // and the contact options still work on a slow or interrupted connection.
  let loading;
  function loadModel() {
    if (loading) return loading;
    loading = new Promise(resolve => {
      const script = document.createElement('script');
      script.src = 'assets/potion-en.js';
      script.onload = () => {
        try {
          advisor.setModel(script.model);
          state.textContent = 'On-device AI';
        } catch {
          state.textContent = 'Quick answers';
        }
        script.model = null;
        script.remove();
        resolve();
      };
      script.onerror = () => {
        state.textContent = 'Quick answers';
        script.remove();
        resolve();
        loading = null;
      };
      document.head.append(script);
    });
    return loading;
  }

  // Both entry points use the same conversation. Moving the existing panel
  // keeps unsent text and history, without writing to browser storage.
  function fitPopup() {
    const viewport = window.visualViewport;
    if (!viewport || !popup.open) return;
    popup.style.setProperty('--visible-height', viewport.height + 'px');
    popup.style.setProperty('--visible-bottom', Math.max(0,innerHeight - viewport.height - viewport.offsetTop) + 'px');
  }
  function scrollChat() {
    const history = log.parentElement;
    const latest = log.lastElementChild;
    const top = latest.getBoundingClientRect().top - history.getBoundingClientRect().top + history.scrollTop;
    history.scrollTop = Math.min(history.scrollHeight - history.clientHeight, top-10);
  }
  launch.addEventListener('click', () => {
    popup.append(panel);
    popup.showModal();
    fitPopup();
    scrollChat();
    loadModel();
    if (matchMedia('(pointer:fine)').matches) input.focus({preventScroll:true});
  });
  window.visualViewport?.addEventListener('resize',fitPopup);
  window.visualViewport?.addEventListener('scroll',fitPopup);
  popup.addEventListener('close', () => {
    inline.append(panel);
    scrollChat();
  });
  find('#chat-close').addEventListener('click', () => popup.close());
  popup.addEventListener('click', event => {
    if (event.target === popup) popup.close();
  });
  find('[aria-controls="assistant"]').addEventListener('click', () => {
    loadModel();
    scrollChat();
  });
  new IntersectionObserver(([entry]) => {
    launch.hidden = entry.isIntersecting;
  }, {threshold:0.2}).observe(inline);

  function bubble(message, speaker) {
    const item = document.createElement('p');
    item.className = 'chat-message ' + speaker;
    item.textContent = message;
    log.append(item);
    return item;
  }
  function action(label, handler) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', handler);
    suggestions.append(button);
    return button;
  }
  function link(label, source) {
    const a = document.createElement('a');
    a.href = find(source).href;
    a.textContent = label;
    if (source === '#whatsapp') {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    suggestions.append(a);
  }
  function goTo(target) {
    if (popup.open) popup.close();
    target.scrollIntoView({block:'start'});
  }
  function prepareBrief(response) {
    const fields = find('#brief').elements;
    // Respect a brief the visitor may already have started on the page.
    if (!fields.service.value && response.service !== null) fields.service.value = String(response.service);
    if (!fields.message.value) fields.message.value = response.draft;
    fields.message.dispatchEvent(new Event('input',{bubbles:true}));
    goTo(find('#brief'));
    fields.name.focus({preventScroll:true});
  }
  function choices(response) {
    suggestions.replaceChildren();
    if (response.action === 'support') link('Email support','#support-email');
    if (response.action === 'contact') {
      link('WhatsApp ↗','#whatsapp');
      link('Email Rajan','#email');
      link('Call Rajan','#contact a[href^="tel:"]');
    }
    if (response.action === 'brief') {
      const label = response.draft && !find('#brief').elements.message.value ? 'Use my notes in the quote form' : 'Open quote form';
      action(label, () => prepareBrief(response)).classList.add('highlight');
    }
    if (response.action === 'examples') {
      action('Try the checkout', () => {
        find('[aria-controls="billing"]').click();
        goTo(find('#solutions'));
      });
    }
    for (const prompt of response.suggestions) action(prompt, () => ask(prompt));
  }

  let version = 0;
  function reset() {
    version++;
    advisor.reset();
    log.replaceChildren();
    form.reset();
    form.querySelector('button').disabled = false;
    bubble('Hi! I’m Arcstratum’s project assistant. Tell me what you’re working on, or ask about services, pricing or timelines.', 'agent');
    choices({suggestions:advisor.welcome});
  }
  async function ask(message) {
    if (!message || form.querySelector('button').disabled) return;
    const current = version;
    form.querySelector('button').disabled = true;
    suggestions.replaceChildren();
    bubble(message, 'visitor');
    const waiting = bubble('Finding an answer…', 'agent waiting');
    scrollChat();
    await Promise.race([loadModel(), new Promise(resolve=>setTimeout(resolve,1800))]);
    if (current !== version) return;
    waiting.remove();
    const response = advisor.answer(message);
    bubble(response.text,'agent');
    choices(response);
    form.querySelector('button').disabled = false;
    scrollChat();
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const message = input.value.trim();
    if (!message || form.querySelector('button').disabled) return;
    input.value = '';
    input.focus({preventScroll:true});
    ask(message);
  });
  find('#chat-reset').addEventListener('click', reset);
  reset();
})();
