/* Project data for the site. Edit content here; app.js renders it. */

const projects = [
  {
    id: 'syk-dcf',
    leaves: [19, 'sheets'],
    watch: 'DCF implied',
    sym: 'SYK',
    short: 'Stryker DCF model',
    group: 'valuation',
    size: '712 KB',
    title: 'Stryker Corporation (SYK) — Full DCF Evaluation',
    type: 'excel',
    date: 'Mar – May 2026',
    course: 'BUS 341W',
    desc: 'Multi-sheet DCF model for Stryker (NYSE: SYK) including three valuation scenarios, WACC dashboard, peer analysis against JNJ/ABT/BSX/EW, and a 5-year forward FCF projection through 2031.',
    tags: ['dcf', 'wacc', 'ma', 'meditec'],
    features: [
      'Three DCF approaches: snapshot 2026, forward 2027, and advanced 2026–2031',
      'WACC of 8.76% with 60-month beta (~0.93) vs. S&P 500',
      'Bloomberg-derived revenue data FY2019–FY2027 (~$25B est. 2025)',
      'Sensitivity table across WACC (7.5%–10%) × terminal growth (2%–4.5%)',
      'Peer WACC comparison: JNJ, ABT, BSX, Edwards Lifesciences',
      'Rule of 40 analysis & segment revenue split (MedSurg vs. Orthopedics)',
      'Summary statistics: min/max/avg/stdev/median, DAVERAGE, COUNTIFS',
      'Implied share price range: $212 (conservative) – $355 (Bloomberg)'
    ],
    keyStats: [
      { num: '$282', label: 'Implied Share Price (Adv. DCF)' },
      { num: '8.76%', label: 'WACC' },
      { num: '$25.1B', label: 'FY2025 Revenue Est.' },
      { num: '5 peers', label: 'Comparable Companies' }
    ],
    previewType: 'excel',
    file: 'downloads/Stryker_DCF_Model_HWaseem.xlsx'
  },
  {
    id: 'syk-swot',
    leaves: [9, 'pages'],
    watch: 'est. overvalued',
    sym: 'SYK.WP',
    short: 'Stryker M&A white paper',
    group: 'valuation',
    size: '132 KB',
    title: 'Stryker Corporation — M&A White Paper & SWOT',
    type: 'word',
    date: 'May 2026',
    course: 'BUS 341W',
    desc: 'Comprehensive white paper evaluating Stryker as an acquisition target: MedTech sector analysis, SWOT breakdown, valuation assessment, and a tentative M&A entry strategy using shorts and hedged long calls.',
    tags: ['ma', 'swot', 'meditec', 'valuation'],
    features: [
      'MedTech sector analysis: Orthopedics, Neurotechnology, and Med-Surg sub-industries',
      'Full SWOT analysis — diversification strengths, earnings sensitivity weaknesses',
      'Three DCF scenarios benchmarked against Bloomberg ($355.77 vs. $212.85 personal)',
      '"Rule of 40" applied to MedTech to assess acquisition justification',
      'Earnings sensitivity analysis: recent ~10–20% drop following miss & cyber-attack',
      'M&A entry strategy: short position with long calls as hedge at $290–$295 strike',
      'Bloomberg terminal data FY2019–FY2025; peer comparable pricing',
      'Concluding framework for patient capital deployment and timeline monitoring'
    ],
    keyStats: [
      { num: '34%', label: 'Personal Est. Overvaluation' },
      { num: '$282', label: 'Conservative 5-Yr Price Target' },
      { num: '~20%', label: 'Post-Earnings Drawdown' },
      { num: '8.76%', label: 'WACC' }
    ],
    previewType: 'word',
    file: 'downloads/Stryker_MA_White_Paper_HWaseem.docx'
  },
  {
    id: 'portfolio-report',
    leaves: [8, 'pages'],
    watch: 'sim. return',
    sym: 'PORT',
    short: 'Portfolio trading report',
    group: 'trading',
    size: '327 KB',
    title: 'Portfolio Trading Report — Technical Analysis in Practice',
    type: 'word',
    date: 'Apr 2026',
    course: 'BUS 341W',
    desc: 'A reflective trading report detailing active trades taken in a simulated $1M portfolio using technical analysis (T.A). Covers mutual fund strategy, a winning PayPal swing trade, and a candid post-mortem on Uber.',
    tags: ['trading', 'technical-analysis', 'portfolio'],
    features: [
      '~$450K diversified across VASVX (Vanguard Value), INIIX (VanEck Gold), FIQRX (Fidelity Commodity)',
      'Gold hedging strategy — INIIX surged $43→$51 during Iran conflict volatility spike',
      'PayPal (PYPL) swing trade: double-bottom + falling wedge breakout, ~20–28% gain',
      'Full candlestick pattern analysis: bearish channels, consolidation, support/resistance',
      'Uber (UBER) post-mortem: 6 averaging-down orders, ~5% net gain — lesson in ego and exits',
      'Discussion of IV crush, momentum traps, and false breakouts in options trading',
      'Overall portfolio: 8%+ gain on $1M simulated account',
      'Written for dual audience: accessible to newcomers, technically rigorous for traders'
    ],
    keyStats: [
      { num: '8%+', label: 'Portfolio Return' },
      { num: '$1M', label: 'Simulated Portfolio' },
      { num: '~28%', label: 'PayPal Gain (½ position)' },
      { num: '4 yrs', label: 'Options Trading Experience' }
    ],
    previewType: 'word',
    file: 'downloads/Portfolio_Trading_Report_HWaseem.docx'
  },
  {
    id: 'findex-plan',
    leaves: [9, 'pages'],
    watch: 'Pro tier',
    sym: 'FNDX',
    short: 'FINDEX marketing plan',
    group: 'saas',
    size: '43 KB',
    title: 'FINDEX — SaaS Financial Article Engine: Marketing Plan',
    type: 'word',
    date: 'Oct 2025',
    course: 'BUS 243',
    desc: 'Full marketing plan for FINDEX, a co-founded SaaS financial article aggregation and indexing engine designed to be a cost-effective Bloomberg alternative for individual investors and small firms.',
    tags: ['saas', 'strategy', 'marketing'],
    features: [
      'FINDEX positions as "the poor man\'s Bloomberg Terminal" — NLP-based article tokenization',
      'Dual B2C / B2B model: Basic (free), Pro ($20/mo), Enterprise ($75/mo)',
      'Target market: finance students, independent investors, small advisory firms',
      'Financial analytics market projected to grow from $8B (2022) to $18.7B (2030)',
      'SWOT: strength in AI-curated ranking; weakness in brand recognition & funding',
      'Competitor analysis: Bloomberg (~$25K/yr), FactSet, Yahoo Finance',
      'Revenue projection: 500–700 users at 6 months, $10K/mo est.; profitability by Year 3',
      'Implementation: social media pre-market posts → subscription gating → enterprise API'
    ],
    keyStats: [
      { num: '$20/mo', label: 'Pro Tier Pricing' },
      { num: '1,500', label: 'Target Users (18 months)' },
      { num: '$18.7B', label: 'Market Size by 2030' },
      { num: 'Year 3', label: 'Profitability Target' }
    ],
    previewType: 'word',
    file: 'downloads/FINDEX_Marketing_Plan.docx'
  },
  {
    id: 'findex-deck',
    leaves: [13, 'slides'],
    watch: 'slides',
    sym: 'FNDX.D',
    short: 'FINDEX pitch deck',
    group: 'saas',
    size: '708 KB',
    title: 'FINDEX — Investor Pitch Deck',
    type: 'pptx',
    date: 'Dec 2025',
    course: 'BUS 243',
    desc: '13-slide investor-ready presentation for FINDEX covering the problem, market opportunity, platform capabilities, SWOT, target market, pricing tiers, and conclusion.',
    tags: ['saas', 'strategy', 'pitch'],
    features: [
      '13 slides: problem → solution → market → SWOT → pricing → conclusion',
      'Market opportunity: fragmented, unstructured financial data with no mid-market solution',
      'Strategic goals: 1,500 users in 18 months; enterprise launch Year 2; profitable Year 3',
      'Competitive moat: proprietary NLP tokenization & correlation-based article ranking',
      'Target segments: finance students, individual investors, small firms & universities',
      'Pricing: Free / Pro $20/mo / Enterprise $75/mo with custom dashboards',
      'SWOT summary: affordable & simple UI vs. Bloomberg/FactSet incumbents',
      'Positioned as "Accessible Bloomberg Alternative"'
    ],
    keyStats: [
      { num: '13', label: 'Slides' },
      { num: '$75/mo', label: 'Enterprise Tier' },
      { num: '3', label: 'Subscription Tiers' },
      { num: 'Year 2', label: 'Enterprise Launch' }
    ],
    previewType: 'slides',
    file: 'downloads/FINDEX_Pitch_Deck.pptx'
  },
  {
    id: 'econometrics',
    leaves: [10, 'notebooks'],
    watch: 'notebooks',
    sym: 'ECON',
    short: 'Econometrics with Python',
    group: 'quant',
    size: '628 KB',
    title: 'Econometrics with Python — Full Course Showcase',
    type: 'ipynb',
    date: 'Sep – Dec 2025',
    course: 'ECON 387',
    desc: '10 Jupyter notebooks spanning a full econometrics course: Python fundamentals, NumPy, OLS from scratch, panel data, time-series, machine learning (Ridge/LASSO/PCA), Monte Carlo simulation, and replication of published academic research.',
    tags: ['econometrics', 'python', 'regression', 'timeseries', 'ml'],
    features: [
      'PS1–3: Python foundations — data types, NumPy arrays, AR(2) simulation, list/set/dict comprehensions',
      'PS4: OLS estimator coded from scratch; Monte Carlo study of β̂₁ bias under endogeneity (5,000 iterations)',
      'PS5: Full data pipeline — merging 30+ CSVs, panel cleaning, aggregation, 3-spec regression with stargazer output',
      'PS6: ML on California school test scores — Ridge, LASSO, PCA with k-fold CV across k=2,065 predictors',
      'PS7: Spurious regression Monte Carlo (T=100/500/1000); inflation AR(p) modeling with BIC/AIC selection',
      'PS8: Panel data — democracy & income (195 countries, 1960–2000); CO₂ Environmental Kuznets Curve',
      'Midterm: Replication of Nollenberger et al. (2016) — gender gap in math scores using PISA data & GGI',
      'Final: ADF unit root tests, QLR structural break test, pseudo out-of-sample AR(2) inflation forecasting'
    ],
    keyStats: [
      { num: '10', label: 'Notebooks' },
      { num: '5,000', label: 'Monte Carlo Iterations' },
      { num: 'k=2,065', label: 'Predictors (PS6 ML)' },
      { num: '195', label: 'Countries in Panel (PS8)' }
    ],
    previewType: 'notebooks',
    file: 'downloads/Econometrics_Notebooks_HWaseem.zip'
  }
];

// ════════════════════════════════════
//  RICH PREVIEW CONTENT (per project)
// ════════════════════════════════════
const previewContent = {
  'syk-dcf': {
    tabs: ['Charts', 'Highlights', 'Key Metrics', 'Valuation Data'],
    panes: [
      { type: 'charts' },
      { type: 'overview' },
      {
        type: 'data',
        signCols: [2],
        headers: ['Year', 'Revenue ($M)', 'YoY Growth', 'EBITDA Margin', 'FCF ($M)', 'EPS', 'Net Debt ($M)'],
        rows: [
          ['FY 2019', '$14,884', '+9.4%', '29.3%', '$1,542', '$7.27', '$6,665'],
          ['FY 2020', '$14,351', '−3.6%', '27.7%', '$2,790', '$6.43', '$10,967'],
          ['FY 2021', '$17,108', '+19.2%', '28.6%', '$2,738', '$7.80', '$9,460'],
          ['FY 2022', '$18,449', '+7.8%', '26.6%', '$2,036', '$8.05', '$11,120'],
          ['FY 2023', '$20,498', '+11.1%', '26.9%', '$3,136', '$9.29', '$9,942'],
          ['FY 2024', '$22,595', '+10.2%', '28.0%', '$3,487', '$10.90', '$9,104'],
          ['FY 2025', '$25,116', '+11.2%', '28.9%', '$4,283', '$12.13', '$11,759'],
          ['FY 2026E', '$27,317', '+8.8%', '28.7%', '$5,416', '$15.01', '$9,193'],
          ['FY 2027E', '$29,603', '+8.4%', '29.1%', '$5,638', '$16.75', '$5,875'],
        ],
        notes: 'Source: Bloomberg Terminal data compiled March–May 2026. FY2026–2027 are projected figures.'
      },
      {
        type: 'data',
        headers: ['Scenario', 'EV ($M)', 'Net Debt ($M)', 'Equity Value ($M)', 'Implied Price', 'Market vs. Implied'],
        rows: [
          ['Bloomberg Snapshot (2026)', '$146,697', '$9,193', '$134,437', '$355.77', '−19.8%'],
          ['Personal Snapshot (2026)', '$91,461', '$9,193', '$82,268', '$212.85', '+34.1%'],
          ['Personal Forward (2027)', '$94,205', '$5,875', '$85,012', '$228.54', '+24.9%'],
          ['Advanced DCF (2026–2031)', '$118,366', '$9,193', '$109,173', '$282.47', '+1.1%'],
        ],
        notes: 'Market vs. Implied compares the $285.47 share price at the time of analysis (as in the white paper) with each implied price; positive means the market price is above the model value. WACC: 8.76%. Terminal growth: 3.0%.'
      }
    ]
  },
  'syk-swot': {
    tabs: ['Highlights', 'SWOT Breakdown', 'Acquisition Strategy'],
    panes: [
      { type: 'overview' },
      {
        type: 'content',
        html: `
          <h2>SWOT Analysis</h2>
          <h3>Strengths</h3>
          <p>Stryker's greatest strength is its diversification across multiple high-value MedTech sub-industries — Orthopedics (~40% of revenue), Neurotechnology, and Medical-Surgical (~60% combined). This structure reduces revenue concentration risk while maintaining broad exposure to long-term healthcare demand.</p>
          <h3>Weaknesses</h3>
          <p>Premium market valuation demands near-perfect operational execution. Any earnings shortfall introduces disproportionate valuation compression. The company's three-sub-industry structure also compounds the regulatory, manufacturing, and compliance complexity typical of any specialized MedTech firm.</p>
          <h3>Opportunities</h3>
          <p>Aging global populations and rising demand for mobility-related procedures (joint replacements, hip implants) support multi-decade Orthopedics tailwinds. Robotic-assisted surgery platform adoption is accelerating — hospitals prioritize procedural efficiency, and Stryker is actively integrating precision robotics into its system portfolio.</p>
          <h3>Threats</h3>
          <p>In a market where startup competition is effectively eliminated by capital requirements and FDA timelines, large incumbents (J&J, Boston Scientific, Abbott) compete via R&D spending power. The most significant current risk is valuation compression: Stryker's recent earnings miss (−2¢/share) triggered a ~10–20% stock decline, demonstrating the sensitivity of a premium-priced compounder to any execution shortfall.</p>
          <h2>Rule of 40 Analysis</h2>
          <p>From FY2019–FY2025, Stryker only exceeded the Rule of 40 threshold in FY2021 (47%) and FY2025 (40.1%). This inconsistency suggests that, while the company is fundamentally strong, current market valuation may be pricing in sustained outperformance that historical data does not consistently support.</p>
        `
      },
      {
        type: 'content',
        html: `
          <h2>M&A Entry Strategy</h2>
          <p>Stryker represents a high-quality but currently expensive acquisition target. Acquiring at current levels would require paying a premium atop already optimistic growth and multiple assumptions.</p>
          <h3>Recommended Approach</h3>
          <ul>
            <li>Monitor for a pullback toward the conservative DCF baseline (~$282/share).</li>
            <li>Initiate a short position if the stock trades above conservative fair value.</li>
            <li>Hedge with long calls at $290–$295 strike to offset short-side losses if the stock rallies.</li>
            <li>Use the hedge structure to build an entry at a more attractive price — either via exercising calls on a rally or covering the short on a pullback.</li>
          </ul>
          <h3>Rationale</h3>
          <p>The recent cyber-attack (March 2026) and earnings miss demonstrated how embedded optimism creates fragility. Stryker's underlying business remains structurally sound — the question is one of timing and price. Patient capital, paired with careful execution monitoring, should reward a disciplined entry in the MedTech sector's most resilient compounder.</p>
          <h3>Key Metrics to Watch</h3>
          <ul>
            <li>Quarterly EPS vs. consensus — sensitivity is extreme; track closely.</li>
            <li>Rule of 40 performance — sustained above 40% justifies premium retention.</li>
            <li>Robotic surgery platform adoption rate — a key upside optionality driver.</li>
            <li>Regulatory pipeline and FDA approval timelines for new product lines.</li>
          </ul>
        `
      }
    ]
  },
  'portfolio-report': {
    tabs: ['Highlights', 'Trade Analysis', 'Lessons Learned'],
    panes: [
      { type: 'overview' },
      {
        type: 'content',
        html: `
          <h2>Mutual Fund Positions (~45% of Portfolio)</h2>
          <table>
            <tr><th>Fund</th><th>Ticker</th><th>Thesis</th><th>Outcome</th></tr>
            <tr><td>Vanguard Selected Value</td><td>VASVX</td><td>Undervalued financial services exposure; active management</td><td>Positive</td></tr>
            <tr><td>VanEck International Gold I</td><td>INIIX</td><td>Portfolio hedge vs. VIX/volatility; safe-haven in conflict</td><td><strong>$43→$51 during Iran conflict</strong></td></tr>
            <tr><td>Fidelity Global Commodity</td><td>FIQRX</td><td>Commodity diversifier; energy/metals/agriculture hedge</td><td>$25.23→$28.25 on supply shock</td></tr>
          </table>
          <h2>PayPal (PYPL) — Winning Swing Trade</h2>
          <p>Entered 1,500 shares at $40.20 on February 11, 2026. Setup: double-bottom at daily lows following a $23 drop on a 5-cent earnings miss (overreaction thesis). Secondary pattern: falling wedge consolidation approaching apex — sellers exhausted.</p>
          <p>Added 750 shares at $38.69 (double-down at multi-year low). Sold half at $47.28 (~20% gain, ~12 days later). Sold remainder at $50.80 (~28% gain, ~45 days). Total position: <strong>$120,450 entry → profitable exit across both tranches.</strong></p>
          <h2>Uber (UBER) — Cautionary Trade</h2>
          <p>Entered based on visual T.A without properly charting the setup on ThinkorSwim. Missed earnings by 9¢ in early February; price went against the position two days later. Averaged down 6 times. Net gain: ~5% on $200K — but $200K was locked up that could have compounded elsewhere (missed XOM, AMD opportunities).</p>
        `
      },
      {
        type: 'content',
        html: `
          <h2>Key Lessons</h2>
          <h3>1. Technical Analysis Requires Discipline, Not Intuition Alone</h3>
          <p>The Uber trade failed not because the method was wrong, but because the process was skipped — the chart was never properly pulled and analyzed on the brokerage platform. Technical analysis gives an edge only when applied rigorously, not eyeballed.</p>
          <h3>2. Ego and Emotion Have No Place in the Markets</h3>
          <p>Averaging down on Uber six times was an emotional response to a bad entry, not a strategic decision. Recognizing this distinction — and cutting losses cleanly — is what separates developing traders from professionals.</p>
          <h3>3. Opportunity Cost Is a Real Loss</h3>
          <p>The $200K tied up in Uber wasn't just underperforming — it was actively preventing redeployment into higher-conviction setups. Liquidity and optionality have intrinsic value that most new traders underestimate.</p>
          <h3>4. Hedging Works — When Applied Thoughtfully</h3>
          <p>INIIX and FIQRX proved their hedging thesis during the Iran conflict volatility spike. The gold position alone went from $43.18 to a high of $51.33, meaningfully offsetting losses in other volatile positions.</p>
          <h3>5. Volume and Volatility Indicators Are Non-Negotiable</h3>
          <p>The PayPal trade worked because the analysis went beyond price action — volume confirmation at the double-bottom was what transformed a speculative entry into a high-conviction position. Checking fundamentals like this before entry should be habitual.</p>
        `
      }
    ]
  },
  'findex-plan': {
    tabs: ['Highlights', 'Market & SWOT', 'Pricing & Projections'],
    panes: [
      { type: 'overview' },
      {
        type: 'content',
        html: `
          <h2>Market Opportunity</h2>
          <p>The financial analytics market is projected to expand from approximately $8B in 2022 to $18.7B by 2030 (CAGR ~11.4%). The broader data analytics market is expected to grow from $69.5B in 2024 to ~$302B by 2030. FINDEX enters as a mid-market SaaS player, bridging the gap between free but shallow tools (Yahoo Finance, Google Finance) and expensive institutional platforms (Bloomberg at ~$25K/year, FactSet, Capital IQ).</p>
          <h2>SWOT Summary</h2>
          <table>
            <tr><th>Strengths</th><th>Weaknesses</th></tr>
            <tr><td>Affordable SaaS pricing; proprietary NLP tokenization; dual B2C + B2B model; simple UI</td><td>No brand recognition; limited initial funding; needs data licensing agreements; startup risk</td></tr>
            <tr><th>Opportunities</th><th>Threats</th></tr>
            <tr><td>Rising financial literacy demand; university partnerships; AI/NLP SaaS adoption; incubator access</td><td>Bloomberg/FactSet could lower prices; regulatory compliance risk; customer skepticism toward new entrants</td></tr>
          </table>
          <h2>Competitive Landscape</h2>
          <p><strong>Bloomberg Terminal:</strong> Comprehensive but ~$25,000/year — effectively inaccessible for individuals. <strong>FactSet/Capital IQ:</strong> Institutional, complex, and costly. <strong>Yahoo/Google Finance:</strong> Free but lacks depth, reliability, and prioritization. FINDEX sits in the gap: professional-grade accuracy at consumer-friendly prices, powered by NLP-driven article curation.</p>
        `
      },
      {
        type: 'data',
        headers: ['Tier', 'Price', 'Target Audience', 'Key Features'],
        rows: [
          ['Basic (Free)', '$0/mo', 'Individual users, students', 'Limited aggregation & ranking'],
          ['Pro', '$20/mo', 'Finance professionals, investors', 'Full access, sector filters, keyword alerts'],
          ['Enterprise', '$75/mo', 'Small firms, universities', 'API access, team dashboards, portfolio recognition'],
        ],
        notes: 'Revenue projection: 100–200 users at launch ($1.5K–$3K/mo) → 500–700 users at 6 months (~$10K/mo). Profitability target: Year 3. Enterprise B2B launch: Year 2.'
      }
    ]
  },
  'econometrics': {
    tabs: ['Highlights', 'Notebook Index', 'Code Highlights'],
    panes: [
      { type: 'overview' },
      {
        type: 'content',
        html: `
          <h2>Course Notebook Index — ECON 387</h2>
          <table>
            <tr><th>Notebook</th><th>Topic</th><th>Key Libraries</th></tr>
            <tr><td>PS1</td><td>Python fundamentals: data types, strings, lists, dicts, sets; deep copy problem</td><td>math, built-ins</td></tr>
            <tr><td>PS2</td><td>NumPy arrays & matrix algebra: transpose, dot product, random draws, reshape, ravel</td><td>numpy</td></tr>
            <tr><td>PS3</td><td>AR(2) process simulation (while loop); control flow; quadratic formula function; comprehensions</td><td>numpy, matplotlib</td></tr>
            <tr><td>PS4</td><td>OLS estimator coded from scratch; 5,000-iteration Monte Carlo; endogeneity bias demo; bar/pie charts</td><td>numpy, matplotlib</td></tr>
            <tr><td>PS5</td><td>Panel data wrangling: 20+ state-level CSV files merged (mortality, income, education, expenditure); fixed-effects regression with stargazer output</td><td>pandas, statsmodels, os</td></tr>
            <tr><td>PS6</td><td>High-dimensional ML (k=2,065 predictors): Ridge, Lasso (cross-validated), PCA on CA school test scores; in-sample vs. out-of-sample MSFE</td><td>sklearn, statsmodels</td></tr>
            <tr><td>PS7</td><td>Spurious regression Monte Carlo (T=100/500/1000, 1,000 reps); PCECTPI inflation AR(p) modeling; BIC/AIC lag selection; out-of-sample forecast</td><td>pandas_datareader, statsmodels</td></tr>
            <tr><td>PS8</td><td>Panel regression: democracy vs. income (195 countries, 1960–2000); CO₂ emissions vs. GDP (Environmental Kuznets Curve, 48 U.S. states)</td><td>pandas, statsmodels</td></tr>
            <tr><td>Midterm</td><td>Replication of Nollenberger et al. (2016): math gender gap using PISA data; GGI scatter + OLS line; 6-specification fixed-effects table</td><td>pandas, statsmodels, stargazer</td></tr>
            <tr><td>Final</td><td>ADF unit root test (with/without trend); QLR structural break test (15% trimming); pseudo out-of-sample AR(2) RMSFE for inflation 2003Q1–2019Q4</td><td>pandas_datareader, statsmodels</td></tr>
          </table>
        `
      },
      {
        type: 'content',
        html: `
          <h2>Selected Code Highlights</h2>

          <h3>PS4 — OLS from Scratch + Monte Carlo</h3>
          <pre class="code">def slope(x, y):
    y_m, x_m = np.mean(y), np.mean(x)
    bhat1 = np.sum((x-x_m)*(y-y_m)) / np.sum((x-x_m)**2)
    return bhat1

# 5,000 Monte Carlo iterations
tmp = np.empty(5000)
for i in range(5000):
    X = np.random.randn(1000)
    u = np.random.randn(1000)
    Y = -0.3 + 1.7*X + u
    tmp[i] = slope(X, Y)
print(np.mean(tmp))  # ≈ 1.700</pre>

          <h3>PS7 — Spurious Regression Monte Carlo</h3>
          <pre class="code">def monte_carlo(T):
    Y, X = np.zeros(T), np.zeros(T)
    Y[0] = 0.75 + np.random.normal()
    X[0] = 0.85 + np.random.normal()
    for t in range(1, T):
        Y[t] = 0.75 + Y[t-1] + np.random.normal()
        X[t] = 0.85 + X[t-1] + np.random.normal()
    reg = sm.OLS(Y, sm.add_constant(X)).fit()
    return reg.rsquared, reg.tvalues[1]

# Run 1,000 times for T = 100, 500, 1000
for T in [100, 500, 1000]:
    results = [monte_carlo(T) for _ in range(1000)]
    rsq, tstat = zip(*results)
    print(T, np.percentile(rsq, [5,50,95]))</pre>

          <h3>PS6 — Ridge & Lasso with Cross-Validation (k=2,065)</h3>
          <pre class="code">kf = KFold(n_splits=10, shuffle=True, random_state=13)
ridge = RidgeCV(alphas=np.logspace(-3,3,100), cv=kf)
lasso = LassoCV(cv=kf, max_iter=10000)
ridge.fit(X_train, y_train)
lasso.fit(X_train, y_train)
# Compare out-of-sample MSFE vs. OLS baseline</pre>

          <h3>Midterm — Gender Gap Replication (Nollenberger et al. 2016)</h3>
          <pre class="code">fmale_slopes = {}
for background, group in GGapData.groupby("background"):
    X = sm.add_constant(group["female"])
    reg = sm.OLS(group["pv5math"], X).fit()
    fmale_slopes[background] = reg.params["female"]

GGapData["MGGap"] = GGapData["background"].map(fmale_slopes)
plt.scatter(GGapData["ggi"], GGapData["MGGap"])
# Overlay OLS fit line: math gender gap ~ gender equality index</pre>
        `
      }
    ]
  },
  'findex-deck': {
    tabs: ['Flip through', 'Highlights', 'Slides'],
    panes: [
      {
        // The deck's own slides, exported from the file in downloads/. "text" is what each one says.
        type: 'reader',
        dir: 'assets/reader/findex-deck/',
        pages: [
          { title: 'FINDEX', text: 'Harminder Singh, Harris Waseem.' },
          { title: 'Table of Contents', text: 'What is FINDEX? The Problem & Opportunity. Our Background. What FINDEX Does. Market Positioning. Strategic Focus & Mission. Goals & Competitive Advantage. SWOT Analysis. Target Market & Positioning. Product & Pricing. Conclusion.' },
          { title: 'FINDEX: Financial Index Engine', text: 'SaaS-based platform that aggregates and ranks financial articles in real time. Uses keyword tokenization and correlation analysis to surface relevant information. Designed for individuals and organizations priced out of institutional platforms. Focuses on clarity, accessibility, and affordability rather than exhaustive datasets.' },
          { title: 'The Problem FINDEX Addresses', text: 'Financial information is fragmented, unstructured, and time-consuming to process. Institutional tools are powerful but prohibitively expensive. Free platforms lack depth, reliability, and prioritization. Growing demand for data-driven decision tools among non-institutional users.' },
          { title: 'Company Overview', text: 'Founded in 2025 in response to rising demand for affordable financial analytics. Built by finance students and early-career professionals. Developed with Python-based data processing and NLP techniques. Cloud-based SaaS model designed for scalable growth.' },
          { title: 'Platform Capabilities', text: 'Aggregates financial news from multiple reputable sources. Tokenizes and filters key terms to remove irrelevant content. Ranks articles based on relevance to market activity. Delivers insights through a streamlined, user-friendly dashboard.' },
          { title: 'Where FINDEX Fits', text: 'Targets individual investors, students, and small organizations. Serves as a complementary alternative to Bloomberg and FactSet. Emphasizes affordability, impartiality, and usability. Avoids advisory or instructional positioning to reduce regulatory risk.' },
          { title: 'Strategic Focus & Mission', text: 'Democratize financial information. Affordable, accurate, actionable insights. SaaS platform (B2C + B2B).' },
          { title: 'Goals & Competitive Advantage', text: '1,500 users (18 months). Enterprise launch by Year 2. Profitability by Year 3. AI tokenization & ranking.' },
          { title: 'SWOT Analysis', text: 'Strengths: Affordable, simple UI. Weaknesses: New brand, limited funding. Opportunities: Students, small firms. Threats: Bloomberg, FactSet.' },
          { title: 'Target Market & Positioning', text: 'Finance students. Individual investors. Small firms & universities. “Affordable Bloomberg alternative”.' },
          { title: 'Product & Pricing', text: 'Free: limited access. Pro: $20/month. Enterprise: $75/month. Custom dashboards & alerts.' },
          { title: 'Conclusion', text: 'FINDEX addresses a growing demand for accessible financial analytics. Balances professional-grade insight with consumer-friendly pricing. Positioned to scale from individual users to enterprise clients. Represents a practical, realistic entry into a rapidly growing analytics market.' }
        ]
      },
      { type: 'overview' },
      {
        type: 'slides',
        slides: [
          { num: 'Slide 01', title: 'FINDEX', body: 'By Harminder Singh & Harris Waseem. Financial Index Engine — presented December 2025.' },
          { num: 'Slide 02', title: 'Table of Contents', body: 'What is FINDEX? → The Problem & Opportunity → Our Background → Platform Capabilities → Market Positioning → Strategic Focus → Goals & Competitive Advantage → SWOT → Target Market → Product & Pricing → Conclusion.' },
          { num: 'Slide 03', title: 'FINDEX: Financial Index Engine', body: 'A SaaS-based financial article aggregation and indexing engine that tokenizes, ranks, and curates financial news for individual investors and organizations.' },
          { num: 'Slide 04', title: 'The Problem FINDEX Addresses', body: 'Financial information is fragmented, unstructured, and time-consuming to process. Institutional tools are powerful but prohibitively expensive (~$25K/yr). Free platforms lack depth and prioritization. Demand for data-driven tools is growing rapidly among non-institutional users.' },
          { num: 'Slide 05', title: 'Company Overview', body: 'Founded 2025. Cloud-based SaaS. Modular architecture for scalable growth. Backed by finance students and young professionals with technical and market expertise.' },
          { num: 'Slide 06', title: 'Platform Capabilities', body: 'Aggregates financial articles from reputable sources. Tokenizes key terms to filter noise. Ranks data based on correlation with market activity. Delivers insights through a clean, accessible dashboard.' },
          { num: 'Slide 07', title: 'Where FINDEX Fits', body: 'Positioned between free consumer tools and expensive institutional platforms — the affordable, professional-grade alternative for the underserved middle market.' },
          { num: 'Slide 08', title: 'Strategic Focus & Mission', body: 'Mission: Democratize financial information. Deliver affordable, accurate, actionable insights via a SaaS platform. Serve both B2C and B2B segments.' },
          { num: 'Slide 09', title: 'Goals & Competitive Advantage', body: '1,500 users in 18 months. Enterprise launch by Year 2. Profitability by Year 3. Competitive moat: proprietary AI tokenization and article ranking engine.' },
          { num: 'Slide 10', title: 'SWOT Analysis', body: 'Strengths: affordable pricing, simple UI. Weaknesses: new brand, limited funding. Opportunities: students, small firms, university partnerships. Threats: Bloomberg, FactSet incumbency.' },
          { num: 'Slide 11', title: 'Target Market & Positioning', body: 'Primary: finance students, individual investors, professionals priced out of Bloomberg. Secondary: small firms, universities. Positioning: "The Affordable Bloomberg Alternative."' },
          { num: 'Slide 12', title: 'Product & Pricing', body: 'Free: limited access. Pro: $20/month — full features, sector customization, keyword alerts. Enterprise: $75/month — API access, team dashboards, portfolio recognition.' },
          { num: 'Slide 13', title: 'Conclusion', body: 'FINDEX addresses a growing demand for accessible financial analytics. Balances professional-grade insight with consumer-friendly pricing. Positioned to scale from individual users to enterprise clients. A practical, realistic entry into a rapidly growing analytics market.' },
        ]
      }
    ]
  }
};

// ════════════════════════════════════
// COVERAGE: what I think about the names on the quote ribbon.
// The quote sheet and the thesis board read this. Levels are prices from my own work, drawn on the
// live chart; "span" shades when the work was done. Every figure comes from the reports above.
// ════════════════════════════════════
const coverage = {
  SYK: {
    group: 'stryker',
    role: 'My coverage',
    read: 'A quality compounder priced for near-perfect execution. My plan in the white paper: wait for a pullback toward my advanced DCF value before building a position.',
    anchor: { price: 282.47, label: 'my DCF value' },
    levels: [
      { price: 282.47, label: 'My DCF value' },
      { price: 285.47, label: 'Price at analysis' }
    ],
    span: { from: '2026-03-01', to: '2026-05-31', label: 'My analysis, Mar–May 2026' },
    links: [
      { label: 'Open the DCF model', open: 'syk-dcf', tab: 0 },
      { label: 'Read the white paper', open: 'syk-swot', tab: 2 }
    ]
  },
  JNJ: { group: 'stryker', role: 'Stryker peer', read: 'One of the four peers in my Stryker WACC comparison.', links: [{ label: 'See the peer set', open: 'syk-dcf', tab: 1 }] },
  ABT: { group: 'stryker', role: 'Stryker peer', read: 'One of the four peers in my Stryker WACC comparison.', links: [{ label: 'See the peer set', open: 'syk-dcf', tab: 1 }] },
  BSX: { group: 'stryker', role: 'Stryker peer', read: 'One of the four peers in my Stryker WACC comparison.', links: [{ label: 'See the peer set', open: 'syk-dcf', tab: 1 }] },
  EW: { group: 'stryker', role: 'Stryker peer', read: 'One of the four peers in my Stryker WACC comparison.', links: [{ label: 'See the peer set', open: 'syk-dcf', tab: 1 }] },
  PYPL: {
    group: 'traded',
    role: 'Traded, simulated book',
    read: 'Swing trade on a double bottom and a falling-wedge breakout after an earnings overreaction. Bought at $40.20 and $38.69; sold half at $47.28 and the rest at $50.80.',
    anchor: { price: 50.80, label: 'my final exit' },
    levels: [
      { price: 40.20, label: 'My entry' },
      { price: 50.80, label: 'My final exit' }
    ],
    span: { from: '2026-02-11', to: '2026-03-28', label: 'My trade, from Feb 11 (about 45 days)' },
    links: [{ label: 'Read the trade write-up', open: 'portfolio-report', tab: 1 }]
  },
  UBER: {
    group: 'traded',
    role: 'Traded, simulated book',
    read: 'My cautionary trade: entered without properly charting the setup, then averaged down six times. About 5% net, with $200K tied up that could have worked elsewhere.',
    links: [{ label: 'Read the post-mortem', open: 'portfolio-report', tab: 2 }]
  }
};
