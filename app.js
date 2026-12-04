(function () {
  'use strict';

  const form = document.getElementById('brief-form');
  const companyInput = document.getElementById('company');
  const companyError = document.getElementById('company-error');
  const gapInputs = ['gap-1', 'gap-2', 'gap-3'].map(function (id) { return document.getElementById(id); });
  const cadenceError = document.getElementById('cadence-error');
  const cadenceSummary = document.getElementById('cadence-summary');
  const timeline = document.getElementById('timeline');
  const status = document.getElementById('sequence-status');
  const MIN_TRACK_SPACING = 22;
  let originalMessages = [];
  let currentDays = SequenceStudio.scheduleDays();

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

  function readGaps() {
    const invalid = [];
    const values = gapInputs.map(function (input) {
      const text = input.value.trim();
      const value = /^\d+$/.test(text) ? Number(text) : NaN;
      if (!(value >= SequenceStudio.MIN_GAP && value <= SequenceStudio.MAX_GAP)) invalid.push(input);
      return value;
    });
    return { values: values, invalid: invalid };
  }

  function showGapErrors(invalid) {
    gapInputs.forEach(function (input) {
      if (invalid.indexOf(input) === -1) input.removeAttribute('aria-invalid');
      else input.setAttribute('aria-invalid', 'true');
    });
    cadenceError.textContent = invalid.length
      ? 'Enter whole days from ' + SequenceStudio.MIN_GAP + ' to ' + SequenceStudio.MAX_GAP + ' between each activity.'
      : '';
  }

  function trackPositions(days) {
    const span = days[days.length - 1] - days[0];
    const positions = days.map(function (day) { return ((day - days[0]) / span) * 100; });
    for (let i = 1; i < positions.length; i++) {
      positions[i] = Math.max(positions[i], positions[i - 1] + MIN_TRACK_SPACING);
    }
    positions[positions.length - 1] = 100;
    for (let i = positions.length - 2; i > 0; i--) {
      positions[i] = Math.min(positions[i], positions[i + 1] - MIN_TRACK_SPACING);
    }
    return positions;
  }

  function pad(day) { return String(day).padStart(2, '0'); }

  function renderSchedule(days) {
    currentDays = days;
    cadenceSummary.textContent = 'Day ' + days.join(', ');

    document.querySelectorAll('#preview-days span').forEach(function (chip, index) {
      chip.textContent = 'DAY ' + pad(days[index]);
    });

    const track = document.getElementById('day-track');
    const positions = trackPositions(days);
    track.querySelectorAll('.day-marker').forEach(function (marker, index) {
      marker.style.setProperty('--pos', positions[index] + '%');
      marker.querySelector('.marker-day').textContent = 'DAY ' + days[index];
    });
    track.style.setProperty('--p2', positions[1] + '%');
    track.style.setProperty('--p3', positions[2] + '%');

    timeline.querySelectorAll('.timeline-step').forEach(function (item, index) {
      const day = days[index];
      const activity = item.dataset.activity;
      item.querySelector('.day-number').textContent = pad(day);
      item.querySelector('label').textContent = 'Day ' + day + ' ' + activity + ' message';
      item.querySelector('.copy-button').setAttribute('aria-label', 'Copy day ' + day + ' ' + activity);
    });
  }

  gapInputs.forEach(function (input) {
    input.addEventListener('input', function () {
      const gaps = readGaps();
      if (gaps.invalid.length === 0) {
        showGapErrors([]);
        renderSchedule(SequenceStudio.scheduleDays(gaps.values));
      } else if (input.value.trim() !== '' && gaps.invalid.indexOf(input) !== -1) {
        showGapErrors(gaps.invalid);
      }
    });
    input.addEventListener('change', function () {
      const gaps = readGaps();
      showGapErrors(gaps.invalid);
      if (gaps.invalid.length === 0 && !document.getElementById('sequence-result').hidden) {
        status.textContent = 'Schedule updated: day ' + currentDays.join(', ') + '.';
      }
    });
  });

  function updateWordCheck() {
    const check = document.getElementById('word-check');
    const emails = timeline.querySelectorAll('.message[data-word-limit]');
    const over = Array.prototype.filter.call(emails, function (email) { return email.hasAttribute('aria-invalid'); }).length;
    const limit = SequenceStudio.EMAIL_WORD_LIMIT;
    check.textContent = over === 0
      ? 'All emails under ' + limit + ' words'
      : over + ' ' + (over === 1 ? 'email' : 'emails') + ' over ' + limit + ' words';
    check.classList.toggle('over-limit', over > 0);
  }

  function createStep(step, index) {
    const item = document.createElement('li');
    item.className = 'timeline-step step-' + (index + 1);
    item.dataset.activity = step.activity;
    const day = document.createElement('div');
    day.className = 'timeline-day';
    day.innerHTML = '<span class="timeline-dot" aria-hidden="true"></span><span>DAY</span><strong class="day-number"></strong>';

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
    const countText = document.createElement('span');
    count.append(countText);
    message.setAttribute('aria-describedby', count.id);
    const isEmail = step.type === 'email';
    const limit = SequenceStudio.EMAIL_WORD_LIMIT;
    let warning = null;
    let meterFill = null;
    if (isEmail) {
      message.dataset.wordLimit = String(limit);
      const meter = document.createElement('span');
      meter.className = 'word-meter';
      meter.setAttribute('aria-hidden', 'true');
      meterFill = document.createElement('span');
      meter.append(meterFill);
      count.prepend(meter);
      warning = document.createElement('p');
      warning.id = 'message-warning-' + index;
      warning.className = 'word-warning';
      warning.hidden = true;
      message.setAttribute('aria-describedby', count.id + ' ' + warning.id);
    }
    let wasOver = false;
    function updateCount(announce) {
      const words = SequenceStudio.wordCount(message.value);
      if (!isEmail) {
        countText.textContent = words + ' words';
        return;
      }
      const over = words >= limit;
      const near = !over && words >= limit - 10;
      countText.textContent = words + ' / ' + (limit - 1) + ' words' + (near ? ' - ' + (limit - 1 - words) + ' left' : '');
      count.classList.toggle('near-limit', near);
      count.classList.toggle('over-limit', over);
      meterFill.style.width = Math.min(100, words / (limit - 1) * 100) + '%';
      warning.hidden = !over;
      warning.textContent = over ? 'Too long: remove ' + (words - limit + 1) + ' ' + (words - limit + 1 === 1 ? 'word' : 'words') + ' to get this email under ' + limit + ' words.' : '';
      if (over) message.setAttribute('aria-invalid', 'true');
      else message.removeAttribute('aria-invalid');
      if (announce && over !== wasOver) {
        status.textContent = over
          ? 'Day ' + currentDays[index] + ' email is over ' + limit + ' words.'
          : 'Day ' + currentDays[index] + ' email is back under ' + limit + ' words.';
      }
      wasOver = over;
      updateWordCheck();
    }
    message.addEventListener('input', function () { updateCount(true); });
    updateCount(false);
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'copy-button';
    copy.textContent = 'Copy message';
    copy.addEventListener('click', async function () {
      try {
        if (!navigator.clipboard || !navigator.clipboard.writeText) {
          throw new Error('Clipboard unavailable');
        }
        await navigator.clipboard.writeText(message.value);
        status.textContent = 'Day ' + currentDays[index] + ' message copied.' + (message.hasAttribute('aria-invalid') ? ' It is over ' + limit + ' words.' : '');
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
    content.append(header, label, message);
    if (warning) content.append(warning);
    content.append(actions);
    item.append(day, content);
    return item;
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    const company = companyInput.value.trim();
    const gaps = readGaps();
    showGapErrors(gaps.invalid);
    if (!company) {
      companyError.textContent = 'Enter a company name to create your sequence.';
      companyInput.setAttribute('aria-invalid', 'true');
    }
    if (!company || gaps.invalid.length) {
      (!company ? companyInput : gaps.invalid[0]).focus();
      return;
    }
    if (hasEdits() && !window.confirm('Creating a new sequence will replace your edits. Continue?')) return;
    try {
      const tone = form.elements.tone.value;
      const steps = SequenceStudio.createSequence({
        company: company,
        persona: form.elements.persona.value,
        challenge: form.elements.challenge.value,
        product: form.elements.product.value,
        tone: tone,
        gaps: gaps.values
      });
      const fragment = document.createDocumentFragment();
      steps.forEach(function (step, index) { fragment.append(createStep(step, index)); });
      timeline.replaceChildren(fragment);
      updateWordCheck();
      renderSchedule(steps.map(function (step) { return step.day; }));
      originalMessages = steps.map(function (step) { return step.text; });
      document.getElementById('result-company').textContent = company.replace(/\s+/g, ' ');
      document.getElementById('result-tone').textContent = SequenceStudio.toneLabel(tone);
      document.getElementById('empty-state').hidden = true;
      document.getElementById('sequence-result').hidden = false;
      status.textContent = 'Your four-step sequence is ready.';
    } catch (error) {
      status.textContent = 'Could not create the sequence. Check your entries and try again.';
      companyError.textContent = 'Could not create the sequence. Check your entries and try again.';
    }
  });

  renderSchedule(currentDays);
})();
