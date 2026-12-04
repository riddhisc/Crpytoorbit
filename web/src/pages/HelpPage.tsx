import { useState } from "react";
import { Link } from "react-router-dom";
import { AppShell } from "@/components/shell/AppShell";
import { Button } from "@/components/ui/Button";
import { FAQS, HELP_TOPICS, searchFaqs } from "@/lib/help";
import { useUi } from "@/stores/ui";

export function HelpPage() {
  const [query, setQuery] = useState("");
  const setTourOpen = useUi((s) => s.setTourOpen);
  const results = searchFaqs(FAQS, query);
  const topics = HELP_TOPICS.filter((topic) => results.some((faq) => faq.topic === topic));

  return (
    <AppShell title="Help" hero="title">
      <div className="help-layout">
        <div className="help-intro card">
          <h2>How can we help?</h2>
          <p>Answers to the questions people ask most. Search, or browse by topic below.</p>
          <label className="help-search">
            <span className="sr-only">Search help</span>
            <input
              type="search"
              value={query}
              placeholder="Search, for example “exception” or “tax”"
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <div className="help-shortcuts">
            <Button variant="ghost" onClick={() => setTourOpen(true)}>Take the app tour</Button>
          </div>
        </div>

        {results.length === 0 ? (
          <div className="card help-none" role="status">
            <h2>No answers found</h2>
            <p>Nothing matches “{query}”. Try a shorter word, or clear the search to see every question.</p>
            <div className="cta-row"><Button variant="ghost" onClick={() => setQuery("")}>Clear search</Button></div>
          </div>
        ) : (
          topics.map((topic) => (
            <section key={topic} className="card help-topic" aria-labelledby={`help-${topic}`}>
              <h2 id={`help-${topic}`}>{topic}</h2>
              <div className="help-list">
                {results
                  .filter((faq) => faq.topic === topic)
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
              </div>
            </section>
          ))
        )}

        <p className="help-foot muted">
          Tax figures in Orbit Ledger are an ESTIMATE, not tax advice. Check current Income Tax rules or ask a chartered accountant before you file.
        </p>
      </div>
    </AppShell>
  );
}
