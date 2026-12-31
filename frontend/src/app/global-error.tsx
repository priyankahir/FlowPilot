"use client";

import { useEffect } from "react";

type GlobalErrorProps = { error: Error & { digest?: string } };

/** Last resort when the root layout itself fails, so it relies on no app styles or providers. */
const GlobalError = ({ error }: GlobalErrorProps) => {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "2rem" }}>
        <title>Something went wrong | FlowPilot</title>
        <h1>Something went wrong</h1>
        <p>FlowPilot could not load. Please try again.</p>
        <button type="button" onClick={() => window.location.reload()}>
          Reload page
        </button>
      </body>
    </html>
  );
};

export default GlobalError;
