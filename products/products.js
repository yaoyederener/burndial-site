(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const num = (el, fallback = 0) => {
    const v = parseFloat(typeof el === 'string' ? ($(el)?.value ?? '') : (el?.value ?? ''));
    return Number.isFinite(v) ? v : fallback;
  };
  const fmtNum = (n, d = 2) => Number.isFinite(n)
    ? n.toLocaleString('zh-CN', { maximumFractionDigits: d, minimumFractionDigits: d > 0 && Math.abs(n) < 100 ? Math.min(d, 2) : 0 })
    : '—';
  const fmtInt = n => Number.isFinite(n) ? Math.round(n).toLocaleString('zh-CN') : '—';
  const fmtCompact = n => {
    if (!Number.isFinite(n)) return '—';
    const abs = Math.abs(n);
    const sign = n < 0 ? '-' : '';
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
  const pad = n => String(n).padStart(2, '0');
  const setText = (id, v) => { const el = $(id); if (el) el.textContent = v; };

  // Official Anubis RPC priority list (strict official-first order; rpc.ailgns.dev strictly last backup)
  const ANUBIS_RPCS = [
    { name: 'Anubis 官方主节点', url: 'https://rpc.anubispace.org', role: '官方首选 #1' },
    { name: 'Anubis 官方节点 #4', url: 'https://rpc4.anubispace.org', role: '官方备选 #2' },
    { name: 'Anubis 官方节点 #2', url: 'https://rpc2.anubispace.org', role: '官方备选 #3' },
    { name: 'Anubis 官方节点 #3', url: 'https://rpc3.anubispace.org', role: '官方备选 #4' },
    { name: '社区备用节点', url: 'https://rpc.ailgns.dev', role: '末位兜底 #5' }
  ];

  // Live DefiLlama price fetcher (free public CORS-open API, immediate baseline fallback)
  async function fetchLlamaPrices(keys) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const url = `https://coins.llama.fi/prices/current/${keys.join(',')}`;
      const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      if (!res.ok) return null;
      const data = await res.json();
      return data && data.coins ? data.coins : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  // Anubis read-only JSON-RPC probe honoring official-first order
  async function probeAnubisRpc() {
    const logs = [];
    let active = null;
    for (const node of ANUBIS_RPCS) {
      const started = performance.now();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      try {
        const res = await fetch(node.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify([
            { jsonrpc: '2.0', method: 'eth_blockNumber', params: [], id: 1 },
            { jsonrpc: '2.0', method: 'eth_gasPrice', params: [], id: 2 }
          ]),
          signal: controller.signal
        });
        const ms = Math.round(performance.now() - started);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const payload = await res.json();
        const arr = Array.isArray(payload) ? payload : [payload];
        const blkHex = arr.find(x => x.id === 1)?.result;
        const gasHex = arr.find(x => x.id === 2)?.result;
        if (!blkHex) throw new Error('empty block');
        const block = parseInt(blkHex, 16);
        const gasGwei = gasHex ? parseInt(gasHex, 16) / 1e9 : 0;
        const item = { ...node, ok: true, ms, block, gasGwei };
        logs.push(item);
        if (!active) {
          active = item;
          break; // Official-first: stop immediately once highest-priority healthy RPC responds
        }
      } catch {
        const ms = Math.round(performance.now() - started);
        logs.push({ ...node, ok: false, ms, block: null, gasGwei: null });
      } finally {
        clearTimeout(timer);
      }
    }
    return { active, logs };
  }

  // Download & ICS generator (RFC 5545 compliant)
  function downloadBlob(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 25000);
  }

  function icsStamp(ms) {
    return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  }

  function exportIcsEvents(events, filename) {
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//BurnDial//Crypto Rhythm Calendar//ZH',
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
    downloadBlob(filename, lines.join('\r\n'), 'text/calendar;charset=utf-8');
  }

  // Next Beijing (UTC+8) target hour in epoch ms
  function nextBeijingHour(hour, minute = 0) {
    const offsetMs = 8 * 3600 * 1000;
    const nowMs = Date.now();
    const bjNow = new Date(nowMs + offsetMs);
    let targetBj = Date.UTC(bjNow.getUTCFullYear(), bjNow.getUTCMonth(), bjNow.getUTCDate(), hour, minute, 0, 0);
    let targetUtc = targetBj - offsetMs;
    if (targetUtc <= nowMs) targetUtc += 86400000;
    return targetUtc;
  }

  function formatCountdown(msLeft) {
    const sec = Math.max(0, Math.floor(msLeft / 1000));
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return d > 0 ? `${d}天 ${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}:${pad(s)}`;
  }

  // =========================================================================
  // 0. HUB: /products/index.html
  // =========================================================================
  function initHub() {
    const cards = Array.from(document.querySelectorAll('[data-hub-card]'));
    const chips = Array.from(document.querySelectorAll('[data-hub-cat]'));
    const search = $('hub-search');
    let activeCat = 'all';

    function filterCards() {
      const q = (search?.value || '').trim().toLowerCase();
      let shown = 0;
      cards.forEach(card => {
        const cat = card.dataset.cat || '';
        const text = card.textContent.toLowerCase();
        const ok = (activeCat === 'all' || cat === activeCat) && (!q || text.includes(q));
        card.hidden = !ok;
        if (ok) shown++;
      });
      setText('hub-count', `显示 ${shown} / ${cards.length} 款工具`);
    }

    chips.forEach(btn => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.hubCat;
        chips.forEach(c => {
          const active = c === btn;
          c.classList.toggle('is-active', active);
          c.setAttribute('aria-pressed', String(active));
        });
        filterCards();
      });
    });
    search?.addEventListener('input', filterCards);
    filterCards();

    // Live rhythm clocks on Hub
    function tickHub() {
      const nowMs = Date.now();
      const next00 = nextBeijingHour(0, 0);
      const next12 = nextBeijingHour(12, 0);
      const nextPower = Math.min(next00, next12);
      const powerLabel = next00 < next12 ? '北京时间 00:00 零点场' : '北京时间 12:00 午间场';
      const nextBurnReset = (Math.floor(nowMs / 86400000) + 1) * 86400000;
      setText('hub-power-clock', formatCountdown(nextPower - nowMs));
      setText('hub-power-label', powerLabel);
      setText('hub-reset-clock', formatCountdown(nextBurnReset - nowMs));
    }
    tickHub();
    setInterval(tickHub, 1000);

    // Subtle read-only Anubis block probe
    probeAnubisRpc().then(({ active }) => {
      if (active) {
        setText('hub-rpc-status', `Anubis 区块 #${fmtInt(active.block)} · ${active.ms}ms (${active.role})`);
      } else {
        setText('hub-rpc-status', '官方 RPC 备用模式 · 本地工具 100% 可用');
      }
    });
  }

  // =========================================================================
  // 1. TOKENOMIST UNLOCKS: /products/tokenomist-unlocks/
  // =========================================================================
  function initTokenomist() {
    const presets = [
      { id: 'ARB', name: 'Arbitrum (ARB)', llama: 'coingecko:arbitrum', price: 0.0869, circ: 4620000000, cliff: 92650000, linear: 0, linearDays: 30, vol24h: 118000000, note: '每月 16 日团队与投资人悬崖释放' },
      { id: 'SUI', name: 'Sui (SUI)', llama: 'coingecko:sui', price: 0.5176, circ: 3250000000, cliff: 64190000, linear: 12000000, linearDays: 30, vol24h: 340000000, note: '月初固定大额悬崖 + 质押线性释放' },
      { id: 'APT', name: 'Aptos (APT)', llama: 'coingecko:aptos', price: 0.3007, circ: 605000000, cliff: 11310000, linear: 0, linearDays: 30, vol24h: 95000000, note: '每月 12 日核心贡献者与机构解锁' },
      { id: 'TIA', name: 'Celestia (TIA)', llama: 'coingecko:celestia', price: 0.2323, circ: 590000000, cliff: 0, linear: 29800000, linearDays: 30, vol24h: 64000000, note: '高频日均线性解锁，抛压平滑但持续' },
      { id: 'STRK', name: 'Starknet (STRK)', llama: 'coingecko:starknet', price: 0.0764, circ: 2900000000, cliff: 127000000, linear: 0, linearDays: 30, vol24h: 58000000, note: '每月 15 日早期投资人与贡献者大额解锁' },
      { id: 'ENA', name: 'Ethena (ENA)', llama: 'coingecko:ethena', price: 0.1138, circ: 5400000000, cliff: 171880000, linear: 40000000, linearDays: 30, vol24h: 165000000, note: '生态激励与核心团队分批解锁' },
      { id: 'OP', name: 'Optimism (OP)', llama: 'coingecko:optimism', price: 0.0593, circ: 1660000000, cliff: 31340000, linear: 0, linearDays: 30, vol24h: 72000000, note: '每月末投资人与核心团队固定解锁' },
      { id: 'LGNS', name: 'LGNS / gLGNS (600天对照)', llama: 'polygon:0xeB51D9A39AD5EEF215dC0Bf39a8821ff804A0F01', price: 0.0683, circ: 120000000, cliff: 0, linear: 2520000, linearDays: 30, vol24h: 4200000, note: '无单日悬崖砸盘，按 600 天线性归属（日上限 84,000 LGNS 燃烧映射）' }
    ];
    let selectedId = 'ARB';

    function riskGrade(pct) {
      if (pct >= 3.0) return { cls: 'high', text: '高抛压 (≥3%)' };
      if (pct >= 1.2) return { cls: 'mid', text: '中抛压 (1.2-3%)' };
      return { cls: 'low', text: '温和释放 (<1.2%)' };
    }

    function renderTable() {
      const tbody = $('tok-tbody');
      if (!tbody) return;
      tbody.innerHTML = presets.map(p => {
        const totalUnlock = p.cliff + p.linear;
        const pct = p.circ > 0 ? (totalUnlock / p.circ) * 100 : 0;
        const usd = totalUnlock * p.price;
        const rg = riskGrade(pct);
        return `<tr data-preset="${esc(p.id)}" class="${p.id === selectedId ? 'is-selected' : ''}">
          <th><strong>${esc(p.id)}</strong><br><small style="color:var(--muted);font-weight:400">${esc(p.name)}</small></th>
          <td class="num">${fmtUsd(p.price)}</td>
          <td class="num">${fmtCompact(p.circ)}</td>
          <td class="num">${fmtCompact(totalUnlock)}</td>
          <td class="num"><strong>${pct.toFixed(2)}%</strong></td>
          <td class="num">${fmtUsd(usd)}</td>
          <td><span class="risk-tag ${rg.cls}">${rg.text}</span></td>
        </tr>`;
      }).join('');
      tbody.querySelectorAll('tr[data-preset]').forEach(tr => {
        tr.addEventListener('click', () => loadPreset(tr.dataset.preset));
      });
    }

    function loadPreset(id) {
      const p = presets.find(x => x.id === id) || presets[0];
      selectedId = p.id;
      $('tok-name').value = p.name;
      $('tok-price').value = p.price;
      $('tok-circ').value = p.circ;
      $('tok-cliff').value = p.cliff;
      $('tok-linear').value = p.linear;
      $('tok-days').value = p.linearDays;
      $('tok-vol').value = p.vol24h;
      setText('tok-note', p.note);
      renderTable();
      calc();
    }

    function calc() {
      const price = Math.max(0, num('tok-price', 0.1));
      const circ = Math.max(1, num('tok-circ', 100000000));
      const cliff = Math.max(0, num('tok-cliff', 0));
      const linear = Math.max(0, num('tok-linear', 0));
      const days = clamp(Math.round(num('tok-days', 30)), 1, 600);
      const vol24h = Math.max(1, num('tok-vol', 10000000));
      const sellRatio = clamp(num('tok-sell-ratio', 35), 5, 100) / 100;
      setText('tok-sell-ratio-val', `${Math.round(sellRatio * 100)}%`);

      const totalTokens = cliff + linear;
      const pctCirc = (totalTokens / circ) * 100;
      const totalUsd = totalTokens * price;
      const dailyTokens = cliff / Math.min(days, 30) + linear / days;
      const dailySellUsd = (totalUsd * sellRatio) / Math.min(days, 30);
      const absorbDays = (totalUsd * sellRatio) / vol24h;
      const rg = riskGrade(pctCirc);

      setText('tok-kpi-pct', `${pctCirc.toFixed(2)}%`);
      setText('tok-kpi-risk', rg.text);
      setText('tok-kpi-usd', fmtUsd(totalUsd));
      setText('tok-kpi-daily', `${fmtCompact(dailyTokens)} / 天`);
      setText('tok-kpi-daily-usd', `按 ${Math.round(sellRatio * 100)}% 抛售 ≈ ${fmtUsd(dailySellUsd)}/天`);
      setText('tok-kpi-absorb', `${absorbDays.toFixed(2)} 天`);
      setText('tok-kpi-absorb-sub', absorbDays > 1 ? '需超 1 日全网成交量承接，警惕流动性冲击' : '单日成交量基本可消化');

      // Render 30-day SVG unlock pressure bars
      const svg = $('tok-chart');
      if (svg) {
        const w = 600, h = 190, padL = 44, padR = 16, padT = 18, padB = 28;
        const innerW = w - padL - padR, innerH = h - padT - padB;
        const dailyLin = linear / days;
        const series = [];
        for (let d = 1; d <= 30; d++) {
          const val = (d === 1 ? cliff : 0) + (d <= days ? dailyLin : 0);
          series.push(val * price);
        }
        const maxVal = Math.max(1, ...series);
        const barW = innerW / 30 - 3;
        let rects = '';
        series.forEach((v, i) => {
          const bh = Math.max(2, (v / maxVal) * innerH);
          const x = padL + i * (innerW / 30) + 1.5;
          const y = padT + innerH - bh;
          const fill = i === 0 && cliff > 0 ? '#E96435' : '#397D72';
          rects += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${fill}" opacity="0.9"/>`;
        });
        svg.innerHTML = `
          <line x1="${padL}" y1="${padT + innerH}" x2="${w - padR}" y2="${padT + innerH}" stroke="#CBBFA7" stroke-width="1"/>
          <line x1="${padL}" y1="${padT}" x2="${w - padR}" y2="${padT}" stroke="#E5DEC9" stroke-dasharray="3 3"/>
          <text x="${padL - 6}" y="${padT + 4}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">${esc(fmtUsd(maxVal))}</text>
          <text x="${padL - 6}" y="${padT + innerH}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">$0</text>
          ${rects}
          <text x="${padL}" y="${h - 8}" font-size="10" fill="#596273" font-family="monospace">Day 1 (悬崖)</text>
          <text x="${padL + innerW / 2}" y="${h - 8}" text-anchor="middle" font-size="10" fill="#596273" font-family="monospace">Day 15</text>
          <text x="${w - padR}" y="${h - 8}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">Day 30</text>
        `;
      }
    }

    ['tok-price', 'tok-circ', 'tok-cliff', 'tok-linear', 'tok-days', 'tok-vol', 'tok-sell-ratio'].forEach(id => {
      $(id)?.addEventListener('input', calc);
    });
    loadPreset('ARB');

    // Hydrate live prices from DefiLlama
    fetchLlamaPrices(presets.map(p => p.llama)).then(coins => {
      if (!coins) return;
      let updated = 0;
      presets.forEach(p => {
        if (coins[p.llama]?.price) {
          p.price = Number(coins[p.llama].price.toPrecision(4));
          updated++;
        }
      });
      if (updated > 0) {
        const cur = presets.find(x => x.id === selectedId);
        if (cur) $('tok-price').value = cur.price;
        renderTable();
        calc();
        const badge = $('tok-live-badge');
        if (badge) {
          badge.classList.add('is-live');
          badge.innerHTML = '<span class="dot" aria-hidden="true"></span>已同步 DefiLlama 实时现货价格';
        }
      }
    });
  }

  // =========================================================================
  // 2. ULTRASOUND BURN: /products/ultrasound-burn/
  // =========================================================================
  function initUltrasound() {
    let ethPrice = 1522.34;
    let lgnsPrice = 0.0683;

    function calc() {
      const ethBaseFee = clamp(num('us-gwei', 14), 1, 200);
      const ethIssuanceYr = clamp(num('us-eth-issue', 920000), 100000, 2000000);
      const lgnsDailyBurn = clamp(num('us-lgns-daily', 42000), 500, 84000);
      const lgnsSupply = Math.max(1000000, num('us-lgns-supply', 120000000));
      const years = clamp(Math.round(num('us-years', 3)), 1, 5);

      setText('us-gwei-val', `${ethBaseFee} Gwei`);
      setText('us-lgns-daily-val', `${fmtInt(lgnsDailyBurn)} LGNS / 天`);
      setText('us-years-val', `${years} 年`);

      // ETH EIP-1559 approximation: ~15M gas/block * 7200 blocks/day * 365 days
      const ethSupply0 = 120400000;
      const ethAnnualBurn = ethBaseFee * 1e-9 * 15000000 * 7200 * 365;
      const ethNetDelta = ethIssuanceYr - ethAnnualBurn;
      const ethNetPct = (ethNetDelta / ethSupply0) * 100;

      // LGNS burn model (daily cap 84,000 LGNS, 1 LGNS -> 1 DAI book value over 600 days in gLGNS)
      const lgnsAnnualBurn = lgnsDailyBurn * 365;
      const lgnsDeflationPct = -(lgnsAnnualBurn / lgnsSupply) * 100;
      const lgnsCapUsage = (lgnsDailyBurn / 84000) * 100;
      const lgnsBookYr = lgnsAnnualBurn; // 1 LGNS = 1 DAI book value

      setText('us-eth-burn', `${fmtCompact(ethAnnualBurn)} ETH/年`);
      setText('us-eth-rate', `${ethNetPct > 0 ? '+' : ''}${ethNetPct.toFixed(2)}% / 年`);
      setText('us-eth-status', ethNetPct < 0 ? '净通缩（燃烧 > 增发）' : '温和净通胀（质押增发 > 燃烧）');

      setText('us-lgns-burn', `${fmtCompact(lgnsAnnualBurn)} LGNS/年`);
      setText('us-lgns-rate', `${lgnsDeflationPct.toFixed(2)}% / 年`);
      setText('us-lgns-cap', `日上限利用率 ${lgnsCapUsage.toFixed(1)}% · 年账面映射 ${fmtCompact(lgnsBookYr)} DAI`);

      // Plot SVG supply index (Year 0 = 100) for ETH vs LGNS
      const svg = $('us-chart');
      if (svg) {
        const w = 600, h = 220, padL = 48, padR = 24, padT = 20, padB = 34;
        const innerW = w - padL - padR, innerH = h - padT - padB;
        const steps = years * 4; // quarterly points
        const ethPts = [], lgnsPts = [];
        let minIdx = 95, maxIdx = 105;
        for (let i = 0; i <= steps; i++) {
          const t = (i / steps) * years;
          const eIdx = Math.max(50, 100 + ethNetPct * t);
          const lIdx = Math.max(10, 100 * Math.pow(Math.max(0.05, 1 - lgnsAnnualBurn / lgnsSupply), t));
          ethPts.push({ t, v: eIdx });
          lgnsPts.push({ t, v: lIdx });
          minIdx = Math.min(minIdx, eIdx, lIdx);
          maxIdx = Math.max(maxIdx, eIdx, lIdx);
        }
        minIdx = Math.floor(minIdx / 5) * 5;
        maxIdx = Math.ceil(maxIdx / 5) * 5;
        const span = Math.max(10, maxIdx - minIdx);
        const px = t => padL + (t / years) * innerW;
        const py = v => padT + innerH - ((v - minIdx) / span) * innerH;
        const toPath = pts => pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${px(p.t).toFixed(1)},${py(p.v).toFixed(1)}`).join(' ');
        const y100 = py(100);
        const eEnd = ethPts[ethPts.length - 1];
        const lEnd = lgnsPts[lgnsPts.length - 1];

        svg.innerHTML = `
          <line x1="${padL}" y1="${y100.toFixed(1)}" x2="${w - padR}" y2="${y100.toFixed(1)}" stroke="#A48650" stroke-dasharray="4 4" stroke-width="1"/>
          <line x1="${padL}" y1="${padT + innerH}" x2="${w - padR}" y2="${padT + innerH}" stroke="#CBBFA7" stroke-width="1"/>
          <text x="${padL - 6}" y="${padT + 5}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">${maxIdx}</text>
          <text x="${padL - 6}" y="${y100.toFixed(1)}" text-anchor="end" font-size="10" fill="#856A3C" font-family="monospace">100</text>
          <text x="${padL - 6}" y="${padT + innerH}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">${minIdx}</text>
          <path d="${toPath(ethPts)}" fill="none" stroke="#397D72" stroke-width="3" stroke-linecap="round"/>
          <path d="${toPath(lgnsPts)}" fill="none" stroke="#E96435" stroke-width="3" stroke-linecap="round"/>
          <circle cx="${px(eEnd.t).toFixed(1)}" cy="${py(eEnd.v).toFixed(1)}" r="4.5" fill="#397D72"/>
          <circle cx="${px(lEnd.t).toFixed(1)}" cy="${py(lEnd.v).toFixed(1)}" r="4.5" fill="#E96435"/>
          <text x="${px(eEnd.t) - 6}" y="${Math.max(padT + 12, py(eEnd.v) - 8).toFixed(1)}" text-anchor="end" font-size="11" font-weight="700" fill="#256157" font-family="monospace">ETH ${eEnd.v.toFixed(1)}</text>
          <text x="${px(lEnd.t) - 6}" y="${Math.min(padT + innerH - 6, py(lEnd.v) + 15).toFixed(1)}" text-anchor="end" font-size="11" font-weight="700" fill="#AD3E19" font-family="monospace">LGNS ${lEnd.v.toFixed(1)}</text>
          <text x="${padL}" y="${h - 10}" font-size="10" fill="#596273" font-family="monospace">Year 0 (基准=100)</text>
          <text x="${w - padR}" y="${h - 10}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">Year ${years}</text>
        `;
      }

      setText('us-spot-ref', `参考现价：ETH ${fmtUsd(ethPrice)} · Polygon LGNS ${fmtUsd(lgnsPrice)}（燃烧账面口径固定 1 LGNS = 1 DAI，与市价独立）`);
    }

    ['us-gwei', 'us-eth-issue', 'us-lgns-daily', 'us-lgns-supply', 'us-years'].forEach(id => {
      $(id)?.addEventListener('input', calc);
    });
    calc();

    fetchLlamaPrices(['coingecko:ethereum', 'polygon:0xeB51D9A39AD5EEF215dC0Bf39a8821ff804A0F01']).then(coins => {
      if (!coins) return;
      if (coins['coingecko:ethereum']?.price) ethPrice = coins['coingecko:ethereum'].price;
      if (coins['polygon:0xeB51D9A39AD5EEF215dC0Bf39a8821ff804A0F01']?.price) {
        lgnsPrice = coins['polygon:0xeB51D9A39AD5EEF215dC0Bf39a8821ff804A0F01'].price;
      }
      calc();
      const badge = $('us-live-badge');
      if (badge) {
        badge.classList.add('is-live');
        badge.innerHTML = `<span class="dot" aria-hidden="true"></span>已同步实时现价 · ETH ${fmtUsd(ethPrice)} / LGNS ${fmtUsd(lgnsPrice)}`;
      }
    });
  }

  // =========================================================================
  // 3. CRYPTORANK ROI: /products/cryptorank-roi/
  // =========================================================================
  function initCryptorank() {
    const tokens = [
      { id: 'SUI', name: 'Sui', llama: 'coingecko:sui', supply: 10000000000, seed: 0.03, priv: 0.10, pub: 0.10, cur: 0.5176, tge: 5.3 },
      { id: 'TIA', name: 'Celestia', llama: 'coingecko:celestia', supply: 1000000000, seed: 0.0094, priv: 0.10, pub: 1.50, cur: 0.2323, tge: 14.1 },
      { id: 'ENA', name: 'Ethena', llama: 'coingecko:ethena', supply: 15000000000, seed: 0.004, priv: 0.02, pub: 0.30, cur: 0.1138, tge: 9.5 },
      { id: 'ZRO', name: 'LayerZero', llama: 'coingecko:layerzero', supply: 1000000000, seed: 0.05, priv: 0.30, pub: 1.00, cur: 0.5294, tge: 11.0 },
      { id: 'EIGEN', name: 'EigenLayer', llama: 'coingecko:eigenlayer', supply: 1670000000, seed: 0.025, priv: 0.12, pub: 0.60, cur: 0.0611, tge: 11.2 },
      { id: 'STRK', name: 'Starknet', llama: 'coingecko:starknet', supply: 10000000000, seed: 0.015, priv: 0.08, pub: 0.20, cur: 0.0764, tge: 7.3 },
      { id: 'ARB', name: 'Arbitrum', llama: 'coingecko:arbitrum', supply: 10000000000, seed: 0.005, priv: 0.12, pub: 0.35, cur: 0.0869, tge: 12.75 },
      { id: 'BERA', name: 'Berachain', llama: 'coingecko:berachain-bera', supply: 500000000, seed: 0.08, priv: 0.85, pub: 3.00, cur: 0.0625, tge: 21.5 }
    ];
    let selected = 'SUI';

    function renderTable() {
      const tbody = $('cr-tbody');
      if (!tbody) return;
      tbody.innerHTML = tokens.map(t => {
        const fdv = t.supply * t.cur;
        const seedX = t.cur / t.seed;
        const privX = t.cur / t.priv;
        const cls = t.tge < 10 ? 'high' : t.tge < 15 ? 'mid' : 'low';
        return `<tr data-preset="${esc(t.id)}" class="${t.id === selected ? 'is-selected' : ''}">
          <th><strong>${esc(t.id)}</strong> <small style="color:var(--muted);font-weight:400">${esc(t.name)}</small></th>
          <td class="num">${fmtUsd(t.seed)}</td>
          <td class="num">${fmtUsd(t.priv)}</td>
          <td class="num"><strong>${fmtUsd(t.cur)}</strong></td>
          <td class="num">${seedX.toFixed(1)}x</td>
          <td class="num">${privX.toFixed(2)}x</td>
          <td class="num">${fmtUsd(fdv)}</td>
          <td><span class="risk-tag ${cls}">TGE ${t.tge}%</span></td>
        </tr>`;
      }).join('');
      tbody.querySelectorAll('tr[data-preset]').forEach(tr => {
        tr.addEventListener('click', () => loadToken(tr.dataset.preset));
      });
    }

    function loadToken(id) {
      const t = tokens.find(x => x.id === id) || tokens[0];
      selected = t.id;
      $('cr-supply').value = t.supply;
      $('cr-seed').value = t.seed;
      $('cr-priv').value = t.priv;
      $('cr-pub').value = t.pub;
      $('cr-cur').value = t.cur;
      $('cr-tge').value = t.tge;
      renderTable();
      calc();
    }

    function calc() {
      const supply = Math.max(1, num('cr-supply', 1000000000));
      const seed = Math.max(0.000001, num('cr-seed', 0.03));
      const priv = Math.max(0.000001, num('cr-priv', 0.1));
      const pub = Math.max(0.000001, num('cr-pub', 0.3));
      const cur = Math.max(0.000001, num('cr-cur', 0.5));
      const tge = clamp(num('cr-tge', 10), 0.5, 100);

      const fdv = supply * cur;
      const mcap = fdv * (tge / 100);
      const seedX = cur / seed;
      const privX = cur / priv;
      const pubX = cur / pub;
      const breakevenFdv = supply * priv;

      setText('cr-kpi-seed', `${seedX.toFixed(1)}x`);
      setText('cr-kpi-priv', `${privX.toFixed(2)}x`);
      setText('cr-kpi-pub', `${pubX.toFixed(2)}x`);
      setText('cr-kpi-fdv', fmtUsd(fdv));
      setText('cr-kpi-mcap', `初始流通市值 ${fmtUsd(mcap)} · MCap/FDV ${tge.toFixed(1)}%`);
      setText('cr-kpi-breakeven', fmtUsd(priv));
      setText('cr-kpi-be-sub', `私募保本 FDV ≈ ${fmtUsd(breakevenFdv)}`);

      const warn = tge < 10 && privX > 2
        ? '高 FDV 低流通预警：初始流通盘 < 10% 且机构浮盈丰厚，二级接盘需防范解锁稀释。'
        : privX < 1
          ? '机构倒挂区：当前价已低于私募成本价，关注真实基本面与场外折价筹码。'
          : '估值处于中性区间：建议结合每日解锁比例与 OTC 零滑点报价对比择时。';
      setText('cr-verdict', warn);

      const bars = $('cr-bars');
      if (bars) {
        const items = [
          { label: '种子轮成本', val: seed, cls: '' },
          { label: '私募轮成本', val: priv, cls: 'brass' },
          { label: '公募 / IDO', val: pub, cls: 'ink' },
          { label: '当前二级现价', val: cur, cls: 'ember' }
        ];
        const maxV = Math.max(...items.map(i => i.val), 0.0001);
        bars.innerHTML = items.map(it => {
          const w = clamp((it.val / maxV) * 100, 3, 100);
          return `<div class="bar-row"><span>${esc(it.label)}</span><div class="bar-track"><div class="bar-fill ${it.cls}" style="width:${w.toFixed(1)}%"></div></div><strong>${fmtUsd(it.val)}</strong></div>`;
        }).join('');
      }
    }

    ['cr-supply', 'cr-seed', 'cr-priv', 'cr-pub', 'cr-cur', 'cr-tge'].forEach(id => {
      $(id)?.addEventListener('input', calc);
    });
    loadToken('SUI');

    fetchLlamaPrices(tokens.map(t => t.llama)).then(coins => {
      if (!coins) return;
      let hit = 0;
      tokens.forEach(t => {
        if (coins[t.llama]?.price) {
          t.cur = Number(coins[t.llama].price.toPrecision(4));
          hit++;
        }
      });
      if (hit > 0) {
        const cur = tokens.find(x => x.id === selected);
        if (cur) $('cr-cur').value = cur.cur;
        renderTable();
        calc();
        const badge = $('cr-live-badge');
        if (badge) {
          badge.classList.add('is-live');
          badge.innerHTML = '<span class="dot" aria-hidden="true"></span>已同步 DefiLlama 实时现货价';
        }
      }
    });
  }

  // =========================================================================
  // 4. DROPSTAB AIRDROP: /products/dropstab-airdrop/
  // =========================================================================
  function initDropstab() {
    const presets = {
      anubis: { accounts: 5, txs: 18, gas: 0.02, slippage: 0.4, qual: 85, reward: 12 },
      l2: { accounts: 10, txs: 35, gas: 0.18, slippage: 4.5, qual: 55, reward: 85 },
      perp: { accounts: 3, txs: 60, gas: 0.05, slippage: 22, qual: 70, reward: 160 },
      light: { accounts: 8, txs: 12, gas: 0.08, slippage: 1.0, qual: 65, reward: 25 }
    };

    function calc() {
      const accounts = clamp(Math.round(num('ds-accounts', 5)), 1, 500);
      const txs = clamp(Math.round(num('ds-txs', 20)), 1, 1000);
      const gas = Math.max(0, num('ds-gas', 0.12));
      const slip = Math.max(0, num('ds-slip', 2));
      const qual = clamp(num('ds-qual', 70), 5, 100);
      const reward = Math.max(0, num('ds-reward', 40));

      setText('ds-qual-val', `${qual}%`);

      const perAccCost = txs * gas + slip;
      const totalCost = perAccCost * accounts;
      const qualAccounts = accounts * (qual / 100);
      const gross = qualAccounts * reward;
      const net = gross - totalCost;
      const roi = totalCost > 0 ? (net / totalCost) * 100 : 0;
      const breakevenReward = qualAccounts > 0 ? totalCost / qualAccounts : 0;

      setText('ds-kpi-per', fmtUsd(perAccCost));
      setText('ds-kpi-budget', fmtUsd(totalCost));
      setText('ds-kpi-net', `${net >= 0 ? '+' : ''}${fmtUsd(net)}`);
      setText('ds-kpi-roi', `预期 ROI ${roi >= 0 ? '+' : ''}${roi.toFixed(1)}% · 合格号 ${qualAccounts.toFixed(1)} 个`);
      setText('ds-kpi-be', fmtUsd(breakevenReward));
      setText('ds-kpi-be-sub', reward >= breakevenReward ? '高于盈亏平衡线，期望收益为正' : '低于盈亏平衡线，建议压缩磨损或提纯账号质量');

      // 3x3 sensitivity matrix
      const tbody = $('ds-matrix');
      if (tbody) {
        const quals = [Math.max(10, qual - 25), qual, Math.min(100, qual + 15)];
        const rews = [reward * 0.5, reward, reward * 1.8];
        tbody.innerHTML = quals.map(q => {
          const cells = rews.map(r => {
            const profit = accounts * (q / 100) * r - totalCost;
            const cls = profit > 0 ? 'low' : 'high';
            return `<td class="num"><span class="risk-tag ${cls}">${profit >= 0 ? '+' : ''}${fmtUsd(profit)}</span></td>`;
          }).join('');
          return `<tr><th>合格率 ${Math.round(q)}%</th>${cells}</tr>`;
        }).join('');
        setText('ds-m-h1', `保守 (${fmtUsd(rews[0])}/号)`);
        setText('ds-m-h2', `基准 (${fmtUsd(rews[1])}/号)`);
        setText('ds-m-h3', `乐观 (${fmtUsd(rews[2])}/号)`);
      }
    }

    document.querySelectorAll('[data-ds-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = presets[btn.dataset.dsPreset];
        if (!p) return;
        $('ds-accounts').value = p.accounts;
        $('ds-txs').value = p.txs;
        $('ds-gas').value = p.gas;
        $('ds-slip').value = p.slippage;
        $('ds-qual').value = p.qual;
        $('ds-reward').value = p.reward;
        document.querySelectorAll('[data-ds-preset]').forEach(b => b.classList.toggle('is-active', b === btn));
        calc();
      });
    });

    ['ds-accounts', 'ds-txs', 'ds-gas', 'ds-slip', 'ds-qual', 'ds-reward'].forEach(id => {
      $(id)?.addEventListener('input', calc);
    });
    calc();
  }

  // =========================================================================
  // 5. AIRDROPS CHECKLIST & SYBIL SCORE: /products/airdrops-checklist/
  // =========================================================================
  function initSybil() {
    const STORAGE_KEY = 'burndial.sybil.v1';
    const checkboxes = Array.from(document.querySelectorAll('[data-sybil-check]'));

    // Restore saved state safely
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved) {
        if (saved.bal && $('sy-bal')) $('sy-bal').value = saved.bal;
        if (saved.age && $('sy-age')) $('sy-age').value = saved.age;
        if (saved.did && $('sy-did')) $('sy-did').value = saved.did;
        if (Array.isArray(saved.checks)) {
          checkboxes.forEach(cb => { cb.checked = saved.checks.includes(cb.value); });
        }
      }
    } catch {}

    function save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          bal: $('sy-bal')?.value,
          age: $('sy-age')?.value,
          did: $('sy-did')?.value,
          checks: checkboxes.filter(c => c.checked).map(c => c.value)
        }));
      } catch {}
    }

    function calc() {
      const balPts = Number($('sy-bal')?.value || 0);
      const agePts = Number($('sy-age')?.value || 0);
      const didPts = Number($('sy-did')?.value || 0);
      let checkPts = 0;
      const missing = [];

      checkboxes.forEach(cb => {
        const label = cb.closest('.check-item');
        if (label) label.classList.toggle('is-checked', cb.checked);
        const w = Number(cb.dataset.weight || 5);
        if (cb.checked) checkPts += w;
        else missing.push(cb.dataset.tip || cb.value);
      });

      const score = clamp(balPts + agePts + didPts + checkPts, 0, 100);
      let tier = '高风险 · 极易被女巫过滤';
      let color = '#AD3E19';
      if (score >= 82) { tier = '优质老号 · 防女巫健康度优秀'; color = '#225E54'; }
      else if (score >= 60) { tier = '活跃真实号 · 可冲主流生态空投'; color = '#397D72'; }
      else if (score >= 40) { tier = '基础及格 · 仍需补充交互多样性'; color = '#A48650'; }

      setText('sy-score-num', String(score));
      setText('sy-tier', tier);
      const dial = $('sy-dial-arc');
      if (dial) {
        dial.setAttribute('stroke-dasharray', `${score} 100`);
        dial.setAttribute('stroke', color);
      }

      const tipsEl = $('sy-tips');
      if (tipsEl) {
        const recs = [];
        if (balPts < 15) recs.push('保持钱包原生 Gas 余额（如 Anubis gasDAI 或主网 ETH）≥ $10，避免零余额空壳地址。');
        if (agePts < 15) recs.push('拉长交互周期，每周分散在不同自然日完成 1–2 笔真实交互，切忌单日集中刷单。');
        if (didPts < 10) recs.push('绑定链上身份域名（如 .ailgns 或 ENS），在社区空投权重中辨识度最高。');
        missing.slice(0, 3).forEach(m => recs.push(m));
        if (!recs.length) recs.push('当前钱包防女巫指标已达高分档！保持稳定自然交互节奏，按时领奖与参与生态活动即可。');
        tipsEl.innerHTML = recs.map(r => `<li>${esc(r)}</li>`).join('');
      }
      save();
    }

    ['sy-bal', 'sy-age', 'sy-did'].forEach(id => $(id)?.addEventListener('change', calc));
    checkboxes.forEach(cb => cb.addEventListener('change', calc));
    $('sy-reset')?.addEventListener('click', () => {
      if ($('sy-bal')) $('sy-bal').value = '10';
      if ($('sy-age')) $('sy-age').value = '10';
      if ($('sy-did')) $('sy-did').value = '0';
      checkboxes.forEach((cb, i) => { cb.checked = i < 3; });
      calc();
    });
    calc();
  }

  // =========================================================================
  // 6. ROOTDATA FUNDING: /products/rootdata-funding/
  // =========================================================================
  function initRootdata() {
    const sectors = [
      { id: 'defi', sector: 'DeFi', name: '链上永续 / 收益与非托管 OTC', heat: 92, stage: '现金流复苏期', valRange: '$40M – $180M', unlock: '12 个月锁仓 + 24 个月线性', barrier: 1, retail: '赚取真实手续费分红、零滑点 OTC 挂单套利、参与燃烧通缩机制', trap: '警惕无真实协议收入的纯通胀 APY 矿池', bench: 'ENA / HYPE / LGNS' },
      { id: 'ai', sector: 'AI', name: '去中心化算力与 AI Agent 协议', heat: 96, stage: '叙事高热度期', valRange: '$80M – $350M', unlock: '6–12 个月悬崖 + 36 个月线性', barrier: 2, retail: '低成本交互 Agent 测试网、追踪节点算力窗口、分批止盈不追高 FDV', trap: '估值溢价极高，TGE 首月 VC 筹码隐性抛压大', bench: 'TAO / VIRTUAL' },
      { id: 'l1', sector: 'L1', name: '高吞吐 EVM / 模块化公链生态', heat: 84, stage: '生态应用分化期', valRange: '$150M – $800M', unlock: '12 个月悬崖 + 36–48 个月线性', barrier: 1, retail: '紧盯链上原生基础设施（域名、DEX、OTC、打卡任务）博取生态空投', trap: '空链高 FDV 缺乏留存，优先看日活与真实 Gas 消耗', bench: 'SUI / APT / Anubis' },
      { id: 'rwa', sector: 'RWA', name: '国债稳定币与链上生息资产', heat: 88, stage: '机构稳步扩张期', valRange: '$60M – $250M', unlock: '长期治理锁仓 + 协议回购', barrier: 2, retail: '作为熊市/震荡期稳定币底仓，关注合规抵押品与赎回流动性', trap: '需核验托管透明度，防止脱锚与赎回排队风险', bench: 'ONDO / MKR' },
      { id: 'depin', sector: 'DePIN', name: '分布式物理硬件与带宽网络', heat: 76, stage: '硬件回本检验期', valRange: '$30M – $120M', unlock: '硬件产出逐日释放 + 团队 12 个月锁仓', barrier: 3, retail: '优先选择零硬件成本的轻量节点/浏览器插件，审慎评估实体矿机回本周期', trap: '硬件溢价过高时容易沦为“卖铲子”接盘', bench: 'HNT / RENDER' },
      { id: 'security', sector: 'Security', name: '链上风控、授权审计与隐私合规', heat: 81, stage: '刚需补涨期', valRange: '$25M – $100M', unlock: '团队 18 个月锁仓 + 生态激励', barrier: 1, retail: '日常必用授权撤销与交易模拟工具保护本金，逢低跟踪安全基础设施龙头', trap: '代币捕获协议现金流能力需逐项核对', bench: 'FORT / SAFE' }
    ];

    let activeSector = 'all';
    let sortBy = 'heat';

    function render() {
      const q = ($('rd-search')?.value || '').trim().toLowerCase();
      let list = sectors.filter(s => (activeSector === 'all' || s.sector === activeSector)
        && (!q || `${s.sector} ${s.name} ${s.retail} ${s.bench}`.toLowerCase().includes(q)));
      if (sortBy === 'heat') list.sort((a, b) => b.heat - a.heat);
      else if (sortBy === 'barrier') list.sort((a, b) => a.barrier - b.barrier);

      const tbody = $('rd-tbody');
      if (tbody) {
        tbody.innerHTML = list.map(s => {
          const bLabel = s.barrier === 1 ? '低门槛' : s.barrier === 2 ? '中门槛' : '较高门槛';
          const bCls = s.barrier === 1 ? 'low' : s.barrier === 2 ? 'mid' : 'high';
          return `<tr>
            <th><span class="risk-tag low">${esc(s.sector)}</span><br><strong>${esc(s.name)}</strong></th>
            <td class="num"><strong>${s.heat}</strong> / 100</td>
            <td>${esc(s.stage)}<br><small style="color:var(--muted)">估值 ${esc(s.valRange)}</small></td>
            <td><span class="risk-tag ${bCls}">${bLabel}</span></td>
            <td>${esc(s.retail)}</td>
            <td style="color:#8F3416">${esc(s.trap)}</td>
          </tr>`;
        }).join('');
      }
      setText('rd-count', `当前筛选 ${list.length} / ${sectors.length} 个主流赛道`);
      updateAdvisor();
    }

    function updateAdvisor() {
      const cap = $('rd-cap')?.value || 'small';
      const risk = $('rd-risk')?.value || 'balanced';
      let headline = '', detail = '';
      if (cap === 'small' && risk === 'conservative') {
        headline = '推荐主线：L1 生态低 Gas 打卡 + Security 风控自保 + RWA 稳定底仓';
        detail = '小资金严控单笔 Gas 与 DEX 滑点，优先布局零成本/低磨损生态任务，把本金安全放在首位。';
      } else if (cap === 'large' && risk === 'aggressive') {
        headline = '推荐主线：AI 龙头早期轮动 + DeFi 真实收益 / OTC 折价大额建仓';
        detail = '大额资金切忌在浅池 DEX 直接市价冲击（高滑点 + 卖出税），建议优先对比社区 OTC 挂单 0% 手续费报价。';
      } else if (risk === 'aggressive') {
        headline = '推荐主线：AI Agent + DeFi 燃烧通缩模型 + L1 新生态抢跑';
        detail = '紧盯融资披露后 30–90 天的测试网与燃烧算力窗口，设好分批止盈点防范机构解锁期回撤。';
      } else {
        headline = '推荐主线：DeFi 真实收益（50%）+ L1 生态交互（30%）+ RWA/现金储备（20%）';
        detail = '兼顾现金流与赔率，进出场前用 OTC 与 DEX 对比净到手成本，避免被高 FDV 低流通新币收割。';
      }
      setText('rd-adv-title', headline);
      setText('rd-adv-desc', detail);
    }

    document.querySelectorAll('[data-rd-sector]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeSector = btn.dataset.rdSector;
        document.querySelectorAll('[data-rd-sector]').forEach(b => {
          const act = b === btn;
          b.classList.toggle('is-active', act);
          b.setAttribute('aria-pressed', String(act));
        });
        render();
      });
    });
    $('rd-sort')?.addEventListener('change', e => { sortBy = e.target.value; render(); });
    $('rd-search')?.addEventListener('input', render);
    $('rd-cap')?.addEventListener('change', updateAdvisor);
    $('rd-risk')?.addEventListener('change', updateAdvisor);
    render();
  }

  // =========================================================================
  // 7. PUMPFUN BONDING CURVE: /products/pumpfun-curve/
  // =========================================================================
  function initPumpfun() {
    const presets = {
      sol: { vBase: 30, target: 85, raised: 38, buy: 5, baseUsd: 57.3, totalSupply: 1000000000, curveTokens: 800000000, fee: 1.0, unit: 'SOL' },
      anubis: { vBase: 6000, target: 24000, raised: 10800, buy: 1000, baseUsd: 1.0, totalSupply: 1000000000, curveTokens: 800000000, fee: 1.0, unit: 'DAI' }
    };
    let unit = 'SOL';

    function loadPreset(key) {
      const p = presets[key] || presets.sol;
      unit = p.unit;
      $('pf-vbase').value = p.vBase;
      $('pf-target').value = p.target;
      $('pf-raised').max = p.target;
      $('pf-raised').value = p.raised;
      $('pf-buy').value = p.buy;
      $('pf-base-usd').value = p.baseUsd;
      $('pf-fee').value = p.fee;
      document.querySelectorAll('[data-pf-preset]').forEach(b => b.classList.toggle('is-active', b.dataset.pfPreset === key));
      calc();
    }

    function calc() {
      const vBase = Math.max(0.1, num('pf-vbase', 30));
      const target = Math.max(1, num('pf-target', 85));
      const raisedInput = $('pf-raised');
      if (raisedInput) raisedInput.max = String(target);
      const raised = clamp(num('pf-raised', 38), 0, target);
      const buyGross = Math.max(0.01, num('pf-buy', 5));
      const baseUsd = Math.max(0.0001, num('pf-base-usd', 57.3));
      const feePct = clamp(num('pf-fee', 1), 0, 10);
      const totalSupply = 1000000000;
      const vToken0 = 1073000000; // classic constant-product virtual token reserve
      const k = vBase * vToken0;

      // Current state on bonding curve
      const xCur = vBase + raised;
      const yCur = k / xCur;
      const priceCurBase = xCur / yCur; // marginal price in base asset
      const priceCurUsd = priceCurBase * baseUsd;

      // Graduation state (when raised === target)
      const xGrad = vBase + target;
      const yGrad = k / xGrad;
      const priceGradBase = xGrad / yGrad;
      const priceGradUsd = priceGradBase * baseUsd;
      const gradMcapUsd = priceGradUsd * totalSupply;
      const curMcapUsd = priceCurUsd * totalSupply;

      // Buy execution (capped by remaining curve capacity)
      const buyNet = buyGross * (1 - feePct / 100);
      const effectiveIn = Math.min(buyNet, Math.max(0.0001, target - raised));
      const xAfter = xCur + effectiveIn;
      const yAfter = k / xAfter;
      const tokensOut = Math.max(0, yCur - yAfter);
      const avgPriceBase = tokensOut > 0 ? buyGross / tokensOut : priceCurBase;
      const priceAfterBase = xAfter / yAfter;
      const slippagePct = ((avgPriceBase - priceCurBase) / priceCurBase) * 100;
      const multToGrad = avgPriceBase > 0 ? priceGradBase / avgPriceBase : 1;
      const progressPct = (raised / target) * 100;

      setText('pf-raised-val', `${fmtNum(raised, 2)} / ${fmtNum(target, 0)} ${unit} (${progressPct.toFixed(1)}%)`);
      const meter = $('pf-meter-fill');
      if (meter) meter.style.width = `${progressPct.toFixed(1)}%`;

      setText('pf-kpi-prog', `${progressPct.toFixed(1)}%`);
      setText('pf-kpi-mcap', fmtUsd(gradMcapUsd));
      setText('pf-kpi-curmcap', `当前隐含市值 ${fmtUsd(curMcapUsd)}`);
      setText('pf-kpi-out', `${fmtCompact(tokensOut)} 枚`);
      setText('pf-kpi-avg', `均价 ${fmtUsd(avgPriceBase * baseUsd)} · 毕业倍数 ${multToGrad.toFixed(2)}x`);
      setText('pf-kpi-slip', `${slippagePct.toFixed(2)}%`);
      setText('pf-kpi-slip-sub', slippagePct > 15 ? '大额买单拉高曲线明显，早期滑点偏高' : '曲线滑点可控，注意发射前手续费');

      // Render SVG Bonding Curve
      const svg = $('pf-chart');
      if (svg) {
        const w = 600, h = 210, padL = 52, padR = 20, padT = 18, padB = 32;
        const innerW = w - padL - padR, innerH = h - padT - padB;
        const pts = [];
        for (let i = 0; i <= 40; i++) {
          const r = (i / 40) * target;
          const x = vBase + r;
          const p = (x * x) / k * baseUsd;
          pts.push({ r, p });
        }
        const pMin = pts[0].p, pMax = pts[pts.length - 1].p;
        const px = r => padL + (r / target) * innerW;
        const py = p => padT + innerH - ((p - pMin) / Math.max(1e-12, pMax - pMin)) * innerH;
        const pathD = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'}${px(pt.r).toFixed(1)},${py(pt.p).toFixed(1)}`).join(' ');
        const curX = px(raised), curY = py(priceCurUsd);
        const aftX = px(Math.min(target, raised + effectiveIn)), aftY = py(priceAfterBase * baseUsd);

        svg.innerHTML = `
          <line x1="${padL}" y1="${padT + innerH}" x2="${w - padR}" y2="${padT + innerH}" stroke="#CBBFA7" stroke-width="1"/>
          <line x1="${curX.toFixed(1)}" y1="${padT}" x2="${curX.toFixed(1)}" y2="${padT + innerH}" stroke="#397D72" stroke-dasharray="3 3"/>
          <path d="${pathD} L${px(target).toFixed(1)},${(padT + innerH).toFixed(1)} L${padL},${(padT + innerH).toFixed(1)} Z" fill="#E9643518"/>
          <path d="${pathD}" fill="none" stroke="#E96435" stroke-width="3" stroke-linecap="round"/>
          <circle cx="${curX.toFixed(1)}" cy="${curY.toFixed(1)}" r="5" fill="#397D72"/>
          <circle cx="${aftX.toFixed(1)}" cy="${aftY.toFixed(1)}" r="5" fill="#172338"/>
          <text x="${padL - 6}" y="${padT + 6}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">${esc(fmtUsd(pMax))}</text>
          <text x="${padL - 6}" y="${padT + innerH}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">${esc(fmtUsd(pMin))}</text>
          <text x="${padL}" y="${h - 9}" font-size="10" fill="#596273" font-family="monospace">0% 起步</text>
          <text x="${curX.toFixed(1)}" y="${Math.max(padT + 12, curY - 10).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="#225E54" font-family="monospace">当前 ${progressPct.toFixed(0)}%</text>
          <text x="${w - padR}" y="${h - 9}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">100% 毕业发射</text>
        `;
      }
    }

    document.querySelectorAll('[data-pf-preset]').forEach(btn => {
      btn.addEventListener('click', () => loadPreset(btn.dataset.pfPreset));
    });
    ['pf-vbase', 'pf-target', 'pf-raised', 'pf-buy', 'pf-base-usd', 'pf-fee'].forEach(id => {
      $(id)?.addEventListener('input', calc);
    });
    loadPreset('sol');

    fetchLlamaPrices(['coingecko:solana']).then(coins => {
      const p = coins?.['coingecko:solana']?.price;
      if (p) {
        presets.sol.baseUsd = Number(p.toFixed(2));
        if (unit === 'SOL') {
          $('pf-base-usd').value = presets.sol.baseUsd;
          calc();
        }
        const badge = $('pf-live-badge');
        if (badge) {
          badge.classList.add('is-live');
          badge.innerHTML = `<span class="dot" aria-hidden="true"></span>已同步 SOL 现价 ${fmtUsd(p)}`;
        }
      }
    });
  }

  // =========================================================================
  // 8. DUNE BURN BOARD (00:00 / 12:00 BJ + Anubis RPC): /products/dune-burn-board/
  // =========================================================================
  function initDuneBoard() {
    function tickClocks() {
      const nowMs = Date.now();
      const t00 = nextBeijingHour(0, 0);
      const t12 = nextBeijingHour(12, 0);
      const t08 = nextBeijingHour(8, 0); // UTC 00:00 = Beijing 08:00
      setText('db-clock-00', formatCountdown(t00 - nowMs));
      setText('db-clock-12', formatCountdown(t12 - nowMs));
      setText('db-clock-08', formatCountdown(t08 - nowMs));
    }
    tickClocks();
    setInterval(tickClocks, 1000);

    async function runProbe() {
      const statusEl = $('db-rpc-badge');
      const listEl = $('db-rpc-list');
      if (statusEl) statusEl.innerHTML = '<span class="dot" aria-hidden="true"></span>正在按官方优先顺序只读探测 Anubis 6714...';
      const { active, logs } = await probeAnubisRpc();
      if (active) {
        setText('db-block-num', `#${fmtInt(active.block)}`);
        setText('db-gas-live', active.gasGwei > 0 ? `${active.gasGwei.toFixed(3)} Gwei` : '< 0.01 Gwei');
        setText('db-rpc-active', `${active.url} (${active.ms}ms)`);
        if (statusEl) {
          statusEl.className = 'live-pill is-live';
          statusEl.innerHTML = `<span class="dot" aria-hidden="true"></span>Anubis 6714 实测在线 · ${active.role}`;
        }
      } else {
        setText('db-block-num', '#23,248,357 (基准)');
        setText('db-gas-live', '1.00 Gwei (基准)');
        setText('db-rpc-active', '离线基准模式 · 官方主节点 rpc.anubispace.org');
        if (statusEl) {
          statusEl.className = 'live-pill is-warn';
          statusEl.innerHTML = '<span class="dot" aria-hidden="true"></span>当前网络受限，已切换基准数据';
        }
      }
      if (listEl) {
        const logMap = new Map(logs.map(l => [l.url, l]));
        listEl.innerHTML = ANUBIS_RPCS.map((node, i) => {
          const hit = logMap.get(node.url);
          let cls = '', tag = '待命（高优节点已响应）';
          if (hit) {
            cls = hit.ok ? 'is-ok' : 'is-fail';
            tag = hit.ok ? `在线 · #${fmtInt(hit.block)} · ${hit.ms}ms` : `超时/回退 (${hit.ms}ms)`;
          }
          return `<div class="rpc-row ${cls}"><span>${i + 1}. <strong>${esc(node.role)}</strong> · <code>${esc(node.url)}</code></span><span>${esc(tag)}</span></div>`;
        }).join('');
      }
    }

    $('db-probe-btn')?.addEventListener('click', runProbe);
    runProbe();

    // Gas bidding strategy simulator
    function calcGas() {
      const baseGwei = Math.max(0.1, num('db-base-gwei', 2));
      const mult = clamp(num('db-mult', 1.5), 1, 5);
      const gasLimit = clamp(Math.round(num('db-gas-limit', 180000)), 21000, 1000000);
      const crowd = $('db-crowd')?.value || 'mid';
      setText('db-mult-val', `${mult.toFixed(1)}x`);

      const crowdFactor = crowd === 'high' ? 2.2 : crowd === 'low' ? 1.0 : 1.4;
      const bidGwei = baseGwei * mult * crowdFactor;
      const feeDai = (bidGwei * 1e-9) * gasLimit;
      const leadTime = crowd === 'high' ? '提前 2~3 秒预签并保持单一 Nonce' : crowd === 'low' ? '准点广播即可，避免无效加价' : '提前 1~2 秒就绪，优先使用官方 rpc.anubispace.org';

      setText('db-kpi-bid', `${bidGwei.toFixed(2)} Gwei`);
      setText('db-kpi-fee', `${feeDai.toFixed(5)} gasDAI`);
      setText('db-kpi-tip', leadTime);
    }

    ['db-base-gwei', 'db-mult', 'db-gas-limit'].forEach(id => $(id)?.addEventListener('input', calcGas));
    $('db-crowd')?.addEventListener('change', calcGas);
    calcGas();

    // Render 24h Beijing rhythm heatmap SVG
    const heatSvg = $('db-heatmap');
    if (heatSvg) {
      const weights = [98, 42, 22, 18, 16, 19, 32, 68, 92, 54, 48, 72, 96, 58, 44, 40, 46, 52, 60, 64, 70, 74, 78, 86];
      const w = 600, h = 150, padL = 32, padR = 12, padT = 22, padB = 26;
      const innerW = w - padL - padR, innerH = h - padT - padB;
      const bw = innerW / 24 - 4;
      const bars = weights.map((val, hr) => {
        const bh = (val / 100) * innerH;
        const x = padL + hr * (innerW / 24) + 2;
        const y = padT + innerH - bh;
        const isPeak = hr === 0 || hr === 8 || hr === 12;
        const fill = isPeak ? '#E96435' : '#397D72';
        const lbl = hr % 4 === 0 ? `<text x="${(x + bw / 2).toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="10" fill="#596273" font-family="monospace">${pad(hr)}:00</text>` : '';
        const peakLbl = isPeak ? `<text x="${(x + bw / 2).toFixed(1)}" y="${Math.max(12, y - 5).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="#AD3E19" font-family="monospace">${hr === 8 ? '重置' : '窗口'}</text>` : '';
        return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${fill}" opacity="${isPeak ? '1' : '0.68'}"/>${lbl}${peakLbl}`;
      }).join('');
      heatSvg.innerHTML = `<line x1="${padL}" y1="${padT + innerH}" x2="${w - padR}" y2="${padT + innerH}" stroke="#CBBFA7"/>${bars}`;
    }
  }

  // =========================================================================
  // 9. COINMARKETCAL EVENTS & .ICS EXPORT: /products/coinmarketcal-events/
  // =========================================================================
  function initCoinmarketcal() {
    const events = [
      { id: 'lgns-reset', cat: 'burn', catLabel: '燃烧重置', title: 'Polygon LGNS 燃烧网关每日额度重置（84,000 LGNS）', getStart: () => nextBeijingHour(8, 0), rrule: 'FREQ=DAILY', desc: 'UTC 00:00 / 北京时间 08:00 重置每日全网燃烧上限 84,000 LGNS，单笔最低 500 LGNS。' },
      { id: 'power-00', cat: 'burn', catLabel: '燃烧重置', title: '每日零点场燃烧抢算力窗口（北京时间 00:00）', getStart: () => nextBeijingHour(0, 0), rrule: 'FREQ=DAILY', desc: '建议提前 10 分钟检查 gasDAI 余额与官方 Anubis RPC 节点延迟。' },
      { id: 'power-12', cat: 'burn', catLabel: '燃烧重置', title: '每日午间场燃烧抢算力窗口（北京时间 12:00）', getStart: () => nextBeijingHour(12, 0), rrule: 'FREQ=DAILY', desc: '午间场窗口开启前核对钱包网络（Anubis 6714）与余额。' },
      { id: 'eth-upgrade', cat: 'upgrade', catLabel: '网络升级', title: '以太坊执行层 / Blob 扩容年度升级窗口评估', getStart: () => Date.UTC(2027, 2, 18, 12, 0, 0), rrule: '', desc: '关注 L2 DA 成本变化与 EIP-1559 燃烧率拐点。' },
      { id: 'arb-unlock', cat: 'halving', catLabel: '减半与供给', title: '主流 L2 月度 16 日固定代币解锁窗口', getStart: () => { const d = new Date(); let m = d.getUTCMonth(), y = d.getUTCFullYear(); if (d.getUTCDate() >= 16) { m++; if (m > 11) { m = 0; y++; } } return Date.UTC(y, m, 16, 13, 0, 0); }, rrule: 'FREQ=MONTHLY;BYMONTHDAY=16', desc: '每月 16 日前后需提前用 Tokenomist 抛压计算器复核流通盘变化。' },
      { id: 'airdrop-snap', cat: 'airdrop', catLabel: '空投快照', title: '季度生态活跃地址与域名绑定快照自查日', getStart: () => { const d = new Date(); const nextQ = Math.floor(d.getUTCMonth() / 3) * 3 + 3; return Date.UTC(d.getUTCFullYear(), nextQ, 1, 0, 0, 0); }, rrule: '', desc: '季度末前完成防女巫清单体检、域名绑定与连签打卡，避免漏掉快照。' },
      { id: 'btc-halving', cat: 'halving', catLabel: '减半与供给', title: '比特币第五次区块奖励减半预计窗口（区块 #1,050,000）', getStart: () => Date.UTC(2028, 3, 17, 0, 0, 0), rrule: '', desc: '区块奖励将从 3.125 BTC 降至 1.5625 BTC，提前规划 600 天级别跨周期仓位。' }
    ];

    let activeCat = 'all';

    function visibleEvents() {
      return events.filter(e => activeCat === 'all' || e.cat === activeCat);
    }

    function renderEvents() {
      const box = $('cm-list');
      if (!box) return;
      const list = visibleEvents();
      box.innerHTML = list.map(ev => {
        const ms = ev.getStart();
        const dStr = new Date(ms).toLocaleString('zh-CN', { hour12: false });
        return `<article class="event-card" data-ev-id="${esc(ev.id)}">
          <div>
            <div class="event-head">
              <span class="risk-tag ${ev.cat === 'burn' ? 'high' : ev.cat === 'airdrop' ? 'low' : 'mid'}">${esc(ev.catLabel)}</span>
              <span class="event-countdown" data-countdown-for="${esc(ev.id)}">${esc(formatCountdown(ms - Date.now()))}</span>
            </div>
            <h3 style="margin-top:10px">${esc(ev.title)}</h3>
            <p style="margin-top:6px;font-size:.86rem;color:var(--muted)">${esc(ev.desc)}</p>
          </div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding-top:10px;border-top:1px dashed #D8CFBD">
            <small style="font-family:var(--mono)">下次触发：${esc(dStr)}</small>
            <button type="button" class="button secondary" data-ics-one="${esc(ev.id)}">导出 .ics 提醒</button>
          </div>
        </article>`;
      }).join('');

      box.querySelectorAll('[data-ics-one]').forEach(btn => {
        btn.addEventListener('click', () => {
          const ev = events.find(x => x.id === btn.dataset.icsOne);
          if (!ev) return;
          exportIcsEvents([{ uid: ev.id, startMs: ev.getStart(), title: ev.title, desc: ev.desc, rrule: ev.rrule }], `BurnDial-${ev.id}.ics`);
          setText('cm-status', `已导出「${ev.title}」日历文件 (.ics)，在手机上点击即可导入系统日历。`);
        });
      });
    }

    function tickEvents() {
      const nowMs = Date.now();
      events.forEach(ev => {
        const el = document.querySelector(`[data-countdown-for="${ev.id}"]`);
        if (el) el.textContent = formatCountdown(ev.getStart() - nowMs);
      });
    }

    document.querySelectorAll('[data-cm-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.cmCat;
        document.querySelectorAll('[data-cm-cat]').forEach(b => {
          const act = b === btn;
          b.classList.toggle('is-active', act);
          b.setAttribute('aria-pressed', String(act));
        });
        renderEvents();
      });
    });

    $('cm-export-all')?.addEventListener('click', () => {
      const list = visibleEvents();
      exportIcsEvents(list.map(ev => ({ uid: ev.id, startMs: ev.getStart(), title: ev.title, desc: ev.desc, rrule: ev.rrule })), 'BurnDial-Crypto-Events.ics');
      setText('cm-status', `已打包导出 ${list.length} 条提醒至 BurnDial-Crypto-Events.ics。`);
    });

    // Custom event builder
    const customTime = $('cm-custom-time');
    if (customTime) {
      const d = new Date(Date.now() + 24 * 3600 * 1000);
      customTime.value = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
    }
    $('cm-custom-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const title = ($('cm-custom-title')?.value || '').trim() || '自定义币圈解锁/空投提醒';
      const ts = new Date($('cm-custom-time')?.value || '').getTime();
      if (!Number.isFinite(ts)) {
        setText('cm-status', '请选择有效的提醒日期与时间。');
        return;
      }
      exportIcsEvents([{ uid: `custom-${ts}`, startMs: ts, title, desc: '通过燃历 BurnDial 自定义生成的加密日历提醒 · https://burndial.org/products/coinmarketcal-events/' }], 'BurnDial-Custom-Reminder.ics');
      setText('cm-status', `已生成自定义提醒「${title}」并开始下载 .ics 文件。`);
    });

    renderEvents();
    setInterval(tickEvents, 1000);
  }

  // =========================================================================
  // 10. LAYER3 QUESTS & STREAK COMPOUNDING: /products/layer3-quests/
  // =========================================================================
  function initLayer3() {
    const STORAGE_KEY = 'burndial.quests.v1';
    const checks = Array.from(document.querySelectorAll('[data-quest-day]'));

    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (Array.isArray(saved)) {
        checks.forEach(cb => { cb.checked = saved.includes(cb.dataset.questDay); });
      }
    } catch {}

    function renderQuests() {
      let done = 0, xp = 0;
      const saved = [];
      checks.forEach(cb => {
        const box = cb.closest('.check-item');
        if (box) box.classList.toggle('is-checked', cb.checked);
        if (cb.checked) {
          done++;
          xp += Number(cb.dataset.xp || 100);
          saved.push(cb.dataset.questDay);
        }
      });
      const pct = checks.length ? (done / checks.length) * 100 : 0;
      setText('l3-done-count', `${done} / ${checks.length} 天`);
      setText('l3-xp-total', `${fmtInt(xp)} XP`);
      setText('l3-streak-badge', done === checks.length ? '7 天满勤已达成！' : `再打卡 ${checks.length - done} 天解锁 7 天满勤连签`);
      const bar = $('l3-progress-fill');
      if (bar) bar.style.width = `${pct.toFixed(1)}%`;
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch {}
    }

    checks.forEach(cb => cb.addEventListener('change', renderQuests));
    $('l3-reset')?.addEventListener('click', () => {
      checks.forEach(cb => { cb.checked = false; });
      renderQuests();
    });
    renderQuests();

    // Streak compounding calculator
    function calc() {
      const basePts = Math.max(1, num('l3-base-pts', 100));
      const days = clamp(Math.round(num('l3-days', 30)), 7, 180);
      const streakBoost = clamp(num('l3-boost', 15), 0, 100) / 100; // extra per 7-day cycle
      const ptVal = Math.max(0, num('l3-pt-val', 0.015));
      const dailyGas = Math.max(0, num('l3-gas', 0.01));

      setText('l3-days-val', `${days} 天`);
      setText('l3-boost-val', `+${Math.round(streakBoost * 100)}% / 周`);

      let totalPts = 0, baseOnly = 0;
      const weeklyBars = [];
      for (let d = 1; d <= days; d++) {
        const weekIdx = Math.floor((d - 1) / 7);
        const mult = 1 + Math.min(weekIdx, 6) * streakBoost;
        const dayPts = basePts * mult;
        totalPts += dayPts;
        baseOnly += basePts;
        if (d <= 30) weeklyBars.push({ d, pts: dayPts, bonus: dayPts - basePts });
      }
      const bonusPts = totalPts - baseOnly;
      const estValue = totalPts * ptVal;
      const totalGas = days * dailyGas;
      const netEst = estValue - totalGas;

      setText('l3-kpi-pts', `${fmtInt(totalPts)} 积分`);
      setText('l3-kpi-bonus', `其中连签复利加成 +${fmtInt(bonusPts)} (${((bonusPts / Math.max(1, baseOnly)) * 100).toFixed(1)}%)`);
      setText('l3-kpi-net', fmtUsd(netEst));
      setText('l3-kpi-gas', `累计 Gas 约 ${fmtUsd(totalGas)}`);

      // SVG 30-day streak growth bar chart
      const svg = $('l3-chart');
      if (svg && weeklyBars.length) {
        const w = 600, h = 175, padL = 40, padR = 14, padT = 18, padB = 26;
        const innerW = w - padL - padR, innerH = h - padT - padB;
        const maxP = Math.max(1, ...weeklyBars.map(x => x.pts));
        const bw = innerW / weeklyBars.length - 3;
        const rects = weeklyBars.map((item, i) => {
          const x = padL + i * (innerW / weeklyBars.length) + 1.5;
          const totalH = (item.pts / maxP) * innerH;
          const baseH = ((item.pts - item.bonus) / maxP) * innerH;
          const bonusH = Math.max(0, totalH - baseH);
          const yBase = padT + innerH - baseH;
          const yBonus = yBase - bonusH;
          return `<rect x="${x.toFixed(1)}" y="${yBase.toFixed(1)}" width="${bw.toFixed(1)}" height="${baseH.toFixed(1)}" fill="#397D72"/>` +
            `<rect x="${x.toFixed(1)}" y="${yBonus.toFixed(1)}" width="${bw.toFixed(1)}" height="${bonusH.toFixed(1)}" fill="#E96435"/>`;
        }).join('');
        svg.innerHTML = `
          <line x1="${padL}" y1="${padT + innerH}" x2="${w - padR}" y2="${padT + innerH}" stroke="#CBBFA7"/>
          <text x="${padL - 5}" y="${padT + 6}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">${fmtInt(maxP)}</text>
          <text x="${padL - 5}" y="${padT + innerH}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">0</text>
          ${rects}
          <text x="${padL}" y="${h - 8}" font-size="10" fill="#596273" font-family="monospace">Day 1</text>
          <text x="${padL + innerW / 2}" y="${h - 8}" text-anchor="middle" font-size="10" fill="#596273" font-family="monospace">Day ${Math.ceil(weeklyBars.length / 2)}</text>
          <text x="${w - padR}" y="${h - 8}" text-anchor="end" font-size="10" fill="#596273" font-family="monospace">Day ${weeklyBars.length} (橙色=连签加成)</text>
        `;
      }
    }

    ['l3-base-pts', 'l3-days', 'l3-boost', 'l3-pt-val', 'l3-gas'].forEach(id => $(id)?.addEventListener('input', calc));
    calc();
  }

  // Router by body[data-tool]
  const tool = document.body.dataset.tool;
  const routes = {
    hub: initHub,
    'tokenomist-unlocks': initTokenomist,
    'ultrasound-burn': initUltrasound,
    'cryptorank-roi': initCryptorank,
    'dropstab-airdrop': initDropstab,
    'airdrops-checklist': initSybil,
    'rootdata-funding': initRootdata,
    'pumpfun-curve': initPumpfun,
    'dune-burn-board': initDuneBoard,
    'coinmarketcal-events': initCoinmarketcal,
    'layer3-quests': initLayer3
  };
  if (tool && routes[tool]) routes[tool]();
})();
