(function () {
  'use strict';
  const results = document.getElementById('results');
  const frame = document.getElementById('app');
  let assertions = 0;
  function assert(condition, message) {
    assertions++;
    if (!condition) throw new Error(message);
  }
  function nextTurn() { return new Promise(function (resolve) { setTimeout(resolve, 0); }); }

  frame.addEventListener('load', async function () {
    try {
      const win = frame.contentWindow;
      const doc = frame.contentDocument;
      const create = win.SequenceStudio.createSequence;
      const count = win.SequenceStudio.wordCount;
      const personas = ['cto', 'engineering-manager', 'developer'];
      const challenges = ['speed', 'automation', 'collaboration'];
      const products = ['copilot', 'actions', 'enterprise'];
      const personaNames = ['a CTO', 'an engineering manager', 'a developer'];
      const challengeNames = ['helping developers write code faster', 'automating repetitive tasks', 'improving collaboration between developers'];
      const productNames = ['GitHub Copilot', 'GitHub Actions', 'GitHub Enterprise'];
      for (const persona of personas) for (const challenge of challenges) for (const product of products) {
        const brief = { company: 'Pixel Planet Games', persona, challenge, product };
        const steps = create(brief);
        assert(steps.map(function (step) { return step.day; }).join(',') === '1,3,6,10', 'Timeline days');
        assert(steps.map(function (step) { return step.activity; }).join(',') === 'Introductory email,Phone call,Follow-up email,Final follow-up', 'Timeline activities');
        for (const step of steps) {
          assert(step.text.includes(brief.company), 'Company personalization');
          assert(step.text.includes(personaNames[personas.indexOf(persona)]), 'Persona personalization');
          assert(step.text.includes(challengeNames[challenges.indexOf(challenge)]), 'Challenge personalization');
          assert(step.text.includes(productNames[products.indexOf(product)]), 'Product personalization');
          if (step.type === 'email') assert(count(step.text) < 100, 'Email must be under 100 words');
        }
      }
      const longest = create({ company: 'a '.repeat(30).trim(), persona: 'engineering-manager', challenge: 'collaboration', product: 'enterprise' });
      assert(longest.filter(function (step) { return step.type === 'email'; }).every(function (step) { return count(step.text) < 100; }), 'Long company emails stay under 100 words');
      let rejected = false;
      try { create({ company: ' ', persona: 'cto', challenge: 'speed', product: 'copilot' }); } catch (error) { rejected = true; }
      assert(rejected, 'Blank company is rejected');
      rejected = false;
      try { create({ company: 'Acme', persona: 'unknown', challenge: 'speed', product: 'copilot' }); } catch (error) { rejected = true; }
      assert(rejected, 'Invalid selections are rejected');

      const form = doc.getElementById('brief-form');
      const company = doc.getElementById('company');
      company.value = '   ';
      form.requestSubmit();
      assert(company.getAttribute('aria-invalid') === 'true', 'Blank company is explained');
      assert(doc.getElementById('sequence-result').hidden, 'Invalid form does not create a sequence');
      company.value = '<img src=x onerror=alert(1)>';
      company.dispatchEvent(new win.Event('input', { bubbles: true }));
      form.requestSubmit();
      assert(!doc.getElementById('sequence-result').hidden, 'Valid form creates a sequence');
      assert(doc.querySelectorAll('#timeline textarea').length === 4, 'Four editable messages');
      assert(!doc.getElementById('result-company').querySelector('img'), 'Company is rendered as text');
      assert(doc.getElementById('result-company').textContent === company.value, 'Company is shown accurately');

      const first = doc.getElementById('message-0');
      first.value = 'word '.repeat(100).trim();
      first.dispatchEvent(new win.Event('input', { bubbles: true }));
      assert(doc.getElementById('message-count-0').textContent.includes('shorten'), 'Edited long email is flagged');
      let copied = '';
      Object.defineProperty(win.navigator, 'clipboard', { configurable: true, value: { writeText: async function (text) { copied = text; } } });
      doc.querySelector('.copy-button').click();
      await nextTurn();
      assert(copied === first.value, 'Copy uses edited message');
      assert(doc.getElementById('sequence-status').textContent.includes('copied'), 'Copy success is announced');
      Object.defineProperty(win.navigator, 'clipboard', { configurable: true, value: { writeText: async function () { throw new Error('denied'); } } });
      doc.querySelector('.copy-button').click();
      await nextTurn();
      assert(doc.activeElement === first && first.selectionEnd === first.value.length, 'Failed copy selects message');
      assert(doc.getElementById('sequence-status').textContent.includes('Could not copy'), 'Copy failure is announced');
      win.confirm = function () { return false; };
      form.requestSubmit();
      assert(first.value.startsWith('word '), 'Cancel regeneration preserves edits');
      win.confirm = function () { return true; };
      form.requestSubmit();
      assert(doc.getElementById('message-0').value !== first.value, 'Confirmed regeneration replaces edits');

      const steps = doc.querySelectorAll('#timeline .timeline-step');
      const stepColours = Array.from(steps).map(function (step) { return win.getComputedStyle(step.querySelector('.timeline-dot')).backgroundColor; });
      assert(steps[0].classList.contains('step-1') && steps[3].classList.contains('step-4'), 'Steps carry colour classes');
      assert(new Set(stepColours).size === 4, 'Each step has a distinct colour');

      const toggle = doc.getElementById('theme-toggle');
      const root = doc.documentElement;
      const startTheme = root.dataset.theme;
      const startBg = win.getComputedStyle(root).getPropertyValue('--bg').trim();
      toggle.click();
      assert(root.dataset.theme !== startTheme, 'Toggle switches theme');
      assert(toggle.getAttribute('aria-pressed') === String(root.dataset.theme === 'dark'), 'Toggle state is announced');
      assert(win.getComputedStyle(root).getPropertyValue('--bg').trim() !== startBg, 'Theme changes page colours');
      assert(win.localStorage.getItem('sequence-studio-theme') === root.dataset.theme, 'Theme choice is remembered');
      toggle.click();
      assert(root.dataset.theme === startTheme, 'Toggle switches back');
      win.localStorage.removeItem('sequence-studio-theme');

      for (const width of [360, 768, 1280]) {
        frame.style.width = width + 'px';
        await nextTurn();
        assert(doc.documentElement.scrollWidth <= doc.documentElement.clientWidth, 'No horizontal overflow at ' + width + 'px');
      }

      results.textContent = 'PASS: ' + assertions + ' assertions';
      document.title = 'PASS - Sequence Studio browser tests';
    } catch (error) {
      results.textContent = 'FAIL: ' + error.stack;
      document.title = 'FAIL - Sequence Studio browser tests';
    }
  });
})();
