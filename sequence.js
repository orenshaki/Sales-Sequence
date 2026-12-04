(function (global) {
  'use strict';

  const personas = {
    cto: 'a CTO',
    'engineering-manager': 'an engineering manager',
    developer: 'a developer'
  };
  const challenges = {
    speed: 'helping developers write code faster',
    automation: 'automating repetitive tasks',
    collaboration: 'improving collaboration between developers'
  };
  const products = {
    copilot: { name: 'GitHub Copilot', detail: 'Copilot can help developers with code suggestions and everyday coding tasks.' },
    actions: { name: 'GitHub Actions', detail: 'Actions can automate workflows such as builds and tests.' },
    enterprise: { name: 'GitHub Enterprise', detail: 'GitHub Enterprise brings development and collaboration tools together with enterprise controls.' }
  };

  const DEFAULT_GAPS = [2, 3, 4];
  const MIN_GAP = 1;
  const MAX_GAP = 30;

  function isValidGap(value) {
    return Number.isInteger(value) && value >= MIN_GAP && value <= MAX_GAP;
  }

  function scheduleDays(gaps) {
    const values = gaps === undefined ? DEFAULT_GAPS : gaps;
    if (!Array.isArray(values) || values.length !== 3 || !values.every(isValidGap)) {
      throw new Error('Days between activities must be whole numbers from ' + MIN_GAP + ' to ' + MAX_GAP + '.');
    }
    return values.reduce(function (days, gap) { days.push(days[days.length - 1] + gap); return days; }, [1]);
  }

  const TONES = {
    friendly: {
      label: 'Friendly',
      messages: function (c) {
        return [
          `Subject: Quick hello from GitHub\n\nHi there,\n\nHope your week is going well! As ${c.persona} at ${c.company}, I imagine you're thinking about ${c.challenge}. ${c.product.detail}\n\nWould you be up for a relaxed chat about whether ${c.product.name} could help your team?\n\nCheers,\n[Your name]`,
          `Hi, it's [Your name] from GitHub. Hope I've caught you at a good moment! I'm calling ${c.company} because, as ${c.persona}, you might be thinking about ${c.challenge}. Would you be up for a quick chat about ${c.product.name}?`,
          `Subject: Checking in\n\nHi again,\n\nJust checking in! As ${c.persona} at ${c.company}, what's been the trickiest part of ${c.challenge} lately?\n\nI'd love to hear how your team is getting on and share a few ideas from teams using ${c.product.name}. Fancy a quick chat?\n\nCheers,\n[Your name]`,
          `Subject: One last note\n\nHi there,\n\nI don't want to crowd your inbox, so this is my last note for now. Would exploring ${c.product.name} for ${c.challenge} be helpful for you as ${c.persona} at ${c.company}?\n\nIf the timing isn't right, no worries at all. Just let me know.\n\nCheers,\n[Your name]`
        ];
      }
    },
    curious: {
      label: 'Curious',
      messages: function (c) {
        return [
          `Subject: A quick question\n\nHi there,\n\nI've been wondering: as ${c.persona} at ${c.company}, what does ${c.challenge} look like for your team right now? ${c.product.detail}\n\nI'm curious whether ${c.product.name} could make a difference for you. Would you be open to comparing notes?\n\nBest,\n[Your name]`,
          `Hi, this is [Your name] from GitHub. Quick question for ${c.company}: as ${c.persona}, what's the biggest thing standing in the way of ${c.challenge}? I'm curious whether ${c.product.name} could help. Do you have a minute?`,
          `Subject: What would change?\n\nHi there,\n\nHere's a different question: if ${c.company} made real progress on ${c.challenge} this quarter, what would change for your team?\n\nAs ${c.persona}, I'd be curious to hear your answer and share what other teams have learned using ${c.product.name}. Open to a quick chat?\n\nBest,\n[Your name]`,
          `Subject: Still worth exploring?\n\nHi there,\n\nOne last question before I close the loop: is ${c.challenge} still on your radar as ${c.persona} at ${c.company}? If so, I'd be curious to explore whether ${c.product.name} could help.\n\nIf not, no problem. Just let me know.\n\nBest,\n[Your name]`
        ];
      }
    },
    professional: {
      label: 'Professional',
      messages: function (c) {
        return [
          `Subject: ${c.product.name} and your engineering priorities\n\nHello,\n\nI am reaching out because, as ${c.persona} at ${c.company}, ${c.challenge} is likely among your priorities. ${c.product.detail}\n\nWould you be open to a brief conversation to assess whether ${c.product.name} could support your team?\n\nKind regards,\n[Your name]`,
          `Hello, this is [Your name] from GitHub. I'm calling ${c.company} because many teams are focused on ${c.challenge}. As ${c.persona}, is that a priority for you? If so, I'd welcome a short conversation about ${c.product.name}.`,
          `Subject: Your team's priorities\n\nHello,\n\nI wanted to follow up with one question: where does ${c.company} see the greatest opportunity for ${c.challenge}?\n\nAs ${c.persona}, your perspective would be valuable, and I can share how organisations are evaluating ${c.product.name}. Would a short meeting be useful?\n\nKind regards,\n[Your name]`,
          `Subject: Closing the loop\n\nHello,\n\nI understand priorities shift, so I will keep this brief. Is exploring ${c.product.name} for ${c.challenge} relevant to you as ${c.persona} at ${c.company}?\n\nIf the timing is not right, please let me know and I will close the loop.\n\nKind regards,\n[Your name]`
        ];
      }
    }
  };
  const DEFAULT_TONE = 'professional';

  function createSequence(brief) {
    const company = brief.company.trim().replace(/\s+/g, ' ');
    const persona = personas[brief.persona];
    const challenge = challenges[brief.challenge];
    const product = products[brief.product];
    const toneKey = brief.tone === undefined ? DEFAULT_TONE : brief.tone;
    const tone = Object.prototype.hasOwnProperty.call(TONES, toneKey) ? TONES[toneKey] : null;
    if (!company || company.length > 60 || !persona || !challenge || !product || !tone) {
      throw new Error('Please provide a company and valid selections.');
    }
    const days = scheduleDays(brief.gaps);
    const text = tone.messages({ company: company, persona: persona, challenge: challenge, product: product });

    return [
      { day: days[0], activity: 'Introductory email', type: 'email', text: text[0] },
      { day: days[1], activity: 'Phone call', type: 'call', text: text[1] },
      { day: days[2], activity: 'Follow-up email', type: 'email', text: text[2] },
      { day: days[3], activity: 'Final follow-up', type: 'email', text: text[3] }
    ];
  }

  // Emails must stay under this many words.
  const EMAIL_WORD_LIMIT = 100;

  function wordCount(text) {
    const words = text.trim().match(/\S+/g);
    return words ? words.length : 0;
  }

  global.SequenceStudio = { createSequence, scheduleDays, wordCount, EMAIL_WORD_LIMIT, DEFAULT_GAPS, MIN_GAP, MAX_GAP, DEFAULT_TONE, toneLabel: function (key) { return Object.prototype.hasOwnProperty.call(TONES, key) ? TONES[key].label : ''; }, tones: Object.keys(TONES) };
})(globalThis);
