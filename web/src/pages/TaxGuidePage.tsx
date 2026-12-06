import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AppShell } from "@/components/shell/AppShell";
import { GUIDES } from "@/data/taxGuides";
import {
  STATUS_LABEL,
  TREATMENT_LABEL,
  countryOptions,
  filterCountries,
  findGuide,
  type CountryGuide,
  type CountryOption,
} from "@/lib/taxGuide";

const DEFAULT_COUNTRY = "IN";

function Fact({ title, children }: { title: string; children: string | null }) {
  if (!children) return null;
  return (
    <div className="guide-fact">
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}

function GuideDetail({ guide, country }: { guide: CountryGuide; country: CountryOption }) {
  return (
    <>
      <section className="card guide-head" aria-labelledby="guide-title">
        <div className="guide-title-row">
          <span className="guide-flag" aria-hidden="true">{country.flag}</span>
          <div>
            <h2 id="guide-title">{country.name}</h2>
            <p className="guide-meta">
              <span className={`guide-badge ${guide.status}`}>{STATUS_LABEL[guide.status]}</span>
              <span>Checked {guide.verified}</span>
              <span>Currency {guide.currency}</span>
            </p>
          </div>
        </div>
        <p className="guide-summary">{guide.summary}</p>
        <p className="guide-treatment">
          <strong>How it is taxed:</strong> {TREATMENT_LABEL[guide.treatment]}
          {guide.yearNote ? <span className="muted"> · {guide.yearNote}</span> : null}
        </p>
      </section>

      <section className="card guide-card" aria-labelledby="guide-rates">
        <h2 id="guide-rates">Tax rates</h2>
        {guide.rates.length > 0 ? (
          <table className="guide-table">
            <thead>
              <tr>
                <th scope="col">What</th>
                <th scope="col">Rate</th>
                <th scope="col">Applies to</th>
              </tr>
            </thead>
            <tbody>
              {guide.rates.map((rate) => (
                <tr key={rate.label}>
                  <th scope="row">{rate.label}</th>
                  <td>{rate.rate}</td>
                  <td>{rate.appliesTo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="muted">No specific rates were confirmed for this country. See the notes and sources below.</p>
        )}
      </section>

      <section className="card guide-card" aria-labelledby="guide-tds">
        <h2 id="guide-tds">TDS, withholding and transaction taxes</h2>
        <p className="guide-yesno">
          {guide.withholding.exists === true ? "Yes, there is one." : guide.withholding.exists === false ? "None found." : "Not confirmed."}
        </p>
        <p>{guide.withholding.text}</p>
      </section>

      <section className="card guide-card" aria-labelledby="guide-more">
        <h2 id="guide-more">Good to know</h2>
        <div className="guide-facts">
          <Fact title="Holding period">{guide.holding}</Fact>
          <Fact title="Losses">{guide.losses}</Fact>
          <Fact title="Reporting">{guide.reporting}</Fact>
          <Fact title="Limits of this guide">{guide.caveats}</Fact>
        </div>
      </section>

      <section className="card guide-card" aria-labelledby="guide-sources">
        <h2 id="guide-sources">Sources</h2>
        <ul className="guide-sources">
          {guide.sources.map((source) => (
            <li key={source.url}>
              <a className="link" href={source.url} target="_blank" rel="noopener noreferrer">
                {source.title}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function NotCovered({ country }: { country: CountryOption }) {
  const search = `https://www.google.com/search?q=${encodeURIComponent(`${country.name} crypto tax individuals tax authority`)}`;
  return (
    <section className="card guide-head" aria-labelledby="guide-title">
      <div className="guide-title-row">
        <span className="guide-flag" aria-hidden="true">{country.flag}</span>
        <h2 id="guide-title">{country.name}</h2>
      </div>
      <p role="status" className="guide-summary">
        We have not checked the crypto tax rules for {country.name} yet, so we show nothing rather than guess. Rates and TDS or
        withholding rules differ a lot by country and change often.
      </p>
      <p>
        Look for your country&apos;s tax authority, or ask a local tax adviser.{" "}
        <a className="link" href={search} target="_blank" rel="noopener noreferrer">
          Search for the official guidance →
        </a>
      </p>
    </section>
  );
}

export function TaxGuidePage() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const options = useMemo(() => countryOptions(), []);
  const code = (params.get("c") ?? DEFAULT_COUNTRY).toUpperCase();
  const country = options.find((option) => option.code === code) ?? options.find((option) => option.code === DEFAULT_COUNTRY)!;
  const guide = findGuide(GUIDES, country.code);
  const shown = filterCountries(options, query);
  const covered = new Set(GUIDES.map((item) => item.code));

  return (
    <AppShell title="Tax guide" hero="title">
      <div className="guide-layout">
        <aside className="card guide-side" aria-label="Choose a country">
          <label className="help-search">
            <span className="sr-only">Search countries</span>
            <input type="search" value={query} placeholder="Search any country" onChange={(event) => setQuery(event.target.value)} />
          </label>
          <p className="guide-count">
            {shown.length} {shown.length === 1 ? "country" : "countries"} · {covered.size} with a guide
          </p>
          <ul className="guide-list" aria-label="Countries">
            {shown.map((option) => (
              <li key={option.code}>
                <button
                  type="button"
                  aria-current={option.code === country.code ? "true" : undefined}
                  onClick={() => setParams({ c: option.code })}
                >
                  <span aria-hidden="true">{option.flag}</span>
                  <span className="guide-name">{option.name}</span>
                  {covered.has(option.code) ? <span className="guide-dot" title="Guide available" aria-label="Guide available" /> : null}
                </button>
              </li>
            ))}
            {shown.length === 0 ? <li className="guide-none">No country matches “{query}”.</li> : null}
          </ul>
        </aside>

        <div className="guide-main">
          {guide ? <GuideDetail guide={guide} country={country} /> : <NotCovered country={country} />}
          <p className="help-foot muted">
            General information only, not tax advice. Rules change and depend on your circumstances. Check the sources and ask a
            qualified tax adviser before you file.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
