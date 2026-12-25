// Local retrieval for Arcstratum's services. The model ranks short examples
// and the page's own service descriptions. Answers use verified site content.
function createAdvisor(services, faq, contact) {
  'use strict';
  const topics = [
    ['website', /\b(web ?sites?|web ?design|landing pages?|seo|wordpress|site|portfolio site)\b/,
      'business website landing page|a page to promote my company|attract customers online|book appointments online|online appointment booking|company homepage|web design search visibility'],
    ['app', /\b(apps?|android|ios|iphone|saas|portals?|mobile application|web application)\b/,
      'mobile phone application|customer login and account dashboard|subscription platform|portal for members|customer app notifications'],
    ['billing', /\b(bill(?:s|ing)?|invoic\w*|pos|gst|receipts?|barcodes?|point of sale|cash register)\b/,
      'billing invoices receipts|shop counter cash register|restaurant checkout|retail store payments|barcode scanner|retail sales tax'],
    ['crm', /\b(crm|leads?|sales pipeline|customer management|prospects?|follow ?ups?|customer relationship)\b/,
      'manage sales enquiries|track prospects and sales opportunities|organise customer records|keep track of clients|sales team reminders|customer relationship management'],
    ['erp', /\b(erp|inventory|warehous\w*|stock(?:s| levels)?|suppliers?|purchas(?:ing|e orders?)|procurement)\b/,
      'stock levels at several locations|manage inventory or warehouses|track goods across depots|track suppliers and purchasing|enterprise resource planning|manage factory operations|distribution and logistics'],
    ['ai', /\b(ai|artificial intelligence|bots?|chat ?bots?|chatgpt|gpt|llms?|machine learning|virtual assistants?)\b/,
      'support chat assistant|automatic answers to customer questions|search company documents|artificial intelligence|answer customer queries automatically|a virtual helper answering questions|digital assistant replying to customers'],
    ['store', /\b(e ?commerce|online (shop|store|shopping)|shopping cart|shopify|marketplace|webshop|sell(?:ing)? .{0,55}online|pay(?:ments?)? online|online payments?)\b/,
      'sell products on the internet|online ordering with delivery|shopping cart checkout|storefront payment gateway|customer orders online|product catalogue and shipping'],
    ['connect', /\b(automat\w*|apis?|integrat\w*|sync\w*|workflows?|connect my tools|zapier)\b/,
      'connect existing software tools|automate repetitive work|manual data entry|repetitive data entry|stop preparing reports by hand|sync spreadsheets|scheduled reports and reminders|integrate systems'],
    ['price', /\b(cost\w*|pric\w*|charges?|fees?|rates?|budget\w*|how much|afford\w*|expensive|cheap\w*|rupees|inr|kitna|discounts?|rough figure|is (it|this) free)\b|₹/,
      'how much does a project cost|pricing and rates|what do you charge|project budget|expenses and fees'],
    ['time', /\b(how (long|soon|fast|quickly)|turnaround|time ?(line|frame|required)|delivery time|deadlines?|duration|weeks?|months?|days?|urgent|by (monday|friday|tomorrow)|when (will|can|could))\b|^time$/,
      'how long will it take|delivery timeline|estimated launch date|when can we go live|speed of development'],
    ['upgrade', /\b(redesign|revamp|fix\w*|rebuild|moderni[sz]e|upgrade|improv\w*|existing (app|site|website|software)|broken)\b/,
      'repair an old site|improve existing software|update our current website|redesign outdated web pages'],
    ['mvp', /\b(mvp|minimum viable|start small|one feature|one module|pilot)\b/,
      'start small|build just one feature first|launch a minimum viable product'],
    ['support', /\b(after (the )?(launch|delivery)|maintenance|post launch|warranty|ongoing support|maintain|free support|bug fixes|after sales)\b|^(what about |do you offer )?support$/,
      'maintenance after launch|free support period|post launch assistance|who maintains the software'],
    ['overview', /\b(services?|what (can|do) (you|we|u|arcstratum) (build|offer|do|make|provide)|what do you specialise in|help me (choose|pick)|capabilities|what software|custom software)\b/,
      'what do you offer|what can you build|software services|what does your company do'],
    ['process', /\b(process|steps|how (do|does) (you|it|this) work|how (can|do) (i|we) start|how to start)\b/,
      'how do we get started|what is the process|steps from design to development'],
    ['quote', /\b(quot(?:e|es|ation)|estimat\w*|proposal|start a project|hire you|project brief)\b/,
      'request a quotation|project estimate|hire a developer|start a new project'],
    ['contact', /\b(contact|whats ?app|e ?mail|phone number|call|reach (you|your team)|in touch|human|real person|talk to|speak|rajan|vinod|meeting)\b/,
      'how do I contact someone|speak directly with a person|schedule a call|email address|phone number'],
    ['about', /\b(who (are you|is|runs|founded|developed|built)|founder|about (you|the company|arcstratum)|what is arcstratum)\b/,
      'who runs the company|tell me about Arcstratum|who are you'],
    ['stack', /\b(tech(?:nology)? stack|technolog(?:y|ies)|languages?|frameworks?|react|python|node js|figma|next js|claude)\b/,
      'what technology do you use|frameworks and programming languages|tools you work with'],
    ['examples', /\b(demo\w*|samples?|portfolio|examples?|past work|previous projects|case stud\w*)\b/,
      'see examples of your work|product demos|show me some projects']
  ];
  const ids = topics.slice(0,services.length).map(row => row[0]);
  const questions = {
    website: 'What should visitors do first, book an appointment, request a quote or contact you?',
    app: 'Do you need Android, iOS, a web app or a combination?',
    billing: 'How many checkout counters or branches will you use?',
    crm: 'Where do your leads come from today?',
    erp: 'Which part needs attention first, stock, purchasing or orders?',
    ai: 'Where should the assistant work, on your website, on WhatsApp or inside a team tool?',
    store: 'What do you sell, and how should customers pay or arrange delivery?',
    connect: 'Which tools do you want to connect, and what should happen automatically?'
  };
  // A short reply is a project note only when it answers the last question.
  const details = {
    website: /\b(book\w*|call\w*|contact|whatsapp|quotes?|appointment\w*|enquir\w*|reserv\w*|both)\b/,
    app: /\b(android|ios|iphone|web|both|all three|mobile)\b/,
    billing: /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|single|multiple|several)\b/,
    crm: /\b(instagram|face ?book|whats ?app|e ?mail|website|phone|referrals?|advertising|ads|social media|linkedin)\b/,
    erp: /\b(orders?|stock|inventory|purchas\w*|procurement|all three)\b/,
    ai: /\b(whats ?app|website|site|internal|app|team|both|all three)\b/,
    store: /\b(sell|delivery|online|cash|payments?|upi|products|shipping|pick ?up|cards?)\b/,
    connect: /\b(excel|google|spreadsheets?|crm|erp|billing|slack|zapier|tally|e ?mail|whats ?app)\b/
  };
  const entries = topics.map(([key,match,examples], index) => {
    const prompts = examples.split('|');
    if (index < services.length) prompts.push(services[index].name, ...services[index].features);
    return {key,match,prompts};
  });
  const clean = text => text.toLowerCase().normalize('NFKD')
    .replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9₹]+/g,' ').trim();
  let encode;
  function setModel([vocab, encoded]) {
    // Quantised Model2Vec vectors have a shared scale, which cancels on normalisation.
    const dictionary = new Map(vocab.split(' ').map((word,i) => [word,i*64]));
    const weights = new Int8Array(Uint8Array.from(atob(encoded), c => c.charCodeAt(0)).buffer);
    if (weights.length !== dictionary.size*64) throw Error('Incomplete embedding table');
    encode = text => {
      const result = new Float32Array(64);
      for (const word of clean(text).match(/[a-z]+/g) || []) {
        if (word.length>60) continue;
        // Longest matching WordPiece, with continuation tokens prefixed by ##.
        let start=0;
        while (start<word.length) {
          let end=word.length, position;
          while (end>start) {
            position = dictionary.get((start?'##':'') + word.slice(start,end));
            if (position!==undefined) break;
            end--;
          }
          if (position===undefined) break;
          for (let i=0;i<64;i++) result[i]+=weights[position+i];
          start=end;
        }
      }
      const length = Math.hypot(...result) || 1;
      return result.map(value => value/length);
    };
    for (const entry of entries) entry.vectors = entry.prompts.map(encode);
  }

  function rank(message) {
    const vector = encode?.(message);
    return entries.map(({key,match,vectors}) => {
      let score = 0;
      if (vector && vectors) {
        for (const example of vectors) {
          let similarity=0;
          for (let i=0;i<64;i++) similarity += vector[i]*example[i];
          score = Math.max(score,similarity);
        }
      }
      const exact = match.test(message);
      return {key,exact,score:score+(exact?1:0)};
    }).sort((a,b) => b.score-a.score);
  }

  // Only this tab holds conversation context. The visitor chooses whether
  // to copy their project notes into the editable enquiry form.
  let selected, notes, pending;
  function reset() { selected = null; notes = []; pending = ''; }
  reset();
  const welcome = ['What do you build?', 'How much does it cost?', 'Talk to Rajan'];
  const next = ['How long will it take?', 'Get a free quote', 'Talk to Rajan'];
  function answer(message) {
    const q = clean(message);
    const respond = (text, suggestions=next, action='') => ({
      text, suggestions, action, service:selected, draft:notes.join('\n').slice(0,750)
    });
    const connect = () => respond('You can speak directly with Rajan Vinod S, the developer behind Arcstratum. Call ' + contact.phone + ' or email ' + contact.email + '.', [], 'contact');
    if (/^(hi+|hello+|h[ae]y+|hola|namaste|how are you|good (morning|evening|afternoon))( there| team| arcstratum)?$/.test(q)) {
      return respond('Hello! What would you like to build or improve for your business?',welcome);
    }
    if (/^(thanks|thank you|thx|great|ok|okay|bye)( so much| a lot| you)?$/.test(q)) {
      return respond('You’re welcome! You can come back here or message Rajan directly whenever you’re ready.', ['Talk to Rajan']);
    }
    if (/^(help|help me|what can you do for me|can you help me)$/.test(q)) {
      return respond('Tell me what your business needs. I can suggest a service, explain how quotes work or put you in touch with Rajan.',welcome);
    }
    const features = /\b(features?|what else|tell me more|more details|what does it include|what s included|what is included)\b/.test(q);
    const ranked = rank(q);
    const found = ranked.filter(item => item.exact).map(item => item.key);
    // A strong, unambiguous semantic match can handle a paraphrase with no keyword.
    const best = ranked[0];
    const productMatch = ids.includes(best.key);
    if (!found.length && !features && best.score >= (productMatch ? .59 : .73)
        && best.score-ranked[1].score >= .045) found.push(best.key);
    const has = key => found.includes(key);
    if (pending && details[pending].test(q) && !features && !/[?？]/.test(message)
        && !['time','price','quote','support','overview','about','examples'].some(has)
        && !/\b(what|which|how|can you|do you|talk to|call me|speak|human|contact you|phone number|instead)\b/.test(q)) {
      const prompt = questions[pending];
      pending = '';
      notes.push(prompt + '\n' + message);
      return respond('I’ve added that to your ' + services[selected].name + ' notes here. You can review them in the quote form before sending anything to Rajan.', ['What features are included?', 'How much does it cost?'], 'brief');
    }
    pending = '';
    if (has('about') && !has('overview')) {
      return respond('I’m Arcstratum’s automated project assistant. Rajan Vinod S runs the studio and works directly with clients on websites, apps and business software.',welcome);
    }
    if (/\b(support (email|address|team)|email support|customer support email|contact support|existing project support)\b/.test(q)) return respond(faq[4], [], 'support');
    if (has('contact') && (!found.some(id=>ids.includes(id)) || /\b(phone number|speak|talk to|human|contact you|call me)\b/.test(q))) return connect();
    if (has('examples')) {
      return respond('Try adding an item at the café checkout or closing a deal in the sales pipeline. Both demos use sample data. For examples of previous work, ask Rajan about your industry.', ['Talk to Rajan'], 'examples');
    }
    if (has('stack') && !has('price')) {
      if (/\b(stack|languages?|frameworks?|react|python|node js|figma|next js|claude)\b/.test(q)) {
        return respond('We use tools such as React, Next.js, Node.js, Python, Claude and Figma. The right choice depends on your existing systems and the features you need.');
      }
      return respond('We build websites, web apps and mobile apps for Android and iOS. We can also add AI features such as chat assistants and document search to your software.');
    }
    if (has('process')) return respond('First, we agree on scope, timing and a quote. You review a prototype, then test working versions before launch. We agree on support and maintenance before launch.',next);
    if (has('support')) return respond(faq[4],['Talk to Rajan'], 'support');
    if (has('mvp')) return respond(faq[3]);
    if (has('overview') && !has('price') && !has('time') && !has('quote') && !found.some(id=>ids.includes(id))) {
      return respond('We build websites, mobile and web apps, billing and POS tools, CRM, ERP and online stores. We also add AI assistants and automate work across your existing tools. What would you like to do?', ['Sell online','Manage inventory','Track leads','Automate billing']);
    }

    // Keep the specific product ahead of broad terms like "integration".
    const products = found.filter(key=>ids.includes(key));
    if (products.includes('store') && products.includes('website')) products.splice(products.indexOf('website'),1);
    if (products.length>1 && products.includes('connect')) products.splice(products.indexOf('connect'),1);
    const primary = products[0];
    const previous = selected;
    if (primary) selected = ids.indexOf(primary);
    const service = services[selected];
    const contextual = !!service && (features || /^(more|yes|both|details)$/.test(q));
    const detail = /\b(\d+ (users|people|branches|shops|stores|locations|counters|employees)|my shop|my company|my business|our business|i run|i have|we have|we run)\b/.test(q);
    if (primary || (detail && service) || /\b(budget|deadline)\b|₹/.test(q)) {
      if (!notes.includes(message)) notes.push(message);
    }
    const name = service?.name;
    if (has('quote') && !has('price') && !has('time')) {
      const line = service ? 'For ' + name + ', include the features you need and who will use them.' : 'Tell Rajan what you want to build, who will use it and when you need it.';
      return respond(line + ' You can review your draft in email or WhatsApp before sending it to Rajan for a free quote.', [], 'brief');
    }
    if (has('price') || has('time')) {
      const answer = [];
      if (has('price')) answer.push((name ? name + ' pricing depends on the features and integrations you need.' : 'Pricing depends on the scope and integrations.') + ' Tell us what you need for a free quote.');
      if (has('time')) answer.push(name ? 'The delivery date for ' + name + ' depends on scope. Rajan will confirm milestones and review dates after looking at your requirements.' : faq[1]);
      return respond(answer.join(' '), has('time') ? ['What about support?'] : ['How long will it take?'], 'brief');
    }
    if (has('upgrade')) return respond(faq[2],next,'brief');
    if (primary && products.length>1) {
      const pair = [service,services[ids.indexOf(products[1])]];
      return respond(pair.map(item=>item.name + ' — ' + item.summary).join('\n')+'\nWhich would you like to start with?',pair.map(item=>item.name),'brief');
    }
    if (service && (primary || contextual || detail)) {
      if (features || contextual || previous===selected) {
        return respond(name + ' can include these features.\n• ' + service.features.join('\n• '), next, 'brief');
      }
      pending = primary;
      return respond('I’d suggest ' + name + '. ' + service.detail + '\n\n' + questions[primary], ['What features are included?', 'How much does it cost?'], 'brief');
    }
    return respond('I’m not sure about that. I can help with Arcstratum’s services, project costs and timelines. Rajan can confirm anything specific.', ['What do you build?', 'Talk to Rajan']);
  }
  return {setModel, answer, reset, welcome};
}
