export type Faq = { id: string; topic: string; question: string; answer: string[]; link?: { to: string; label: string } };

export const HELP_TOPICS = ["Getting started", "Importing", "Reconciling", "Tax", "Account and privacy"] as const;

export const FAQS: Faq[] = [
  {
    id: "what-is-this",
    topic: "Getting started",
    question: "What is Orbit Ledger?",
    answer: [
      "Orbit Ledger takes the trade and transfer files you download from crypto exchanges and wallets, joins them into one clean ledger, points out anything that does not add up, and estimates your Indian crypto tax for each financial year.",
      "It works in three steps: Import, Reconcile, Report. The big words at the top of the dashboard show them, and the dark one is what needs your attention next.",
    ],
  },
  {
    id: "first-steps",
    topic: "Getting started",
    question: "Where do I start?",
    answer: [
      "Click Import records at the top and add the files from your exchanges and wallets. When the import finishes, open Reconcile to look at anything flagged, then open Tax to see the estimate.",
      "If you only want to look around first, use Try with sample data on an empty dashboard. You can clear the sample data with one click before importing your own files.",
    ],
    link: { to: "/connections", label: "Go to Connections" },
  },
  {
    id: "tour",
    topic: "Getting started",
    question: "Can I see the app tour again?",
    answer: ["Yes. Open your Profile from the round icon at the top right and choose Show the app tour again."],
    link: { to: "/profile", label: "Open Profile" },
  },
  {
    id: "pages",
    topic: "Getting started",
    question: "What does each page do?",
    answer: [
      "Dashboard: your holdings, match rate and what needs attention.",
      "Reconcile: the list of exceptions, which are records that need a decision.",
      "Ledger: every cleaned-up entry from all of your files.",
      "Tax: the estimate for each financial year, with your sales listed asset by asset.",
      "Connections: the places your files come from, and the webhook settings.",
      "Audit log: a history of activity on your account. Find it in the account menu.",
    ],
  },
  {
    id: "file-types",
    topic: "Importing",
    question: "Which files can I import?",
    answer: [
      "WazirX and Binance trade exports (CSV) and wallet transfer files (JSON) are recognised automatically. Other CSV files can be matched by mapping their columns once.",
      "You can add several files at once.",
    ],
  },
  {
    id: "private-files",
    topic: "Importing",
    question: "Is my data safe? Where do my files go?",
    answer: [
      "Your files are uploaded to this app and your records are stored against your account only. Other accounts cannot see them.",
      "You can erase everything at any time from Settings, using Reset data, or delete the whole account.",
    ],
    link: { to: "/settings", label: "Open Settings" },
  },
  {
    id: "sample-data",
    topic: "Importing",
    question: "I loaded the sample data. How do I remove it?",
    answer: [
      "Use Clear sample data in the yellow notice at the top of the dashboard. Do this before importing your own files, otherwise the sample records are mixed into your tax estimate.",
    ],
  },
  {
    id: "wrong-import",
    topic: "Importing",
    question: "I imported the wrong file. What now?",
    answer: ["Reset data in Settings erases your imports, ledger and exceptions so you can start again. It only affects your own account."],
    link: { to: "/settings", label: "Open Settings" },
  },
  {
    id: "exceptions",
    topic: "Reconciling",
    question: "What is an exception?",
    answer: [
      "An exception is something in your records that looks wrong or incomplete. Examples are a withdrawal with no matching deposit, a sale of more than you appear to own, a missing fee, or a price far from the market.",
      "They are not errors in Orbit Ledger. They are questions for you, because only you know what really happened.",
    ],
    link: { to: "/exceptions", label: "Go to Reconcile" },
  },
  {
    id: "match-rate",
    topic: "Reconciling",
    question: "What is the match rate?",
    answer: [
      "It is the share of your records that Orbit Ledger could explain on its own, for example a withdrawal from one exchange that lines up with a deposit at another. A higher number means fewer decisions are left for you.",
    ],
  },
  {
    id: "resolve",
    topic: "Reconciling",
    question: "Does resolving an exception change my tax?",
    answer: [
      "Usually not. Choosing a reason records your decision and closes the exception, which improves the match rate, but your imported records and tax numbers stay the same.",
      "Duplicate trades are the one exception. Leaving a duplicate open or ignoring it keeps the second copy out of your ledger and tax estimate. Resolving it puts the second row back in, because you are saying both trades were real.",
    ],
  },
  {
    id: "open-exceptions-tax",
    topic: "Reconciling",
    question: "Why does the Tax page say open exceptions could change the estimate?",
    answer: [
      "Missing purchases or unexplained transfers can change how much gain a sale shows. Review the open exceptions before you rely on the number.",
    ],
  },
  {
    id: "estimate",
    topic: "Tax",
    question: "Is the tax figure what I should pay?",
    answer: [
      "No. It is an ESTIMATE, not tax advice. It uses the rates shown on the Tax page and the rules listed under How this is calculated. Check the current Income Tax rules or ask a chartered accountant before you file.",
    ],
    link: { to: "/tax", label: "Go to Tax" },
  },
  {
    id: "how-calculated",
    topic: "Tax",
    question: "How is the gain on a sale worked out?",
    answer: [
      "Each sale uses your oldest purchase first (FIFO). The gain is the proceeds minus the cost of the purchases that sale used. Tax is then estimated on the gains, and losses are not offset against other gains.",
    ],
  },
  {
    id: "tds",
    topic: "Tax",
    question: "What is the TDS amount?",
    answer: [
      "TDS is tax that may already have been deducted when you sold. It is shown for information only and is not subtracted from the estimate.",
    ],
  },
  {
    id: "financial-year",
    topic: "Tax",
    question: "Why can I pick years where I have no sales?",
    answer: [
      "The financial year list runs from FY 2022-23, when Indian crypto tax began, to the current year. A year with no sales shows zero. A financial year runs from 1 April to 31 March.",
    ],
  },
  {
    id: "export",
    topic: "Tax",
    question: "Can I download my data?",
    answer: ["Yes. On the Tax page you can export the ledger and the exceptions as CSV files and download a PDF report."],
    link: { to: "/tax", label: "Go to Tax" },
  },
  {
    id: "forgot-password",
    topic: "Account and privacy",
    question: "I forgot my password.",
    answer: [
      "On the sign-in page choose Forgot password and enter your email. If an account exists for it, a reset link is sent. The link works once and expires after a short time.",
    ],
  },
  {
    id: "change-password",
    topic: "Account and privacy",
    question: "How do I change my password, name or picture?",
    answer: ["Open Profile from the round icon at the top right. Changing your password signs you out on your other devices."],
    link: { to: "/profile", label: "Open Profile" },
  },
  {
    id: "hide-amounts",
    topic: "Account and privacy",
    question: "How do I hide the amounts on screen?",
    answer: ["Click the eye icon at the top. It blurs every amount on every page, and clicking it again shows them."],
  },
  {
    id: "delete-account",
    topic: "Account and privacy",
    question: "How do I delete my account?",
    answer: ["Go to Settings and choose Delete my account. You will be asked for your password, and everything you imported is erased for good."],
    link: { to: "/settings", label: "Open Settings" },
  },
];

/** Questions matching every word typed, in the question, answer or topic. An empty search matches all. */
export function searchFaqs(faqs: Faq[], query: string): Faq[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return faqs;
  return faqs.filter((faq) => {
    const text = `${faq.topic} ${faq.question} ${faq.answer.join(" ")}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
