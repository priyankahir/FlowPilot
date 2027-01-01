import { QUESTIONS } from "./questionList";

/** Describes the product to search engines in the vocabulary of schema.org. */
const StructuredData = ({ siteUrl }: { siteUrl: string }) => {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: "FlowPilot", url: siteUrl },
      {
        "@type": "WebApplication",
        name: "FlowPilot",
        url: siteUrl,
        description:
          "Audits websites on a schedule and reports what to fix, the most urgent problem first.",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any",
        offers: { "@type": "Offer", price: 0, priceCurrency: "INR" },
      },
      {
        "@type": "FAQPage",
        mainEntity: QUESTIONS.map(({ question, answer }) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      // "<" is escaped, so no text can close the script element.
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
};

export default StructuredData;
