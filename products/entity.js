(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const num = (id, fallback = 0) => {
    const el = typeof id === 'string' ? $(id) : id;
    const v = parseFloat(el?.value ?? '');
    return Number.isFinite(v) ? v : fallback;
  };
  const setText = (id, v) => { const el = $(id); if (el) el.textContent = v; };
  const pad = n => String(n).padStart(2, '0');
  const fmtInt = n => Number.isFinite(n) ? Math.round(n).toLocaleString('zh-CN') : '—';
  const fmtNum = (n, d = 2) => Number.isFinite(n)
    ? n.toLocaleString('zh-CN', { maximumFractionDigits: d, minimumFractionDigits: d > 0 && Math.abs(n) < 100 ? Math.min(d, 2) : 0 })
    : '—';
  const fmtCompact = n => {
    if (!Number.isFinite(n)) return '—';
    const abs = Math.abs(n);
    const sign = n < 0 ? '-' : '';
    if (abs >= 1e12) return `${sign}${(abs / 1e12).toFixed(2)}T`;
    if (abs >= 1e9) return `${sign}${(abs / 1e9).toFixed(2)}B`;
    if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(2)}M`;
    if (abs >= 1e4) return `${sign}${(abs / 1e3).toFixed(1)}K`;
    return `${sign}${abs.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`;
  };
  const fmtUsd = n => {
    if (!Number.isFinite(n)) return '—';
    const sign = n < 0 ? '-' : '';
    const abs = Math.abs(n);
    if (abs >= 1e6) return `${sign}$${fmtCompact(abs)}`;
    if (abs >= 100) return `${sign}$${abs.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`;
    if (abs >= 1) return `${sign}$${abs.toFixed(2)}`;
    if (abs >= 0.01) return `${sign}$${abs.toFixed(4)}`;
    return `${sign}$${abs.toFixed(6)}`;
  };

  // Official Anubis RPC priority list (strict official-first; rpc.ailgns.dev strictly last backup)
  const ANUBIS_RPCS = [
    { name: 'Anubis 官方主节点', url: 'https://rpc.anubispace.org', role: '官方首选 #1' },
    { name: 'Anubis 官方节点 #4', url: 'https://rpc4.anubispace.org', role: '官方备选 #2' },
    { name: 'Anubis 官方节点 #2', url: 'https://rpc2.anubispace.org', role: '官方备选 #3' },
    { name: 'Anubis 官方节点 #3', url: 'https://rpc3.anubispace.org', role: '官方备选 #4' },
    { name: '社区备用节点', url: 'https://rpc.ailgns.dev', role: '末位兜底 #5' }
  ];

  async function fetchLlamaPrice(key) {
    if (!key) return null;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4500);
    try {
      const res = await fetch(`https://coins.llama.fi/prices/current/${encodeURIComponent(key)}`, { signal: ctrl.signal, cache: 'no-store' });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.coins?.[key]?.price ?? null;
    } catch {
      return null;
    } finally {
      clearTimeout(t);
    }
  }

  async function probeAnubisRpc() {
    const logs = [];
    let active = null;
    for (const node of ANUBIS_RPCS) {
      const started = performance.now();
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3500);
      try {
        const res = await fetch(node.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify([
            { jsonrpc: '2.0', method: 'eth_blockNumber', params: [], id: 1 },
            { jsonrpc: '2.0', method: 'eth_gasPrice', params: [], id: 2 }
          ]),
          signal: ctrl.signal
        });
        const ms = Math.round(performance.now() - started);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const payload = await res.json();
        const arr = Array.isArray(payload) ? payload : [payload];
        const blkHex = arr.find(x => x.id === 1)?.result;
        const gasHex = arr.find(x => x.id === 2)?.result;
        if (!blkHex) throw new Error('empty');
        const item = { ...node, ok: true, ms, block: parseInt(blkHex, 16), gasGwei: gasHex ? parseInt(gasHex, 16) / 1e9 : 0 };
        logs.push(item);
        if (!active) { active = item; break; }
      } catch {
        logs.push({ ...node, ok: false, ms: Math.round(performance.now() - started), block: null, gasGwei: null });
      } finally {
        clearTimeout(timer);
      }
    }
    return { active, logs };
  }

  function nextBeijingHour(hour, minute = 0) {
    const offsetMs = 8 * 3600 * 1000;
    const nowMs = Date.now();
    const bj = new Date(nowMs + offsetMs);
    let target = Date.UTC(bj.getUTCFullYear(), bj.getUTCMonth(), bj.getUTCDate(), hour, minute, 0, 0) - offsetMs;
    if (target <= nowMs) target += 86400000;
    return target;
  }

  function formatCountdown(msLeft) {
    const sec = Math.max(0, Math.floor(msLeft / 1000));
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return d > 0 ? `${d}天 ${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}:${pad(s)}`;
  }

  function icsStamp(ms) {
    return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  }

  function downloadIcs(events, filename) {
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//BurnDial//Mega Calendar//ZH',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH'
    ];
    events.forEach(ev => {
      const startMs = ev.startMs;
      const endMs = ev.endMs || (startMs + 15 * 60 * 1000);
      const safeTitle = String(ev.title || 'BurnDial Event').replace(/[\r\n,;]/g, ' ');
      const safeDesc = String(ev.desc || 'BurnDial 燃历提醒 · https://burndial.org/products/').replace(/[\r\n]/g, '\\n');
      lines.push(
        'BEGIN:VEVENT',
        `UID:${String(ev.uid || Date.now()).replace(/[^a-zA-Z0-9._-]/g, '')}@burndial.org`,
        `DTSTAMP:${icsStamp(Date.now())}`,
        `DTSTART:${icsStamp(startMs)}`,
        `DTEND:${icsStamp(endMs)}`,
        `SUMMARY:${safeTitle}`,
        `DESCRIPTION:${safeDesc}`
      );
      if (ev.rrule) lines.push(`RRULE:${ev.rrule}`);
      lines.push(
        'BEGIN:VALARM',
        'TRIGGER:-PT10M',
        'ACTION:DISPLAY',
        `DESCRIPTION:${safeTitle}`,
        'END:VALARM',
        'END:VEVENT'
      );
    });
    lines.push('END:VCALENDAR', '');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 25000);
  }

  // =========================================================================
  // GLOBAL 126-ENTITY INSTANT SEARCH & SUB-PORTAL LOCAL FILTER
  // =========================================================================
  let cachedIndex = null;
  async function loadSearchIndex() {
    if (cachedIndex) return cachedIndex;
    try {
      const res = await fetch('/products/entity-search-index.json', { cache: 'default' });
      if (!res.ok) return [];
      cachedIndex = await res.json();
      return cachedIndex;
    } catch {
      return [];
    }
  }

  function initGlobalSearch() {
    const inputs = Array.from(document.querySelectorAll('[data-global-search-input]'));
    inputs.forEach(input => {
      const shell = input.closest('[data-global-search]');
      const out = shell?.querySelector('[data-global-search-results]');
      if (!out) return;

      async function renderMatches() {
        const q = input.value.trim().toLowerCase();
        if (!q) {
          out.hidden = true;
          out.innerHTML = '';
          return;
        }
        const items = await loadSearchIndex();
        const tokens = q.split(/\s+/).filter(Boolean);
        const matches = items.filter(it => {
          const hay = `${it.ticker} ${it.name} ${it.slug} ${it.portalName} ${it.portalShort} ${it.keywords || ''}`.toLowerCase();
          return tokens.every(tok => hay.includes(tok));
        }).slice(0, 14);

        out.hidden = false;
        if (!matches.length) {
          out.innerHTML = `<div class="gs-empty">未找到包含“${esc(input.value)}”的实体页，可尝试搜 ARB、SUI、ETH、LGNS、MetaMask、女巫、11:59 或 <a href="/products/directory/">浏览全部 126 实体总索引 →</a></div>`;
          return;
        }
        out.innerHTML = matches.map(m => `
          <a class="gs-item" href="${esc(m.url)}">
            <span class="gs-item-main"><span class="gs-ticker">${esc(m.ticker)}</span><span class="gs-title">${esc(m.name)}</span></span>
            <span class="gs-portal">${esc(m.portalShort)} →</span>
          </a>`).join('');
      }

      input.addEventListener('focus', () => { loadSearchIndex(); });
      input.addEventListener('input', renderMatches);
      input.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
          input.value = '';
          out.hidden = true;
          out.innerHTML = '';
        } else if (e.key === 'Enter') {
          const first = out.querySelector('a.gs-item');
          if (first) {
            e.preventDefault();
            window.location.href = first.getAttribute('href');
          }
        }
      });
    });

    // Sub-portal local entity directory filter
    const subInput = $('sub-entity-search');
    const subCards = Array.from(document.querySelectorAll('[data-sub-entity-card]'));
    if (subInput && subCards.length) {
      subInput.addEventListener('input', () => {
        const q = subInput.value.trim().toLowerCase();
        let shown = 0;
        subCards.forEach(card => {
          const ok = !q || card.textContent.toLowerCase().includes(q);
          card.hidden = !ok;
          if (ok) shown++;
        });
        setText('sub-entity-count', `显示 ${shown} / ${subCards.length} 个独立实体档案`);
      });
    }

    // Full Atlas Directory page (/products/directory/)
    const dirCards = Array.from(document.querySelectorAll('[data-dir-card]'));
    const dirChips = Array.from(document.querySelectorAll('[data-dir-portal]'));
    const dirSearch = $('dir-search');
    if (dirCards.length && (dirChips.length || dirSearch)) {
      let activePortal = 'all';
      function filterDir() {
        const q = (dirSearch?.value || '').trim().toLowerCase();
        let shown = 0;
        dirCards.forEach(card => {
          const okPortal = activePortal === 'all' || card.dataset.portal === activePortal;
          const okQ = !q || card.textContent.toLowerCase().includes(q);
          card.hidden = !(okPortal && okQ);
          if (okPortal && okQ) shown++;
        });
        setText('dir-count', `当前显示 ${shown} / ${dirCards.length} 个深度实体页`);
      }
      dirChips.forEach(btn => {
        btn.addEventListener('click', () => {
          activePortal = btn.dataset.dirPortal;
          dirChips.forEach(b => {
            const act = b === btn;
            b.classList.toggle('is-active', act);
            b.setAttribute('aria-pressed', String(act));
          });
          filterDir();
        });
      });
      dirSearch?.addEventListener('input', filterDir);
      filterDir();
    }
  }

  // =========================================================================
  // ENTITY-PAGE INTERACTIVE ENGINES (10 TYPES × 126 ENTITIES)
  // =========================================================================
  function initUnlockEntity(cfg) {
    function calc() {
      const price = Math.max(0, num('en-price', cfg.price));
      const circ = Math.max(1, num('en-circ', cfg.circSupply));
      const cliff = Math.max(0, num('en-cliff', cfg.cliff));
      const linear = Math.max(0, num('en-linear', cfg.linear));
      const days = clamp(Math.round(num('en-days', cfg.linearDays || 30)), 1, 600);
      const vol = Math.max(1, num('en-vol', cfg.vol24h));
      const sellRatio = clamp(num('en-sell', cfg.sellRatio || 35), 5, 100) / 100;
      setText('en-sell-val', `${Math.round(sellRatio * 100)}%`);

      const totalTokens = cliff + linear;
      const pct = (totalTokens / circ) * 100;
      const totalUsd = totalTokens * price;
      const dailyTokens = cliff / Math.min(days, 30) + linear / days;
      const dailySellUsd = (totalUsd * sellRatio) / Math.min(days, 30);
      const absorbDays = (totalUsd * sellRatio) / vol;
      const risk = pct >= 3 ? '高抛压 (≥3%)' : pct >= 1.2 ? '中抛压 (1.2–3%)' : '温和释放 (<1.2%)';

      setText('en-kpi-pct', `${pct.toFixed(2)}%`);
      setText('en-kpi-risk', risk);
      setText('en-kpi-usd', fmtUsd(totalUsd));
      setText('en-kpi-daily', `${fmtCompact(dailyTokens)} / 天`);
      setText('en-kpi-daily-usd', `按 ${Math.round(sellRatio * 100)}% 抛售 ≈ ${fmtUsd(dailySellUsd)}/天`);
      setText('en-kpi-absorb', `${absorbDays.toFixed(2)} 天`);
      setText('en-kpi-absorb-sub', absorbDays > 1 ? '需超 1 天全网成交量消化，警惕流动性冲击' : '24h 现货流动性基本可承接');

      const svg = $('en-chart');
      if (svg) {
        const w = 600, h = 190, padL = 48, padR = 14, padT = 18, padB = 28;
        const innerW = w - padL - padR, innerH = h - padT - padB;
        const dailyLin = linear / days;
        const series = [];
        for (let d = 1; d <= 30; d++) {
          series.push(((d === 1 ? cliff : 0) + (d <= days ? dailyLin : 0)) * price);
        }
        const maxV = Math.max(1, ...series);
        const bw = innerW / 30 - 3;
        const rects = series.map((v, i) => {
          const bh = Math.max(2, (v / maxV) * innerH);
          const x = padL + i * (innerW / 30) + 1.5;
          const y = padT + innerH - bh;
          return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${i === 0 && cliff > 0 ? '#E96435' : '#397D72'}" opacity="0.9"/>`;
        }).join('');
        svg.innerHTML = `
          <line x1="${padL}" y1="${padT + innerH}" x2="${w - padR}" y2="${padT + innerH}" stroke="#CBBFA7"/>
          <line x1="${padL}" y1="${padT}" x2="${w - padR}" y2="${padT}" stroke="#E5DEC9" stroke-dasharray="3 3"/>
          <text x="${padL - 6}" y="${padT + 4}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">${esc(fmtUsd(maxV))}</text>
          <text x="${padL - 6}" y="${padT + innerH}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">$0</text>
          ${rects}
          <text x="${padL}" y="${h - 8}" font-size="10" fill="#596273" font-family="monospace">Day 1</text>
          <text x="${padL + innerW / 2}" y="${h - 8}" text-anchor="middle" font-size="10" fill="#596273" font-family="monospace">Day 15</text>
          <text x="${w - padR}" y="${h - 8}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">Day 30</text>`;
      }
    }
    ['en-price', 'en-circ', 'en-cliff', 'en-linear', 'en-days', 'en-vol', 'en-sell'].forEach(id => $(id)?.addEventListener('input', calc));
    calc();
    fetchLlamaPrice(cfg.llama).then(p => {
      if (!p || !$('en-price')) return;
      $('en-price').value = Number(p.toPrecision(4));
      calc();
      const b = $('en-live-badge');
      if (b) { b.classList.add('is-live'); b.innerHTML = `<span class="dot" aria-hidden="true"></span>已同步 DefiLlama 实时现货价 ${fmtUsd(p)}`; }
    });
  }

  function initBurnEntity(cfg) {
    function calc() {
      const supply = Math.max(1000, num('en-supply', cfg.supply));
      const burnYr = Math.max(0, num('en-burn', cfg.annualBurn));
      const issueYr = Math.max(0, num('en-issue', cfg.annualIssue));
      const lgnsDaily = clamp(num('en-lgns-daily', cfg.lgnsDailyDefault || 42000), 500, 84000);
      const years = clamp(Math.round(num('en-years', cfg.yearsDefault || 3)), 1, 5);
      setText('en-lgns-val', `${fmtInt(lgnsDaily)} LGNS / 天`);
      setText('en-years-val', `${years} 年`);

      const netDelta = issueYr - burnYr;
      const netPct = (netDelta / supply) * 100;
      const lgnsAnnual = lgnsDaily * 365;
      const lgnsPct = -(lgnsAnnual / 120000000) * 100;

      setText('en-kpi-burn', `${fmtCompact(burnYr)} / 年`);
      setText('en-kpi-net', `${netPct > 0 ? '+' : ''}${netPct.toFixed(2)}% / 年`);
      setText('en-kpi-state', netPct < 0 ? '净通缩（年销毁 > 年增发）' : netPct === 0 ? '供给恒定平衡' : '温和净通胀（增发 > 销毁）');
      setText('en-kpi-lgns', `${lgnsPct.toFixed(2)}% / 年`);
      setText('en-kpi-lgns-sub', `日限利用率 ${((lgnsDaily / 84000) * 100).toFixed(1)}% · 年烧 ${fmtCompact(lgnsAnnual)}`);

      const svg = $('en-chart');
      if (svg) {
        const w = 600, h = 215, padL = 48, padR = 24, padT = 20, padB = 32;
        const innerW = w - padL - padR, innerH = h - padT - padB;
        const steps = years * 4;
        const targetPts = [], lgnsPts = [];
        let minV = 95, maxV = 105;
        for (let i = 0; i <= steps; i++) {
          const t = (i / steps) * years;
          const v1 = clamp(100 * Math.pow(Math.max(0.1, 1 + netPct / 100), t), 15, 160);
          const v2 = clamp(100 * Math.pow(Math.max(0.1, 1 + lgnsPct / 100), t), 15, 160);
          targetPts.push({ t, v: v1 });
          lgnsPts.push({ t, v: v2 });
          minV = Math.min(minV, v1, v2);
          maxV = Math.max(maxV, v1, v2);
        }
        minV = Math.floor(minV / 5) * 5;
        maxV = Math.ceil(maxV / 5) * 5;
        const span = Math.max(10, maxV - minV);
        const px = t => padL + (t / years) * innerW;
        const py = v => padT + innerH - ((v - minV) / span) * innerH;
        const path = pts => pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${px(p.t).toFixed(1)},${py(p.v).toFixed(1)}`).join(' ');
        const y100 = py(100);
        const p1 = targetPts[targetPts.length - 1], p2 = lgnsPts[lgnsPts.length - 1];
        svg.innerHTML = `
          <line x1="${padL}" y1="${y100.toFixed(1)}" x2="${w - padR}" y2="${y100.toFixed(1)}" stroke="#A48650" stroke-dasharray="4 4"/>
          <line x1="${padL}" y1="${padT + innerH}" x2="${w - padR}" y2="${padT + innerH}" stroke="#CBBFA7"/>
          <text x="${padL - 6}" y="${padT + 5}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">${maxV}</text>
          <text x="${padL - 6}" y="${y100.toFixed(1)}" text-anchor="end" font-size="10" fill="#856A3C" font-family="monospace">100</text>
          <text x="${padL - 6}" y="${padT + innerH}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">${minV}</text>
          <path d="${path(targetPts)}" fill="none" stroke="#397D72" stroke-width="3" stroke-linecap="round"/>
          <path d="${path(lgnsPts)}" fill="none" stroke="#E96435" stroke-width="3" stroke-linecap="round"/>
          <circle cx="${px(p1.t).toFixed(1)}" cy="${py(p1.v).toFixed(1)}" r="4.5" fill="#397D72"/>
          <circle cx="${px(p2.t).toFixed(1)}" cy="${py(p2.v).toFixed(1)}" r="4.5" fill="#E96435"/>
          <text x="${px(p1.t) - 6}" y="${Math.max(padT + 12, py(p1.v) - 8).toFixed(1)}" text-anchor="end" font-size="11" font-weight="700" fill="#256157" font-family="monospace">${esc(cfg.ticker)} ${p1.v.toFixed(1)}</text>
          <text x="${px(p2.t) - 6}" y="${Math.min(padT + innerH - 6, py(p2.v) + 15).toFixed(1)}" text-anchor="end" font-size="11" font-weight="700" fill="#AD3E19" font-family="monospace">LGNS ${p2.v.toFixed(1)}</text>
          <text x="${padL}" y="${h - 8}" font-size="10" fill="#596273" font-family="monospace">Year 0 (=100)</text>
          <text x="${w - padR}" y="${h - 8}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">Year ${years}</text>`;
      }
    }
    ['en-supply', 'en-burn', 'en-issue', 'en-lgns-daily', 'en-years'].forEach(id => $(id)?.addEventListener('input', calc));
    calc();
    fetchLlamaPrice(cfg.llama).then(p => {
      if (!p) return;
      const b = $('en-live-badge');
      if (b) { b.classList.add('is-live'); b.innerHTML = `<span class="dot" aria-hidden="true"></span>DefiLlama 实时现货参考：${esc(cfg.ticker)} ${fmtUsd(p)}`; }
    });
  }

  function initRoiEntity(cfg) {
    function calc() {
      const supply = Math.max(1, num('en-supply', cfg.supply));
      const seed = Math.max(0.000001, num('en-seed', cfg.seed));
      const priv = Math.max(0.000001, num('en-priv', cfg.priv));
      const pub = Math.max(0.000001, num('en-pub', cfg.pub));
      const cur = Math.max(0.000001, num('en-cur', cfg.cur));
      const tge = clamp(num('en-tge', cfg.tge), 0.5, 100);

      const fdv = supply * cur;
      const mcap = fdv * (tge / 100);
      const seedX = cur / seed;
      const privX = cur / priv;
      const pubX = cur / pub;

      setText('en-kpi-seed', `${seedX.toFixed(1)}x`);
      setText('en-kpi-priv', `${privX.toFixed(2)}x`);
      setText('en-kpi-pub', `${pubX.toFixed(2)}x`);
      setText('en-kpi-fdv', fmtUsd(fdv));
      setText('en-kpi-mcap', `初始流通市值 ${fmtUsd(mcap)} · TGE ${tge.toFixed(1)}%`);
      setText('en-kpi-be', fmtUsd(supply * priv));

      const warn = tge < 12 && privX > 2
        ? '高 FDV 低流通警戒：TGE 初始流通 < 12% 且私募轮存在数倍浮盈，二级追高需严防解锁稀释。'
        : privX < 1
          ? '机构成本倒挂区：当前二级现价低于私募成本价，关注基本面真实收入与社区 OTC 折价换手。'
          : '估值处于中性博弈区：建议结合月度解锁抛压与 OTC 0% 挂单深度择时。';
      setText('en-verdict', warn);

      const bars = $('en-bars');
      if (bars) {
        const items = [
          { l: '种子轮成本', v: seed, c: '' },
          { l: '私募轮成本', v: priv, c: 'brass' },
          { l: '公募 / 上线参考', v: pub, c: 'ink' },
          { l: '当前二级现价', v: cur, c: 'ember' }
        ];
        const maxV = Math.max(...items.map(i => i.v), 0.0001);
        bars.innerHTML = items.map(it => `<div class="bar-row"><span>${esc(it.l)}</span><div class="bar-track"><div class="bar-fill ${it.c}" style="width:${clamp((it.v / maxV) * 100, 3, 100).toFixed(1)}%"></div></div><strong>${fmtUsd(it.v)}</strong></div>`).join('');
      }
    }
    ['en-supply', 'en-seed', 'en-priv', 'en-pub', 'en-cur', 'en-tge'].forEach(id => $(id)?.addEventListener('input', calc));
    calc();
    fetchLlamaPrice(cfg.llama).then(p => {
      if (!p || !$('en-cur')) return;
      $('en-cur').value = Number(p.toPrecision(4));
      calc();
      const b = $('en-live-badge');
      if (b) { b.classList.add('is-live'); b.innerHTML = `<span class="dot" aria-hidden="true"></span>已同步 DefiLlama 实时现货价 ${fmtUsd(p)}`; }
    });
  }

  function initAirdropEntity(cfg) {
    function calc() {
      const accounts = clamp(Math.round(num('en-acc', cfg.accounts)), 1, 500);
      const txs = clamp(Math.round(num('en-txs', cfg.txs)), 1, 1000);
      const gas = Math.max(0, num('en-gas', cfg.gas));
      const slip = Math.max(0, num('en-slip', cfg.slip));
      const qual = clamp(num('en-qual', cfg.qual), 5, 100);
      const reward = Math.max(0, num('en-rew', cfg.reward));
      setText('en-qual-val', `${qual}%`);

      const perAcc = txs * gas + slip;
      const totalCost = perAcc * accounts;
      const qualAcc = accounts * (qual / 100);
      const net = qualAcc * reward - totalCost;
      const roi = totalCost > 0 ? (net / totalCost) * 100 : 0;
      const be = qualAcc > 0 ? totalCost / qualAcc : 0;

      setText('en-kpi-per', fmtUsd(perAcc));
      setText('en-kpi-budget', fmtUsd(totalCost));
      setText('en-kpi-net', `${net >= 0 ? '+' : ''}${fmtUsd(net)}`);
      setText('en-kpi-roi', `预期 ROI ${roi >= 0 ? '+' : ''}${roi.toFixed(1)}% · 合格 ${qualAcc.toFixed(1)} 号`);
      setText('en-kpi-be', fmtUsd(be));
      setText('en-kpi-be-sub', reward >= be ? '高于盈亏平衡点，正期望值' : '低于盈亏平衡线，建议降磨损或控号');

      const tbody = $('en-matrix');
      if (tbody) {
        const quals = [Math.max(10, qual - 25), qual, Math.min(100, qual + 15)];
        const rews = [reward * 0.5, reward, reward * 1.8];
        setText('en-mh1', `保守 (${fmtUsd(rews[0])})`);
        setText('en-mh2', `基准 (${fmtUsd(rews[1])})`);
        setText('en-mh3', `乐观 (${fmtUsd(rews[2])})`);
        tbody.innerHTML = quals.map(q => `<tr><th>合格率 ${Math.round(q)}%</th>${rews.map(r => {
          const p = accounts * (q / 100) * r - totalCost;
          return `<td class="num"><span class="risk-tag ${p > 0 ? 'low' : 'high'}">${p >= 0 ? '+' : ''}${fmtUsd(p)}</span></td>`;
        }).join('')}</tr>`).join('');
      }
    }
    ['en-acc', 'en-txs', 'en-gas', 'en-slip', 'en-qual', 'en-rew'].forEach(id => $(id)?.addEventListener('input', calc));
    calc();
  }

  function initSybilEntity(cfg) {
    const key = `burndial.sybil.ent.${cfg.slug}`;
    const cbs = Array.from(document.querySelectorAll('[data-en-sybil]'));
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      if (saved) {
        if ($('en-bal') && saved.bal != null) $('en-bal').value = saved.bal;
        if ($('en-age') && saved.age != null) $('en-age').value = saved.age;
        if ($('en-did') && saved.did != null) $('en-did').value = saved.did;
        if (Array.isArray(saved.checks)) cbs.forEach(c => { c.checked = saved.checks.includes(c.value); });
      }
    } catch {}

    function calc() {
      const bal = Number($('en-bal')?.value || 0);
      const age = Number($('en-age')?.value || 0);
      const did = Number($('en-did')?.value || 0);
      let pts = 0;
      const missing = [];
      cbs.forEach(cb => {
        cb.closest('.check-item')?.classList.toggle('is-checked', cb.checked);
        if (cb.checked) pts += Number(cb.dataset.weight || 5);
        else missing.push(cb.dataset.tip || cb.value);
      });
      const score = clamp(bal + age + did + pts, 0, 100);
      const tier = score >= 82 ? '优质精品号 · 通过率极高' : score >= 60 ? '活跃真实号 · 可参主流空投' : score >= 40 ? '基础及格 · 建议尽快补强弱项' : '高危红线 · 极易被女巫集群筛除';
      const color = score >= 82 ? '#225E54' : score >= 60 ? '#397D72' : score >= 40 ? '#A48650' : '#AD3E19';
      setText('en-score-num', String(score));
      setText('en-tier', tier);
      const arc = $('en-dial-arc');
      if (arc) { arc.setAttribute('stroke-dasharray', `${score} 100`); arc.setAttribute('stroke', color); }
      const tips = $('en-tips');
      if (tips) {
        const list = missing.slice(0, 4);
        if (!list.length) list.push('本专题核心防女巫指标均已达标！继续维持跨周自然活跃与余额留存即可。');
        tips.innerHTML = list.map(t => `<li>${esc(t)}</li>`).join('');
      }
      try {
        localStorage.setItem(key, JSON.stringify({ bal: $('en-bal')?.value, age: $('en-age')?.value, did: $('en-did')?.value, checks: cbs.filter(c => c.checked).map(c => c.value) }));
      } catch {}
    }
    ['en-bal', 'en-age', 'en-did'].forEach(id => $(id)?.addEventListener('change', calc));
    cbs.forEach(c => c.addEventListener('change', calc));
    calc();
  }

  function initFundingEntity(cfg) {
    function calc() {
      const cap = Math.max(100, num('en-cap', 5000));
      const risk = $('en-risk')?.value || 'balanced';
      const horizon = clamp(Math.round(num('en-horizon', 12)), 3, 36);
      setText('en-horizon-val', `${horizon} 个月`);

      const corePct = risk === 'conservative' ? 20 : risk === 'aggressive' ? 45 : 30;
      const stablePct = risk === 'conservative' ? 55 : risk === 'aggressive' ? 20 : 35;
      const ecoPct = 100 - corePct - stablePct;

      setText('en-kpi-core', `${corePct}% (${fmtUsd(cap * corePct / 100)})`);
      setText('en-kpi-eco', `${ecoPct}% (${fmtUsd(cap * ecoPct / 100)})`);
      setText('en-kpi-stable', `${stablePct}% (${fmtUsd(cap * stablePct / 100)})`);
      setText('en-kpi-mode', cap >= 20000 ? '大额建仓优先走非托管 OTC 对比 0% 挂单深度' : '中小资金重在零/低磨损生态交互与分批止盈');

      const bars = $('en-bars');
      if (bars) {
        const rows = [
          { l: `${cfg.ticker} 龙头配置`, p: corePct, c: 'ember' },
          { l: '生态低 Gas 交互/算力', p: ecoPct, c: '' },
          { l: '稳定币/RWA 防守底仓', p: stablePct, c: 'brass' }
        ];
        bars.innerHTML = rows.map(r => `<div class="bar-row"><span>${esc(r.l)}</span><div class="bar-track"><div class="bar-fill ${r.c}" style="width:${r.p}%"></div></div><strong>${r.p}%</strong></div>`).join('');
      }
    }
    ['en-cap', 'en-horizon'].forEach(id => $(id)?.addEventListener('input', calc));
    $('en-risk')?.addEventListener('change', calc);
    calc();
  }

  function initCurveEntity(cfg) {
    function calc() {
      const vBase = Math.max(0.1, num('en-vbase', cfg.vBase));
      const target = Math.max(1, num('en-target', cfg.target));
      if ($('en-raised')) $('en-raised').max = String(target);
      const raised = clamp(num('en-raised', cfg.raised), 0, target);
      const buyGross = Math.max(0.01, num('en-buy', cfg.buy));
      const baseUsd = Math.max(0.0001, num('en-baseusd', cfg.baseUsd));
      const feePct = clamp(num('en-fee', cfg.fee), 0, 10);
      const totalSupply = 1000000000;
      const vToken0 = 1073000000;
      const k = vBase * vToken0;

      const xCur = vBase + raised, yCur = k / xCur;
      const pCurBase = xCur / yCur, pCurUsd = pCurBase * baseUsd;
      const xGrad = vBase + target, yGrad = k / xGrad;
      const pGradBase = xGrad / yGrad, pGradUsd = pGradBase * baseUsd;
      const buyNet = buyGross * (1 - feePct / 100);
      const effIn = Math.min(buyNet, Math.max(0.0001, target - raised));
      const xAfter = xCur + effIn, yAfter = k / xAfter;
      const outTok = Math.max(0, yCur - yAfter);
      const avgBase = outTok > 0 ? buyGross / outTok : pCurBase;
      const slip = ((avgBase - pCurBase) / pCurBase) * 100;
      const mult = avgBase > 0 ? pGradBase / avgBase : 1;
      const prog = (raised / target) * 100;

      setText('en-raised-val', `${fmtNum(raised, 2)} / ${fmtNum(target, 0)} ${cfg.unit} (${prog.toFixed(1)}%)`);
      if ($('en-meter')) $('en-meter').style.width = `${prog.toFixed(1)}%`;
      setText('en-kpi-prog', `${prog.toFixed(1)}%`);
      setText('en-kpi-mcap', fmtUsd(pGradUsd * totalSupply));
      setText('en-kpi-curmcap', `当前隐含市值 ${fmtUsd(pCurUsd * totalSupply)}`);
      setText('en-kpi-out', `${fmtCompact(outTok)} 枚`);
      setText('en-kpi-avg', `均价 ${fmtUsd(avgBase * baseUsd)} · 毕业倍数 ${mult.toFixed(2)}x`);
      setText('en-kpi-slip', `${slip.toFixed(2)}%`);
      setText('en-kpi-slip-sub', slip > 15 ? '浅池大单价格冲击显著，注意防挂山顶' : '曲线滑点处于常规区间');

      const svg = $('en-chart');
      if (svg) {
        const w = 600, h = 205, padL = 52, padR = 20, padT = 18, padB = 30;
        const innerW = w - padL - padR, innerH = h - padT - padB;
        const pts = [];
        for (let i = 0; i <= 40; i++) {
          const r = (i / 40) * target;
          pts.push({ r, p: ((vBase + r) * (vBase + r) / k) * baseUsd });
        }
        const pMin = pts[0].p, pMax = pts[pts.length - 1].p;
        const px = r => padL + (r / target) * innerW;
        const py = p => padT + innerH - ((p - pMin) / Math.max(1e-12, pMax - pMin)) * innerH;
        const d = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'}${px(pt.r).toFixed(1)},${py(pt.p).toFixed(1)}`).join(' ');
        const cx = px(raised), cy = py(pCurUsd);
        const ax = px(Math.min(target, raised + effIn)), ay = py((xAfter / yAfter) * baseUsd);
        svg.innerHTML = `
          <line x1="${padL}" y1="${padT + innerH}" x2="${w - padR}" y2="${padT + innerH}" stroke="#CBBFA7"/>
          <line x1="${cx.toFixed(1)}" y1="${padT}" x2="${cx.toFixed(1)}" y2="${padT + innerH}" stroke="#397D72" stroke-dasharray="3 3"/>
          <path d="${d} L${px(target).toFixed(1)},${(padT + innerH).toFixed(1)} L${padL},${(padT + innerH).toFixed(1)} Z" fill="#E9643518"/>
          <path d="${d}" fill="none" stroke="#E96435" stroke-width="3" stroke-linecap="round"/>
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5" fill="#397D72"/>
          <circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="5" fill="#172338"/>
          <text x="${padL - 6}" y="${padT + 6}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">${esc(fmtUsd(pMax))}</text>
          <text x="${padL - 6}" y="${padT + innerH}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">${esc(fmtUsd(pMin))}</text>
          <text x="${padL}" y="${h - 8}" font-size="10" fill="#596273" font-family="monospace">0% 起步</text>
          <text x="${w - padR}" y="${h - 8}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">100% 毕业发射</text>`;
      }
    }
    ['en-vbase', 'en-target', 'en-raised', 'en-buy', 'en-baseusd', 'en-fee'].forEach(id => $(id)?.addEventListener('input', calc));
    calc();
    if (cfg.unit === 'SOL') {
      fetchLlamaPrice('coingecko:solana').then(p => {
        if (!p || !$('en-baseusd')) return;
        $('en-baseusd').value = Number(p.toFixed(2));
        calc();
      });
    }
  }

  function initDuneEntity(cfg) {
    function tick() {
      const target = nextBeijingHour(cfg.windowHour ?? 12, cfg.windowMinute ?? 0);
      setText('en-window-clock', formatCountdown(target - Date.now()));
    }
    tick();
    setInterval(tick, 1000);

    async function probe() {
      const badge = $('en-rpc-badge');
      const list = $('en-rpc-list');
      if (badge) badge.innerHTML = '<span class="dot" aria-hidden="true"></span>正在按官方优先顺序只读探测 Anubis 6714...';
      const { active, logs } = await probeAnubisRpc();
      if (active) {
        setText('en-block-num', `#${fmtInt(active.block)}`);
        setText('en-gas-live', active.gasGwei > 0 ? `${active.gasGwei.toFixed(3)} Gwei` : '< 0.01 Gwei');
        if (badge) { badge.className = 'live-pill is-live'; badge.innerHTML = `<span class="dot" aria-hidden="true"></span>Anubis 6714 在线 · ${active.role} (${active.ms}ms)`; }
      } else {
        setText('en-block-num', '#23,248,357 (基准)');
        setText('en-gas-live', '1.00 Gwei (基准)');
        if (badge) { badge.className = 'live-pill is-warn'; badge.innerHTML = '<span class="dot" aria-hidden="true"></span>基准离线模式 · 官方优先顺序不变'; }
      }
      if (list) {
        const map = new Map(logs.map(l => [l.url, l]));
        list.innerHTML = ANUBIS_RPCS.map((n, i) => {
          const hit = map.get(n.url);
          const cls = hit ? (hit.ok ? 'is-ok' : 'is-fail') : '';
          const tag = hit ? (hit.ok ? `在线 #${fmtInt(hit.block)} · ${hit.ms}ms` : `超时/顺延 (${hit.ms}ms)`) : '待命（高优节点已响应）';
          return `<div class="rpc-row ${cls}"><span>${i + 1}. <strong>${esc(n.role)}</strong> · <code>${esc(n.url)}</code></span><span>${esc(tag)}</span></div>`;
        }).join('');
      }
    }
    $('en-probe-btn')?.addEventListener('click', probe);
    probe();

    function calcGas() {
      const base = Math.max(0.1, num('en-base', cfg.baseGwei));
      const mult = clamp(num('en-mult', cfg.mult), 1, 10);
      const limit = clamp(Math.round(num('en-limit', cfg.gasLimit)), 21000, 1000000);
      const crowd = $('en-crowd')?.value || cfg.crowd || 'mid';
      setText('en-mult-val', `${mult.toFixed(1)}x`);
      const factor = crowd === 'high' ? 2.2 : crowd === 'low' ? 1.0 : 1.4;
      const bid = base * mult * factor;
      const fee = bid * 1e-9 * limit;
      setText('en-kpi-bid', `${fmtNum(bid, 2)} Gwei`);
      setText('en-kpi-fee', `${fee.toFixed(5)} gasDAI`);
      setText('en-kpi-tip', fee > 1.0 ? '高额 Gas 警告：该档位单笔手续费已超 1 gasDAI（Revert 也会照扣），请确认收益覆盖成本！' : '费用可控：优先连接官方 rpc.anubispace.org，保持单一 Nonce 洁净发送。');
    }
    ['en-base', 'en-mult', 'en-limit'].forEach(id => $(id)?.addEventListener('input', calcGas));
    $('en-crowd')?.addEventListener('change', calcGas);
    calcGas();

    const heat = $('en-heatmap');
    if (heat && Array.isArray(cfg.weights)) {
      const w = 600, h = 148, padL = 30, padR = 12, padT = 20, padB = 26;
      const innerW = w - padL - padR, innerH = h - padT - padB;
      const bw = innerW / 24 - 4;
      heat.innerHTML = `<line x1="${padL}" y1="${padT + innerH}" x2="${w - padR}" y2="${padT + innerH}" stroke="#CBBFA7"/>` + cfg.weights.map((val, hr) => {
        const bh = (val / 100) * innerH;
        const x = padL + hr * (innerW / 24) + 2;
        const y = padT + innerH - bh;
        const peak = hr === 0 || hr === 8 || hr === 12;
        return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${peak ? '#E96435' : '#397D72'}" opacity="${peak ? '1' : '0.68'}"/>` +
          (hr % 4 === 0 ? `<text x="${(x + bw / 2).toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="10" fill="#596273" font-family="monospace">${pad(hr)}:00</text>` : '');
      }).join('');
    }
  }

  function initEventEntity(cfg) {
    function computeTargetMs() {
      const now = Date.now();
      if (cfg.mode === 'beijing') return nextBeijingHour(cfg.bjHour ?? 8, cfg.bjMinute ?? 0);
      if (cfg.mode === 'fixed') {
        const t = Date.parse(cfg.targetIso);
        return Number.isFinite(t) && t > now ? t : now + 30 * 86400000;
      }
      if (cfg.mode === 'monthly') {
        const d = new Date(now);
        let y = d.getUTCFullYear(), m = d.getUTCMonth();
        let t = Date.UTC(y, m, cfg.dayOfMonth || 16, cfg.utcHour || 13, 0, 0);
        if (t <= now) { m++; if (m > 11) { m = 0; y++; } t = Date.UTC(y, m, cfg.dayOfMonth || 16, cfg.utcHour || 13, 0, 0); }
        return t;
      }
      const d = new Date(now);
      const nextQ = Math.floor(d.getUTCMonth() / 3) * 3 + 3;
      return Date.UTC(d.getUTCFullYear(), nextQ, 1, 0, 0, 0);
    }

    function tick() {
      const target = computeTargetMs();
      setText('en-event-clock', formatCountdown(target - Date.now()));
      setText('en-event-date', new Date(target).toLocaleString('zh-CN', { hour12: false }));
    }
    tick();
    setInterval(tick, 1000);

    $('en-export-ics')?.addEventListener('click', () => {
      downloadIcs([{ uid: `ent-${cfg.slug}`, startMs: computeTargetMs(), title: cfg.icsTitle, desc: cfg.icsDesc, rrule: cfg.rrule || '' }], `BurnDial-${cfg.slug}.ics`);
      setText('en-ics-status', `已生成并下载「${cfg.icsTitle}」(.ics)，轻点即可导入手机系统日历。`);
    });

    const customInput = $('en-custom-time');
    if (customInput) {
      const d = new Date(computeTargetMs());
      customInput.value = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
    $('en-custom-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const title = ($('en-custom-title')?.value || '').trim() || cfg.icsTitle;
      const ts = new Date($('en-custom-time')?.value || '').getTime();
      if (!Number.isFinite(ts)) { setText('en-ics-status', '请选择有效日期时间。'); return; }
      downloadIcs([{ uid: `custom-${cfg.slug}-${ts}`, startMs: ts, title, desc: `${cfg.icsDesc} · https://burndial.org/` }], `BurnDial-${cfg.slug}-custom.ics`);
      setText('en-ics-status', `已下载自定义提醒「${title}」(.ics)。`);
    });
  }

  function initQuestEntity(cfg) {
    const key = `burndial.quest.ent.${cfg.slug}`;
    const cbs = Array.from(document.querySelectorAll('[data-en-quest]'));
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      if (Array.isArray(saved)) cbs.forEach(c => { c.checked = saved.includes(c.dataset.enQuest); });
    } catch {}

    function renderChecklist() {
      let done = 0, xp = 0;
      const saved = [];
      cbs.forEach(cb => {
        cb.closest('.check-item')?.classList.toggle('is-checked', cb.checked);
        if (cb.checked) { done++; xp += Number(cb.dataset.xp || 100); saved.push(cb.dataset.enQuest); }
      });
      const pct = cbs.length ? (done / cbs.length) * 100 : 0;
      setText('en-done', `${done} / ${cbs.length} 步`);
      setText('en-xp', `${fmtInt(xp)} XP`);
      if ($('en-prog-fill')) $('en-prog-fill').style.width = `${pct.toFixed(1)}%`;
      try { localStorage.setItem(key, JSON.stringify(saved)); } catch {}
    }
    cbs.forEach(c => c.addEventListener('change', renderChecklist));
    $('en-reset')?.addEventListener('click', () => { cbs.forEach(c => { c.checked = false; }); renderChecklist(); });
    renderChecklist();

    function calc() {
      const base = Math.max(1, num('en-base-pts', cfg.basePts));
      const days = clamp(Math.round(num('en-days', cfg.days)), 7, 180);
      const boost = clamp(num('en-boost', cfg.boost), 0, 50) / 100;
      const ptVal = Math.max(0, num('en-ptval', cfg.ptVal));
      const gas = Math.max(0, num('en-dgas', cfg.dailyGas));
      setText('en-days-val', `${days} 天`);
      setText('en-boost-val', `+${Math.round(boost * 100)}% / 周`);

      let total = 0, baseOnly = 0;
      const bars = [];
      for (let d = 1; d <= days; d++) {
        const mult = 1 + Math.min(Math.floor((d - 1) / 7), 6) * boost;
        const p = base * mult;
        total += p;
        baseOnly += base;
        if (d <= 30) bars.push({ d, p, bonus: p - base });
      }
      const bonus = total - baseOnly;
      const net = total * ptVal - days * gas;
      setText('en-kpi-pts', `${fmtInt(total)} 积分`);
      setText('en-kpi-bonus', `连签复利 +${fmtInt(bonus)} (${((bonus / Math.max(1, baseOnly)) * 100).toFixed(1)}%)`);
      setText('en-kpi-net', fmtUsd(net));
      setText('en-kpi-gas', `累计 Gas 约 ${fmtUsd(days * gas)}`);

      const svg = $('en-chart');
      if (svg && bars.length) {
        const w = 600, h = 175, padL = 40, padR = 14, padT = 18, padB = 26;
        const innerW = w - padL - padR, innerH = h - padT - padB;
        const maxP = Math.max(1, ...bars.map(x => x.p));
        const bw = innerW / bars.length - 3;
        svg.innerHTML = `<line x1="${padL}" y1="${padT + innerH}" x2="${w - padR}" y2="${padT + innerH}" stroke="#CBBFA7"/>` +
          `<text x="${padL - 5}" y="${padT + 6}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">${fmtInt(maxP)}</text>` +
          `<text x="${padL - 5}" y="${padT + innerH}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">0</text>` +
          bars.map((item, i) => {
            const x = padL + i * (innerW / bars.length) + 1.5;
            const totH = (item.p / maxP) * innerH;
            const bH = ((item.p - item.bonus) / maxP) * innerH;
            const boH = Math.max(0, totH - bH);
            const yB = padT + innerH - bH;
            return `<rect x="${x.toFixed(1)}" y="${yB.toFixed(1)}" width="${bw.toFixed(1)}" height="${bH.toFixed(1)}" fill="#397D72"/><rect x="${x.toFixed(1)}" y="${(yB - boH).toFixed(1)}" width="${bw.toFixed(1)}" height="${boH.toFixed(1)}" fill="#E96435"/>`;
          }).join('') +
          `<text x="${padL}" y="${h - 8}" font-size="10" fill="#596273" font-family="monospace">Day 1</text>` +
          `<text x="${w - padR}" y="${h - 8}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">Day ${bars.length} (橙=连签加成)</text>`;
      }
    }
    ['en-base-pts', 'en-days', 'en-boost', 'en-ptval', 'en-dgas'].forEach(id => $(id)?.addEventListener('input', calc));
    calc();
  }

  // Boot
  initGlobalSearch();
  const cfgEl = $('entity-config');
  if (cfgEl) {
    try {
      const cfg = JSON.parse(cfgEl.textContent || '{}');
      const handlers = {
        unlock: initUnlockEntity,
        burn: initBurnEntity,
        roi: initRoiEntity,
        airdrop: initAirdropEntity,
        sybil: initSybilEntity,
        funding: initFundingEntity,
        curve: initCurveEntity,
        dune: initDuneEntity,
        event: initEventEntity,
        quest: initQuestEntity
      };
      if (cfg.interactiveType && handlers[cfg.interactiveType]) {
        handlers[cfg.interactiveType](cfg);
      }
    } catch {}
  }
})();
