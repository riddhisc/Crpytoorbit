export type Treatment = "capital_gains" | "income" | "mixed" | "exempt" | "unclear";
/** official: figures read on a tax authority page. secondary: from law-firm or news summaries. partial: only some facts verified. */
export type GuideStatus = "official" | "secondary" | "partial";

export type Rate = { label: string; rate: string; appliesTo: string };
export type Source = { title: string; url: string };

export type CountryGuide = {
  code: string;
  currency: string;
  status: GuideStatus;
  verified: string;
  yearNote: string | null;
  summary: string;
  treatment: Treatment;
  rates: Rate[];
  withholding: { exists: boolean | null; text: string };
  holding: string | null;
  losses: string | null;
  reporting: string | null;
  caveats: string | null;
  sources: Source[];
};

export const TREATMENT_LABEL: Record<Treatment, string> = {
  capital_gains: "Capital gains",
  income: "Income / transaction tax",
  mixed: "Depends on the facts",
  exempt: "Exempt",
  unclear: "Unclear",
};

export const STATUS_LABEL: Record<GuideStatus, string> = {
  official: "Official source",
  secondary: "Professional summaries",
  partial: "Partly verified",
};

/** Every country the browser can name, from ISO 3166-1 alpha-2 codes. */
export const COUNTRY_CODES =
  "AF AX AL DZ AS AD AO AI AQ AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BQ BA BW BV BR IO BN BG BF BI CV KH CM CA KY CF TD CL CN CX CC CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FK FO FJ FI FR GF PF TF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT HM VA HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG NU NF MK MP NO OM PK PW PS PA PG PY PE PH PN PL PT PR QA RE RO RU RW BL SH KN LC MF PM VC WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA GS SS ES LK SD SR SJ SE CH SY TW TJ TZ TH TL TG TK TO TT TN TR TM TC TV UG UA AE GB US UM UY UZ VU VE VN VG VI WF EH YE ZM ZW".split(
    " ",
  );

export type CountryOption = { code: string; name: string; flag: string };

export function flagOf(code: string): string {
  return String.fromCodePoint(...[...code.toUpperCase()].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65));
}

/** All countries, by English name, A to Z. Falls back to the code if the browser cannot name one. */
export function countryOptions(locale = "en"): CountryOption[] {
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames([locale], { type: "region" });
  } catch {
    names = null;
  }
  return COUNTRY_CODES.map((code) => ({ code, name: names?.of(code) ?? code, flag: flagOf(code) })).sort((a, b) =>
    a.name.localeCompare(b.name, locale),
  );
}

export function filterCountries(options: CountryOption[], query: string): CountryOption[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return options;
  return options.filter((option) => words.every((word) => option.name.toLowerCase().includes(word) || option.code.toLowerCase() === word));
}

export function findGuide(guides: CountryGuide[], code: string | null): CountryGuide | null {
  if (!code) return null;
  return guides.find((guide) => guide.code === code.toUpperCase()) ?? null;
}
