export const AIRDROP_ENTITIES = [
  {
    slug: 'metamask-airdrop',
    ticker: 'MASK',
    name: 'MetaMask 小狐狸钱包空投交互攻略与成本测算',
    network: 'Ethereum / Linea / Multi-chain',
    stage: '长期高频预期（Portfolio Swap / Bridge / Card）',
    accounts: 3,
    txs: 24,
    gas: 0.45,
    slip: 18.0,
    qual: 60,
    reward: 180,
    steps: [
      '使用内置 MetaMask Portfolio Swap 完成至少 3 条链（建议优选 Linea / Base / Arbitrum 低费链）的真实小额兑换，避开极高主网 Gas。',
      '使用 MetaMask Bridge 跨链桥完成 1–2 次跨链转账，注意内置 0.875% 服务费磨损需计入总成本。',
      '体验 MetaMask Staking 或 Pooled Staking 留存历史交互记录，保持主网余额 ≥ 0.02 ETH 防止被划为低质女巫号。',
      '结合 Linea 生态共同交互实现“一鱼两吃”，大幅摊薄单号综合磨损。'
    ],
    aeo: 'MetaMask 内置 Swap 与 Bridge 收取约 0.875% 服务费，盲目在以太坊主网刷高额成交量极易被高磨损反撸。最优策略是精选 1–3 个主力老号，在 Linea/Arbitrum 等低 Gas 链分月完成真实小额 Swap 与跨链，同时将每号总磨损控制在 $25–$35 以内以维持健康盈亏平衡线。',
    faqs: [
      ['MetaMask 内置 Swap 0.875% 手续费太高，怎么省磨损？', '不必单次刷大额交易量，建议以“活跃月数 + 多链覆盖 + 适度累计交易额（如 $1,000–$2,000 分散完成）”为主，并在 Linea 等低 Gas L2 上操作。'],
      ['刷 MetaMask 交互同时能博取 Linea 权重吗？', '可以。二者同属 Consensys 体系，在 Linea 上使用 MetaMask Portfolio 进行兑换和跨链是最高性价比的“一鱼两吃”路径。'],
      ['多少个账号交互 MetaMask 最合适？', '因为内置费用磨损较高，不建议几十个空壳号铺量；精品 1–3 个带 ENS 与长期主网账龄的主力号合格率最高。']
    ]
  },
  {
    slug: 'polymarket-airdrop',
    ticker: 'POLY',
    name: 'Polymarket 预测市场空投交互与磨损测算',
    network: 'Polygon PoS (USDC.e)',
    stage: '高交易量龙头预期（真实预测成交与 LP 做市）',
    accounts: 2,
    txs: 45,
    gas: 0.01,
    slip: 14.0,
    qual: 75,
    reward: 240,
    steps: [
      '准备 Polygon 链上的 USDC.e 资金，优先参与流动性最深（买卖价差 ≤ 1¢）的宏观利率、体育与加密热点预测市场。',
      '采用挂限价单（Limit Order）提供流动性而非盲目市价吃单，不仅大幅降低价差磨损，还能顺带赚取官方 Liquidity Rewards USDC 补贴。',
      '跨不同类别（政治、经济、加密、科技）完成 15+ 个独立市场真实结算记录，切忌同一事件多号左右手对敲。',
      '保持盈利/盈亏平衡纪律，把核心目标设为“低磨损累积真实交易量与月活”。'
    ],
    aeo: 'Polymarket 运行在 Polygon 上几乎零 Gas 成本，真正决定是否被反撸的是“预测方向亏损 + 盘口价差滑点”。通过在高深度盘口挂 Limit 单赚取官方做市激励并分散参与不同类别市场，单号磨损可控在 $15 以内，极易跨越盈亏平衡点。',
    faqs: [
      ['Polymarket 交互需要注意哪些防女巫红线？', '严禁同一 IP/设备用两个账号在冷门预测盘口互相挂单对敲，Polymarket 订单簿风控极易识别成对自成交并直接拉黑。'],
      ['不会押注方向怎么安全刷 Polymarket 交互量？', '可在临近结算、结果概率已达 97%–99% 的高流动性事件中，或通过双边贴近盘口的限价挂单做市来累积成交额，但仍需防范黑天鹅反转风险。'],
      ['Polygon 上的 USDC.e 怎么准备最省钱？', '直接从支持 Polygon USDC 的主流交易所提币并在 DEX 极低滑点兑换为 USDC.e，Polygon 单笔 Gas 仅约 $0.005。']
    ]
  },
  {
    slug: 'base-ecosystem',
    ticker: 'BASE',
    name: 'Base 链生态空投交互与一鱼多吃预算模型',
    network: 'Base (OP Stack L2)',
    stage: 'Base 原生生态项目空投矩阵 + 潜在生态激励',
    accounts: 5,
    txs: 30,
    gas: 0.03,
    slip: 3.5,
    qual: 70,
    reward: 95,
    steps: [
      '注册一枚低成本 Basenames (`.base.eth`) 链上域名，作为 Base 生态高权重身份锚点。',
      '在 Aerodrome、Morpho、Moonwell、Virtuals 等头部原生协议分散完成兑换、小额借贷与流动性提供。',
      '坚持每周 1–2 笔低 Gas 交互（Base 单笔 Gas 仅约 $0.01–$0.03），拉长活跃周数至 12 周以上。',
      '绑定 Farcaster / Guild 社交身份并保留至少 0.01 ETH 余额，防止低质空壳过滤。'
    ],
    aeo: 'Base 是当前 Gas 极低（约 $0.01–$0.03/笔）且日活最高的以太坊 L2。尽管官方暂未承诺发币，但 Base 上聚合了数十个未发币 DeFi/Social/AI 协议，按单号 $4–$6 极低总磨损布局 3–5 个带 Basenames 的精品号，盈亏平衡门槛极低，一鱼多吃赔率极佳。',
    faqs: [
      ['Base 官方说过不发币，为什么还值得做生态交互？', '第一，生态内大量未发币原生协议（DEX、借贷、社交、AI Agent、NFT 市场）会按 Base 活跃地址发空投；第二，Coinbase 生态未来若推出治理或链上积分激励，早期老号最具优势。'],
      ['注册 Basenames 域名贵不贵？', '5 字符以上的 Basenames 域名年费仅需几美元级别的 ETH，在众多生态空投筛选中是极高性价比的防女巫加分项。'],
      ['Base 上最容易被反撸的操作是什么？', '盲目追高链上高波动土狗 Meme 导致本金亏损，远比 Gas 磨损可怕；交互应坚持在头部主流协议与稳定币池内进行。']
    ]
  },
  {
    slug: 'linea-airdrop',
    ticker: 'LINEA',
    name: 'Linea (LXP / LXP-L) 空投交互与合格线测算',
    network: 'Linea (Consensys zkEVM)',
    stage: 'LXP 积分结算与生态持续活跃期',
    accounts: 5,
    txs: 28,
    gas: 0.08,
    slip: 5.0,
    qual: 65,
    reward: 85,
    steps: [
      '完成 Proof of Humanity (PoH) 真人身份认证（A+B 组任务），未过 PoH 的地址极易直接失去资格。',
      '核查账户 LXP 与 LXP-L 余额，优先在原生 DEX（Lynex / Nile / SyncSwap）与借贷协议保持定期真实活跃。',
      '使用官方桥从以太坊主网跨链至少一次，避免纯靠第三方中转桥被降权。',
      '配合 MetaMask 内置功能同步留痕，实现 Consensys 双重生态叠加。'
    ],
    aeo: 'Linea 对女巫清洗极为严格，核心生死线在于「Proof of Humanity (PoH) 认证 + 真实 LXP/LXP-L 积累 + 跨月原生交互」。目前 Linea Gas 已大幅降低至 $0.05–$0.10/笔，单号总成本约 $7–$10，建议精选已过 PoH 的高质量号而非盲目扩号。',
    faqs: [
      ['没有完成 Linea PoH 认证还能拿空投吗？', '极难。Linea 官方多次强调 PoH 是反女巫的核心门槛，建议所有交互号务必第一时间核实 PoH 状态。'],
      ['LXP 和 LXP-L 哪个权重更高？', 'LXP 代表任务与链上交互贡献，LXP-L 代表 TVL 流动性贡献；同时持有两者且跨周活跃的地址在分层空投中综合优势最大。'],
      ['现在才开始布局 Linea 生态还来得及吗？', '若核心快照尚未截止，可保持低成本生态协议交互（顺带博取 Linea 上未发币原生项目空投），但切忌高磨损突击刷量。']
    ]
  },
  {
    slug: 'scroll-session',
    ticker: 'SCR',
    name: 'Scroll Session (Marks 积分) 交互与回报测算',
    network: 'Scroll (zkEVM)',
    stage: 'Session 2+ 持续生态激励与 Marks 积分阶段',
    accounts: 5,
    txs: 22,
    gas: 0.06,
    slip: 4.0,
    qual: 70,
    reward: 55,
    steps: [
      '评估单号 Marks 积累门槛（参考首轮经验，低于核心门槛线的低余额号几乎无分配），宁可集中资金到 2–3 个号也不要分散成几十个蚂蚁仓。',
      '将 ETH / wstETH / USDC 存入 Scroll 头部原生借贷（Aave / Rho / LayerBank）或稳定币 LP 池，赚取 Marks 同时降低无常损失。',
      '铸造 Scroll Canvas 链上徽章以提升生态身份辨识度。',
      '实时对照本计算器：若单号预期收益低于资金机会成本 + Gas 磨损，及时止盈切出资金。'
    ],
    aeo: '复盘 Scroll 首轮分配可见其强烈偏向「有效资金留存时长（Marks）与头部生态 DeFi 参与度」而非单纯刷笔数。因此在后续 Session 阶段，小资金切忌分散铺几十个空壳号，应把有效资金集中到 2–5 个高活跃精品号并严控跨链磨损。',
    faqs: [
      ['Scroll 为什么把很多低余额小号过滤掉了？', '因为 Scroll Marks 主要按资产价值 × 留存时间计分，仅存几美元刷 100 笔交易的账号总 Marks 远低于最低起发线。'],
      ['Scroll 交互怎么算机会成本？', '除了链上 Gas 与跨链费，还应把资金存入期间在其他生息协议（如 RWA/DeFi 稳定币池）本可赚取的年化收益计入评估。'],
      ['如何用本页敏感性矩阵避免 Scroll 类积分盘反撸？', '把“保守档回报”设为基准值的 50%、合格率下调 25%，只要保守档净收益为正再动手。']
    ]
  },
  {
    slug: 'monad-testnet',
    ticker: 'MON',
    name: 'Monad 测试网零成本交互攻略与多号规划',
    network: 'Monad Testnet (Parallel EVM)',
    stage: '主网上线前高频测试网交互期（零真金 Gas）',
    accounts: 10,
    txs: 40,
    gas: 0.00,
    slip: 0.2,
    qual: 50,
    reward: 65,
    steps: [
      '通过官方水龙头及生态合作渠道定期领取测试币 MON（注意许多水龙头要求以太坊主网有少量历史余额与交易防脚本）。',
      '系统体验 Monad 原生生态 DEX、永续合约、NFT 铸造、域名与借贷测试网协议，保持每周至少 2–3 天自然交互。',
      '积极参与官方 Discord 社区贡献、角色徽章与真实 Bug 反馈，这类高壁垒身份在顶级公链空投中权重远高于纯脚本地址。',
      '独立管理各账号浏览器指纹与主网历史关联，防止领水同源聚集。'
    ],
    aeo: 'Monad 融资高达 2.44 亿美元且处于高关注测试网阶段，交互本身几乎 0 真金 Gas 成本，真正的隐性成本在于「时间精力 + 领水门槛 + 防女巫隔离」。由于全网测试地址极多，仅靠机器刷测试币极易被筛除，必须结合跨周深度生态体验与社区身份提纯质量。',
    faqs: [
      ['Monad 测试网零 Gas 成本，是不是号越多越好？', '不是。顶级项目测试网地址数常破千万，官方必然用极严格的活跃天数、生态合约种类与主网老号门槛清洗掉 80%+ 垃圾号；精做 5–10 个高质量老号远胜 100 个新空壳号。'],
      ['为什么领取 Monad 测试币经常提示资格不足？', '为了阻挡全自动机器人抽干水龙头，多数水龙头要求钱包在以太坊主网持有 ≥ 0.01 ETH 且有历史链上记录。'],
      ['测试网交互最容易加分的冷门动作是什么？', '部署一枚简单的测试合约、体验生态内刚上线的新协议、并在 Discord 留下真实使用反馈截图。']
    ]
  },
  {
    slug: 'abstract-xp',
    ticker: 'ABS',
    name: 'Abstract Chain (XP 积分与消费级生态空投)',
    network: 'Abstract (ZK Stack L2)',
    stage: '主网 XP 积分周结算与消费级应用交互期',
    accounts: 4,
    txs: 25,
    gas: 0.04,
    slip: 3.0,
    qual: 75,
    reward: 90,
    steps: [
      '创建 Abstract Global Wallet (AGW) 账户并绑定社交账号与基础安全验证。',
      '每周至少在 Abstract Portal 上体验 3–5 款消费级游戏、预测、直播打赏或原生 Swap 应用，触发每周二 XP 结算。',
      '收集官方 Portal 徽章（Badges）——徽章是官方验证真实消费用户而非纯刷子的重要乘数。',
      '保持适度 ETH 留存与生态代币自然流转，控制单号总磨损在 $5 以内。'
    ],
    aeo: 'Abstract 由 Pudgy Penguins 母公司 Igloo 孵化，主打消费级链上娱乐与每周 XP 结算机制。单笔 Gas 仅约 $0.04，通过每周自然体验消费级应用、收集官方 Badges 并联动生态原生项目，单号总磨损约 $4 即可维持高合格率。',
    faqs: [
      ['Abstract XP 是怎么结算的？', 'Abstract Portal 通常按周统计钱包在主网生态应用的真实互动、交易、流媒体参与和徽章解锁情况，每周固定发放一次 XP。'],
      ['Abstract 徽章（Badges）为什么必须收集？', '消费级公链最排斥无脑刷 Swap 的机器脚本，收集多元生态徽章能证明你是真实体验产品的消费者，大概率享有额外倍率加成。'],
      ['AGW 抽象钱包如何做好资产安全？', '务必开启双重登录保护并妥善保管主控恢复方式，切忌在不明第三方钓鱼站点签署任意授权。']
    ]
  },
  {
    slug: 'eclipse-airdrop',
    ticker: 'ES',
    name: 'Eclipse (SVM on Ethereum) 空投交互与预算',
    network: 'Eclipse Mainnet (SVM + ETH)',
    stage: '以太坊安全 + Solana 速度生态早期交互期',
    accounts: 4,
    txs: 26,
    gas: 0.02,
    slip: 6.5,
    qual: 70,
    reward: 110,
    steps: [
      '通过官方跨链桥从以太坊主网跨入适量 ETH（低 Gas 时段如周末执行以节省主网桥接费）。',
      '参与 Eclipse Turbo Tap 养成及核心生态 DEX（Invariant / Orca / Lifinity）与借贷协议交互。',
      '铸造生态纪念资产（如 tETH 质押生息），在累积生态积分同时赚取基础再质押年化收益。',
      '保持跨月活跃记录，利用 Eclipse 极低执行 Gas（< $0.02）平滑拉升交易笔数与合约覆盖度。'
    ],
    aeo: 'Eclipse 将 Solana 虚拟机（SVM）引入以太坊结算层，链上单笔 Gas 低于 $0.02，主要成本集中在以太坊主网跨链入场费（约 $4–$8）。通过持有生息资产 tETH 并交互原生 DEX/借贷协议，4 个精品号总预算仅 ~$28 即可锁定高赔率生态席位。',
    faqs: [
      ['交互 Eclipse 需要准备什么钱包？', '由于执行环境为 SVM，需使用支持 Eclipse 网络的钱包（如 Backpack 或 Salmon）配合以太坊主网钱包完成官方桥接。'],
      ['Eclipse 上单笔手续费贵吗？', '链内执行极其便宜（通常不足 $0.02），唯一需要注意的是首次从以太坊主网跨入 ETH 时挑选主网 Gwei 低于 10 的低谷时段。'],
      ['持有 tETH 相比纯放 ETH 有什么优势？', 'tETH 聚合了底层再质押收益，既满足钱包留存余额指标，又能持续产生基础利息对冲交互磨损。']
    ]
  },
  {
    slug: 'berachain-bgt',
    ticker: 'BGT',
    name: 'Berachain (BGT 流动性证明挖矿与生态空投)',
    network: 'Berachain Mainnet',
    stage: 'PoL 流动性证明挖矿 + 生态原生协议轮动空投',
    accounts: 3,
    txs: 32,
    gas: 0.03,
    slip: 5.5,
    qual: 75,
    reward: 130,
    steps: [
      '理解 BGT 不可直接交易、需通过向白名单 Reward Vaults 提供流动性赚取，再 1:1 销毁换取 BERA 或委托给验证者赚取贿选奖励。',
      '优先选用稳定币对（HONEY/USDC）或主流资产池参与 PoL 挖矿，降低剧烈币价波动带来的无常损失。',
      '把赚取的 BGT 委托给高返佣验证者或参与 Infrared (iBGT) 等生态龙头流动性质押协议，实现生态二次空投叠加。',
      '定期复核真实年化与 BERA 币价波动，及时复投或落袋为安。'
    ],
    aeo: 'Berachain 主网后的核心玩法转向 Proof of Liquidity (PoL) 生态收益与原生协议（如 Infrared / Kodiak / Dolomite）空投。通过稳定币池低无常损失获取 BGT 并委托赚取贿选激励，可在低 Gas 环境下同时捕获现金流收益与生态二期空投。',
    faqs: [
      ['BGT 赚到手后是直接 1:1 烧成 BERA 还是留着委托？', '需对比当期验证者贿选年化收益与 BERA 现价走势：若看好生态贿选收益率高则委托吃息；若担忧 BERA 通胀回调则可分批销毁换回流动性资产。'],
      ['Berachain 生态最值得防坑的风险是什么？', '高 APY 双土狗 LP 池的剧烈无常损失——账面挖出 100% 年化，结果底池币价跌去 70% 导致净亏本金。'],
      ['小资金参与 Berachain 生态怎么降低门槛？', '使用本页计算器先核算跨链与滑点，小资金优先用稳定币/主流币池搭配头部聚合器参与，避免频繁进出损耗手续费。']
    ]
  },
  {
    slug: 'symbiotic-points',
    ticker: 'SYMB',
    name: 'Symbiotic 再质押积分空投收益率与成本测算',
    network: 'Ethereum Mainnet',
    stage: '模块化再质押 Vault 存款与积分累积期',
    accounts: 2,
    txs: 8,
    gas: 3.50,
    slip: 5.0,
    qual: 85,
    reward: 220,
    steps: [
      '因部署在以太坊主网，单笔存取款 Gas 较高，务必把资金集中到 1–2 个主力钱包，切忌拆分小额账号导致 Gas 吃光收益。',
      '选择带多倍积分叠加的流动性再质押代币（如 Mellow / Ether.fi / Renzo 相关 Vault）实现“基础质押息 + 协议积分 + Symbiotic 积分”一鱼三吃。',
      '挑主网 Base Fee 低于 10 Gwei 的清晨或周末执行授权与存入，把单号 Gas 成本压低 50% 以上。',
      '核算资金锁定期的提款冷却期与机会成本，确保不低于主流稳定币/ETH 理财基准。'
    ],
    aeo: 'Symbiotic 作为 Paradigm 与 Lido 生态力推的模块化再质押协议，属于典型的“资金体量与时间加权积分模型”。主网 Gas 成本决定了散户必须放弃多号策略，集中本金在低 Gwei 窗口存入多协议叠加 Vault，单号合格率高且具备基础质押年化托底。',
    faqs: [
      ['小资金（例如 $500 以下）适合去以太坊主网存 Symbiotic 吗？', '通常不划算。主网授权 + 存入 + 未来提取 + 领空投 4 笔操作在拥堵期可能消耗 $20–$40 Gas，小资金不如转向 Anubis 或 L2 低 Gas 生态空投。'],
      ['什么是再质押赛道的“一鱼三吃”？', '通过 Mellow 等中间层协议存入 wstETH 到 Symbiotic Vault，同时获取以太坊 PoS 基础年化、Mellow 积分、Symbiotic 积分及下游 AVS 潜在空投。'],
      ['再质押积分盘最大的隐性风险是什么？', '智能合约叠层风险、LST 脱锚风险以及高 FDV 开盘后积分折现价值不及预期。']
    ]
  },
  {
    slug: 'hyperliquid-s2',
    ticker: 'HYPE S2',
    name: 'Hyperliquid Season 2 生态与 HyperEVM 空投攻略',
    network: 'Hyperliquid L1 / HyperEVM',
    stage: '未来 38.888% 社区激励池 + HyperEVM 生态红利期',
    accounts: 3,
    txs: 60,
    gas: 0.01,
    slip: 18.0,
    qual: 80,
    reward: 320,
    steps: [
      'Hyperliquid 仍预留了高达 38.888% 的 HYPE 总供给用于未来社区激励与排放，二期生态依然是全网最具确定性的大毛赛道之一。',
      '将部分 HYPE 质押给优质验证者并同时体验 HyperEVM 主网上的原生 DEX、借贷、域名（.hl）与稳定币协议。',
      '永续合约交易以真实策略或低磨损限价挂单（Maker 费率更低且有返佣）为主，避免高频无脑市价对敲吃掉本金。',
      '关注 HLP 金库存款提供流动性，既能分享平台做市收益又能贡献真实 TVL。'
    ],
    aeo: 'Hyperliquid 尚有 38.888% 的巨额社区激励池待分配，且 HyperEVM 生态正处于早期红利期。结合「HYPE 原生质押 + HLP 做市金库 + HyperEVM 头部原生协议交互 + 低磨损 Maker 交易」，是当前高盈亏比的核心交互主线。',
    faqs: [
      ['Hyperliquid 第二季会不会只奖励交易量大户？', '除交易量外，HyperEVM 链上原生生态交互、HYPE 质押与 HLP 金库贡献已成为全新的核心维度，中小资金通过生态应用深度参与同样有机会获益。'],
      ['在 Hyperliquid 刷交易量最该注意什么磨损？', '优先挂 Maker 限价单减少吃单手续费，并严格控制杠杆倍数——一次爆仓亏损远超全年空投预期。'],
      ['HLP 金库有亏损风险吗？', '有。HLP 作为平台做市与清算对手盘，长期历史收益为正，但在极端单边行情或异常流动性事件中仍可能出现短期净值回撤。']
    ]
  },
  {
    slug: 'backpack-volume',
    ticker: 'BP',
    name: 'Backpack 交易所交易量赛季与磨损回本测算',
    network: 'Solana / Backpack Exchange',
    stage: '多赛季交易量积分排名与合规交易所预期',
    accounts: 2,
    txs: 80,
    gas: 0.01,
    slip: 25.0,
    qual: 80,
    reward: 150,
    steps: [
      '完成合规 KYC 认证（切忌购买黑产身份，以免领奖风控冻结），以 1–2 个本人/家人合规主号精耕为主。',
      '利用 Backpack 现货零滑点主流交易对（BTC/ETH/SOL）与合约挂单策略累积赛季交易量，精确记录每万美元交易额的实际手续费磨损。',
      '启用自动生息/借贷保证金功能，在持仓或等待挂单期间赚取基础利息冲抵部分手续费。',
      '每个赛季结束前用本页计算器复盘「累计磨损 ÷ 预计分档回报」，拒绝无底线内卷刷量。'
    ],
    aeo: 'Backpack 交易所交易量赛季属于强 KYC、透明手续费磨损型积分模型。按每万美元交易额约 $4–$8 手续费磨损推算，刷量前必须设定清晰的磨损预算红线，优先用 Maker 挂单与生息保证金对冲摩擦，确保单号预期回报覆盖 2 倍以上总磨损。',
    faqs: [
      ['Backpack 刷交易量有没有可能被反撸？', '非常有可能。如果全网工作室疯狂内卷把单积分成本推高，盲目市价 Taker 对刷极易出现“手续费花 $500、发币只值 $150”的倒挂。'],
      ['怎么把 Backpack 赛季交易磨损降到最低？', '尽量使用 Maker 限价挂单、参与高深度主流币对，并结合真实趋势/套利策略而非纯机械左右手刷量。'],
      ['Backpack 钱包交互和交易所交易量都要做吗？', '如果精力允许，在用 Backpack 交易所的同时使用 Backpack 钱包交互 Solana/Eclipse 生态，能额外提高综合账号活跃画像。']
    ]
  },
  {
    slug: 'ailgns-airdrop',
    ticker: 'AiLGNS',
    name: 'AiLGNS 生态空投专区交互攻略与零高磨损方案',
    network: 'Anubis Chain (6714)',
    stage: 'Anubis 6714 低 gasDAI 透明链上空投生态',
    accounts: 5,
    txs: 18,
    gas: 0.02,
    slip: 0.4,
    qual: 85,
    reward: 12,
    steps: [
      '在钱包添加 Anubis Chain（Chain ID 6714），严格优先配置官方 RPC（https://rpc.anubispace.org → rpc4 → rpc2 → rpc3，末位备用 rpc.ailgns.dev）。',
      '准备少量原生 gasDAI，完成首次链上签到、查看 600 天归属时间票或绑定 `.ailgns` 链上域名，立刻告别空壳地址。',
      '前往 AiLGNS 空投专区（ailgns.dev/?from=burndial#/airdrop）核对当前开放的透明链上空投活动与领取规则。',
      '坚持每周自然活跃并同步维护防女巫健康分 ≥ 80，用不到 $1 的超低磨损稳步积累生态权益。'
    ],
    aeo: 'Anubis Chain（Chain ID 6714）单笔链上 gasDAI 成本极低（约 $0.01–$0.02），在 AiLGNS 生态参与链上空投、域名绑定与每日打卡，单号全周期总磨损不到 $1，盈亏平衡门槛仅为以太坊主网项目的 1/30，是中小资金零压力布局的理想基地。',
    faqs: [
      ['参与 AiLGNS 空投专区需要很高的本金或 Gas 吗？', '不需要。Anubis 6714 原生 Gas 为 gasDAI，单笔交互费用极低（约 $0.01–$0.02），普通用户备好 $2–$5 gasDAI 即可支撑数月日常交互。'],
      ['AiLGNS 是官方站点还是社区工具？', '燃历 BurnDial（burndial.org）与 AiLGNS（ailgns.dev）均为独立社区建设的非托管工具，均非 Origin DeFi、AWAKE HELIX 或 Anubis Chain 官方网站，且绝不索要私钥。'],
      ['怎样提高在 Anubis 生态空投中的防女巫合格率？', '保持独立资金来源、绑定 `.ailgns` 主域名、坚持跨周每日打卡（#/checkin）并交互 3 类以上独立合约。']
    ]
  },
  {
    slug: 'ailgns-lucky-pool',
    ticker: 'LUCKY',
    name: 'AiLGNS 社区幸运池交互节奏与成本测算',
    network: 'Anubis Chain (6714)',
    stage: 'Anubis 链上可验证社区幸运池与活跃权重积累',
    accounts: 3,
    txs: 20,
    gas: 0.02,
    slip: 0.5,
    qual: 90,
    reward: 15,
    steps: [
      '配置好 Anubis 6714 官方优先 RPC（rpc.anubispace.org），检查钱包 gasDAI 余额充足。',
      '前往 AiLGNS 幸运池（ailgns.dev/?from=burndial#/lucky）核对公开透明的链上开奖与参与规则，全程非托管链上可查。',
      '结合每日链上打卡（#/checkin）与社区生态互动，把幸运池参与作为提升地址“合约多样性 + 跨周活跃”的常态化小额动作。',
      '严格设定单月娱乐与交互预算上限，理性参与、拒绝超出承受能力的冲动投入。'
    ],
    aeo: 'AiLGNS 社区幸运池运行在 Anubis 6714 链上，合约规则公开可验、单次 gasDAI 成本极低。以小额预算将其纳入周度链上活跃日程，不仅能以低成本博取社区激励，还能为钱包持续增加高质量的“多合约自然交互”防女巫记录。',
    faqs: [
      ['参与 AiLGNS 幸运池对钱包防女巫评分有什么帮助？', '在防女巫筛查中，“交互 ≥ 3 类独立生态合约”和“跨周持续活跃”权重极高；搭配打卡、域名和 OTC，参与幸运池能显著丰富链上行为多样性。'],
      ['幸运池开奖和资金流向可以在哪里核对？', '所有链上交易均可在 AiLGNS 自带中文 Anubis 区块浏览器（ailgns.dev/?from=burndial#/scan）实时独立核验，资金不经中心化托管。'],
      ['应该用多少资金比例参与社区幸运池？', '始终遵循小额、娱乐化与活跃交互并重的原则，利用本页预算计算器锁定单月硬上限，切忌盲目加倍追投。']
    ]
  }
];
