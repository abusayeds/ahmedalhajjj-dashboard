import { useEffect, useState } from "react";
import { API_BASE_URL } from "../../config/env";

/**
 * Login-free pages required by the App Store, served on the dashboard domain:
 *   /privacy-policy, /terms, /about, /support
 * Content comes from the same public API endpoints the mobile app uses.
 */

export const PUBLIC_PATHS: Record<string, "privacy" | "terms" | "about" | "support"> = {
  "/privacy-policy": "privacy",
  "/privacy": "privacy",
  "/terms": "terms",
  "/terms-and-conditions": "terms",
  "/about": "about",
  "/support": "support",
};

const TITLES = {
  privacy: "Privacy Policy",
  terms: "Terms & Conditions",
  about: "About Us",
  support: "Help & Support",
};

const APP_NAME = "Elite Trader Signals";

type SupportInfo = {
  email?: string;
  whatsapp?: string;
  responseTime?: string;
  faqs?: { question: string; answer: string }[];
};

const css = `
  .pp { min-height: 100vh; background: #0b0a14; color: #ececf1; font: 16px/1.65 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; }
  .pp main { max-width: 760px; margin: 0 auto; padding: 40px 20px 64px; }
  .pp header { border-bottom: 1px solid #2a2840; margin-bottom: 28px; padding-bottom: 16px; }
  .pp .brand { font-weight: 700; color: #a78bfa; text-decoration: none; }
  .pp h1 { font-size: 30px; line-height: 1.25; margin: 12px 0 4px; font-weight: 700; }
  .pp .updated { color: #9a98ad; font-size: 14px; margin: 0; }
  .pp article h1 { font-size: 26px; } .pp article h2 { font-size: 21px; margin-top: 32px; font-weight: 700; }
  .pp article h3 { font-size: 18px; margin-top: 24px; font-weight: 600; }
  .pp article p, .pp article ul, .pp article ol { margin: 12px 0; }
  .pp article ul { list-style: disc; padding-left: 24px; } .pp article ol { list-style: decimal; padding-left: 24px; }
  .pp a { color: #a78bfa; text-decoration: underline; }
  .pp hr { border: none; border-top: 1px solid #2a2840; margin: 28px 0; }
  .pp img { max-width: 100%; height: auto; }
  .pp .card { border: 1px solid #2a2840; border-radius: 10px; padding: 16px 18px; margin: 12px 0; }
  .pp details { border-bottom: 1px solid #2a2840; padding: 12px 0; } .pp summary { cursor: pointer; font-weight: 600; }
  .pp footer { margin-top: 48px; color: #9a98ad; font-size: 13px; }
  .pp footer a { color: inherit; margin-right: 14px; }
`;

export default function PublicPage({ path }: { path: string }) {
  const kind = PUBLIC_PATHS[path];
  const title = TITLES[kind];
  const [state, setState] = useState<{
    loading: boolean;
    error?: boolean;
    description?: string;
    updatedAt?: string;
    support?: SupportInfo;
  }>({ loading: true });

  useEffect(() => {
    document.title = `${title} · ${APP_NAME}`;
    const url =
      kind === "support" ? `${API_BASE_URL}/api/v1/support/info` : `${API_BASE_URL}/api/v1/management/${kind}`;
    fetch(url)
      .then((r) => r.json())
      .then((json) => {
        if (kind === "support") setState({ loading: false, support: json?.data || {} });
        else setState({ loading: false, description: json?.data?.description, updatedAt: json?.data?.updatedAt });
      })
      .catch(() => setState({ loading: false, error: true }));
  }, [kind, title]);

  let body: React.ReactNode;
  if (state.loading) {
    body = <p>Loading…</p>;
  } else if (state.error) {
    body = <p>Something went wrong. Please try again later.</p>;
  } else if (kind === "support") {
    const s = state.support || {};
    const digits = (s.whatsapp || "").replace(/\D/g, "");
    body = (
      <>
        <p>
          Need help with your account, subscription, or the app? Contact us and we usually reply within{" "}
          {s.responseTime || "24 hours"}.
        </p>
        {s.email && (
          <div className="card">
            <strong>Email</strong>
            <br />
            <a href={`mailto:${s.email}`}>{s.email}</a>
          </div>
        )}
        {digits && (
          <div className="card">
            <strong>WhatsApp</strong>
            <br />
            <a href={`https://wa.me/${digits}`}>{s.whatsapp}</a>
          </div>
        )}
        <p>
          You can also send a request from the app: open <strong>Profile → Help &amp; Support</strong>, or tap{" "}
          <strong>Help</strong> on the sign-in screen.
        </p>
        {!!s.faqs?.length && (
          <>
            <h2 style={{ fontSize: 21, marginTop: 32, fontWeight: 700 }}>Common questions</h2>
            {s.faqs.map((f, i) => (
              <details key={i}>
                <summary>{f.question}</summary>
                <p style={{ whiteSpace: "pre-line" }}>{f.answer}</p>
              </details>
            ))}
          </>
        )}
      </>
    );
  } else if (state.description?.trim()) {
    // Sanitized with sanitize-html by the server when the admin saved it.
    body = <article dangerouslySetInnerHTML={{ __html: state.description }} />;
  } else {
    body = (
      <p>
        This page is coming soon. For questions, visit <a href="/support">Support</a>.
      </p>
    );
  }

  return (
    <div className="pp">
      <style>{css}</style>
      <main>
        <header>
          <a className="brand" href="/support">
            {APP_NAME}
          </a>
          <h1>{title}</h1>
          {state.updatedAt && (
            <p className="updated">
              Updated{" "}
              {new Date(state.updatedAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          )}
        </header>
        {body}
        <footer>
          <a href="/privacy-policy">Privacy Policy</a>
          <a href="/terms">Terms</a>
          <a href="/about">About</a>
          <a href="/support">Support</a>
          <p>
            &copy; {new Date().getFullYear()} {APP_NAME}
          </p>
        </footer>
      </main>
    </div>
  );
}
