"use client";

import { useEffect, type CSSProperties } from "react";

type GlobalErrorProps = { error: Error & { digest?: string } };

const styles = {
  body: {
    colorScheme: "light dark",
    margin: 0,
    minHeight: "100dvh",
    fontFamily: "Inter, system-ui, sans-serif",
    background: "light-dark(#f4f7fb, #0b1220)",
    color: "light-dark(#172033, #e8eef8)",
  },
  header: {
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    gap: 10,
    height: 64,
    maxWidth: 1184,
    margin: "0 auto",
    padding: "0 16px",
    fontSize: 18,
    fontWeight: 600,
  },
  main: {
    maxWidth: 448,
    margin: "0 auto",
    padding: "calc(12dvh + 40px) 16px 40px",
    textAlign: "center",
  },
  title: { margin: 0, fontSize: 30, lineHeight: 1.2, fontWeight: 600 },
  text: {
    margin: "8px 0 24px",
    fontSize: 15,
    lineHeight: 1.5,
    color: "light-dark(#56657c, #94a3b8)",
  },
  button: {
    height: 44,
    padding: "0 20px",
    border: 0,
    borderRadius: 8,
    font: "inherit",
    fontSize: 14,
    fontWeight: 500,
    cursor: "pointer",
    background: "light-dark(#2457d6, #3567f0)",
    color: "#ffffff",
  },
} satisfies Record<string, CSSProperties>;

/** Last resort when the root layout itself fails, so it relies on no app styles or providers. */
const GlobalError = ({ error }: GlobalErrorProps) => {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={styles.body}>
        <title>Something went wrong | FlowPilot</title>
        <header style={styles.header}>
          <svg viewBox="0 0 26 24" height={24} aria-hidden>
            <path
              style={{ fill: "light-dark(#2457d6, #4d7cfe)" }}
              d="M0 8c0-4.8 3.7-8 8.5-8H26c-.6 4.8-4.6 8-9.7 8z"
            />
            <path
              style={{ fill: "light-dark(#0e9fba, #22c3dc)" }}
              d="M0 24v-7.5C0 12.7 2.7 10 6.5 10H21c-.6 4.8-4.4 8-9.3 8H10c-1.3 0-2 .7-2 2v4z"
            />
          </svg>
          FlowPilot
        </header>
        <main style={styles.main}>
          <h1 style={styles.title}>Something went wrong</h1>
          <p style={styles.text}>FlowPilot could not load. Please try again.</p>
          <button
            type="button"
            style={styles.button}
            onClick={() => window.location.reload()}
          >
            Reload page
          </button>
        </main>
      </body>
    </html>
  );
};

export default GlobalError;
