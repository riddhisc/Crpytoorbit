import { useState } from "react";
import { Link } from "react-router-dom";
import { AppShell } from "@/components/shell/AppShell";
import { Button } from "@/components/ui/Button";
import { FAQS, HELP_TOPICS, searchFaqs } from "@/lib/help";
import { useUi } from "@/stores/ui";

export function HelpPage() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<"All" | (typeof HELP_TOPICS)[number]>("All");
  const setTourOpen = useUi((s) => s.setTourOpen);
  const results = searchFaqs(FAQS, query).filter((faq) => topic === "All" || faq.topic === topic);
  const topics = HELP_TOPICS.filter((name) => results.some((faq) => faq.topic === name));

  const count = (name: string) => searchFaqs(FAQS, query).filter((faq) => name === "All" || faq.topic === name).length;
  return (
    <AppShell title="Help" hero="title">
      <div className="help-layout">
        <aside className="card help-side" aria-label="Find an answer">
          <label className="help-search">
            <span className="sr-only">Search help</span>
            <input
              type="search"
              value={query}
              placeholder="Search questions"
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <nav aria-label="Topics">
            <ul className="help-topics">
              {(["All", ...HELP_TOPICS] as const).map((name) => (
                <li key={name}>
                  <button type="button" aria-pressed={topic === name} onClick={() => setTopic(name)}>
                    <span>{name === "All" ? "All questions" : name}</span>
                    <span className="help-count">{count(name)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <div className="help-side-foot">
            <p>New here?</p>
            <Button variant="ghost" onClick={() => setTourOpen(true)}>Take the app tour</Button>
          </div>
        </aside>

        <div className="help-main">
          {results.length === 0 ? (
            <div className="card help-none" role="status">
              <h2>No answers found</h2>
              <p>Nothing matches “{query}”. Try a shorter word, or clear the search to see every question.</p>
              <div className="cta-row">
                <Button variant="ghost" onClick={() => { setQuery(""); setTopic("All"); }}>Clear search</Button>
              </div>
            </div>
          ) : (
            topics.map((name) => (
              <section key={name} className="card help-card" aria-labelledby={`help-${name}`}>
                <h2 id={`help-${name}`}>{name}</h2>
                {results
                  .filter((faq) => faq.topic === name)
                  .map((faq) => (
                    <details key={faq.id} className="help-item" open={query.trim() !== "" || undefined}>
                      <summary>{faq.question}</summary>
                      <div className="help-answer">
                        {faq.answer.map((line) => (
                          <p key={line}>{line}</p>
                        ))}
                        {faq.link ? (
                          <p>
                            <Link className="link" to={faq.link.to}>{faq.link.label} →</Link>
                          </p>
                        ) : null}
                      </div>
                    </details>
                  ))}
              </section>
            ))
          )}
          <p className="help-foot muted">
            Tax figures in Orbit Ledger are an ESTIMATE, not tax advice. Check current Income Tax rules or ask a chartered accountant before you file.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
