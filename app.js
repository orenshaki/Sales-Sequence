(function () {
  'use strict';

  const form = document.getElementById('brief-form');
  const companyInput = document.getElementById('company');
  const companyError = document.getElementById('company-error');
  const timeline = document.getElementById('timeline');
  const status = document.getElementById('sequence-status');
  let originalMessages = [];

  form.noValidate = true;

  companyInput.addEventListener('input', function () {
    companyInput.removeAttribute('aria-invalid');
    companyError.textContent = '';
  });

  function hasEdits() {
    return Array.from(timeline.querySelectorAll('textarea')).some(function (field, index) {
      return field.value !== originalMessages[index];
    });
  }

  function createStep(step, index) {
    const item = document.createElement('li');
    item.className = 'timeline-step step-' + (index + 1);
    const day = document.createElement('div');
    day.className = 'timeline-day';
    day.innerHTML = '<span class="timeline-dot" aria-hidden="true"></span><span>DAY</span><strong>' + String(step.day).padStart(2, '0') + '</strong>';

    const content = document.createElement('div');
    content.className = 'step-content';
    const header = document.createElement('div');
    header.className = 'step-heading';
    const title = document.createElement('h3');
    title.textContent = step.activity;
    const kind = document.createElement('span');
    kind.className = 'step-kind';
    kind.textContent = step.type === 'call' ? 'CALL SCRIPT' : 'EMAIL';
    header.append(title, kind);

    const label = document.createElement('label');
    label.className = 'sr-only';
    label.htmlFor = 'message-' + index;
    label.textContent = 'Day ' + step.day + ' ' + step.activity + ' message';
    const message = document.createElement('textarea');
    message.id = label.htmlFor;
    message.className = 'message';
    message.value = step.text;
    message.rows = step.type === 'call' ? 5 : 10;

    const actions = document.createElement('div');
    actions.className = 'message-actions';
    const count = document.createElement('span');
    count.id = 'message-count-' + index;
    count.className = 'word-count';
    message.setAttribute('aria-describedby', count.id);
    function updateCount() {
      const words = SequenceStudio.wordCount(message.value);
      const tooLong = step.type === 'email' && words >= 100;
      count.textContent = words + ' words' + (step.type === 'email' ? (tooLong ? ' - shorten to under 100' : ' / under 100') : '');
      count.classList.toggle('over-limit', tooLong);
    }
    message.addEventListener('input', updateCount);
    updateCount();
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'copy-button';
    copy.textContent = 'Copy message';
    copy.setAttribute('aria-label', 'Copy day ' + step.day + ' ' + step.activity);
    copy.addEventListener('click', async function () {
      try {
        if (!navigator.clipboard || !navigator.clipboard.writeText) {
          throw new Error('Clipboard unavailable');
        }
        await navigator.clipboard.writeText(message.value);
        status.textContent = 'Day ' + step.day + ' message copied.';
        copy.textContent = 'Copied';
      } catch (error) {
        message.focus();
        message.select();
        status.textContent = 'Could not copy automatically. The message is selected; use your browser copy command.';
        copy.textContent = 'Select and copy';
      }
    });
    message.addEventListener('input', function () { copy.textContent = 'Copy message'; });
    actions.append(count, copy);
    content.append(header, label, message, actions);
    item.append(day, content);
    return item;
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    const company = companyInput.value.trim();
    if (!company) {
      companyError.textContent = 'Enter a company name to create your sequence.';
      companyInput.setAttribute('aria-invalid', 'true');
      companyInput.focus();
      return;
    }
    if (hasEdits() && !window.confirm('Creating a new sequence will replace your edits. Continue?')) return;
    try {
      const steps = SequenceStudio.createSequence({
        company: company,
        persona: form.elements.persona.value,
        challenge: form.elements.challenge.value,
        product: form.elements.product.value
      });
      const fragment = document.createDocumentFragment();
      steps.forEach(function (step, index) { fragment.append(createStep(step, index)); });
      timeline.replaceChildren(fragment);
      originalMessages = steps.map(function (step) { return step.text; });
      document.getElementById('result-company').textContent = company.replace(/\s+/g, ' ');
      document.getElementById('empty-state').hidden = true;
      document.getElementById('sequence-result').hidden = false;
      status.textContent = 'Your four-step sequence is ready.';
    } catch (error) {
      status.textContent = 'Could not create the sequence. Check your entries and try again.';
      companyError.textContent = 'Could not create the sequence. Check your entries and try again.';
    }
  });
})();
