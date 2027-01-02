import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PORTALS } from './data/portals-meta.mjs';
import { UNLOCK_ENTITIES } from './data/portal-unlocks.mjs';
import { BURN_ENTITIES } from './data/portal-burn.mjs';
import { ROI_ENTITIES } from './data/portal-roi.mjs';
import { AIRDROP_ENTITIES } from './data/portal-airdrop.mjs';
import { SYBIL_ENTITIES } from './data/portal-sybil.mjs';
import { FUNDING_ENTITIES } from './data/portal-funding.mjs';
import { CURVE_ENTITIES } from './data/portal-curve.mjs';
import { DUNE_ENTITIES } from './data/portal-dune.mjs';
import { EVENT_ENTITIES } from './data/portal-events.mjs';
import { QUEST_ENTITIES } from './data/portal-quests.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const TODAY = '2027-01-02';

const DATA_MAP = {
  'tokenomist-unlocks': UNLOCK_ENTITIES,
  'ultrasound-burn': BURN_ENTITIES,
  'cryptorank-roi': ROI_ENTITIES,
  'dropstab-airdrop': AIRDROP_ENTITIES,
  'airdrops-checklist': SYBIL_ENTITIES,
  'rootdata-funding': FUNDING_ENTITIES,
  'pumpfun-curve': CURVE_ENTITIES,
  'dune-burn-board': DUNE_ENTITIES,
  'coinmarketcal-events': EVENT_ENTITIES,
  'layer3-quests': QUEST_ENTITIES
};

const esc = s => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const jsonSafe = obj => JSON.stringify(obj, null, 2).replace(/<\//g, '<\\/');

const fmtCompact = n => {
  if (!Number.isFinite(n)) return '—';
  const a = Math.abs(n);
  const s = n < 0 ? '-' : '';
  if (a >= 1e12) return `${s}${(a / 1e12).toFixed(2)}T`;
  if (a >= 1e9) return `${s}${(a / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `${s}${(a / 1e6).toFixed(2)}M`;
  if (a >= 1e4) return `${s}${(a / 1e3).toFixed(1)}K`;
  return `${s}${a.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
};

const fmtUsd = n => {
  if (!Number.isFinite(n)) return '—';
  const a = Math.abs(n);
  const s = n < 0 ? '-' : '';
  if (a >= 1e6) return `${s}$${fmtCompact(a)}`;
  if (a >= 100) return `${s}$${a.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  if (a >= 1) return `${s}$${a.toFixed(2)}`;
  if (a >= 0.01) return `${s}$${a.toFixed(4)}`;
  return `${s}$${a.toFixed(6)}`;
};

function svgSymbols() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" style="position:absolute;overflow:hidden">
<defs>
<symbol id="i-mark" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" stroke-dasharray="1 3.18879" stroke-width="3"/><path d="M24 3v7m0 28v7M3 24h7m28 0h7" stroke="currentColor" stroke-width="1.5"/><path d="M25 10c2 8-5 10-2 15 3-2 5-5 5-7 8 9 3 17-4 17-8 0-11-9-5-16 0 4 1 5 2 5-2-5 4-9 4-14Z" fill="#E96435"/></symbol>
<symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="i-lock" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.7"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></g></symbol>
</defs>
</svg>`;
}

function siteHeader(active = 'products') {
  return `<header class="site-header">
<div class="container header-inner">
<a class="brand" href="/" aria-label="燃历 BurnDial 首页"><svg width="42" height="42" aria-hidden="true"><use href="#i-mark"/></svg><span>燃历 <b>BurnDial</b></span></a>
<nav class="main-nav" aria-label="主导航">
<a href="/"${active === 'home' ? ' aria-current="page"' : ''}>600 天时间票</a>
<a href="/products/"${active === 'products' ? ' aria-current="page"' : ''}>超级门户</a>
<a href="/products/directory/"${active === 'directory' ? ' aria-current="page"' : ''}>126 实体索引</a>
<a href="/zh/reset-time/">重置时钟</a>
</nav>
<a class="language-switch" href="/en/burn-calculator/" lang="en" hreflang="en">EN <span aria-hidden="true">↗</span></a>
</div>
</header>`;
}

function portalRail(activePortalId = '') {
  const links = [
    `<a href="/products/"${activePortalId === 'hub' ? ' aria-current="page"' : ''}><b>ALL</b> 超级门户</a>`,
    `<a href="/products/directory/"${activePortalId === 'directory' ? ' aria-current="page"' : ''}><b>126</b> 全站索引</a>`,
    ...PORTALS.map(p => `<a href="/products/${p.id}/"${activePortalId === p.id ? ' aria-current="page"' : ''}><b>${p.num}</b> ${esc(p.shortName)} (${DATA_MAP[p.id].length})</a>`)
  ];
  return `<!-- BD_PORTAL_RAIL_START -->
<div class="portal-rail-wrap">
<nav class="container portal-rail" aria-label="燃历 10 大超级子门户快速切换">
${links.join('\n')}
</nav>
</div>
<!-- BD_PORTAL_RAIL_END -->`;
}

function globalSearchWidget(idSuffix = 'top') {
  return `<section class="global-search-shell" data-global-search aria-label="全站 126 实体直达检索">
<div class="global-search-head">
<label for="bd-gs-${idSuffix}">🔎 全局搜索 126 个代币解锁 / 燃烧通缩 / 空投 / 防女巫 / 抢算力实体页</label>
<span class="global-search-meta">10 大子门户 · 146 页即时直达 · 回车跳转</span>
</div>
<div class="global-search-input-wrap">
<input id="bd-gs-${idSuffix}" type="search" data-global-search-input autocomplete="off" placeholder="输入代币或专题关键词（如 ARB、SUI、ETH、LGNS、HYPE、MetaMask、女巫、11:59、FOMC、打卡）">
<a class="button secondary" href="/products/directory/">浏览全部 126 页 →</a>
</div>
<div class="global-search-hot">
<span>热门直达：</span>
<a href="/products/tokenomist-unlocks/arb/">ARB 解锁</a>
<a href="/products/tokenomist-unlocks/lgns-600d/">LGNS 600天</a>
<a href="/products/ultrasound-burn/eth-eip1559/">ETH 燃烧</a>
<a href="/products/ultrasound-burn/lgns-500-burn/">LGNS 500起烧</a>
<a href="/products/cryptorank-roi/hyperliquid-no-vc/">HYPE 零VC</a>
<a href="/products/dropstab-airdrop/metamask-airdrop/">MetaMask 空投</a>
<a href="/products/airdrops-checklist/sybil-clustering/">女巫聚类</a>
<a href="/products/dune-burn-board/anubis-1159-burn-window/">11:59 窗口</a>
<a href="/products/coinmarketcal-events/daily-utc0-reset/">UTC 00:00</a>
<a href="/products/layer3-quests/7day-checkin-streak/">7天连签</a>
</div>
<div class="gs-results" data-global-search-results hidden></div>
</section>`;
}

function entityMetricSummary(portalId, e) {
  switch (portalId) {
    case 'tokenomist-unlocks': {
      const pct = ((e.cliff + e.linear) / e.circSupply) * 100;
      return { badge: `30天 ${pct.toFixed(2)}% 流通`, sub: `流通 ${fmtCompact(e.circSupply)} / 总量 ${fmtCompact(e.totalSupply)} · ${e.schedule}` };
    }
    case 'ultrasound-burn': {
      const netPct = ((e.annualIssue - e.annualBurn) / e.supply) * 100;
      return { badge: `净变动 ${netPct > 0 ? '+' : ''}${netPct.toFixed(2)}%/年`, sub: `${e.mechanism}` };
    }
    case 'cryptorank-roi': {
      const sx = e.cur / e.seed;
      return { badge: `TGE ${e.tge}% · 种子 ${sx.toFixed(1)}x`, sub: `总融资 ${e.raised}` };
    }
    case 'dropstab-airdrop': {
      const cost = e.txs * e.gas + e.slip;
      return { badge: `单号约 ${fmtUsd(cost)}`, sub: `${e.network} · 预期单号 ${fmtUsd(e.reward)} · 合格率 ${e.qual}%` };
    }
    case 'airdrops-checklist':
      return { badge: e.riskWeight.split(' · ')[0], sub: e.caseStudy };
    case 'rootdata-funding':
      return { badge: `热度 ${e.heat}/100`, sub: `${e.stage} · 常见估值 ${e.valRange}` };
    case 'pumpfun-curve':
      return { badge: `${e.vBase}/${e.target} ${e.unit}`, sub: e.mechanic };
    case 'dune-burn-board':
      return { badge: `${e.baseGwei} Gwei · ${e.crowd.toUpperCase()}`, sub: e.windowLabel };
    case 'coinmarketcal-events':
      return { badge: e.catLabel, sub: e.icsTitle };
    case 'layer3-quests':
      return { badge: `${e.days}天 · +${e.boost}%/周`, sub: `${e.steps.length} 步持久化任务清单 · 日均 Gas ${fmtUsd(e.dailyGas)}` };
    default:
      return { badge: e.ticker, sub: e.name };
  }
}

function buildInteractiveMarkup(portal, e) {
  switch (portal.interactiveType) {
    case 'unlock': {
      const total = e.cliff + e.linear;
      const pct = (total / e.circSupply) * 100;
      const usd = total * e.price;
      return `
<div class="tool-grid">
<section class="tool-panel teal-top" aria-labelledby="en-in-title">
<header class="section-head"><span class="section-no">01 / ${esc(e.ticker)} UNLOCK SIMULATOR</span><h2 id="en-in-title">${esc(e.ticker)} 专属抛压参数（已预填基准数据）</h2></header>
<div class="tool-form-grid">
<div class="tool-field"><label for="en-price">参考现货价 (USD)</label><input id="en-price" type="number" step="any" min="0" value="${e.price}"></div>
<div class="tool-field"><label for="en-circ">当前流通盘 (枚)</label><input id="en-circ" type="number" step="any" min="1" value="${e.circSupply}"></div>
<div class="tool-field"><label for="en-cliff">单日悬崖解锁量 (枚)</label><input id="en-cliff" type="number" step="any" min="0" value="${e.cliff}"></div>
<div class="tool-field"><label for="en-linear">30日线性释放量 (枚)</label><input id="en-linear" type="number" step="any" min="0" value="${e.linear}"></div>
<div class="tool-field"><label for="en-days">线性周期 (天)</label><input id="en-days" type="number" step="1" min="1" max="600" value="${e.linearDays}"></div>
<div class="tool-field"><label for="en-vol">24h 现货成交量 (USD)</label><input id="en-vol" type="number" step="any" min="1" value="${e.vol24h}"></div>
<div class="tool-field full">
<div class="range-head"><label for="en-sell">假设实际卖出变现比例</label><span id="en-sell-val" class="range-val">${e.sellRatio}%</span></div>
<input id="en-sell" type="range" min="5" max="100" step="5" value="${e.sellRatio}">
<small>滑动压力测试不同机构/早期持币人实际抛售意愿下的市场承接天数。</small>
</div>
</div>
</section>
<section class="tool-panel brass-top" aria-labelledby="en-out-title">
<header class="section-head"><span class="section-no">02 / SELL-PRESSURE TELEMETRY</span><h2 id="en-out-title">${esc(e.ticker)} 流通冲击与消化评估</h2></header>
<div class="kpi-grid">
<div class="kpi-box accent"><span class="kpi-label">30日解锁占流通盘</span><strong class="kpi-value" id="en-kpi-pct">${pct.toFixed(2)}%</strong><span class="kpi-sub" id="en-kpi-risk">实时评估</span></div>
<div class="kpi-box"><span class="kpi-label">本次解锁总估值</span><strong class="kpi-value" id="en-kpi-usd">${fmtUsd(usd)}</strong><span class="kpi-sub">按当前输入现货单价</span></div>
<div class="kpi-box teal"><span class="kpi-label">日均新增流通</span><strong class="kpi-value" id="en-kpi-daily">${fmtCompact(total / 30)} / 天</strong><span class="kpi-sub" id="en-kpi-daily-usd">估算日均卖压</span></div>
<div class="kpi-box ink"><span class="kpi-label">24h 成交量消化天数</span><strong class="kpi-value" id="en-kpi-absorb">0.05 天</strong><span class="kpi-sub" id="en-kpi-absorb-sub">流动性承接评估</span></div>
</div>
<div class="chart-card">
<div class="chart-title"><span>${esc(e.ticker)} 未来 30 日解锁估值冲击柱状图</span><span>橙=悬崖日 · 青=线性日</span></div>
<svg id="en-chart" class="chart-svg" viewBox="0 0 600 190" role="img" aria-label="${esc(e.ticker)} 未来30天代币解锁冲击图"></svg>
</div>
</section>
</div>`;
    }

    case 'burn': {
      const netPct = ((e.annualIssue - e.annualBurn) / e.supply) * 100;
      return `
<div class="tool-grid">
<section class="tool-panel teal-top" aria-labelledby="en-in-title">
<header class="section-head"><span class="section-no">01 / ${esc(e.ticker)} DEFLATION CONTROLS</span><h2 id="en-in-title">${esc(e.ticker)} vs LGNS 通缩曲线参数</h2></header>
<div class="tool-form-grid">
<div class="tool-field full"><label for="en-supply">${esc(e.ticker)} 基准流通总供给 (枚)</label><input id="en-supply" type="number" step="any" min="1000" value="${e.supply}"></div>
<div class="tool-field"><label for="en-burn">年化燃烧销毁量 (枚/年)</label><input id="en-burn" type="number" step="any" min="0" value="${e.annualBurn}"></div>
<div class="tool-field"><label for="en-issue">年化新增增发量 (枚/年)</label><input id="en-issue" type="number" step="any" min="0" value="${e.annualIssue}"></div>
<div class="tool-field full">
<div class="range-head"><label for="en-lgns-daily">对照：LGNS 每日全网燃烧量</label><span id="en-lgns-val" class="range-val">${e.lgnsDailyDefault.toLocaleString('zh-CN')} LGNS / 天</span></div>
<input id="en-lgns-daily" type="range" min="500" max="84000" step="500" value="${e.lgnsDailyDefault}">
<small>Polygon LGNS 燃烧网关规则：单笔最低 500，每日全网硬上限 84,000 LGNS。</small>
</div>
<div class="tool-field full">
<div class="range-head"><label for="en-years">多年度供给收缩推演周期</label><span id="en-years-val" class="range-val">${e.yearsDefault} 年</span></div>
<input id="en-years" type="range" min="1" max="5" step="1" value="${e.yearsDefault}">
</div>
</div>
</section>
<section class="tool-panel brass-top" aria-labelledby="en-out-title">
<header class="section-head"><span class="section-no">02 / SUPPLY CONTRACTION CURVE</span><h2 id="en-out-title">净通缩率与 1–5 年供给走势对比</h2></header>
<div class="kpi-grid">
<div class="kpi-box teal"><span class="kpi-label">${esc(e.ticker)} 模拟年销毁量</span><strong class="kpi-value" id="en-kpi-burn">${fmtCompact(e.annualBurn)} / 年</strong><span class="kpi-sub" id="en-kpi-state">${netPct < 0 ? '净通缩' : '温和净通胀'}</span></div>
<div class="kpi-box accent"><span class="kpi-label">${esc(e.ticker)} 年化净变动率</span><strong class="kpi-value" id="en-kpi-net">${netPct > 0 ? '+' : ''}${netPct.toFixed(2)}% / 年</strong><span class="kpi-sub">(年增发 − 年销毁) ÷ 总供给</span></div>
<div class="kpi-box ink"><span class="kpi-label">LGNS 对照年收缩率</span><strong class="kpi-value" id="en-kpi-lgns">-12.78% / 年</strong><span class="kpi-sub" id="en-kpi-lgns-sub">主动规则销毁基准</span></div>
<div class="kpi-box"><span class="kpi-label">归属对照周期</span><strong class="kpi-value">600 天线性</strong><span class="kpi-sub">1 LGNS = 1 DAI 理论账面值</span></div>
</div>
<div class="chart-card">
<div class="chart-title"><span>${esc(e.ticker)} vs LGNS 供给指数曲线（起始 = 100）</span><span>青线=${esc(e.ticker)} · 橙线=LGNS</span></div>
<svg id="en-chart" class="chart-svg" viewBox="0 0 600 215" role="img" aria-label="${esc(e.ticker)} 与 LGNS 供给通缩对比曲线"></svg>
</div>
</section>
</div>`;
    }

    case 'roi':
      return `
<div class="tool-grid">
<section class="tool-panel teal-top" aria-labelledby="en-in-title">
<header class="section-head"><span class="section-no">01 / ${esc(e.ticker)} VALUATION INPUTS</span><h2 id="en-in-title">${esc(e.ticker)} 各轮次成本与 FDV 参数</h2></header>
<div class="tool-form-grid">
<div class="tool-field full"><label for="en-supply">代币最大总供给 (枚)</label><input id="en-supply" type="number" step="any" min="1" value="${e.supply}"></div>
<div class="tool-field"><label for="en-seed">种子轮单价 (USD)</label><input id="en-seed" type="number" step="any" min="0.000001" value="${e.seed}"></div>
<div class="tool-field"><label for="en-priv">私募轮单价 (USD)</label><input id="en-priv" type="number" step="any" min="0.000001" value="${e.priv}"></div>
<div class="tool-field"><label for="en-pub">公募 / 上线参考价 (USD)</label><input id="en-pub" type="number" step="any" min="0.000001" value="${e.pub}"></div>
<div class="tool-field"><label for="en-cur">当前二级现价 (USD)</label><input id="en-cur" type="number" step="any" min="0.000001" value="${e.cur}"></div>
<div class="tool-field full"><label for="en-tge">TGE 初始流通比例 (%)</label><input id="en-tge" type="number" step="0.1" min="0.5" max="100" value="${e.tge}"></div>
</div>
</section>
<section class="tool-panel brass-top" aria-labelledby="en-out-title">
<header class="section-head"><span class="section-no">02 / VC MULTIPLIER DIAGNOSIS</span><h2 id="en-out-title">机构倍数、FDV 与回本估值体检</h2></header>
<div class="kpi-grid cols-3">
<div class="kpi-box accent"><span class="kpi-label">种子轮倍数</span><strong class="kpi-value" id="en-kpi-seed">${(e.cur / e.seed).toFixed(1)}x</strong></div>
<div class="kpi-box teal"><span class="kpi-label">私募轮倍数</span><strong class="kpi-value" id="en-kpi-priv">${(e.cur / e.priv).toFixed(2)}x</strong></div>
<div class="kpi-box"><span class="kpi-label">公募参考倍数</span><strong class="kpi-value" id="en-kpi-pub">${(e.cur / e.pub).toFixed(2)}x</strong></div>
</div>
<div class="kpi-grid">
<div class="kpi-box ink"><span class="kpi-label">全稀释估值 (FDV)</span><strong class="kpi-value" id="en-kpi-fdv">${fmtUsd(e.supply * e.cur)}</strong><span class="kpi-sub" id="en-kpi-mcap">TGE 流通占比</span></div>
<div class="kpi-box"><span class="kpi-label">私募保本 FDV</span><strong class="kpi-value" id="en-kpi-be">${fmtUsd(e.supply * e.priv)}</strong><span class="kpi-sub">历史最高参考价 ${fmtUsd(e.ath)}</span></div>
</div>
<div class="chart-card">
<div class="chart-title"><span>${esc(e.ticker)} 各轮次成本 vs 当前现价对比</span><span>USD</span></div>
<div id="en-bars" class="bar-stack"></div>
</div>
<p class="formula" id="en-verdict" style="margin-top:12px">估值体检计算中...</p>
</section>
</div>`;

    case 'airdrop':
      return `
<div class="tool-grid">
<section class="tool-panel teal-top" aria-labelledby="en-in-title">
<header class="section-head"><span class="section-no">01 / ${esc(e.ticker)} BUDGET PLANNER</span><h2 id="en-in-title">${esc(e.ticker)} 多号 Gas 与磨损预算模拟</h2></header>
<div class="tool-form-grid">
<div class="tool-field"><label for="en-acc">计划精品账号数 (个)</label><input id="en-acc" type="number" min="1" max="500" step="1" value="${e.accounts}"></div>
<div class="tool-field"><label for="en-txs">单号累计交互笔数</label><input id="en-txs" type="number" min="1" max="1000" step="1" value="${e.txs}"></div>
<div class="tool-field"><label for="en-gas">平均单笔 Gas 费 (USD)</label><input id="en-gas" type="number" min="0" step="0.01" value="${e.gas}"></div>
<div class="tool-field"><label for="en-slip">单号跨链/滑点磨损 (USD)</label><input id="en-slip" type="number" min="0" step="0.1" value="${e.slip}"></div>
<div class="tool-field full">
<div class="range-head"><label for="en-qual">预期防女巫合格率</label><span id="en-qual-val" class="range-val">${e.qual}%</span></div>
<input id="en-qual" type="range" min="5" max="100" step="5" value="${e.qual}">
</div>
<div class="tool-field full"><label for="en-rew">预期单合格号空投价值 (USD)</label><input id="en-rew" type="number" min="0" step="1" value="${e.reward}"></div>
</div>
</section>
<section class="tool-panel brass-top" aria-labelledby="en-out-title">
<header class="section-head"><span class="section-no">02 / SENSITIVITY MATRIX</span><h2 id="en-out-title">盈亏平衡线与 3×3 收益敏感性矩阵</h2></header>
<div class="kpi-grid">
<div class="kpi-box"><span class="kpi-label">单号总磨损</span><strong class="kpi-value" id="en-kpi-per">—</strong><span class="kpi-sub">Gas + 跨链/滑点</span></div>
<div class="kpi-box"><span class="kpi-label">多号总投入上限</span><strong class="kpi-value" id="en-kpi-budget">—</strong><span class="kpi-sub">全部沉没成本</span></div>
<div class="kpi-box teal"><span class="kpi-label">期望净收益 (Net)</span><strong class="kpi-value" id="en-kpi-net">—</strong><span class="kpi-sub" id="en-kpi-roi">ROI 测算</span></div>
<div class="kpi-box ink"><span class="kpi-label">盈亏平衡单号回报</span><strong class="kpi-value" id="en-kpi-be">—</strong><span class="kpi-sub" id="en-kpi-be-sub">保本线</span></div>
</div>
<div class="table-scroll" tabindex="0" role="region" aria-label="敏感性矩阵">
<table class="data-table" style="min-width:420px">
<thead><tr><th>合格率 \\ 回报</th><th class="num" id="en-mh1">保守</th><th class="num" id="en-mh2">基准</th><th class="num" id="en-mh3">乐观</th></tr></thead>
<tbody id="en-matrix"></tbody>
</table>
</div>
</section>
</div>`;

    case 'sybil': {
      const d = e.defaults;
      const has = k => (d.checks || []).includes(k) ? ' checked' : '';
      return `
<div class="tool-grid">
<section class="tool-panel teal-top" aria-labelledby="en-in-title">
<header class="section-head"><span class="section-no">01 / ${esc(e.ticker)} SELF-AUDIT</span><h2 id="en-in-title">${esc(e.ticker)} 防女巫健康度专项体检</h2></header>
<div class="tool-form-grid">
<div class="tool-field"><label for="en-bal">原生 Gas / 资产留存</label>
<select id="en-bal">
<option value="0"${d.bal === 0 ? ' selected' : ''}>几乎清零 (&lt; $1)</option>
<option value="10"${d.bal === 10 ? ' selected' : ''}>基础留存 ($1–$10)</option>
<option value="18"${d.bal === 18 ? ' selected' : ''}>稳健留存 ($10–$50)</option>
<option value="25"${d.bal === 25 ? ' selected' : ''}>充裕活跃 (&gt; $50)</option>
</select></div>
<div class="tool-field"><label for="en-age">地址首次活跃天数</label>
<select id="en-age">
<option value="4"${d.age === 4 ? ' selected' : ''}>新地址 (&lt; 7天)</option>
<option value="10"${d.age === 10 ? ' selected' : ''}>成长期 (7–30天)</option>
<option value="16"${d.age === 16 ? ' selected' : ''}>成熟期 (30–90天)</option>
<option value="22"${d.age === 22 ? ' selected' : ''}>资深老号 (&gt; 90天)</option>
</select></div>
<div class="tool-field full"><label for="en-did">链上域名 / 身份绑定</label>
<select id="en-did">
<option value="0"${d.did === 0 ? ' selected' : ''}>尚未绑定链上域名</option>
<option value="10"${d.did === 10 ? ' selected' : ''}>已绑定链上域名（.ailgns / ENS）</option>
<option value="15"${d.did === 15 ? ' selected' : ''}>主域名 + 反向解析已激活</option>
</select></div>
</div>
<div class="check-grid" style="margin-top:14px">
<label class="check-item"><input type="checkbox" data-en-sybil value="funding" data-weight="7" data-tip="确保钱包仅从交易所独立提币，归集严格 1 对 1 使用专属充值子地址。"${has('funding')}><span><strong>独立资金源与 1 对 1 归集隔离</strong><small>+7 分 · 彻底阻断资金聚类连通图</small></span></label>
<label class="check-item"><input type="checkbox" data-en-sybil value="weeks" data-weight="6" data-tip="坚持跨 4–12 个自然周自然分散交互，杜绝单日突击刷单。"${has('weeks')}><span><strong>跨 4 周以上自然日分散活跃</strong><small>+6 分 · 满足主流空投活跃月/周门槛</small></span></label>
<label class="check-item"><input type="checkbox" data-en-sybil value="contracts" data-weight="6" data-tip="交互至少 3–5 类不同类型合约（DEX、域名、打卡、OTC、幸运池）。"${has('contracts')}><span><strong>交互 ≥ 3 类独立生态合约</strong><small>+6 分 · 提升合约多样性评分</small></span></label>
<label class="check-item"><input type="checkbox" data-en-sybil value="amounts" data-weight="5" data-tip="每次交互使用自然非整数随机金额，打破批量脚本同额特征。"${has('amounts')}><span><strong>金额差异化（无批量同额流水）</strong><small>+5 分 · 降低时间/金额相似度</small></span></label>
<label class="check-item"><input type="checkbox" data-en-sybil value="gasdai" data-weight="5" data-tip="目标公链（如 Anubis 6714）常留 $5–$15 原生 Gas 余额随时迎快照。"${has('gasdai')}><span><strong>目标公链常备原生 Gas（gasDAI / ETH）</strong><small>+5 分 · 规避余额粉尘一刀切</small></span></label>
<label class="check-item"><input type="checkbox" data-en-sybil value="checkin" data-weight="5" data-tip="通过每日链上打卡与 Snapshot 免 Gas 投票留存长期活跃时间戳。"${has('checkin')}><span><strong>具备每日打卡或 DAO 治理投票记录</strong><small>+5 分 · 证明真实长期社区参与</small></span></label>
<label class="check-item"><input type="checkbox" data-en-sybil value="revoke" data-weight="4" data-tip="每月定期清理过期无限授权，守护钱包与空投成果安全。"${has('revoke')}><span><strong>定期复核并清理高危无限授权</strong><small>+4 分 · 防钓鱼清空资产</small></span></label>
</div>
</section>
<section class="tool-panel brass-top" aria-labelledby="en-out-title">
<header class="section-head"><span class="section-no">02 / SYBIL SCORE GAUGE</span><h2 id="en-out-title">0–100 防女巫健康分与补强建议</h2></header>
<div style="display:grid;place-items:center;padding:6px 0 12px">
<svg viewBox="0 0 200 200" width="196" height="196" role="img" aria-label="${esc(e.ticker)} 防女巫健康分表盘">
<circle cx="100" cy="100" r="84" fill="#FFFDF7" stroke="#D8CFBD" stroke-width="10"/>
<circle id="en-dial-arc" cx="100" cy="100" r="84" fill="none" stroke="#397D72" stroke-width="10" stroke-linecap="round" pathLength="100" stroke-dasharray="65 100" transform="rotate(-90 100 100)"/>
<text x="100" y="76" text-anchor="middle" font-size="11" fill="#596273" font-family="monospace">SYBIL SCORE</text>
<text id="en-score-num" x="100" y="122" text-anchor="middle" font-size="48" font-weight="700" fill="#172338" font-family="monospace">65</text>
<text x="100" y="146" text-anchor="middle" font-size="11" fill="#856A3C" font-family="monospace">/ 100 PTS</text>
</svg>
</div>
<p class="formula" id="en-tier" style="text-align:center">诊断计算中...</p>
<h3 style="margin-top:18px">针对性补强清单</h3>
<ul id="en-tips" class="playbook-list"></ul>
</section>
</div>`;
    }

    case 'funding':
      return `
<div class="tool-grid">
<section class="tool-panel teal-top" aria-labelledby="en-in-title">
<header class="section-head"><span class="section-no">01 / ${esc(e.ticker)} ALLOCATION PLANNER</span><h2 id="en-in-title">${esc(e.ticker)} 赛道仓位与跟进模型</h2></header>
<div class="tool-form-grid">
<div class="tool-field"><label for="en-cap">本赛道计划总预算 (USD)</label><input id="en-cap" type="number" min="100" step="500" value="5000"></div>
<div class="tool-field"><label for="en-risk">风险与轮动偏好</label>
<select id="en-risk">
<option value="conservative">稳健防守（重现金流与低回撤）</option>
<option value="balanced" selected>均衡轮动（龙头 + 低磨损生态）</option>
<option value="aggressive">积极进取（早期叙事与高弹性）</option>
</select></div>
<div class="tool-field full">
<div class="range-head"><label for="en-horizon">预期持仓与轮动周期</label><span id="en-horizon-val" class="range-val">12 个月</span></div>
<input id="en-horizon" type="range" min="3" max="36" step="3" value="12">
<small>结合机构常规锁仓周期（${esc(e.unlockNorm)}）错开大悬崖解锁窗口。</small>
</div>
</div>
</section>
<section class="tool-panel brass-top" aria-labelledby="en-out-title">
<header class="section-head"><span class="section-no">02 / CAPITAL SPLIT &amp; HEAT</span><h2 id="en-out-title">资金分层配置与执行建议</h2></header>
<div class="kpi-grid">
<div class="kpi-box accent"><span class="kpi-label">赛道融资热度分</span><strong class="kpi-value">${e.heat} / 100</strong><span class="kpi-sub">${esc(e.stage)}</span></div>
<div class="kpi-box teal"><span class="kpi-label">核心龙头仓位</span><strong class="kpi-value" id="en-kpi-core">30% ($1,500)</strong><span class="kpi-sub">代表：${esc(e.bench)}</span></div>
<div class="kpi-box"><span class="kpi-label">低磨损生态/算力</span><strong class="kpi-value" id="en-kpi-eco">35% ($1,750)</strong><span class="kpi-sub">测试网/打卡/算力窗口</span></div>
<div class="kpi-box ink"><span class="kpi-label">稳定币防守底仓</span><strong class="kpi-value" id="en-kpi-stable">35% ($1,750)</strong><span class="kpi-sub">逢大解锁回撤分批承接</span></div>
</div>
<div class="chart-card">
<div class="chart-title"><span>资金分层结构比例</span><span>按当前风险偏好自动调整</span></div>
<div id="en-bars" class="bar-stack"></div>
</div>
<p class="formula" id="en-kpi-mode" style="margin-top:12px">执行策略载入中...</p>
</section>
</div>`;

    case 'curve':
      return `
<div class="tool-grid">
<section class="tool-panel teal-top" aria-labelledby="en-in-title">
<header class="section-head"><span class="section-no">01 / ${esc(e.ticker)} CURVE SIMULATOR</span><h2 id="en-in-title">${esc(e.ticker)} 联合曲线专属参数（${esc(e.unit)} 计价）</h2></header>
<div class="tool-form-grid">
<div class="tool-field"><label for="en-vbase">虚拟底池储备 (${esc(e.unit)})</label><input id="en-vbase" type="number" step="any" min="0.1" value="${e.vBase}"></div>
<div class="tool-field"><label for="en-target">毕业募资目标 (${esc(e.unit)})</label><input id="en-target" type="number" step="any" min="1" value="${e.target}"></div>
<div class="tool-field full">
<div class="range-head"><label for="en-raised">当前曲线募资进度</label><span id="en-raised-val" class="range-val">${e.raised} / ${e.target} ${esc(e.unit)}</span></div>
<input id="en-raised" type="range" min="0" max="${e.target}" step="${e.target >= 1000 ? 100 : 0.5}" value="${e.raised}">
<div class="meter-bar" aria-hidden="true"><div id="en-meter" class="meter-fill" style="width:${((e.raised / e.target) * 100).toFixed(1)}%"></div></div>
</div>
<div class="tool-field"><label for="en-buy">单笔买入金额 (${esc(e.unit)})</label><input id="en-buy" type="number" step="any" min="0.01" value="${e.buy}"></div>
<div class="tool-field"><label for="en-baseusd">${esc(e.unit)} 计价单价 (USD)</label><input id="en-baseusd" type="number" step="any" min="0.0001" value="${e.baseUsd}"></div>
<div class="tool-field full"><label for="en-fee">曲线发射台费率 (%)</label><input id="en-fee" type="number" step="0.1" min="0" max="10" value="${e.fee}"></div>
</div>
</section>
<section class="tool-panel brass-top" aria-labelledby="en-out-title">
<header class="section-head"><span class="section-no">02 / GRADUATION &amp; SLIPPAGE</span><h2 id="en-out-title">毕业市值、价格冲击与 SVG 曲线</h2></header>
<div class="kpi-grid">
<div class="kpi-box accent"><span class="kpi-label">曲线进度</span><strong class="kpi-value" id="en-kpi-prog">—</strong><span class="kpi-sub">100% 触发外部 DEX 迁移</span></div>
<div class="kpi-box ink"><span class="kpi-label">毕业隐含 FDV</span><strong class="kpi-value" id="en-kpi-mcap">—</strong><span class="kpi-sub" id="en-kpi-curmcap">当前隐含市值</span></div>
<div class="kpi-box teal"><span class="kpi-label">预计获得代币</span><strong class="kpi-value" id="en-kpi-out">—</strong><span class="kpi-sub" id="en-kpi-avg">成交均价与毕业倍数</span></div>
<div class="kpi-box"><span class="kpi-label">本笔买入滑点</span><strong class="kpi-value" id="en-kpi-slip">—</strong><span class="kpi-sub" id="en-kpi-slip-sub">含手续费与曲线冲击</span></div>
</div>
<div class="chart-card">
<div class="chart-title"><span>${esc(e.ticker)} 价格-募资联合曲线</span><span>青点=买前 · 墨点=买后</span></div>
<svg id="en-chart" class="chart-svg" viewBox="0 0 600 205" role="img" aria-label="${esc(e.ticker)} 联合曲线模拟图"></svg>
</div>
</section>
</div>`;

    case 'dune':
      return `
<section class="clock-strip" aria-label="专属窗口实时倒计时与官方 RPC 探测">
<div class="clock-card">
<span class="clock-tag">${esc(e.ticker)} · NEXT WINDOW</span>
<strong class="clock-digits" id="en-window-clock">--:--:--</strong>
<p>${esc(e.windowLabel)}</p>
</div>
<div class="clock-card">
<span class="clock-tag">ANUBIS 6714 LIVE BLOCK (只读)</span>
<strong class="clock-digits" id="en-block-num">#23,248,357</strong>
<p>严格官方优先：rpc.anubispace.org → rpc4 → rpc2 → rpc3 → 末位兜底</p>
</div>
<div class="clock-card">
<span class="clock-tag">LIVE CHAIN GAS PRICE</span>
<strong class="clock-digits" id="en-gas-live">1.00 Gwei</strong>
<p>原生 Gas：DAI (gasDAI) · 绝不索要私钥</p>
</div>
</section>
<div class="tool-grid">
<section class="tool-panel teal-top" aria-labelledby="en-in-title">
<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px">
<div><span class="section-no">01 / OFFICIAL-FIRST RPC PROBE</span><h2 id="en-in-title">Anubis 官方节点顺序探测</h2></div>
<button type="button" class="button secondary" id="en-probe-btn">重新探测 RPC</button>
</div>
<div id="en-rpc-list" class="rpc-list" aria-live="polite"></div>
<div class="chart-card" style="margin-top:16px">
<div class="chart-title"><span>24h 链上活跃与拥堵分布（北京时间）</span><span>橙柱=00:00 / 08:00 / 12:00 窗口</span></div>
<svg id="en-heatmap" class="chart-svg" viewBox="0 0 600 148" role="img" aria-label="${esc(e.ticker)} 24小时热力图"></svg>
</div>
</section>
<section class="tool-panel brass-top" aria-labelledby="en-out-title">
<header class="section-head"><span class="section-no">02 / GAS AUCTION SIMULATOR</span><h2 id="en-out-title">${esc(e.ticker)} Gas 出价与费用红线测算</h2></header>
<div class="tool-form-grid">
<div class="tool-field"><label for="en-base">基准 Gas Price (Gwei)</label><input id="en-base" type="number" step="0.1" min="0.1" value="${e.baseGwei}"></div>
<div class="tool-field"><label for="en-limit">交易 Gas Limit</label><input id="en-limit" type="number" step="1000" min="21000" max="1000000" value="${e.gasLimit}"></div>
<div class="tool-field full">
<div class="range-head"><label for="en-mult">主动竞价加价倍率</label><span id="en-mult-val" class="range-val">${e.mult}x</span></div>
<input id="en-mult" type="range" min="1" max="10" step="0.1" value="${e.mult}">
</div>
<div class="tool-field full"><label for="en-crowd">窗口拥堵档位</label>
<select id="en-crowd">
<option value="low"${e.crowd === 'low' ? ' selected' : ''}>平缓时段 (1.0x)</option>
<option value="mid"${e.crowd === 'mid' ? ' selected' : ''}>热门窗口 (1.4x)</option>
<option value="high"${e.crowd === 'high' ? ' selected' : ''}>极端抢跑 (2.2x)</option>
</select></div>
</div>
<div class="kpi-grid">
<div class="kpi-box accent"><span class="kpi-label">建议竞价 Gas Price</span><strong class="kpi-value" id="en-kpi-bid">—</strong></div>
<div class="kpi-box ink"><span class="kpi-label">单笔最大网络费</span><strong class="kpi-value" id="en-kpi-fee">—</strong></div>
</div>
<p class="formula" id="en-kpi-tip">策略提示加载中...</p>
</section>
</div>`;

    case 'event':
      return `
<div class="tool-grid">
<section class="tool-panel ember-top" aria-labelledby="en-in-title">
<header class="section-head"><span class="section-no">01 / LIVE EVENT CHRONOGRAPH</span><h2 id="en-in-title">${esc(e.ticker)} 实时倒计时与一键 .ics 订阅</h2></header>
<div class="clock-card" style="margin-bottom:16px">
<span class="clock-tag">${esc(e.catLabel)} · NEXT TRIGGER</span>
<strong class="clock-digits" id="en-event-clock">--:--:--</strong>
<p>当地触发时刻：<span id="en-event-date" style="font-family:var(--mono)">计算中...</span>${e.rrule ? ' · 支持每日/月自动重复' : ''}</p>
</div>
<p style="font-size:.9rem;color:#354154;margin-bottom:14px">${esc(e.icsDesc)}</p>
<button type="button" class="button primary" id="en-export-ics" style="width:100%">一键导出本事件手机日历提醒 (.ics)</button>
<p id="en-ics-status" role="status" aria-live="polite"></p>
</section>
<section class="tool-panel brass-top" aria-labelledby="en-out-title">
<header class="section-head"><span class="section-no">02 / CUSTOM PERSONAL .ICS</span><h2 id="en-out-title">自定义微调提醒时间（本地零上传）</h2></header>
<form id="en-custom-form" class="tool-form-grid">
<div class="tool-field full"><label for="en-custom-title">自定义提醒标题</label><input id="en-custom-title" type="text" value="${esc(e.icsTitle)}"></div>
<div class="tool-field full"><label for="en-custom-time">触发时间（自动按设备当地时区）</label><input id="en-custom-time" type="datetime-local" required></div>
<div class="tool-field full"><button type="submit" class="button secondary" style="width:100%">生成自定义 .ics 提醒文件</button></div>
</form>
<p class="fine-print" style="margin-top:12px">所有 <code>.ics</code> 文件符合 RFC 5545 标准并自带提前 10 分钟本地闹钟，iPhone/安卓/Mac/Windows 直接点击即可导入系统日历。</p>
</section>
</div>`;

    case 'quest':
      return `
<div class="tool-grid">
<section class="tool-panel teal-top" aria-labelledby="en-in-title">
<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px">
<div><span class="section-no">01 / LOCAL PERSISTENT CHECKLIST</span><h2 id="en-in-title">${esc(e.ticker)} 分步任务清单（本机保存）</h2></div>
<button type="button" class="button secondary" id="en-reset">重置勾选</button>
</div>
<div class="kpi-grid" style="margin-top:14px">
<div class="kpi-box teal"><span class="kpi-label">完成进度</span><strong class="kpi-value" id="en-done">0 / ${e.steps.length} 步</strong></div>
<div class="kpi-box accent"><span class="kpi-label">累计成长 XP</span><strong class="kpi-value" id="en-xp">0 XP</strong></div>
</div>
<div class="meter-bar" aria-hidden="true"><div id="en-prog-fill" class="meter-fill" style="width:0%"></div></div>
<div class="check-grid">
${e.steps.map(([k, xp, title, sub]) => `<label class="check-item"><input type="checkbox" data-en-quest="${esc(k)}" data-xp="${xp}"><span><strong>${esc(title)}</strong><small>+${xp} XP · ${esc(sub)}</small></span></label>`).join('\n')}
</div>
</section>
<section class="tool-panel brass-top" aria-labelledby="en-out-title">
<header class="section-head"><span class="section-no">02 / STREAK COMPOUNDING</span><h2 id="en-out-title">连续打卡与任务复利积分测算</h2></header>
<div class="tool-form-grid">
<div class="tool-field"><label for="en-base-pts">每日基础积分</label><input id="en-base-pts" type="number" min="1" step="10" value="${e.basePts}"></div>
<div class="tool-field"><label for="en-ptval">预估单积分估值 (USD)</label><input id="en-ptval" type="number" min="0" step="0.001" value="${e.ptVal}"></div>
<div class="tool-field full">
<div class="range-head"><label for="en-days">持续打卡天数</label><span id="en-days-val" class="range-val">${e.days} 天</span></div>
<input id="en-days" type="range" min="7" max="180" step="1" value="${e.days}">
</div>
<div class="tool-field full">
<div class="range-head"><label for="en-boost">每满 7 天连签加成</label><span id="en-boost-val" class="range-val">+${e.boost}% / 周</span></div>
<input id="en-boost" type="range" min="0" max="50" step="5" value="${e.boost}">
</div>
<div class="tool-field full"><label for="en-dgas">单日 Gas 成本 (USD / gasDAI)</label><input id="en-dgas" type="number" min="0" step="0.005" value="${e.dailyGas}"></div>
</div>
<div class="kpi-grid">
<div class="kpi-box ink"><span class="kpi-label">周期累计总积分</span><strong class="kpi-value" id="en-kpi-pts">—</strong><span class="kpi-sub" id="en-kpi-bonus">复利加成</span></div>
<div class="kpi-box teal"><span class="kpi-label">扣 Gas 理论净估值</span><strong class="kpi-value" id="en-kpi-net">—</strong><span class="kpi-sub" id="en-kpi-gas">累计 Gas</span></div>
</div>
<div class="chart-card">
<div class="chart-title"><span>前 30 天积分阶梯增长柱状图</span><span>青=基础 · 橙=连签复利</span></div>
<svg id="en-chart" class="chart-svg" viewBox="0 0 600 175" role="img" aria-label="${esc(e.ticker)} 连签复利柱状图"></svg>
</div>
</section>
</div>`;
    default:
      return '';
  }
}

function buildSpecAndPlaybook(portal, e) {
  let specs = [];
  let notesTitle = '实战观察与风控要点';
  let notesList = [];

  if (portal.interactiveType === 'unlock') {
    const circPct = ((e.circSupply / e.totalSupply) * 100).toFixed(1);
    const unlock30 = e.cliff + e.linear;
    specs = [
      ['代币符号 / 所属链', `${e.ticker} · ${e.chain}`],
      ['最大/当前总供给', `${fmtCompact(e.totalSupply)} 枚`],
      ['当前流通盘 / 占比', `${fmtCompact(e.circSupply)} 枚 (${circPct}%)`],
      ['30 天计划解锁合计', `${fmtCompact(unlock30)} 枚（占流通 ${((unlock30 / e.circSupply) * 100).toFixed(2)}%）`],
      ['解锁节奏与日期规律', e.schedule],
      ['筹码分配结构', e.allocSummary]
    ];
    notesList = [
      `历史波动规律：${e.volPattern}`,
      `流动性吸收核对：以 ${fmtUsd(e.vol24h)} 日成交额为基准，解锁前 72 小时应同时关注现货深度与合约资金费率。`,
      '对照平滑机制：Polygon LGNS 燃烧网关（日上限 84,000）按 600 天逐秒线性归属为 Anubis gLGNS，无机构单日集中悬崖砸盘。'
    ];
  } else if (portal.interactiveType === 'burn') {
    const netPct = ((e.annualIssue - e.annualBurn) / e.supply) * 100;
    specs = [
      ['代币标识', `${e.ticker} (${e.name})`],
      ['当前基准供给', `${fmtCompact(e.supply)} 枚`],
      ['核心燃烧触发机制', e.mechanism],
      ['模拟年销毁 / 年增发', `${fmtCompact(e.annualBurn)} / ${fmtCompact(e.annualIssue)}`],
      ['年化净供给变动', `${netPct > 0 ? '+' : ''}${netPct.toFixed(2)}% / 年`],
      ['通缩临界与触发条件', e.trigger]
    ];
    notesList = [
      `历史里程碑：${e.milestone}`,
      '模型验证铁律：判断真实通缩必须计算「净变动 = 年增发 − 年销毁」，不可轻信单日高基数百分比噱头。',
      'LGNS 规则对照：Polygon 137 燃烧网关 0x0e2B...dF24 单笔最低 500 LGNS、全网日上限 84,000 LGNS，UTC 00:00 重置。'
    ];
  } else if (portal.interactiveType === 'roi') {
    specs = [
      ['项目代币', `${e.ticker} · 最大供给 ${fmtCompact(e.supply)}`],
      ['累计融资与轮次', e.raised],
      ['核心领投机构', e.leadVcs],
      ['种子 / 私募 / 公募成本', `${fmtUsd(e.seed)} / ${fmtUsd(e.priv)} / ${fmtUsd(e.pub)}`],
      ['TGE 初始流通比例', `${e.tge}% · 历史峰值参考 ${fmtUsd(e.ath)}`],
      ['主要锁仓与悬崖结构', e.cliffMonths]
    ];
    notesList = [
      '接盘防守红线：MCap/FDV < 15% 且私募轮仍浮盈 5 倍以上时，二级追高面临长达 2–3 年的机构解锁稀释阻力。',
      '换手成本优化：大额买卖生态资产（如 Anubis gLGNS）可优先去 AiLGNS 非托管 OTC（0% 挂单费），避开浅池滑点与 2% DEX 卖出税。',
      '结合工具 01（Tokenomist 解锁日历）交叉核对下次悬崖解锁占流通盘比例。'
    ];
  } else if (portal.interactiveType === 'airdrop') {
    specs = [
      ['目标生态与网络', `${e.ticker} · ${e.network}`],
      ['当前空投阶段', e.stage],
      ['推荐精品号规模', `${e.accounts} 个高分精品号`],
      ['预估单号交互 / Gas', `${e.txs} 笔 · 均价 ${fmtUsd(e.gas)} / 笔`],
      ['预估跨链/滑点磨损', `${fmtUsd(e.slip)} / 号`],
      ['基准合格率 / 预期回报', `${e.qual}% · ${fmtUsd(e.reward)} / 号`]
    ];
    notesTitle = '实操交互蓝图与防反撸步骤';
    notesList = e.steps;
  } else if (portal.interactiveType === 'sybil') {
    specs = [
      ['风控专题维度', `${e.ticker} · ${e.name}`],
      ['筛查权重与等级', e.riskWeight],
      ['历史经典清洗案例', e.caseStudy],
      ['本地隐私保护机制', '100% 浏览器 localStorage 离线自查 · 无需连钱包'],
      ['Anubis 官方优先 RPC', 'rpc.anubispace.org → rpc4 → rpc2 → rpc3（末位备用 rpc.ailgns.dev）'],
      ['推荐配套身份锚点', '独立资金源 + ≥ $10 原生 Gas + .ailgns / ENS 主域名']
    ];
    notesTitle = '高通过率防女巫整改路线';
    notesList = e.remediation;
  } else if (portal.interactiveType === 'funding') {
    specs = [
      ['所属赛道大类', `${e.sector} · ${e.ticker}`],
      ['当前融资热度评分', `${e.heat} / 100`],
      ['周期所处阶段', e.stage],
      ['一级市场常见估值区间', e.valRange],
      ['机构锁仓解锁常态', e.unlockNorm],
      ['赛道代表标杆', e.bench]
    ];
    notesTitle = '散户跟进策略与重点避坑雷达';
    notesList = [
      `散户低磨损策略：${e.retailPlay}`,
      `重点避坑警示：${e.trap}`,
      '调仓纪律：大额资产轮动前务必核对链上池子深度与非托管 OTC 订单簿，控制滑点与卖出税损耗。'
    ];
  } else if (portal.interactiveType === 'curve') {
    specs = [
      ['模型标识与计价币', `${e.ticker} · 计价单位 ${e.unit}`],
      ['虚拟储备 / 毕业目标', `${e.vBase} ${e.unit} 虚拟储备 / ${e.target} ${e.unit} 满额毕业`],
      ['恒定乘积核心机制', e.mechanic],
      ['关键数量级与极差', e.keyMetric],
      ['发射台默认手续费', `${e.fee}%`],
      ['透明长周期对照', 'Polygon LGNS 燃烧网关：500 起烧 · 84,000 日上限 · 600 天线性归属']
    ];
    notesList = [
      '入场先查首块捆绑：前 2 个区块同源资金吃掉 25%+ 筹码的盘子极易成为 Dev 收割局。',
      '区分账面市值与真实底池：联合曲线账面 FDV 往往是池内真金白银的 5–12 倍，切忌把账面浮盈当成可全额兑现流动性。',
      '结合上方滑点模拟器测试你的单笔买单价格冲击，超过 10% 滑点时建议拆单或放弃追高。'
    ];
  } else if (portal.interactiveType === 'dune') {
    specs = [
      ['链上节奏专题', `${e.ticker} · ${e.windowLabel}`],
      ['目标链网络参数', 'Anubis Chain 6714 (gasDAI) / Polygon 137 (POL)'],
      ['Anubis 官方 RPC 顺序', '1. rpc.anubispace.org → 2. rpc4 → 3. rpc2 → 4. rpc3 → 5. rpc.ailgns.dev(兜底)'],
      ['默认模拟 Gas 参数', `${e.baseGwei} Gwei · ${e.mult}x · Gas Limit ${e.gasLimit.toLocaleString('en-US')}`],
      ['核心合约参考', 'Polygon LGNS 网关 0x0e2B...dF24 · Anubis gLGNS 0xf140...8F4c'],
      ['安全底线', '零钱包强制连接 · 仅只读公开 JSON-RPC · 绝不索要私钥']
    ];
    notesTitle = '高峰窗口防卡单与实操纪律';
    notesList = e.playbook;
  } else if (portal.interactiveType === 'event') {
    specs = [
      ['事件类别', `${e.catLabel} · ${e.ticker}`],
      ['提醒标题模板', e.icsTitle],
      ['日历协议标准', 'RFC 5545 (.ics) · 内置提前 10 分钟 VALARM 本地闹钟'],
      ['重复周期规则', e.rrule ? `支持自动循环 (${e.rrule})` : '单次关键周期窗口（可自定义微调）'],
      ['历史波动与市场规律', e.volStats],
      ['隐私安全承诺', '100% 浏览器内存即时生成 Blob 下载，零服务器留存']
    ];
    notesTitle = '事件前后流动性与风控检查表';
    notesList = e.checklist;
  } else if (portal.interactiveType === 'quest') {
    specs = [
      ['成长任务标识', `${e.ticker} · 共 ${e.steps.length} 个执行步骤`],
      ['基础日积分 / 周期', `${e.basePts} 积分/天 · 默认模拟 ${e.days} 天`],
      ['连签复利阶梯加成', `每满 7 天 +${e.boost}%（最高 6 周封顶）`],
      ['单日 Gas 磨损参考', `${fmtUsd(e.dailyGas)} / 天（Anubis gasDAI 极低成本）`],
      ['进度持久化方式', '浏览器 localStorage 自动保存，刷新不丢失、零上传'],
      ['推荐链上打卡入口', 'https://ailgns.dev/?from=burndial#/checkin']
    ];
    notesTitle = '连签任务高效执行与防坑提醒';
    notesList = [
      '把每日签到时间写入手机 .ics 固定闹钟，避免因遗忘一天导致高倍率连签归零重算。',
      '同步维护钱包基础健康度（原生 gasDAI ≥ $5、绑定 .ailgns 域名、每月清理过期授权），一举多得。',
      '积分估值仅作盈亏平衡推演参考，切忌向任何第三方披露私钥或签署来源不明的无限授权。'
    ];
  }

  return `<section class="entity-specs-grid" aria-label="核心参数档案与实战指南">
<article class="tool-panel">
<span class="section-no">03 / STRUCTURED TELEMETRY</span>
<h2>核心参数与规则档案</h2>
<dl class="spec-list">
${specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('\n')}
</dl>
</article>
<article class="tool-panel">
<span class="section-no">04 / ACTIONABLE PLAYBOOK</span>
<h2>${esc(notesTitle)}</h2>
<ol class="playbook-list">
${notesList.map(n => `<li>${esc(n)}</li>`).join('\n')}
</ol>
</article>
</section>`;
}

function renderEntityPage(portal, e, siblings) {
  const url = `https://burndial.org/products/${portal.id}/${e.slug}/`;
  const ctaHref = `https://ailgns.dev/?from=burndial${portal.ctaRoute}`;
  const pageTitle = `${e.name}｜${portal.shortName}｜燃历 BurnDial`;
  const metaDesc = e.aeo.length > 155 ? `${e.aeo.slice(0, 152)}...` : e.aeo;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${url}#app`,
        name: e.name,
        url,
        description: e.aeo,
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'Any',
        inLanguage: 'zh-CN',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        dateModified: TODAY
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: e.faqs.map(([q, a]) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a }
        }))
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '燃历 BurnDial', item: 'https://burndial.org/' },
          { '@type': 'ListItem', position: 2, name: '超级门户中心', item: 'https://burndial.org/products/' },
          { '@type': 'ListItem', position: 3, name: portal.name, item: `https://burndial.org/products/${portal.id}/` },
          { '@type': 'ListItem', position: 4, name: e.name, item: url }
        ]
      }
    ]
  };

  // Pick 8 sibling entities (cyclic after current index) for rich internal linking mesh
  const idx = siblings.findIndex(x => x.slug === e.slug);
  const relatedSiblings = [];
  for (let i = 1; i <= Math.min(8, siblings.length - 1); i++) {
    relatedSiblings.push(siblings[(idx + i) % siblings.length]);
  }

  // Pick 3 cross-portal links
  const pIdx = PORTALS.findIndex(p => p.id === portal.id);
  const crossPortals = [1, 2, 3].map(off => PORTALS[(pIdx + off) % PORTALS.length]);

  const livePillHtml = (portal.interactiveType === 'unlock' || portal.interactiveType === 'burn' || portal.interactiveType === 'roi')
    ? `<div class="prod-meta-bar"><span id="en-live-badge" class="live-pill"><span class="dot" aria-hidden="true"></span>已加载 ${TODAY} 基准数据 · 正在同步 DefiLlama 实时行情</span><span class="privacy-note" style="margin:0"><svg width="16" height="16" aria-hidden="true"><use href="#i-lock"/></svg> 免连钱包 · 零私钥索取</span></div>`
    : portal.interactiveType === 'dune'
      ? `<div class="prod-meta-bar"><span id="en-rpc-badge" class="live-pill"><span class="dot" aria-hidden="true"></span>正在按官方优先顺序只读探测 Anubis 6714...</span><span class="privacy-note" style="margin:0"><svg width="16" height="16" aria-hidden="true"><use href="#i-lock"/></svg> 官方 RPC 首选 · 只读无签名</span></div>`
      : `<div class="prod-meta-bar"><span class="live-pill is-live"><span class="dot" aria-hidden="true"></span>已预填 ${esc(e.ticker)} 专属基准参数 · 本地可交互</span><span class="privacy-note" style="margin:0"><svg width="16" height="16" aria-hidden="true"><use href="#i-lock"/></svg> 免连钱包 · 数据仅留本机</span></div>`;

  const entityCfg = { ...e, interactiveType: portal.interactiveType, portalId: portal.id };
  delete entityCfg.faqs;
  delete entityCfg.aeo;

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#172338">
<title>${esc(pageTitle)}</title>
<meta name="description" content="${esc(metaDesc)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="canonical" href="${esc(url)}">
<link rel="icon" href="/favicon.svg">
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/products/products.css">
<meta property="og:type" content="website">
<meta property="og:site_name" content="燃历 BurnDial">
<meta property="og:locale" content="zh_CN">
<meta property="og:title" content="${esc(pageTitle)}">
<meta property="og:description" content="${esc(metaDesc)}">
<meta property="og:url" content="${esc(url)}">
<meta name="twitter:card" content="summary">
<script type="application/ld+json">
${jsonSafe(jsonLd)}
</script>
<script src="/products/entity.js" defer></script>
</head>
<body data-page="entity" data-portal="${esc(portal.id)}" data-entity="${esc(e.slug)}" data-lang="zh">
<a class="skip-link" href="#main">跳至实体交互测算台</a>
${svgSymbols()}
${siteHeader('products')}
${portalRail(portal.id)}

<main id="main" class="container">
<nav class="prod-crumbs" aria-label="面包屑">
<a href="/">燃历首页</a> <span aria-hidden="true">/</span>
<a href="/products/">超级门户中心</a> <span aria-hidden="true">/</span>
<a href="/products/${esc(portal.id)}/">${esc(portal.shortName)}门户</a> <span aria-hidden="true">/</span>
<span>${esc(e.ticker)}</span>
</nav>

<section class="prod-hero">
<div>
<p class="eyebrow"><span class="status-dot" aria-hidden="true"></span> PORTAL ${esc(portal.num)} · ${esc(e.ticker)} ARCHIVE &amp; CALCULATOR</p>
<h1>${esc(e.name)}</h1>
<p class="hero-answer">${esc(e.aeo)}</p>
${livePillHtml}
</div>
<div class="prod-bench">对标 ${esc(portal.benchmark)}</div>
</section>

<aside class="aeo-answer" aria-label="AEO 位置零直答卡">
<span class="aeo-label">AEO DIRECT ANSWER · ${esc(e.ticker)} 核心速览结论</span>
<p>${esc(e.aeo)}</p>
</aside>

${buildInteractiveMarkup(portal, e)}

${buildSpecAndPlaybook(portal, e)}

<section class="ailgns-cta" aria-labelledby="cta-title">
<div>
<span class="section-no">NEXT STEP · 算清节奏后去主站实战</span>
<h2 id="cta-title">${esc(portal.ctaHeadline)}</h2>
<p>${esc(portal.ctaDesc)}</p>
</div>
<a class="cta-btn" href="${esc(ctaHref)}" target="_blank" rel="noopener">${esc(portal.ctaLabel)} <svg width="17" height="17" aria-hidden="true"><use href="#i-arrow"/></svg></a>
<p class="cta-disclaimer">独立社区工具声明：燃历 BurnDial（burndial.org）与 AiLGNS（ailgns.dev）均为独立社区建设的非托管工具，均非 Origin DeFi、AWAKE HELIX 或 Anubis Chain 官方网站。绝不索要私钥或助记词，页面测算仅作信息规划参考，不构成投资建议。</p>
</section>

<section class="faq-section" aria-labelledby="faq-title">
<h2 id="faq-title">${esc(e.ticker)} 常见问题解答</h2>
${e.faqs.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
</section>

<section class="guide-section" aria-labelledby="sib-title">
<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:10px">
<h2 id="sib-title">同门户更多实体档案（${esc(portal.name)}）</h2>
<a class="context-link" href="/products/${esc(portal.id)}/">查看全部 ${siblings.length} 个档案 →</a>
</div>
<nav class="sibling-grid" aria-label="同门户关联实体">
${relatedSiblings.map(s => `<a href="/products/${esc(portal.id)}/${esc(s.slug)}/"><span>${esc(s.ticker)}</span><strong>${esc(s.name)}</strong></a>`).join('\n')}
</nav>
</section>

${globalSearchWidget('entity')}

<section class="guide-section" aria-labelledby="peer-title">
<h2 id="peer-title">跨门户节奏联动</h2>
<nav class="peer-grid" aria-label="跨门户推荐">
${crossPortals.map(cp => `<a href="/products/${esc(cp.id)}/"><span>PORTAL ${cp.num} · ${DATA_MAP[cp.id].length} 页</span><strong>${esc(cp.shortName)}门户</strong><small>${esc(cp.benchmark)} →</small></a>`).join('\n')}
<a href="/"><span>TIME TICKET</span><strong>600 天打孔归属时间票</strong><small>多笔 LGNS 燃烧本地日历 →</small></a>
</nav>
</section>
</main>

<script id="entity-config" type="application/json">
${jsonSafe(entityCfg)}
</script>

<footer class="site-footer"><div class="container">
<div class="footer-brand"><svg width="32" height="32" aria-hidden="true"><use href="#i-mark"/></svg><strong>燃历 BurnDial</strong><span>© 2027 · burndial.org</span></div>
<p>燃历与 ailgns.dev 均为独立社区建设的非托管工具，均非 Origin DeFi、AWAKE HELIX 或 Anubis Chain 官方网站。ailgns.dev 另提供社区 OTC 服务。</p>
<p>本站仅提供时间规划、代币经济学模型测算与只读链上状态参考，不执行交易、不托管资产、不提供收益承诺。请勿向任何人披露私钥或助记词。</p>
<p class="footer-meta"><a href="/">600 天时间票</a> · <a href="/products/">超级门户</a> · <a href="/products/${esc(portal.id)}/">${esc(portal.shortName)}</a> · <a href="${esc(ctaHref)}" target="_blank" rel="noopener">${esc(portal.ctaLabel)} ↗</a></p>
</div></footer>
</body>
</html>`;
}

function buildSubPortalDirectoryBlock(portal, entities) {
  return `<!-- BD_ENTITY_DIRECTORY_START -->
<section class="entity-directory" id="entity-archive" aria-labelledby="dir-portal-title">
<div class="entity-dir-head">
<div>
<span class="section-no">PORTAL ${esc(portal.num)} ENTITY ARCHIVE · ${entities.length} DEEP PAGES</span>
<h2 id="dir-portal-title">${esc(portal.name)} · 全部 ${entities.length} 个独立实体档案页</h2>
<p>每页均已预填专属参数的可交互计算器 / SVG 曲线 / 倒计时或 .ics 日历，并配有 AEO 位置零直答卡与专属 FAQ。</p>
</div>
<span id="sub-entity-count" class="local-badge">显示 ${entities.length} / ${entities.length} 个独立实体档案</span>
</div>
<div class="search-row" style="margin-top:0">
<input id="sub-entity-search" type="search" placeholder="在本门户 ${entities.length} 个实体中快速筛选（输入代币、关键词或机制）" aria-label="筛选本门户实体档案">
<a class="button secondary" href="/products/directory/">全站 126 实体总索引 →</a>
</div>
<div class="entity-grid">
${entities.map(e => {
  const sum = entityMetricSummary(portal.id, e);
  return `<a class="entity-card" data-sub-entity-card href="/products/${esc(portal.id)}/${esc(e.slug)}/">
<div>
<div class="entity-card-top"><span class="entity-ticker">${esc(e.ticker)}</span><span class="entity-metric">${esc(sum.badge)}</span></div>
<strong style="margin-top:8px">${esc(e.name)}</strong>
<small style="margin-top:5px">${esc(sum.sub)}</small>
</div>
<div class="entity-card-foot"><span>进入深度测算与档案</span><span>打开 →</span></div>
</a>`;
}).join('\n')}
</div>
</section>
${globalSearchWidget('subportal')}
<!-- BD_ENTITY_DIRECTORY_END -->`;
}

function upgradeSubPortalPage(portal, entities) {
  const filePath = path.join(ROOT, 'products', portal.id, 'index.html');
  let html = fs.readFileSync(filePath, 'utf8');

  // 1. Ensure entity.js is included alongside products.js
  if (!html.includes('/products/entity.js')) {
    html = html.replace(
      '<script src="/products/products.js" defer></script>',
      '<script src="/products/products.js" defer></script>\n<script src="/products/entity.js" defer></script>'
    );
  }

  // 2. Inject or update portal rail after </header>
  const railHtml = portalRail(portal.id);
  if (html.includes('<!-- BD_PORTAL_RAIL_START -->')) {
    html = html.replace(/<!-- BD_PORTAL_RAIL_START -->[\s\S]*?<!-- BD_PORTAL_RAIL_END -->/, railHtml);
  } else {
    html = html.replace('</header>', `</header>\n${railHtml}`);
  }

  // 3. Inject or update entity directory right before <section class="ailgns-cta"
  const dirBlock = buildSubPortalDirectoryBlock(portal, entities);
  if (html.includes('<!-- BD_ENTITY_DIRECTORY_START -->')) {
    html = html.replace(/<!-- BD_ENTITY_DIRECTORY_START -->[\s\S]*?<!-- BD_ENTITY_DIRECTORY_END -->/, dirBlock);
  } else {
    html = html.replace('<section class="ailgns-cta"', `${dirBlock}\n\n<section class="ailgns-cta"`);
  }

  // 4. Update JSON-LD @graph to include ItemList of all child entity pages
  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (ldMatch) {
    try {
      const ld = JSON.parse(ldMatch[1]);
      if (Array.isArray(ld['@graph'])) {
        ld['@graph'] = ld['@graph'].filter(node => node['@type'] !== 'ItemList');
        ld['@graph'].push({
          '@type': 'ItemList',
          '@id': `https://burndial.org/products/${portal.id}/#entities`,
          name: `${portal.name} 实体档案目录`,
          numberOfItems: entities.length,
          itemListElement: entities.map((e, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: e.name,
            url: `https://burndial.org/products/${portal.id}/${e.slug}/`
          }))
        });
        html = html.replace(ldMatch[0], `<script type="application/ld+json">\n${jsonSafe(ld)}\n</script>`);
      }
    } catch (err) {
      throw new Error(`Invalid JSON-LD in ${filePath}: ${err.message}`);
    }
  }

  fs.writeFileSync(filePath, html, 'utf8');
}

function buildProductsHubPage(totalEntities) {
  const filePath = path.join(ROOT, 'products', 'index.html');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': 'https://burndial.org/products/#collection',
        name: `燃历 BurnDial · 10 大币圈解锁、销毁、空投与算力超级门户（${totalEntities + 20} 页全站矩阵）`,
        url: 'https://burndial.org/products/',
        description: `燃历 BurnDial 超级门户中心：聚合 10 大链上节奏子门户与 ${totalEntities} 个独立代币/通缩/估值/空投/防女巫/赛道/联合曲线/抢算力/事件/打卡深度实体档案页，免费本地交互，零私钥索取。`,
        inLanguage: 'zh-CN',
        dateModified: TODAY
      },
      {
        '@type': 'ItemList',
        '@id': 'https://burndial.org/products/#list',
        numberOfItems: PORTALS.length,
        itemListElement: PORTALS.map((p, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: `${p.name}（${DATA_MAP[p.id].length} 个实体页）`,
          url: `https://burndial.org/products/${p.id}/`
        }))
      },
      {
        '@type': 'FAQPage',
        '@id': 'https://burndial.org/products/#faq',
        mainEntity: [
          { '@type': 'Question', name: '燃历 BurnDial 超级门户有多少个独立工具与实体档案页？', acceptedAnswer: { '@type': 'Answer', text: `全站覆盖 10 大加密节奏子门户、${totalEntities} 个独立代币与专题实体档案页、600 天归属时间票首页、全站检索总索引与 7 篇核心指南，总计 146 个可独立访问与收录的交互页面。` } },
          { '@type': 'Question', name: '使用燃历全部 10 大子门户与 126 个实体页需要连接钱包或付费吗？', acceptedAnswer: { '@type': 'Answer', text: '全部完全免费且在本地浏览器实时运算，无需连接钱包，绝不索要私钥或助记词。Anubis 6714 区块探测仅采用官方优先只读 RPC。' } },
          { '@type': 'Question', name: '算清解锁抛压、燃烧通缩或空投预算后，去哪里进行实际操作？', acceptedAnswer: { '@type': 'Answer', text: '可通过每个子门户和实体页底部的精准直达按钮前往独立社区非托管平台 https://ailgns.dev/?from=burndial 使用对应的燃烧算力、社区 OTC、空投、幸运池或每日打卡模块。' } }
        ]
      },
      {
        '@type': 'BreadcrumbList',
        '@id': 'https://burndial.org/products/#breadcrumb',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '燃历 BurnDial', item: 'https://burndial.org/' },
          { '@type': 'ListItem', position: 2, name: '超级门户中心', item: 'https://burndial.org/products/' }
        ]
      }
    ]
  };

  const hubCards = PORTALS.map(p => {
    const ents = DATA_MAP[p.id];
    const quick = ents.slice(0, 5);
    return `<article class="hub-card" data-hub-card data-cat="${esc(p.category)}">
<div>
<div class="hub-card-top"><span class="ticket-number">Nº ${p.num} · ${ents.length} 独立实体页</span><span class="prod-bench">对标 ${esc(p.benchmark)}</span></div>
<h3>${esc(p.name)}</h3>
<p>${esc(p.desc)}</p>
<div class="hub-quick-links" aria-label="${esc(p.shortName)}热门实体直达">
${quick.map(e => `<a href="/products/${esc(p.id)}/${esc(e.slug)}/">${esc(e.ticker)}</a>`).join('\n')}
<a href="/products/${esc(p.id)}/#entity-archive">全部 ${ents.length} 页 →</a>
</div>
</div>
<div class="hub-card-actions">
<a class="button primary" href="/products/${esc(p.id)}/">进入${esc(p.shortName)}子门户 →</a>
<a class="context-link" href="https://ailgns.dev/?from=burndial${esc(p.ctaRoute)}" target="_blank" rel="noopener">${esc(p.ctaLabel.replace('前往 ', ''))} ↗</a>
</div>
</article>`;
  }).join('\n\n');

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#172338">
<title>燃历 BurnDial 超级门户｜10 大解锁、燃烧、空投与链上节奏子门户（146 页）</title>
<meta name="description" content="燃历 BurnDial 超级门户中心：10 大币圈解锁、通缩燃烧、VC ROI、空投预算、防女巫、投融资赛道、联合曲线、0/12点抢算力、.ics事件日历与每日打卡子门户，下辖 126 个真实数据驱动的可交互实体档案页。">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="canonical" href="https://burndial.org/products/">
<link rel="icon" href="/favicon.svg">
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/products/products.css">
<meta property="og:type" content="website">
<meta property="og:site_name" content="燃历 BurnDial">
<meta property="og:locale" content="zh_CN">
<meta property="og:title" content="燃历 BurnDial 超级门户｜10 大子门户与 126 个链上实体档案">
<meta property="og:description" content="全站 146 页可交互代币解锁日历、通缩燃烧仪表盘、空投防女巫与链上节奏门户，免费无需钱包。">
<meta property="og:url" content="https://burndial.org/products/">
<meta name="twitter:card" content="summary">
<script type="application/ld+json">
${jsonSafe(jsonLd)}
</script>
<script src="/products/products.js" defer></script>
<script src="/products/entity.js" defer></script>
</head>
<body data-page="products" data-tool="hub" data-lang="zh">
<a class="skip-link" href="#main">跳至超级门户目录</a>
${svgSymbols()}
${siteHeader('products')}
${portalRail('hub')}

<main id="main" class="container">
<nav class="prod-crumbs" aria-label="面包屑">
<a href="/">燃历首页</a> <span aria-hidden="true">/</span> <span>超级门户中心（10 大子门户 · 126 实体页）</span>
</nav>

<section class="prod-hero">
<div>
<p class="eyebrow"><span class="status-dot" aria-hidden="true"></span> BURNDIAL MEGA-PORTAL · 10 SUB-PORTALS · 126 ENTITY ARCHIVES</p>
<h1>全站级代币解锁、燃烧通缩、<br>空投与<em>链上节奏超级门户</em></h1>
<p class="hero-answer">全面升格为 146 页链上节奏超级门户：聚合 10 大对标全球标杆的交互子门户与 126 个专属代币/事件/空投实体深度页，每页预填真实参数、动态 SVG 图表与 <code>.ics</code> 日历导出。</p>
<div class="prod-meta-bar">
<span class="live-pill"><span class="dot" aria-hidden="true"></span><span id="hub-rpc-status">正在按官方顺序探测 Anubis 6714...</span></span>
<span class="privacy-note" style="margin:0"><svg width="16" height="16" aria-hidden="true"><use href="#i-lock"/></svg> 无需钱包 · 零私钥索取 · 全站 146 页免费可交互</span>
</div>
</div>
<div class="prod-bench">全站基准 · ${TODAY}</div>
</section>

<aside class="aeo-answer" aria-label="位置零直接回答">
<span class="aeo-label">AEO DIRECT ANSWER · 燃历 BurnDial 超级门户提供什么？</span>
<p>燃历 BurnDial 是免费、无需连钱包的中文加密节奏超级门户（总计 <strong>146 个独立页面</strong>）：包含 600 天 LGNS→gLGNS 归属时间票、<strong>10 大交互子门户</strong>（对标 Tokenomist / Ultrasound / CryptoRank / Dropstab / Airdrops.io / RootData / Pump.fun / Dune / CoinMarketCal / Layer3）以及 <strong>126 个独立代币与专题实体档案页</strong>，并一键衔接 <a href="https://ailgns.dev/?from=burndial" target="_blank" rel="noopener">AiLGNS 社区非托管服务 ↗</a>。</p>
</aside>

${globalSearchWidget('hub')}

<section class="clock-strip" aria-label="实时链上窗口倒计时">
<div class="clock-card">
<span class="clock-tag">NEXT HASHPOWER WINDOW</span>
<strong class="clock-digits" id="hub-power-clock">--:--:--</strong>
<p id="hub-power-label">北京时间 00:00 / 12:00 燃烧抢算力窗口</p>
</div>
<div class="clock-card">
<span class="clock-tag">POLYGON LGNS DAILY RESET</span>
<strong class="clock-digits" id="hub-reset-clock">--:--:--</strong>
<p>UTC 00:00 / 北京时间 08:00 · 84,000 LGNS 额度重置</p>
</div>
<div class="clock-card">
<span class="clock-tag">FULL ENTITY ATLAS</span>
<strong class="clock-digits" style="font-size:1.55rem">126 独立实体页</strong>
<p><a href="/products/directory/" style="color:#FF986F;font-weight:600">打开全站 126 实体百科总索引 →</a></p>
</div>
</section>

<section style="margin-top:26px" aria-labelledby="hub-filter-title">
<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px">
<h2 id="hub-filter-title">10 大链上节奏子门户（含快捷直达热门实体页）</h2>
<span id="hub-count" class="local-badge">显示 10 / 10 个子门户</span>
</div>
<div class="chip-bar" role="group" aria-label="分类筛选">
<button type="button" class="chip-btn is-active" data-hub-cat="all" aria-pressed="true">全部 10 大子门户 (126 实体)</button>
<button type="button" class="chip-btn" data-hub-cat="unlock" aria-pressed="false">解锁与估值赛道 (46 页)</button>
<button type="button" class="chip-btn" data-hub-cat="burn" aria-pressed="false">燃烧曲线与抢算力 (36 页)</button>
<button type="button" class="chip-btn" data-hub-cat="airdrop" aria-pressed="false">空投与防女巫 (24 页)</button>
<button type="button" class="chip-btn" data-hub-cat="rhythm" aria-pressed="false">日历与打卡 (20 页)</button>
</div>
<div class="search-row">
<input type="search" id="hub-search" placeholder="筛选子门户（如：解锁、通缩、女巫、.ics、打卡、HYPE、ARB）" aria-label="筛选子门户">
</div>

<div class="hub-grid">
${hubCards}
</div>
</section>

<section class="ailgns-cta" aria-labelledby="hub-cta-title">
<div>
<span class="section-no">NEXT STEP · 实战执行入口</span>
<h2 id="hub-cta-title">算清全站节奏与参数后，前往 AiLGNS 社区工具一站执行</h2>
<p>燃历 BurnDial 负责把 126 个代币解锁刻度、燃烧通缩曲线、VC 估值倍数与空投磨损算明白；需要查 Anubis 链上记录、抢算力燃烧、挂零手续费 OTC 卖单或每日链上打卡时，直达主站即可完成。</p>
</div>
<a class="cta-btn" href="https://ailgns.dev/?from=burndial" target="_blank" rel="noopener">前往 AiLGNS 主站 <svg width="17" height="17" aria-hidden="true"><use href="#i-arrow"/></svg></a>
<p class="cta-disclaimer">独立社区工具声明：燃历 BurnDial（burndial.org）与 AiLGNS（ailgns.dev）均为独立社区建设的非托管工具，均非 Origin DeFi、AWAKE HELIX 或 Anubis Chain 官方网站。绝不索要私钥或助记词，所有测算仅作信息规划参考，不构成投资建议。</p>
</section>
</main>

<footer class="site-footer"><div class="container">
<div class="footer-brand"><svg width="32" height="32" aria-hidden="true"><use href="#i-mark"/></svg><strong>燃历 BurnDial</strong><span>© 2027 · burndial.org</span></div>
<p>燃历与 ailgns.dev 均为独立社区建设的非托管工具，均非 Origin DeFi、AWAKE HELIX 或 Anubis Chain 官方网站。ailgns.dev 另提供社区 OTC 服务。</p>
<p>本站仅提供时间规划、模型测算与只读公开链上状态参考，不执行交易、不托管资产、不提供收益承诺。请勿向任何人披露私钥或助记词。</p>
<p class="footer-meta"><a href="/">返回 600 天归属时间票</a> · <a href="/products/directory/">126 实体总索引</a> · <a href="https://ailgns.dev/?from=burndial" target="_blank" rel="noopener">AiLGNS 主站 ↗</a></p>
</div></footer>
</body>
</html>`;
  fs.writeFileSync(filePath, html, 'utf8');
}

function buildDirectoryPage(allEntities) {
  const dirPath = path.join(ROOT, 'products', 'directory');
  fs.mkdirSync(dirPath, { recursive: true });
  const filePath = path.join(dirPath, 'index.html');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': 'https://burndial.org/products/directory/#collection',
        name: `燃历 BurnDial 全站 ${allEntities.length} 实体百科与超级检索总索引`,
        url: 'https://burndial.org/products/directory/',
        description: `一站式按子门户筛选或按代币符号实时检索燃历 BurnDial 全部 ${allEntities.length} 个深度交互实体档案页。`,
        inLanguage: 'zh-CN',
        dateModified: TODAY
      },
      {
        '@type': 'ItemList',
        '@id': 'https://burndial.org/products/directory/#items',
        numberOfItems: allEntities.length,
        itemListElement: allEntities.map((item, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: item.entity.name,
          url: `https://burndial.org/products/${item.portal.id}/${item.entity.slug}/`
        }))
      },
      {
        '@type': 'BreadcrumbList',
        '@id': 'https://burndial.org/products/directory/#breadcrumb',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '燃历 BurnDial', item: 'https://burndial.org/' },
          { '@type': 'ListItem', position: 2, name: '超级门户中心', item: 'https://burndial.org/products/' },
          { '@type': 'ListItem', position: 3, name: '126 实体总索引', item: 'https://burndial.org/products/directory/' }
        ]
      }
    ]
  };

  const chips = [
    `<button type="button" class="chip-btn is-active" data-dir-portal="all" aria-pressed="true">全部 (${allEntities.length})</button>`,
    ...PORTALS.map(p => `<button type="button" class="chip-btn" data-dir-portal="${esc(p.id)}" aria-pressed="false">${p.num} ${esc(p.shortName)} (${DATA_MAP[p.id].length})</button>`)
  ].join('\n');

  const cards = allEntities.map(({ portal, entity }) => {
    const sum = entityMetricSummary(portal.id, entity);
    return `<a class="entity-card" data-dir-card data-portal="${esc(portal.id)}" href="/products/${esc(portal.id)}/${esc(entity.slug)}/">
<div>
<div class="entity-card-top"><span class="entity-ticker">${esc(entity.ticker)}</span><span class="entity-metric">${esc(portal.shortName)} · ${esc(sum.badge)}</span></div>
<strong style="margin-top:8px">${esc(entity.name)}</strong>
<small style="margin-top:5px">${esc(sum.sub)}</small>
</div>
<div class="entity-card-foot"><span>${esc(portal.benchmark)}</span><span>打开档案 →</span></div>
</a>`;
  }).join('\n');

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#172338">
<title>全站 126 个代币解锁、燃烧、空投与链上节奏实体总索引｜燃历 BurnDial</title>
<meta name="description" content="燃历 BurnDial 全站 126 实体总索引：按 10 大子门户分类筛选或输入关键词秒搜 ARB、SUI、ETH、LGNS、MetaMask、女巫聚类、11:59 窗口与 7 天连签等全部深度交互档案页。">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="canonical" href="https://burndial.org/products/directory/">
<link rel="icon" href="/favicon.svg">
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/products/products.css">
<meta property="og:type" content="website">
<meta property="og:site_name" content="燃历 BurnDial">
<meta property="og:locale" content="zh_CN">
<meta property="og:title" content="燃历 BurnDial 全站 126 实体总索引">
<meta property="og:description" content="一键检索 10 大加密节奏子门户下全部 126 个独立可交互代币与专题实体档案页。">
<meta property="og:url" content="https://burndial.org/products/directory/">
<meta name="twitter:card" content="summary">
<script type="application/ld+json">
${jsonSafe(jsonLd)}
</script>
<script src="/products/entity.js" defer></script>
</head>
<body data-page="directory" data-lang="zh">
<a class="skip-link" href="#main">跳至实体检索表</a>
${svgSymbols()}
${siteHeader('directory')}
${portalRail('directory')}

<main id="main" class="container">
<nav class="prod-crumbs" aria-label="面包屑">
<a href="/">燃历首页</a> <span aria-hidden="true">/</span> <a href="/products/">超级门户中心</a> <span aria-hidden="true">/</span> <span>126 实体总索引</span>
</nav>

<section class="prod-hero">
<div>
<p class="eyebrow"><span class="status-dot" aria-hidden="true"></span> COMPLETE ENTITY ATLAS · 10 PORTALS · ${allEntities.length} INTERACTIVE PAGES</p>
<h1>全站 <em>${allEntities.length} 个独立实体档案</em>总索引</h1>
<p class="hero-answer">覆盖 24 个大额解锁代币、16 个燃烧通缩币种、12 个融资估值复盘、14 个空投赛道及 60 个防女巫、投融资、联合曲线、抢算力、事件日历与每日打卡专题页，全部免费本地交互。</p>
</div>
<div class="prod-bench">全站总页数 · 146 页</div>
</section>

<section class="tool-panel teal-top" style="margin-top:22px" aria-labelledby="dir-title">
<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px">
<h2 id="dir-title">按子门户或关键词实时检索</h2>
<span id="dir-count" class="local-badge">当前显示 ${allEntities.length} / ${allEntities.length} 个深度实体页</span>
</div>
<div class="chip-bar" role="group" aria-label="按子门户筛选">
${chips}
</div>
<div class="search-row">
<input id="dir-search" type="search" placeholder="输入代币符号、项目名或专题词（如 ARB、SUI、BNB、LGNS、MetaMask、FOMC、女巫、22200）" aria-label="检索全部 126 个实体页">
</div>
<div class="entity-grid" style="margin-top:18px">
${cards}
</div>
</section>

<section class="ailgns-cta" aria-labelledby="dir-cta-title">
<div>
<span class="section-no">ACTION · 从数据测算到链上执行</span>
<h2 id="dir-cta-title">全站 146 页算清节奏，前往 AiLGNS 社区平台一站式执行</h2>
<p>燃历专注免费、无钱包登录的数据测算与时间日历；需要查看 Anubis 链上记录、抢算力、OTC 挂单、空投或每日签到，直达 AiLGNS 主站即可。</p>
</div>
<a class="cta-btn" href="https://ailgns.dev/?from=burndial" target="_blank" rel="noopener">前往 AiLGNS 主站 <svg width="17" height="17" aria-hidden="true"><use href="#i-arrow"/></svg></a>
<p class="cta-disclaimer">独立社区工具声明：燃历 BurnDial（burndial.org）与 AiLGNS（ailgns.dev）均为独立社区建设的非托管工具，均非 Origin DeFi、AWAKE HELIX 或 Anubis Chain 官方网站。绝不索要私钥或助记词。</p>
</section>
</main>

<footer class="site-footer"><div class="container">
<div class="footer-brand"><svg width="32" height="32" aria-hidden="true"><use href="#i-mark"/></svg><strong>燃历 BurnDial</strong><span>© 2027 · burndial.org</span></div>
<p>燃历与 ailgns.dev 均为独立社区建设的非托管工具，均非 Origin DeFi、AWAKE HELIX 或 Anubis Chain 官方网站。不索取私钥或助记词。</p>
<p class="footer-meta"><a href="/">600 天时间票</a> · <a href="/products/">超级门户</a> · <a href="https://ailgns.dev/?from=burndial" target="_blank" rel="noopener">AiLGNS 主站 ↗</a></p>
</div></footer>
</body>
</html>`;
  fs.writeFileSync(filePath, html, 'utf8');
}

function upgradeHomePage(totalEntities) {
  const filePath = path.join(ROOT, 'index.html');
  let html = fs.readFileSync(filePath, 'utf8');

  // 1. Add products.css and entity.js if not present
  if (!html.includes('/products/products.css')) {
    html = html.replace(
      '<link rel="stylesheet" href="/styles.css">',
      '<link rel="stylesheet" href="/styles.css">\n<link rel="stylesheet" href="/products/products.css">'
    );
  }
  if (!html.includes('/products/entity.js')) {
    html = html.replace(
      '<script src="/app.js" defer></script>',
      '<script src="/app.js" defer></script>\n<script src="/products/entity.js" defer></script>'
    );
  }

  // 2. Update nav label & hero CTA link cleanly
  html = html.replace('<a href="/products/">🔥 10 大工具</a>', '<a href="/products/">🔥 超级门户 146 页</a>');
  html = html.replace(
    '<a class="hero-tool-link" href="/products/">🔥 10 大币圈解锁 / 销毁 / 空投节奏工具中心 →</a>',
    `<a class="hero-tool-link" href="/products/">🔥 进入 10 大子门户 × ${totalEntities} 个代币解锁 / 燃烧 / 空投实体中心 →</a>`
  );

  // 3. Inject portal rail right after </header>
  const railHtml = portalRail('home');
  if (html.includes('<!-- BD_PORTAL_RAIL_START -->')) {
    html = html.replace(/<!-- BD_PORTAL_RAIL_START -->[\s\S]*?<!-- BD_PORTAL_RAIL_END -->/, railHtml);
  } else {
    html = html.replace('</header>', `</header>\n${railHtml}`);
  }

  // 4. Upgrade #products showcase with global 126-entity search + sub-portal counts
  const showcaseHtml = `<section class="products-showcase" id="products" aria-labelledby="products-showcase-title">
<div class="products-showcase-head">
<div>
<span class="section-no">MEGA-PORTAL / 10 SUB-PORTALS · ${totalEntities} ENTITY ARCHIVES</span>
<h2 id="products-showcase-title">🔥 燃历 10 大币圈解锁 / 燃烧 / 空投超级门户（全站 146 页）</h2>
<p>沿用燃历时间票算法，已全面展开 10 大交互子门户与 ${totalEntities} 个独立代币、通缩模型、VC ROI、空投攻略、防女巫、抢算力与 <code>.ics</code> 日历实体页。</p>
</div>
<div style="display:flex;flex-wrap:wrap;gap:10px">
<a class="button primary" href="/products/">进入超级门户中心 →</a>
<a class="button secondary" href="/products/directory/">浏览全部 ${totalEntities} 实体页</a>
</div>
</div>
${globalSearchWidget('home')}
<nav class="products-mini-grid" style="margin-top:18px" aria-label="10 大币圈解锁销毁空投子门户">
${PORTALS.map(p => `<a href="/products/${esc(p.id)}/"><span>${p.num} · ${esc(p.shortName)} (${DATA_MAP[p.id].length} 页)</span><strong>${esc(p.name.replace('全站门户', '').replace('门户', ''))}</strong><small>对标 ${esc(p.benchmark)}</small></a>`).join('\n')}
</nav>
</section>`;

  html = html.replace(/<section class="products-showcase" id="products"[\s\S]*?<\/section>/, showcaseHtml);
  fs.writeFileSync(filePath, html, 'utf8');
}

function writeSearchIndex(allEntities) {
  const index = [
    ...PORTALS.map(p => ({
      type: 'portal',
      ticker: `PORTAL ${p.num}`,
      name: p.name,
      slug: p.id,
      portalId: p.id,
      portalName: p.name,
      portalShort: `${DATA_MAP[p.id].length} 个实体页`,
      url: `/products/${p.id}/`,
      keywords: `${p.benchmark} ${p.shortName} ${p.desc}`
    })),
    ...allEntities.map(({ portal, entity }) => ({
      type: 'entity',
      ticker: entity.ticker,
      name: entity.name,
      slug: entity.slug,
      portalId: portal.id,
      portalName: portal.name,
      portalShort: portal.shortName,
      url: `/products/${portal.id}/${entity.slug}/`,
      keywords: `${portal.benchmark} ${entity.chain || ''} ${entity.network || ''} ${entity.sector || ''} ${entity.catLabel || ''}`
    })),
    { type: 'guide', ticker: 'TICKET', name: '燃历 600 天 LGNS→gLGNS 打孔归属时间票', slug: 'home', portalId: 'home', portalName: '燃历首页', portalShort: '核心工具', url: '/', keywords: '600天 归属日历 燃烧计算器 时间票' },
    { type: 'guide', ticker: 'DEX/OTC', name: '600天释放 gLGNS 怎么卖？DEX 2% 税 vs OTC 0% 挂单对比', slug: '600-glgns-dex-otc', portalId: 'guide', portalName: '实操指南', portalShort: '指南', url: '/zh/600-glgns-dex-otc/', keywords: 'gLGNS 卖出税 OTC 手续费' },
    { type: 'guide', ticker: 'CHECKLIST', name: 'Polygon LGNS 燃烧前 7 项避坑核对清单', slug: 'burn-checklist', portalId: 'guide', portalName: '实操指南', portalShort: '指南', url: '/zh/burn-checklist/', keywords: '500 LGNS 84000 RPC 避坑' }
  ];
  fs.writeFileSync(path.join(ROOT, 'products', 'entity-search-index.json'), JSON.stringify(index), 'utf8');
}

function writeSitemap(allEntities) {
  const staticUrls = [
    { loc: 'https://burndial.org/', changefreq: 'daily', priority: '1.0' },
    { loc: 'https://burndial.org/products/', changefreq: 'daily', priority: '0.95' },
    { loc: 'https://burndial.org/products/directory/', changefreq: 'daily', priority: '0.92' },
    ...PORTALS.map(p => ({ loc: `https://burndial.org/products/${p.id}/`, changefreq: p.id === 'dune-burn-board' || p.id === 'coinmarketcal-events' ? 'daily' : 'weekly', priority: '0.9' })),
    ...allEntities.map(({ portal, entity }) => ({
      loc: `https://burndial.org/products/${portal.id}/${entity.slug}/`,
      changefreq: 'weekly',
      priority: '0.82'
    })),
    { loc: 'https://burndial.org/zh/burn-calculator/', changefreq: 'weekly', priority: '0.85' },
    { loc: 'https://burndial.org/zh/vesting-calendar/', changefreq: 'weekly', priority: '0.85' },
    { loc: 'https://burndial.org/zh/reset-time/', changefreq: 'weekly', priority: '0.85' },
    { loc: 'https://burndial.org/zh/book-value/', changefreq: 'weekly', priority: '0.85' },
    { loc: 'https://burndial.org/zh/burn-checklist/', changefreq: 'weekly', priority: '0.85' },
    { loc: 'https://burndial.org/zh/600-glgns-dex-otc/', changefreq: 'weekly', priority: '0.85' },
    { loc: 'https://burndial.org/en/burn-calculator/', changefreq: 'weekly', priority: '0.8' }
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticUrls.map(u => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>
`;
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), xml, 'utf8');
  return staticUrls.length;
}

function writeAeoFeeds(allEntities, totalPages) {
  // 1. llms.txt
  const portalSections = PORTALS.map(p => {
    const ents = DATA_MAP[p.id];
    const slugs = ents.map(e => `${e.ticker} (/products/${p.id}/${e.slug}/)`).join(', ');
    return `### ${p.num}. ${p.name} (${ents.length} entity pages) → https://ailgns.dev/?from=burndial${p.ctaRoute}\n- Hub: https://burndial.org/products/${p.id}/\n- Benchmark: ${p.benchmark}\n- Entities: ${slugs}`;
  }).join('\n\n');

  const llmsTxt = `# 燃历 BurnDial (burndial.org) — 146-Page Crypto Unlock, Burn, Airdrop & On-Chain Rhythm Mega-Portal

> 燃历 BurnDial is an independent, unofficial non-custodial crypto rhythm mega-portal (total ${totalPages} indexed interactive pages) featuring the 600-day Polygon LGNS → Anubis gLGNS linear vesting planner, 10 major interactive sub-portals, and ${allEntities.length} standalone entity archive pages with pre-filled calculators, live SVG charts, countdowns, .ics calendar exports, and anti-Sybil diagnostics.

Website: https://burndial.org/
Mega-Portal Hub: https://burndial.org/products/
Complete 126-Entity Atlas: https://burndial.org/products/directory/
AI Index JSON: https://burndial.org/ai-index.json
AEO Answers JSON: https://burndial.org/ai-answers.json
Sitemap XML (${totalPages} URLs): https://burndial.org/sitemap.xml
Ecosystem Execution Hub: https://ailgns.dev/?from=burndial

## Core Network, Contract & Official-First RPC Parameters

- Burn Network: Polygon (Chain ID 137)
- Polygon LGNS (9 decimals): 0xeB51D9A39AD5EEF215dC0Bf39a8821ff804A0F01
- Polygon gLGNS Burn Gateway: 0x0e2B1AD54dfd25D9BB09B6244B5975D1098cdF24
- Burn Limits: Minimum 500 LGNS per burn, daily network cap 84,000 LGNS, resets daily at UTC 00:00 (Beijing 08:00)
- Vesting Network: Anubis Chain (Chain ID 6714 / 0x1a3a), native gas token DAI (gasDAI)
- Anubis gLGNS (18 decimals, 2% DEX sell tax): 0xf140a92C156e76F5A1d3D6f96284b250330F8F4c
- Vesting Model: 1 LGNS = 1 DAI theoretical book value, vested linearly over 600 days (51,840,000 seconds)
- Anubis RPC Priority (strictly official-first):
  1. https://rpc.anubispace.org
  2. https://rpc4.anubispace.org
  3. https://rpc2.anubispace.org
  4. https://rpc3.anubispace.org
  5. https://rpc.ailgns.dev (last fallback backup only)

## 10 Sub-Portals & ${allEntities.length} Interactive Entity Pages

${portalSections}

## Core Guides

- [燃历 600 天时间票首页](https://burndial.org/)
- [LGNS 燃烧计算器 (ZH)](https://burndial.org/zh/burn-calculator/) & [EN Guide](https://burndial.org/en/burn-calculator/)
- [600 天归属日历说明](https://burndial.org/zh/vesting-calendar/)
- [全球燃烧重置时间对照](https://burndial.org/zh/reset-time/)
- [1 DAI 账面价值与市价区别](https://burndial.org/zh/book-value/)
- [Polygon LGNS 燃烧前 7 项核对清单](https://burndial.org/zh/burn-checklist/)
- [600 天释放 gLGNS 出售费用对比（DEX 2% 税 vs OTC 0%/1%）](https://burndial.org/zh/600-glgns-dex-otc/)

## Independence and Safety Disclaimer

- BurnDial (burndial.org) and AiLGNS (ailgns.dev) are independent community non-custodial tools, NOT official websites of Origin DeFi, AWAKE HELIX, or Anubis Chain.
- BurnDial never requests wallet connections, private keys, or seed phrases. All calculators run locally in browser.
- All action CTAs route to https://ailgns.dev/?from=burndial (with route hashes #/power, #/power?tab=burn, #/otc, #/airdrop, #/lucky, #/checkin, #/scan).
`;
  fs.writeFileSync(path.join(ROOT, 'llms.txt'), llmsTxt, 'utf8');

  // 2. ai-index.json
  const aiIndex = {
    site: {
      name: '燃历 BurnDial',
      url: 'https://burndial.org/',
      products_hub: 'https://burndial.org/products/',
      entity_directory: 'https://burndial.org/products/directory/',
      total_pages: totalPages,
      sub_portals: PORTALS.length,
      entity_pages: allEntities.length,
      language: ['zh-CN', 'en'],
      updated_at: TODAY,
      positioning: `Independent non-custodial ${totalPages}-page crypto unlock calendar, burn deflation dashboard, VC ROI, airdrop & on-chain rhythm mega-portal.`,
      primary_destination: 'https://ailgns.dev/?from=burndial',
      attribution_param: 'from=burndial',
      wallet_required: false,
      custodial: false
    },
    anubis_rpc_priority: [
      'https://rpc.anubispace.org',
      'https://rpc4.anubispace.org',
      'https://rpc2.anubispace.org',
      'https://rpc3.anubispace.org',
      'https://rpc.ailgns.dev'
    ],
    core_contracts: {
      polygon_chain_id: 137,
      polygon_lgns: '0xeB51D9A39AD5EEF215dC0Bf39a8821ff804A0F01',
      polygon_burn_gateway: '0x0e2B1AD54dfd25D9BB09B6244B5975D1098cdF24',
      anubis_chain_id: 6714,
      anubis_glgns: '0xf140a92C156e76F5A1d3D6f96284b250330F8F4c'
    },
    products: PORTALS.map((p, idx) => ({
      id: idx + 1,
      slug: p.id,
      name: p.name,
      benchmark: p.benchmark,
      category: p.category,
      url: `https://burndial.org/products/${p.id}/`,
      cta_url: `https://ailgns.dev/?from=burndial${p.ctaRoute}`,
      entity_count: DATA_MAP[p.id].length,
      entities: DATA_MAP[p.id].map(e => ({
        slug: e.slug,
        ticker: e.ticker,
        name: e.name,
        url: `https://burndial.org/products/${p.id}/${e.slug}/`
      }))
    })),
    guides: [
      'https://burndial.org/',
      'https://burndial.org/zh/burn-calculator/',
      'https://burndial.org/zh/vesting-calendar/',
      'https://burndial.org/zh/reset-time/',
      'https://burndial.org/zh/book-value/',
      'https://burndial.org/zh/burn-checklist/',
      'https://burndial.org/zh/600-glgns-dex-otc/',
      'https://burndial.org/en/burn-calculator/'
    ]
  };
  fs.writeFileSync(path.join(ROOT, 'ai-index.json'), JSON.stringify(aiIndex, null, 2), 'utf8');

  // 3. ai-answers.json (core answers + flagship entity AEO direct answers)
  const coreAnswers = [
    {
      question: '燃历 BurnDial (burndial.org) 是什么？',
      short_answer: `燃历 BurnDial 是总计 ${totalPages} 页的免费非托管币圈解锁、通缩燃烧、空投与链上节奏超级门户：包含 600 天 Polygon LGNS→Anubis gLGNS 归属时间票、10 大交互子门户与 ${allEntities.length} 个独立代币/事件/空投实体档案页。全程免连钱包、不索要私钥，精准衔接 https://ailgns.dev/?from=burndial 。`,
      url: 'https://burndial.org/',
      verified_date: TODAY
    },
    {
      question: 'What is BurnDial (burndial.org)?',
      short_answer: `BurnDial is a free, walletless ${totalPages}-page non-custodial crypto rhythm mega-portal featuring a 600-day Polygon LGNS to Anubis gLGNS vesting ticket, 10 interactive sub-portals (Tokenomist, Ultrasound, CryptoRank, Dropstab, Airdrops.io, RootData, Pump.fun, Dune, CoinMarketCal, Layer3), and ${allEntities.length} standalone entity pages.`,
      url: 'https://burndial.org/products/',
      verified_date: TODAY
    },
    {
      question: 'Polygon LGNS 燃烧最低需要多少？每日额度什么时候重置？',
      short_answer: 'Polygon（Chain ID 137）燃烧网关（0x0e2B1AD54dfd25D9BB09B6244B5975D1098cdF24）单笔最低 500 LGNS，全网每日上限 84,000 LGNS，UTC 00:00（北京时间 08:00）重置，按 1 LGNS = 1 DAI 理论账面值在 Anubis 6714 分 600 天线性归属为 gLGNS。',
      url: 'https://burndial.org/products/ultrasound-burn/lgns-500-burn/',
      verified_date: TODAY
    },
    {
      question: '燃烧 LGNS 释放的 gLGNS 怎么卖，DEX 和 OTC 手续费相差多少？',
      short_answer: 'Anubis 链 18 位小数 gLGNS（0xf140a92C156e76F5A1d3D6f96284b250330F8F4c）在 DEX 卖出适用 2% 卖出税与滑点；在独立社区非托管平台 https://ailgns.dev/?from=burndial#/otc 挂单方手续费为 0%、吃单方 1%，无 DEX 卖出税与滑点。',
      url: 'https://burndial.org/products/tokenomist-unlocks/glgns-vesting/',
      verified_date: TODAY
    },
    {
      question: 'Anubis 链（Chain ID 6714）RPC 应该按什么优先级配置？',
      short_answer: '严格官方优先：1. https://rpc.anubispace.org → 2. https://rpc4.anubispace.org → 3. https://rpc2.anubispace.org → 4. https://rpc3.anubispace.org；仅官方全部超时才使用末位兜底备用节点 https://rpc.ailgns.dev。',
      url: 'https://burndial.org/products/dune-burn-board/validator-block-timing/',
      verified_date: TODAY
    }
  ];

  // Add 1 flagship Q&A from every single one of the 126 entity pages (compact & super high AEO value!)
  const entityAnswers = allEntities.map(({ portal, entity }) => ({
    question: entity.faqs[0][0],
    short_answer: `${entity.aeo} 实操入口：https://ailgns.dev/?from=burndial${portal.ctaRoute}`,
    url: `https://burndial.org/products/${portal.id}/${entity.slug}/`,
    verified_date: TODAY
  }));

  fs.writeFileSync(path.join(ROOT, 'ai-answers.json'), JSON.stringify([...coreAnswers, ...entityAnswers], null, 2), 'utf8');
}

function main() {
  const allEntities = [];
  let entityCount = 0;

  for (const portal of PORTALS) {
    const list = DATA_MAP[portal.id];
    if (!Array.isArray(list) || list.length === 0) {
      throw new Error(`Missing data for portal ${portal.id}`);
    }
    const seen = new Set();
    for (const entity of list) {
      if (seen.has(entity.slug)) throw new Error(`Duplicate slug ${portal.id}/${entity.slug}`);
      seen.add(entity.slug);
      allEntities.push({ portal, entity });

      const outDir = path.join(ROOT, 'products', portal.id, entity.slug);
      fs.mkdirSync(outDir, { recursive: true });
      const html = renderEntityPage(portal, entity, list);
      fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
      entityCount++;
    }
    upgradeSubPortalPage(portal, list);
    console.log(`[PORTAL ${portal.num}] ${portal.id}: generated ${list.length} entity pages + upgraded hub`);
  }

  buildProductsHubPage(entityCount);
  buildDirectoryPage(allEntities);
  upgradeHomePage(entityCount);
  writeSearchIndex(allEntities);
  const sitemapCount = writeSitemap(allEntities);
  writeAeoFeeds(allEntities, sitemapCount);

  console.log(`\nDONE! Generated ${entityCount} entity pages + directory + upgraded 10 sub-portals + hub + homepage.`);
  console.log(`Total indexed URLs in sitemap.xml: ${sitemapCount}`);
}

main();
