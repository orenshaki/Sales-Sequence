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
      const tones = win.SequenceStudio.tones;
      assert(tones.join(',') === 'friendly,curious,professional', 'Three tones available');
      for (const tone of tones) for (const persona of personas) for (const challenge of challenges) for (const product of products) {
        const brief = { company: 'Pixel Planet Games', persona, challenge, product, tone };
        const steps = create(brief);
        assert(steps.map(function (step) { return step.day; }).join(',') === '1,3,6,10', 'Timeline days');
        assert(steps.map(function (step) { return step.activity; }).join(',') === 'Introductory email,Phone call,Follow-up email,Final follow-up', 'Timeline activities');
        for (const step of steps) {
          assert(step.text.includes(brief.company), 'Company personalization (' + tone + ')');
          assert(step.text.includes(personaNames[personas.indexOf(persona)]), 'Persona personalization (' + tone + ')');
          assert(step.text.includes(challengeNames[challenges.indexOf(challenge)]), 'Challenge personalization (' + tone + ')');
          assert(step.text.includes(productNames[products.indexOf(product)]), 'Product personalization (' + tone + ')');
          if (step.type === 'email') assert(count(step.text) < 100, 'Email must be under 100 words (' + tone + ')');
        }
        const longSteps = create({ company: 'a '.repeat(30).trim(), persona, challenge, product, tone });
        assert(longSteps.filter(function (step) { return step.type === 'email'; }).every(function (step) { return count(step.text) < 100; }), 'Long company emails stay under 100 words (' + tone + ')');
      }
      const base = { company: 'Pixel Planet Games', persona: 'cto', challenge: 'speed', product: 'copilot' };
      const byTone = tones.map(function (tone) { return create(Object.assign({ tone: tone }, base)); });
      for (let i = 0; i < 4; i++) {
        assert(new Set(byTone.map(function (steps) { return steps[i].text; })).size === 3, 'Each tone has its own wording for step ' + (i + 1));
      }
      assert(create(base)[0].text === byTone[2][0].text, 'Professional is the default tone');
      let rejected = false;
      try { create(Object.assign({ tone: 'sarcastic' }, base)); } catch (error) { rejected = true; }
      assert(rejected, 'Unknown tone is rejected');
      rejected = false;
      try { create(Object.assign({ tone: 'toString' }, base)); } catch (error) { rejected = true; }
      assert(rejected, 'Inherited property names are not tones');
      rejected = false;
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
      const countEl = doc.getElementById('message-count-0');
      const warningEl = doc.getElementById('message-warning-0');
      const typeInto = function (el, text) { el.value = text; el.dispatchEvent(new win.Event('input', { bubbles: true })); };
      const statusEl = doc.getElementById('sequence-status');
      assert(doc.getElementById('word-check').textContent === 'All emails under 100 words', 'Summary confirms emails are within the limit');
      assert(!first.hasAttribute('aria-invalid') && warningEl.hidden, 'Generated email has no warning');
      assert(first.getAttribute('aria-describedby') === 'message-count-0 message-warning-0', 'Email is described by its counter and warning');
      assert(!doc.getElementById('message-warning-1'), 'Call script has no word limit warning');
      assert(!doc.getElementById('message-1').hasAttribute('data-word-limit'), 'Call script is not word limited');
      statusEl.textContent = '';
      typeInto(first, 'word '.repeat(95).trim());
      assert(countEl.textContent === '95 / 99 words - 4 left' && countEl.classList.contains('near-limit'), 'Counter warns as an email nears the limit');
      assert(warningEl.hidden && statusEl.textContent === '', 'Nearing the limit is not an error');
      typeInto(first, 'word '.repeat(99).trim());
      assert(!countEl.classList.contains('over-limit') && !first.hasAttribute('aria-invalid'), '99 words is allowed');
      typeInto(first, 'word '.repeat(100).trim());
      assert(countEl.classList.contains('over-limit') && first.getAttribute('aria-invalid') === 'true', '100 words is flagged');
      assert(!warningEl.hidden && warningEl.textContent === 'Too long: remove 1 word to get this email under 100 words.', 'Warning says how many words to remove');
      assert(statusEl.textContent === 'Day 1 email is over 100 words.', 'Going over the limit is announced');
      assert(doc.getElementById('word-check').textContent === '1 email over 100 words', 'Summary counts long emails');
      typeInto(doc.getElementById('message-3'), 'word '.repeat(120).trim());
      assert(doc.getElementById('message-warning-3').textContent.includes('remove 21 words'), 'Warning uses plural word count');
      assert(doc.getElementById('word-check').textContent === '2 emails over 100 words', 'Summary counts several long emails');
      typeInto(doc.getElementById('message-3'), 'Short reply.');
      assert(statusEl.textContent === 'Day 10 email is back under 100 words.', 'Returning under the limit is announced');
      statusEl.textContent = '';
      typeInto(first, 'word '.repeat(112).trim());
      assert(statusEl.textContent === '', 'Typing while still over the limit is not re-announced');
      assert(warningEl.textContent.includes('remove 13 words'), 'Warning updates while typing');
      let copied = '';
      Object.defineProperty(win.navigator, 'clipboard', { configurable: true, value: { writeText: async function (text) { copied = text; } } });
      doc.querySelector('.copy-button').click();
      await nextTurn();
      assert(copied === first.value, 'Copy uses edited message');
      assert(doc.getElementById('sequence-status').textContent === 'Day 1 message copied. It is over 100 words.', 'Copying a long email still copies but reminds the user');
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
      assert(doc.getElementById('word-check').textContent === 'All emails under 100 words' && !doc.getElementById('message-0').hasAttribute('aria-invalid'), 'New sequence clears word limit warnings');

      const schedule = win.SequenceStudio.scheduleDays;
      assert(schedule().join(',') === '1,3,6,10', 'Default schedule');
      assert(schedule([1, 7, 14]).join(',') === '1,2,9,23', 'Custom gaps produce cumulative days');
      assert(create({ company: 'Acme', persona: 'cto', challenge: 'speed', product: 'copilot', gaps: [5, 5, 5] }).map(function (s) { return s.day; }).join(',') === '1,6,11,16', 'Sequence uses custom gaps');
      [[0, 3, 4], [31, 3, 4], [1.5, 3, 4], [NaN, 3, 4], [2, 3], 'abc'].forEach(function (gaps) {
        let threw = false;
        try { schedule(gaps); } catch (error) { threw = true; }
        assert(threw, 'Invalid gaps rejected: ' + JSON.stringify(gaps));
      });

      const gap1 = doc.getElementById('gap-1');
      const gap2 = doc.getElementById('gap-2');
      const gap3 = doc.getElementById('gap-3');
      function setGap(input, value) { input.value = value; input.dispatchEvent(new win.Event('input', { bubbles: true })); input.dispatchEvent(new win.Event('change', { bubbles: true })); }
      function shownDays() { return Array.from(doc.querySelectorAll('#timeline .day-number')).map(function (n) { return Number(n.textContent); }).join(','); }
      assert(shownDays() === '1,3,6,10', 'Timeline shows default days');
      const callMessage = doc.getElementById('message-1');
      callMessage.value = 'My edited call script';
      callMessage.dispatchEvent(new win.Event('input', { bubbles: true }));
      setGap(gap1, '7');
      assert(shownDays() === '1,8,11,15', 'Changing a gap updates the timeline');
      assert(callMessage.value === 'My edited call script', 'Changing a gap keeps message edits');
      assert(doc.querySelector('label[for="message-1"]').textContent === 'Day 8 Phone call message', 'Accessible label follows new day');
      assert(doc.querySelectorAll('#timeline .copy-button')[1].getAttribute('aria-label') === 'Copy day 8 Phone call', 'Copy button name follows new day');
      assert(doc.querySelectorAll('#day-track .marker-day')[3].textContent === 'DAY 15', 'Day track follows new days');
      assert(doc.getElementById('cadence-summary').textContent === 'Day 1, 8, 11, 15', 'Schedule summary updates');
      assert(doc.getElementById('sequence-status').textContent.includes('1, 8, 11, 15'), 'Schedule change is announced');

      setGap(gap2, '0');
      assert(gap2.getAttribute('aria-invalid') === 'true', 'Out-of-range gap is flagged');
      assert(doc.getElementById('cadence-error').textContent.length > 0, 'Out-of-range gap is explained');
      assert(shownDays() === '1,8,11,15', 'Invalid gap does not change the timeline');
      form.requestSubmit();
      assert(doc.activeElement === gap2, 'Submit focuses the invalid gap');
      assert(callMessage.value === 'My edited call script', 'Blocked submit keeps edits');
      setGap(gap2, '2.5');
      assert(gap2.getAttribute('aria-invalid') === 'true', 'Fractional gap is flagged');
      setGap(gap2, '1');
      assert(!gap2.hasAttribute('aria-invalid') && doc.getElementById('cadence-error').textContent === '', 'Fixing the gap clears the error');

      setGap(gap1, '1'); setGap(gap2, '1'); setGap(gap3, '30');
      const positions = Array.from(doc.querySelectorAll('#day-track .day-marker')).slice(1, 3).map(function (m) { return parseFloat(m.style.getPropertyValue('--pos')); });
      assert(positions[0] >= 22 && positions[1] - positions[0] >= 22 && 100 - positions[1] >= 22, 'Track markers keep readable spacing');
      setGap(gap1, '2'); setGap(gap2, '3'); setGap(gap3, '4');
      assert(shownDays() === '1,3,6,10', 'Gaps reset to defaults');

      assert(doc.getElementById('tone-professional').checked, 'Professional tone is selected by default');
      assert(doc.getElementById('result-tone').textContent === 'Professional', 'Summary shows the tone');
      const beforeTone = doc.getElementById('message-0').value;
      doc.querySelector('label[for="tone-friendly"]').click();
      assert(doc.getElementById('tone-friendly').checked, 'Clicking a tone selects it');
      assert(doc.getElementById('message-0').value === beforeTone, 'Selecting a tone does not rewrite messages until created');
      form.requestSubmit();
      assert(doc.getElementById('message-0').value.includes('Cheers'), 'Friendly tone is applied');
      assert(doc.getElementById('result-tone').textContent === 'Friendly', 'Summary shows the new tone');
      doc.getElementById('tone-curious').click();
      form.requestSubmit();
      assert(doc.getElementById('message-1').value.includes("I'm curious"), 'Curious tone is applied');
      doc.getElementById('tone-professional').click();
      form.requestSubmit();
      assert(doc.getElementById('message-0').value.includes('Kind regards'), 'Professional tone is applied');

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
