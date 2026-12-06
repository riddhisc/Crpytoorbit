import type { CountryGuide } from "@/lib/taxGuide";

/**
 * Crypto tax notes by country, for individuals. Every entry was read from the sources listed on it on
 * the date in `verified`. A country not listed here has not been checked yet and says so on the page.
 * Rules change: when you update an entry, change `verified` and the sources with it.
 */
export const GUIDES: CountryGuide[] = [
  {
    code: "IN",
    currency: "INR",
    status: "official",
    verified: "2026-12-06",
    yearNote: "The Income Tax Department page does not name a tax year.",
    summary:
      "Income from transferring virtual digital assets is taxed at a flat 30% plus surcharge and cess. The only deduction allowed is the cost of acquisition.",
    treatment: "income",
    rates: [
      {
        label: "VDA transfer tax (section 115BBH)",
        rate: "30% flat, plus surcharge and cess",
        appliesTo: "Income from transfer of virtual digital assets: sale price minus cost of acquisition",
      },
    ],
    withholding: {
      exists: true,
      text: "Section 194S: 1% TDS on payments to residents for VDA transfers. No TDS if the payment is Rs 50,000 or less for an individual or HUF payer with business turnover under Rs 1 crore, professional receipts under Rs 50 lakh, or no business or professional income. For all other payers the threshold is Rs 10,000. Payments to non-residents fall under section 195.",
    },
    holding: "No holding-period distinction: the flat 30% applies however long the asset was held.",
    losses: "VDA transfer income cannot be reduced by any loss, and losses cannot be set off.",
    reporting: "Section 285BAA requires reporting entities to report crypto-asset transactions. Individual filing forms were not covered by the page.",
    caveats:
      "Orbit Ledger's own Tax page uses these rules. Whether the Income-tax Act 2025 changes any of this was not confirmed from the source.",
    sources: [
      {
        title: "Taxation of Virtual Digital Asset (VDA), Income Tax Department",
        url: "https://www.incometaxindia.gov.in/documents/20117/42998/Taxation-of-Virtual-Digital-Asset-VDA_2026-01-06_06-43-57_cfe04a_en.pdf/153706c8-7b5c-77d4-fc56-624c50ece1b0",
      },
    ],
  },
  {
    code: "CA",
    currency: "CAD",
    status: "official",
    verified: "2026-12-06",
    yearNote: "The CRA page does not name a tax year.",
    summary:
      "Whether gains are business income or capital gains depends on the facts. Frequent or regular trading can be business income. Otherwise the gain is generally capital, and only half is included in income.",
    treatment: "mixed",
    rates: [
      { label: "Capital gains inclusion", rate: "50% of the gain is included in income", appliesTo: "Capital gains on crypto. Example on the CRA page: a CAD 500 gain gives a CAD 250 taxable capital gain." },
      { label: "Business income", rate: "100% of profit is included", appliesTo: "Crypto dispositions that amount to a business" },
    ],
    withholding: { exists: null, text: "The CRA page does not mention withholding." },
    holding: "No holding period. Treatment depends on frequency and intent, not on how long the asset was held.",
    losses: "Half of a capital loss can offset taxable capital gains, not other income. Unused net capital losses can be carried back three years or forward indefinitely.",
    reporting: "Keep records of every crypto transaction for at least six years after the tax year. Value each at fair market value at the time. Paying with crypto is generally a barter disposition.",
    caveats: "Your marginal tax rate was not covered, so the tax on the included amount depends on your total income. GST/HST can apply when goods or services are exchanged for crypto.",
    sources: [
      {
        title: "Information for crypto-asset users and tax professionals, CRA",
        url: "https://www.canada.ca/en/revenue-agency/programs/about-canada-revenue-agency-cra/compliance/digital-currency/cryptocurrency-guide.html",
      },
    ],
  },
  {
    code: "ZA",
    currency: "ZAR",
    status: "official",
    verified: "2026-12-06",
    yearNote: "2026/27 year of assessment.",
    summary:
      "Crypto gains are taxed under normal income tax rules. Frequent or business-like trading is ordinary income at your marginal rate. Long-term investment holdings fall under Capital Gains Tax.",
    treatment: "mixed",
    rates: [
      { label: "Trading income", rate: "Your marginal income tax rate", appliesTo: "Frequent or business-like crypto trading" },
      { label: "Capital Gains Tax", rate: "18% effective maximum for individuals", appliesTo: "Gains on crypto held as a long-term investment" },
      { label: "CGT annual exclusion", rate: "R50 000 (up from R40 000 from 2 March 2026)", appliesTo: "Listed under general CGT on the SARS Budget 2026 FAQ" },
    ],
    withholding: {
      exists: false,
      text: "No withholding or transaction tax was found on the SARS pages. From 2 March 2026 crypto-asset service providers must collect user and transaction data and report it to SARS (CARF). SARS says this does not change how crypto is taxed.",
    },
    holding: "No fixed holding period. Whether a gain is revenue or capital is decided by intention and frequency of trading.",
    losses: "Trading losses can offset other income. Capital losses can be carried forward.",
    reporting: "Declare crypto gains and losses on the ITR12 (source code 4522 per the FAQ). SARS can obtain data from third-party providers. A Voluntary Disclosure Programme exists for late declarations.",
    caveats: "No marginal rate table was on the SARS page. Barter (goods or services for crypto) is treated as an exchange, and mining is taxable.",
    sources: [
      { title: "SARS: Crypto assets tax (individuals)", url: "https://www.sars.gov.za/individuals/crypto-assets-tax/" },
      { title: "SARS: Budget 2026 frequently asked questions", url: "https://www.sars.gov.za/about/sars-tax-and-customs-system/budget/budget-2026-frequently-asked-questions/" },
    ],
  },
  {
    code: "AR",
    currency: "ARS",
    status: "official",
    verified: "2026-12-06",
    yearNote: "The ARCA page does not name a tax year.",
    summary:
      "Gains from selling crypto are second-category income for individuals who are not running a business. Argentine-source gains are taxed at 5% or 15% depending on the currency of the sale. Foreign-source gains are taxed at a flat 15%.",
    treatment: "capital_gains",
    rates: [
      { label: "Argentine source, pesos", rate: "5%", appliesTo: "Sales of crypto in pesos without an adjustment clause (article 98, a)" },
      { label: "Argentine source, foreign currency", rate: "15%", appliesTo: "Sales involving a foreign-currency operation (article 98, b)" },
      { label: "Foreign source", rate: "15% flat", appliesTo: "All foreign-source crypto income" },
    ],
    withholding: { exists: null, text: "The ARCA page does not cover withholding." },
    holding: null,
    losses: "Losses from crypto sales are specific: they can offset only future crypto gains of the same kind, in the same year or the next five years.",
    reporting: null,
    caveats:
      "Gains from changes in the quoted value of holdings (the page's examples are USDT and BTC) are not taxed for individuals. Yield from deposits on exchanges or DeFi is second-category income. Mining rewards are taxed.",
    sources: [{ title: "ARCA: Criptoactivos, Impuesto a las Ganancias", url: "https://arca.gob.ar/economia-digital/criptoactivos/impuesto-a-las-ganancias.asp" }],
  },
  {
    code: "NZ",
    currency: "NZD",
    status: "official",
    verified: "2026-12-06",
    yearNote: "Inland Revenue pages from 2026.",
    summary: "Inland Revenue treats cryptoassets as property. Income from selling, trading or exchanging them is generally taxable and added to your other income for the year.",
    treatment: "income",
    rates: [],
    withholding: { exists: null, text: "Not covered by the pages read." },
    holding: null,
    losses: null,
    reporting:
      "File an IR3 when you have taxable cryptoasset income. Convert transactions to NZD first. From 1 April 2026, NZ-based crypto service providers must collect and report user and transaction details under CARF, and you must confirm your tax residency when asked.",
    caveats: "The pages read give no specific rate and do not explain how losses are treated or exactly when a disposal counts as income.",
    sources: [
      { title: "IRD: Taxing cryptoassets", url: "https://www.ird.govt.nz/cryptoassets/taxing" },
      { title: "IRD: What CARF means for crypto asset users", url: "https://www.ird.govt.nz/updates/news-folder/2026/what-carf-means-for-crypto-asset-users" },
    ],
  },
  {
    code: "ID",
    currency: "IDR",
    status: "official",
    verified: "2026-12-06",
    yearNote: "Rules in force from 1 August 2025 (PMK-50/2025, PMK-53/2025, PMK-54/2025).",
    summary:
      "Sales of crypto assets are subject to a final income tax on the transaction value, not on the gain. Transfers of crypto are no longer subject to VAT.",
    treatment: "income",
    rates: [
      { label: "Final income tax, domestic exchange", rate: "0.21% of transaction value", appliesTo: "Sales through a domestic electronic trading operator" },
      { label: "Final income tax, foreign exchange", rate: "1% of transaction value", appliesTo: "Sales through a foreign operator" },
      { label: "VAT", rate: "Not charged", appliesTo: "Transfer of crypto assets" },
    ],
    withholding: { exists: true, text: "The 0.21% is collected by the domestic exchange. The 1% for foreign operators is collected by the operator or paid by the seller." },
    holding: null,
    losses: null,
    reporting: null,
    caveats: "These rates replaced an earlier 0.1% rate. Miners have no final rate: mining income is taxed at general rates, from tax year 2026.",
    sources: [
      { title: "DGT press release: Pemerintah perkuat pengaturan pajak aset kripto", url: "https://www.pajak.go.id/id/siaran-pers/pemerintah-perkuat-pengaturan-pajak-aset-kripto" },
      { title: "DDTCNews: Kemenkeu perbarui PMK pajak aset kripto", url: "https://news.ddtc.co.id/berita/nasional/1812537/kemenkeu-perbarui-pmk-pajak-aset-kripto-tarif-pph-naik-jadi-021" },
    ],
  },
  {
    code: "VN",
    currency: "VND",
    status: "secondary",
    verified: "2026-12-06",
    yearNote: "Pilot period under Resolution 05/2025. Circular 32/2026/TT-BTC took effect 27 March 2026 and Circular 41/2026/TT-BTC on 6 April 2026.",
    summary:
      "Individuals pay 0.1% personal income tax on the gross value of each crypto asset transfer made through licensed service providers. It is charged on the transaction value, not on profit, and transfers carry no VAT.",
    treatment: "income",
    rates: [
      { label: "Personal income tax on transfers", rate: "0.1% of the gross transfer price, per transaction", appliesTo: "Resident and non-resident individuals selling through licensed providers" },
      { label: "VAT", rate: "Not charged", appliesTo: "Crypto asset transfer and trading" },
    ],
    withholding: {
      exists: true,
      text: "According to Baker McKenzie, licensed providers withhold and remit the 0.1% on each transaction, declare monthly, and give individuals an annual withholding certificate. Another source describes the mechanism differently.",
    },
    holding: null,
    losses: null,
    reporting: "Providers issue annual withholding certificates. No separate filing duty for individuals was described.",
    caveats: "These are pilot rules and the length of the pilot was not found. Treatment of losses was not covered. Sources are law-firm and news articles, not the circular text.",
    sources: [
      { title: "Baker McKenzie: Vietnam launches pilot tax framework for crypto asset transactions", url: "https://www.bakermckenzie.com/en/insight/publications/2026/05/vietnam-launches-pilot-tax-framework-for-crypto-asset-transactions" },
      { title: "Luat Viet Nam: 0.1% tax on transfer of crypto assets", url: "https://english.luatvietnam.vn/legal-updates/01-tax-on-transfer-of-crypto-assets-mofs-circular-892-108092-article.html" },
    ],
  },
  {
    code: "TH",
    currency: "THB",
    status: "secondary",
    verified: "2026-12-06",
    yearNote: "Exemption period 1 January 2025 to 31 December 2029 (Ministerial Regulation No. 399).",
    summary:
      "Individuals' capital gains from selling crypto through licensed Thai platforms are exempt from personal income tax from 2025 to 2029. Mining, staking, airdrop and other reward income stays taxable, and gains on unlicensed or foreign platforms are not covered.",
    treatment: "mixed",
    rates: [
      { label: "Capital gains exemption", rate: "0% (exempt)", appliesTo: "Sales or transfers of crypto and tokens through licensed operators, 2025 to 2029" },
      { label: "Progressive income tax", rate: "5% to 35%", appliesTo: "Mining, staking, airdrops and other reward income" },
    ],
    withholding: { exists: null, text: "Withholding may still apply to some other digital-asset income. No rate or threshold was found. VAT stays exempt for trades through licensed operators." },
    holding: "No holding-period distinction found.",
    losses: null,
    reporting: "Keep acquisition and disposal records and trade confirmations to support the exemption in an audit.",
    caveats: "From a law-firm summary, not the Revenue Department, and the regulation's full text was not read. It is unclear whether crypto profits earned abroad and brought to Thailand are covered.",
    sources: [{ title: "Forvis Mazars: Thailand grants five-year personal income tax exemption on digital asset gains", url: "https://www.forvismazars.com/th/en/insights/doing-business-in-thailand/tax/thailand-exempts-tax-on-digital-asset-gains" }],
  },
  {
    code: "NG",
    currency: "NGN",
    status: "secondary",
    verified: "2026-12-06",
    yearNote: "Nigeria Tax Act 2025, effective 1 January 2026.",
    summary:
      "Under the Nigeria Tax Act 2025, profits and gains from disposing of digital assets are taxable income for individuals. Capital gains for individuals are aligned with the personal income tax bands, from 0% to 25%.",
    treatment: "income",
    rates: [
      { label: "Band 1", rate: "0%", appliesTo: "First NGN 800,000 of taxable income" },
      { label: "Band 2", rate: "15%", appliesTo: "Next NGN 2,200,000" },
      { label: "Band 3", rate: "18%", appliesTo: "Next NGN 9,000,000" },
      { label: "Band 4", rate: "21%", appliesTo: "Next NGN 13,000,000" },
      { label: "Band 5", rate: "23%", appliesTo: "Next NGN 25,000,000" },
      { label: "Top band", rate: "25%", appliesTo: "Income above NGN 50,000,000" },
    ],
    withholding: {
      exists: true,
      text: "A media report says the Nigeria Revenue Service published guidelines on 31 July 2026 under which platforms withhold 1% of proceeds from taxable disposals, as an advance on final tax, with stablecoin sales exempt. The same report cites 10% withholding on staking, mining, airdrop and DeFi income and 1.5% stamp duty on fiat or token transfers. The guidelines themselves were not read, and no effective date was given.",
    },
    holding: null,
    losses: "Losses on digital asset disposals can only offset gains from similar transactions.",
    reporting: null,
    caveats: "The bands come from PwC and the withholding figures from a news report, not from a Nigerian government page. Verify the 1%, 10% and 1.5% figures against the official guidelines.",
    sources: [
      { title: "PwC Tax Summaries: Nigeria individual, significant developments", url: "https://taxsummaries.pwc.com/nigeria/individual/significant-developments" },
      { title: "crypto.news: Nigeria sets 1% crypto tax withholding for exchanges", url: "https://crypto.news/nigeria-sets-1-crypto-tax-withholding-for-exchanges/" },
    ],
  },
  {
    code: "HK",
    currency: "HKD",
    status: "official",
    verified: "2026-12-06",
    yearNote: "The Inland Revenue Department's crypto guidance (DIPN 39) is dated March 2020. No newer update was found.",
    summary:
      "Profits from selling capital assets are outside profits tax, and crypto bought as a long-term investment is generally a capital asset. Hong Kong-sourced profits from a crypto trading, exchanging or mining business are chargeable to profits tax.",
    treatment: "mixed",
    rates: [
      { label: "Profits tax, first tier (unincorporated business)", rate: "7.5%", appliesTo: "First HK$2,000,000 of assessable profits" },
      { label: "Profits tax, standard (unincorporated business)", rate: "15%", appliesTo: "Assessable profits above HK$2,000,000" },
    ],
    withholding: { exists: null, text: "Not covered by the sources read." },
    holding: null,
    losses: null,
    reporting: "Businesses must keep proper records under section 51C.",
    caveats:
      "Capital asset or trading stock depends on the facts, mainly your intention when you acquired it. Source is decided by where the profit-making operations took place. Crypto received as employment pay is taxed as salary at market value.",
    sources: [
      { title: "IRD DIPN 39 (Revised): Profits Tax, Digital Economy, E-commerce and Digital Assets", url: "https://www.ird.gov.hk/eng/pdf/dipn39.pdf" },
      { title: "IRD: Profits Tax", url: "https://www.ird.gov.hk/eng/tax/bus_pft.htm" },
    ],
  },
  {
    code: "TR",
    currency: "TRY",
    status: "partial",
    verified: "2026-12-06",
    yearNote: "Based on a 9 October 2026 law-firm article. The 2026 transaction tax and withholding proposals are not confirmed as enacted.",
    summary:
      "Individuals' crypto gains fall under the Income Tax Law as capital appreciation gains. Income not covered by licensed-platform withholding, such as foreign exchanges, DeFi, staking, mining and airdrops, must be declared on a FIFO basis in the annual return.",
    treatment: "unclear",
    rates: [
      { label: "Proposed transaction tax", rate: "0.03%", appliesTo: "Sales and transfers through crypto service providers (bill submitted 2 March 2026, enactment not confirmed)" },
      { label: "Proposed withholding", rate: "10%", appliesTo: "Gains on licensed platforms, withheld each quarter (status unclear)" },
    ],
    withholding: { exists: null, text: "Proposed only: 0.03% transaction tax and 10% quarterly withholding on platform gains. Sources disagree on whether the withholding part was withdrawn, so treat it as pending until the Official Gazette text appears." },
    holding: null,
    losses: null,
    reporting: "Declare crypto income outside licensed-platform withholding, FIFO basis, in the annual income tax return filed in March.",
    caveats: "No official tax-authority page was read. Check the Official Gazette before relying on any figure here.",
    sources: [
      { title: "Chambers: Turkey's Crypto-Asset Framework in 2026", url: "https://chambers.com/articles/turkeys-crypto-asset-framework-in-2026-licensing-compliance-and-the-tax-question" },
      { title: "KPMG TaxNewsFlash: Turkiye tax amendments, cryptoasset framework", url: "https://kpmg.com/us/en/taxnewsflash/news/2026/04/turkiye-tax-amendments-cryptoasset-framework.html" },
    ],
  },
  {
    code: "PH",
    currency: "PHP",
    status: "partial",
    verified: "2026-12-06",
    yearNote: "Only older material was found. Nothing current from the tax authority was confirmed.",
    summary:
      "No crypto-specific tax rules were found. The Department of Finance has said crypto gains are subject to income tax however the asset is characterised, and treatment depends on whether it is held as a capital asset or traded as inventory.",
    treatment: "unclear",
    rates: [],
    withholding: { exists: null, text: "No withholding or transaction tax on crypto was found." },
    holding: "A 2022 PwC article says net capital gains on a capital asset are taxed as ordinary income after considering the holding period in proper cases. No period or rate was given.",
    losses: "Capital losses are deductible only to the extent of capital gains (PwC, 2022).",
    reporting: null,
    caveats: "Both sources are old and neither is from the tax authority. Active traders may be treated as holding inventory, which could attract 12% VAT above the VAT threshold. Check bir.gov.ph for later guidance.",
    sources: [
      { title: "PwC Philippines: Cryptocurrency accounting and taxation (2022)", url: "https://www.pwc.com/ph/en/tax/tax-publications/taxwise-or-otherwise/2022/cryptocurrency-accounting-and-taxation.html" },
      { title: "BusinessWorld: Gains from cryptocurrency, Axie Infinity taxable, DoF", url: "https://www.bworldonline.com/gains-from-cryptocurrency-axie-infinity-taxable-dof" },
    ],
  },
  {
    code: "GB",
    currency: "GBP",
    status: "partial",
    verified: "2026-12-06",
    yearNote: "The HMRC page read showed 2024 to 2025 figures. The UK tax year runs 6 April to 5 April.",
    summary:
      "Individuals usually pay Capital Gains Tax when they dispose of cryptoassets held as personal investments. Income Tax and National Insurance apply to crypto received as pay, or through mining, transaction confirmation or airdrops, and to people trading as a business.",
    treatment: "mixed",
    rates: [{ label: "Capital Gains Tax annual exempt amount", rate: "GBP 3,000", appliesTo: "Total gains per tax year, as shown for 2024 to 2025" }],
    withholding: { exists: null, text: "No withholding is mentioned. CGT is reported through Self Assessment or the CGT real-time service." },
    holding: "No holding-period distinction. Disposals on the same day or within 30 days of buying use special matching rules, and token costs are pooled by token type.",
    losses: "Capital losses can reduce a gain but must be reported to HMRC first.",
    reporting: "Report through Self Assessment or the CGT real-time service, in pounds sterling. Gains must be reported if total sale proceeds exceed GBP 50,000 and you are registered for Self Assessment, even if no tax is due. Keep your own records.",
    caveats:
      "The page read showed older CGT rates that have since changed, so no rate is listed here. Check gov.uk for the current CGT rates and allowance.",
    sources: [
      { title: "GOV.UK: Check if you need to pay tax when you sell cryptoassets", url: "https://gov.uk/guidance/check-if-you-need-to-pay-tax-when-you-sell-cryptoassets" },
      { title: "HMRC Cryptoassets Manual: which taxes apply", url: "https://www.gov.uk/hmrc-internal-manuals/cryptoassets-manual/crypto20050" },
    ],
  },
  {
    code: "US",
    currency: "USD",
    status: "partial",
    verified: "2026-12-06",
    yearNote: "The IRS page read covers the 2025 tax return.",
    summary:
      "You must report all digital asset income, gains and losses on your federal return, whether or not you receive a Form 1099-DA. Brokers report gross proceeds, and in some cases basis, on Form 1099-DA.",
    treatment: "unclear",
    rates: [],
    withholding: { exists: null, text: "The page read does not mention withholding." },
    holding: null,
    losses: "Losses must be reported on the return. The page gives no loss-limit rules.",
    reporting:
      "Form 1099-DA covers certain digital asset transactions from 2025. It generally applies to US brokers. DeFi brokers and some foreign brokers do not have to file it, but you must still report that activity. For the 2025 return you must work out your own basis, because broker statements generally will not show it.",
    caveats: "Tax rates and the short-term versus long-term holding distinction were not verified, so none are shown. Check irs.gov for them.",
    sources: [
      { title: "IRS: Understanding your Form 1099-DA", url: "https://www.irs.gov/newsroom/understanding-your-form-1099-da" },
      { title: "IRS fact sheet on Form 1099-DA", url: "https://www.irs.gov/node/151436" },
    ],
  },
  {
    code: "DE",
    currency: "EUR",
    status: "partial",
    verified: "2026-12-06",
    yearNote: "Based on the Federal Ministry of Finance letter of 6 March 2025.",
    summary:
      "The Federal Ministry of Finance letter of 6 March 2025 sets out the income tax treatment of crypto assets and the duties to cooperate and keep records. Rates, thresholds and the holding period were not verified.",
    treatment: "unclear",
    rates: [],
    withholding: { exists: null, text: "Not covered by the page read." },
    holding: null,
    losses: null,
    reporting: "The letter covers duties to cooperate and keep records, and the use of tax reports and exchange rates. No DAC8 or CARF dates were found.",
    caveats:
      "The letter replaces the one of 10 May 2022. NFTs and liquidity mining are not yet covered. Any holding-period exemption or allowance was not confirmed, so none is shown. Read the letter before relying on this.",
    sources: [
      {
        title: "Bundesfinanzministerium: BMF letter of 6 March 2025 on crypto assets",
        url: "https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Steuerarten/Einkommensteuer/2025-03-06-einzelfragen-kryptowerte.html",
      },
    ],
  },
];
