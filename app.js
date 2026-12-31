(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const text = (id, value) => { if ($(id)) $(id).textContent = value; };
  const on = (id, event, handler) => $(id)?.addEventListener(event, handler);
  const DAY = 86400000, PERIOD = 600 * DAY, UNIT = 1000000000n;
  const KEY = 'burndial.burns.v1';
  const en = (document.body.dataset.lang || document.documentElement.lang).startsWith('en');
  const t = (zh, english) => en ? english : zh;
  const pad = n => String(n).padStart(2, '0');
  const now = () => Math.floor(Date.now() / 1000) * 1000;
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const local = ms => {
    const d = new Date(ms);
    return `${String(d.getFullYear()).padStart(4, '0')}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  };
  const date = ms => local(ms).replace('T', ' ');
  const iso = ms => new Date(ms).toISOString();
  const stamp = ms => iso(ms).replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const elapsed = (burn, at) => Math.max(0, Math.min(PERIOD, at - burn.start));
  const parseAmount = value => {
    const s = String(value).trim();
    if (!/^\d{1,24}(?:\.\d{1,9})?$/.test(s)) return null;
    const [whole, fraction = ''] = s.split('.');
    return BigInt(whole) * UNIT + BigInt(fraction.padEnd(9, '0'));
  };
  const amountError = n => n === null ? t('请输入有效数量，最多 9 位小数。', 'Enter an amount with up to 9 decimals.')
    : n < 500n * UNIT ? t('单笔最低为 500 LGNS。', 'Minimum is 500 LGNS.')
    : n > 84000n * UNIT ? t('超过每日全网总额度 84,000 LGNS。', 'Exceeds the daily network cap of 84,000 LGNS.') : '';
  const decimal = n => {
    const fraction = String(n % UNIT).padStart(9, '0').replace(/0+$/, '');
    return String(n / UNIT) + (fraction ? `.${fraction}` : '');
  };
  const fmt = n => {
    const [w, f] = decimal(n).split('.');
    return w.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f ? `.${f}` : '');
  };
  const divide = (n, d) => (n + d / 2n) / d;
  const vested = (burn, at) => divide(burn.amount * BigInt(elapsed(burn, at)), BigInt(PERIOD));
  const percent = (n, d) => d ? (Number(n * 10000n / d) / 100).toFixed(2) + '%' : '0.00%';
  const setTime = (id, ms, fallback = '—') => {
    const el = $(id);
    if (!el) return;
    el.textContent = ms == null ? fallback : date(ms);
    if (ms == null) el.removeAttribute('datetime');
    else el.dateTime = iso(ms);
  };

  function download(name, content, type) {
    const blob = content instanceof Blob ? content : new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function calendar(events, name) {
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BurnDial//Vesting Calendar//EN', 'CALSCALE:GREGORIAN'];
    events.forEach(({ start, uid, title, repeat }) => {
      lines.push('BEGIN:VEVENT', `UID:${uid}@burndial.org`, `DTSTAMP:${stamp(Date.now())}`,
        `DTSTART:${stamp(start)}`, `DTEND:${stamp(start + 900000)}`, `SUMMARY:${title}`);
      if (repeat) lines.push('RRULE:FREQ=DAILY');
      lines.push('TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'TRIGGER:PT0S', 'ACTION:DISPLAY',
        `DESCRIPTION:${title}`, 'END:VALARM', 'END:VEVENT');
    });
    lines.push('END:VCALENDAR', '');
    download(name, lines.join('\r\n'), 'text/calendar;charset=utf-8');
  }

  text('local-timezone', zone);
  const nextReset = () => (Math.floor(Date.now() / DAY) + 1) * DAY;
  function tick() {
    const target = nextReset();
    const seconds = Math.max(0, Math.ceil((target - Date.now()) / 1000));
    text('countdown', [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(pad).join(':'));
    setTime('next-reset', target);
    if ($('next-reset')) $('next-reset').textContent = `${date(target)} · ${zone}`;
  }
  if ($('countdown') || $('next-reset')) {
    tick();
    setInterval(tick, 1000);
  }
  on('reset-ics', 'click', () => calendar([{
    start: nextReset(), uid: 'polygon-lgns-daily-reset', title: 'LGNS daily reset - UTC 00:00', repeat: true
  }], 'BurnDial-reset.ics'));

  if ($('quota-form')) $('quota-form').noValidate = true;
  on('quota-form', 'submit', e => {
    e.preventDefault();
    const n = parseAmount($('quota-amount').value);
    const error = amountError(n);
    $('quota-amount').setAttribute('aria-invalid', String(!!error));
    text('quota-result', error || t(`${fmt(n)} LGNS 符合数量范围，实时剩余额度未知。`,
      `${fmt(n)} LGNS is within the limits. Live availability is unknown.`));
  });
  on('quota-amount', 'input', () => {
    text('quota-result', '');
    $('quota-amount').removeAttribute('aria-invalid');
  });

  document.querySelectorAll('[data-copy-target]').forEach(button => {
    button.addEventListener('click', async () => {
      const target = $(button.dataset.copyTarget);
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.textContent.trim());
        text('copy-status', t('已复制地址。', 'Address copied.'));
      } catch {
        const range = document.createRange();
        range.selectNodeContents(target);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        let copied = false;
        try { copied = document.execCommand('copy'); } catch {}
        text('copy-status', copied ? t('已复制地址。', 'Address copied.') : t('地址已选中，请手动复制。', 'Address selected. Copy manually.'));
      }
    });
  });

  if (!$('burn-form')) return;

  let burns = [], selected = 0, editing = -1, demo = false, live = true, at = now();
  const current = () => burns[selected];
  const status = message => text('form-status', message);
  const validStart = ms => Number.isSafeInteger(ms) && ms >= -62135596800000 && ms + PERIOD < 253402300800000;
  const storageWarning = t('浏览器存储不可用，记录仅在本页暂存。', 'Storage unavailable. Records are temporary.');
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(burns.map(b => ({ amount: decimal(b.amount), start: b.start }))));
      return true;
    } catch {
      status(storageWarning);
      return false;
    }
  }
  function loadDemo() {
    at = now();
    burns = [{ amount: 600n * UNIT, start: at - 150 * DAY }, { amount: 1200n * UNIT, start: at - 30 * DAY }];
    demo = true;
    live = false;
    selected = 0;
    status(t('示例试算 · 两笔合计 210 DAI。添加个人记录将替换示例。', 'Demo · 210 DAI total. Adding a record replaces the demo.'));
  }
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) loadDemo();
    else {
      const rows = JSON.parse(raw);
      if (!Array.isArray(rows)) throw new Error();
      burns = rows.map(b => ({ amount: parseAmount(b.amount), start: b.start }))
        .filter(b => !amountError(b.amount) && validStart(b.start));
      if (burns.length !== rows.length) status(t('部分本地记录无效，已跳过。', 'Invalid local records were skipped.'));
    }
  } catch {
    status(t('无法读取本地记录，请检查浏览器存储设置。', 'Unable to read local records.'));
  }

  const form = $('burn-form'), slider = $('day-slider'), grid = $('grid-cells');
  form.noValidate = true;
  $('start-time').value = local(now());
  const submitLabel = $('add-burn').lastChild;
  const originalLabel = submitLabel.textContent;
  const cancelEdit = document.createElement('button');
  cancelEdit.type = 'button';
  cancelEdit.className = 'button text-button';
  cancelEdit.textContent = t('取消编辑', 'Cancel edit');
  cancelEdit.hidden = true;
  $('add-burn').after(cancelEdit);

  function resetForm() {
    editing = -1;
    cancelEdit.hidden = true;
    submitLabel.textContent = originalLabel;
    $('amount').value = '';
    $('start-time').value = local(now());
    $('amount-error').hidden = true;
    $('amount').removeAttribute('aria-invalid');
    $('start-time').setCustomValidity('');
  }
  cancelEdit.addEventListener('click', () => { resetForm(); status(''); });
  on('amount', 'input', () => {
    $('amount-error').hidden = true;
    $('amount').removeAttribute('aria-invalid');
  });
  on('start-time', 'input', () => $('start-time').setCustomValidity(''));

  const cells = [];
  if (grid) {
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < 600; i++) {
      const cell = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      cell.setAttribute('cx', 10 + i % 30 * 20);
      cell.setAttribute('cy', 10 + Math.floor(i / 30) * 20);
      cell.setAttribute('r', '6.6');
      cell.setAttribute('fill', '#E96435');
      cell.setAttribute('pointer-events', 'none');
      cell.dataset.day = i + 1;
      fragment.append(cell);
      cells.push(cell);
    }
    grid.replaceChildren(fragment);
  }

  function inspect(day) {
    const b = current();
    day = Math.max(1, Math.min(600, Math.round(day) || 1));
    if (slider) slider.value = day;
    text('selected-day', day);
    const cursor = $('grid-cursor');
    if (cursor) {
      cursor.setAttribute('visibility', b ? 'visible' : 'hidden');
      cursor.setAttribute('x', 1 + (day - 1) % 30 * 20);
      cursor.setAttribute('y', 1 + Math.floor((day - 1) / 30) * 20);
    }
    setTime('day-date', b ? b.start + day * DAY : null, t('选择时间票后查看日期', 'Select a ticket to inspect a date'));
    text('day-value', b ? fmt(divide(b.amount * BigInt(day), 600n)) : '—');
  }
  on('day-slider', 'input', e => inspect(Number(e.target.value)));
  on('vesting-grid', 'click', e => {
    if (!current()) return;
    const svg = $('vesting-grid'), matrix = svg.getScreenCTM();
    if (!matrix) return;
    const p = svg.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    const { x, y } = p.matrixTransform(matrix.inverse());
    if (x >= 0 && x < 600 && y >= 0 && y < 400) inspect(Math.floor(y / 20) * 30 + Math.floor(x / 20) + 1);
  });

  function renderProgress(resetDay = false) {
    const b = current(), ms = b ? elapsed(b, at) : 0, days = ms / DAY;
    const whole = Math.floor(days);
    if ($('ticket-day')) {
      const small = document.createElement('small');
      small.textContent = t('/ 600 天', '/ 600 days');
      $('ticket-day').replaceChildren(`${whole} `, small);
    }
    text('ticket-number', `Nº ${String(b ? selected + 1 : 0).padStart(3, '0')}`);
    text('ticket-percent', percent(BigInt(ms), BigInt(PERIOD)));
    setTime('ticket-start', b?.start);
    setTime('ticket-end', b ? b.start + PERIOD : null);
    $('dial-progress')?.setAttribute('stroke-dasharray', `${days} 600`);
    $('dial-hand')?.setAttribute('transform', `rotate(${days * 0.6} 120 120)`);
    cells.forEach((cell, i) => {
      const opacity = i < whole ? '1' : i === whole && days > whole ? String(0.25 + (days - whole) * 0.75) : '0';
      if (cell.getAttribute('opacity') !== opacity) cell.setAttribute('opacity', opacity);
    });
    if (slider) slider.disabled = !b;
    if ($('vesting-grid')) $('vesting-grid').style.cursor = b ? 'crosshair' : 'default';
    if (resetDay) inspect(Math.max(1, Math.ceil(days)));
    let total = 0n, weighted = 0n, end = null;
    burns.forEach(row => {
      total += row.amount;
      weighted += row.amount * BigInt(elapsed(row, at));
      end = Math.max(end ?? -Infinity, row.start + PERIOD);
    });
    const value = divide(weighted, BigInt(PERIOD));
    const ratio = percent(weighted, total * BigInt(PERIOD));
    text('total-burned', fmt(total));
    text('total-vested', fmt(value));
    text('total-remaining', fmt(total - value));
    text('portfolio-percent', ratio);
    if ($('portfolio-progress')) $('portfolio-progress').value = parseFloat(ratio);
    setTime('portfolio-end', end);
  }

  function render() {
    const list = $('burn-list'), select = $('burn-select');
    selected = Math.max(0, Math.min(selected, burns.length - 1));
    text('burn-count', burns.length);
    if ($('empty-state')) $('empty-state').hidden = !!burns.length;
    list?.replaceChildren();
    select?.replaceChildren();
    if (select && !burns.length) select.add(new Option(t('等待添加记录', 'No records'), ''));
    burns.forEach((b, i) => {
      const label = `${demo ? t('示例 · ', 'Demo · ') : ''}${fmt(b.amount)} LGNS`;
      select?.add(new Option(`${i + 1} · ${label} · ${local(b.start).slice(0, 10)}`, String(i)));
      if (!list || !$('burn-row-template')) return;
      const row = $('burn-row-template').content.firstElementChild.cloneNode(true);
      row.dataset.index = i;
      row.classList.toggle('is-active', i === selected);
      row.querySelector('[data-field="amount"]').textContent = label;
      const time = row.querySelector('[data-field="start"]');
      time.textContent = date(b.start);
      time.dateTime = iso(b.start);
      row.querySelector('[data-action="select"]').setAttribute('aria-pressed', String(i === selected));
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'button text-button edit-burn';
      edit.dataset.action = 'edit';
      edit.textContent = t('编辑', 'Edit');
      edit.style.cssText = 'min-width:44px;min-height:44px;padding-inline:6px';
      const remove = row.querySelector('[data-action="remove"]');
      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex;align-items:center;flex-shrink:0';
      actions.append(edit, remove);
      row.append(actions);
      list.append(row);
    });
    if (select) select.value = burns.length ? String(selected) : '';
    for (const id of ['burn-select', 'clear-burns', 'export-csv', 'export-ics', 'share-ticket', 'print-ticket']) {
      if ($(id)) $(id).disabled = !burns.length;
    }
    if ($('as-of')) $('as-of').value = local(at);
    text('export-status', '');
    renderProgress(true);
  }

  on('burn-form', 'submit', e => {
    e.preventDefault();
    const amount = parseAmount($('amount').value), error = amountError(amount);
    text('amount-error', error);
    $('amount-error').hidden = !error;
    $('amount').setAttribute('aria-invalid', String(!!error));
    if (error) return $('amount').focus();
    const input = $('start-time'), start = new Date(input.value).getTime();
    input.setCustomValidity('');
    if (!validStart(start) || local(start).slice(0, 16) !== input.value.slice(0, 16)) {
      input.setCustomValidity(t('请输入有效的当地起算时间。', 'Enter a valid local start time.'));
      return input.reportValidity();
    }
    if (!input.reportValidity()) return;
    const isEdit = editing >= 0;
    if (demo && !isEdit) { burns = []; live = true; }
    demo = false;
    if (live) at = now();
    selected = isEdit ? editing : burns.length;
    burns[selected] = { amount, start };
    resetForm();
    if (save()) status(isEdit ? t('记录已更新。', 'Record updated.') : t('已保存至本机。', 'Saved locally.'));
    render();
  });

  on('burn-list', 'click', e => {
    const button = e.target.closest('[data-action]');
    if (!button) return;
    const i = Number(button.closest('[data-index]').dataset.index), b = burns[i];
    if (!b) return;
    if (button.dataset.action === 'edit') {
      editing = selected = i;
      $('amount').value = decimal(b.amount);
      $('start-time').value = local(b.start);
      $('amount-error').hidden = true;
      $('start-time').setCustomValidity('');
      submitLabel.textContent = t('保存修改', 'Save changes');
      cancelEdit.hidden = false;
      status(demo ? t('保存后，示例将成为本地记录。', 'Saving converts the demo to local records.') : '');
      render();
      $('amount').focus();
      return;
    }
    if (button.dataset.action === 'remove') {
      resetForm();
      burns.splice(i, 1);
      if (selected > i) selected--;
      if (!burns.length) demo = false;
      if (demo || save()) status(t('已移除记录。', 'Record removed.'));
    } else selected = i;
    render();
  });
  on('burn-select', 'change', e => { selected = Number(e.target.value); render(); });
  on('load-demo', 'click', () => {
    if (!demo && burns.length && !window.confirm(t('载入示例将替换当前记录，是否继续？', 'Replace current records with the demo?'))) return;
    resetForm();
    loadDemo();
    save();
    render();
  });
  on('clear-burns', 'click', () => $('clear-dialog').showModal());
  on('confirm-clear', 'click', e => {
    e.preventDefault();
    $('clear-dialog').close();
    burns = [];
    selected = 0;
    demo = false;
    live = true;
    at = now();
    resetForm();
    if (save()) status(t('已清空本地记录。', 'Local records cleared.'));
    render();
  });

  function project() {
    const input = $('as-of'), ms = new Date(input.value).getTime();
    input.setCustomValidity('');
    if (!Number.isFinite(ms) || local(ms).slice(0, 16) !== input.value.slice(0, 16)) {
      input.setCustomValidity(t('请输入有效的当地查询时间。', 'Enter a valid local date and time.'));
      return;
    }
    live = false;
    at = ms;
    renderProgress(true);
  }
  on('as-of', 'input', project);
  on('as-of', 'change', () => { project(); $('as-of').reportValidity(); });
  on('use-now', 'click', () => {
    live = true;
    at = now();
    $('as-of').setCustomValidity('');
    $('as-of').value = local(at);
    renderProgress(true);
  });
  setInterval(() => {
    if (!live || document.hidden || document.activeElement === $('as-of') || $('share-dialog')?.open) return;
    at = now();
    if ($('as-of')) $('as-of').value = local(at);
    renderProgress();
  }, 1000);

  on('export-csv', 'click', () => {
    if (!burns.length) return;
    const rows = [['Record', 'LGNS', 'Start UTC', 'As of UTC', 'Elapsed seconds', 'Vested book DAI', 'Remaining book DAI', 'Completion UTC']];
    burns.forEach((b, i) => {
      const value = vested(b, at);
      rows.push([i + 1, decimal(b.amount), iso(b.start), iso(at), elapsed(b, at) / 1000,
        decimal(value), decimal(b.amount - value), iso(b.start + PERIOD)]);
    });
    download('BurnDial-records.csv', '\uFEFF' + rows.map(row => row.join(',')).join('\r\n') + '\r\n', 'text/csv;charset=utf-8');
    text('export-status', t('CSV 已生成，包含个人金额与 UTC 时间。', 'CSV generated with amounts and UTC timestamps.'));
  });
  on('export-ics', 'click', () => {
    if (!burns.length) return;
    calendar(burns.map((b, i) => ({
      start: b.start + PERIOD, uid: `vesting-${b.start}-${i}`, title: `BurnDial - 600 days complete #${i + 1}`
    })), 'BurnDial-completion.ics');
    text('export-status', t('已生成全部预计完成日提醒，不含金额。', 'Completion reminders generated without amounts.'));
  });
  on('print-ticket', 'click', () => window.print());

  function drawShare() {
    const canvas = $('share-canvas'), b = current();
    if (!canvas || !b) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const days = elapsed(b, at) / DAY, show = $('share-show-amount').checked;
    const ink = '#172338', paper = '#F5F0E6', orange = '#E96435', green = '#397D72';
    const write = (s, x, y, size, color = ink, family = 'sans-serif') => {
      ctx.fillStyle = color;
      ctx.font = `600 ${size}px ${family}`;
      ctx.fillText(s, x, y, 920);
    };
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 1080, 1620);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(42, 42, 996, 1536);
    write('燃历  BurnDial', 85, 139, 55, ink, 'serif');
    write('POLYGON 137  /  ANUBIS 6714', 86, 196, 26, green, 'monospace');
    write(t('600 天归属时间票', '600-day vesting ticket'), 85, 305, 68, ink, 'serif');
    write(`${Math.floor(days)} / 600`, 85, 425, 82, orange, 'monospace');
    write(percent(BigInt(elapsed(b, at)), BigInt(PERIOD)), 670, 418, 52, green, 'monospace');
    for (let i = 0; i < 600; i++) {
      ctx.beginPath();
      ctx.arc(105 + i % 30 * 30, 490 + Math.floor(i / 30) * 30, 9.5, 0, Math.PI * 2);
      if (i < Math.floor(days)) {
        ctx.fillStyle = orange;
        ctx.fill();
      } else {
        ctx.lineWidth = 2;
        ctx.strokeStyle = i < days ? orange : '#B8B8AD';
        ctx.stroke();
      }
    }
    ctx.setLineDash([8, 10]);
    ctx.strokeStyle = green;
    ctx.beginPath();
    ctx.moveTo(85, 1115);
    ctx.lineTo(995, 1115);
    ctx.stroke();
    ctx.setLineDash([]);
    write(`${t('起算', 'Start')}  ${date(b.start)}`, 85, 1183, 34, ink, 'monospace');
    write(`${t('完成', 'End')}  ${date(b.start + PERIOD)}`, 85, 1242, 34, ink, 'monospace');
    write(`${t('截至', 'As of')}  ${date(at)} · ${zone}`, 85, 1303, 27, green, 'monospace');
    write(show ? `${fmt(b.amount)} LGNS · ${fmt(vested(b, at))} DAI ${t('账面值', 'book value')}`
      : t('个人金额已隐藏', 'Amounts hidden'), 85, 1385, 36, ink);
    write(t('理论归属进度，不代表链上可领取余额或市价。', 'Estimated vesting only. Verify actual balances on-chain.'), 85, 1461, 26, green);
    write('burndial.org', 85, 1531, 34, ink, 'monospace');
  }

  on('share-ticket', 'click', () => {
    if (!current()) return;
    $('share-show-amount').checked = false;
    text('share-status', '');
    drawShare();
    $('share-dialog').showModal();
  });
  on('share-show-amount', 'change', () => { text('share-status', ''); drawShare(); });
  on('share-dialog', 'close', () => {
    $('share-show-amount').checked = false;
    drawShare();
  });
  on('save-share', 'click', () => {
    drawShare();
    $('share-canvas').toBlob(blob => {
      if (!blob) return text('share-status', t('图片生成失败，请重试。', 'Image generation failed. Try again.'));
      download('BurnDial-ticket.png', blob, 'image/png');
      text('share-status', t('图片已生成，可保存后分享到微信。', 'Image ready to save and share.'));
    }, 'image/png');
  });

  render();
})();