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

  function createSequence(brief) {
    const company = brief.company.trim().replace(/\s+/g, ' ');
    const persona = personas[brief.persona];
    const challenge = challenges[brief.challenge];
    const product = products[brief.product];
    if (!company || company.length > 60 || !persona || !challenge || !product) {
      throw new Error('Please provide a company and valid selections.');
    }
    const days = scheduleDays(brief.gaps);

    return [
      { day: days[0], activity: 'Introductory email', type: 'email', text: `Subject: An idea for your developer workflow\n\nHi there,\n\nI'm reaching out because, as ${persona} at ${company}, you may be thinking about ${challenge}. ${product.detail}\n\nWould you be open to a short conversation about whether ${product.name} could be useful for your team?\n\nBest,\n[Your name]` },
      { day: days[1], activity: 'Phone call', type: 'call', text: `Hi, this is [Your name]. I'm calling about ${company}. As ${persona}, how is your team thinking about ${challenge}? I wondered whether ${product.name} might be worth a look. Is now a bad time for a quick conversation?` },
      { day: days[2], activity: 'Follow-up email', type: 'email', text: `Subject: A question about your team's workflow\n\nHi there,\n\nFollowing up with a question: as ${persona} at ${company}, where does your team see the biggest opportunity for ${challenge}?\n\nI'd be interested to hear your perspective and share how teams can explore ${product.name}. Would a brief chat be worthwhile?\n\nBest,\n[Your name]` },
      { day: days[3], activity: 'Final follow-up', type: 'email', text: `Subject: Should I close the loop?\n\nHi there,\n\nI know priorities change, so I'll keep this brief. Is exploring ${product.name} for ${challenge} relevant to you as ${persona} at ${company}?\n\nIf now isn't the right time, no problem. Just let me know and I'll close the loop.\n\nBest,\n[Your name]` }
    ];
  }

  function wordCount(text) {
    const words = text.trim().match(/\S+/g);
    return words ? words.length : 0;
  }

  global.SequenceStudio = { createSequence, scheduleDays, wordCount, DEFAULT_GAPS, MIN_GAP, MAX_GAP };
})(globalThis);
