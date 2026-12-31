# AI integration

**Status: design for Phase 5.**

## Provider interface

```ts
interface RecommendationProvider {
  readonly name: string;
  generate(input: RecommendationInput): Promise<ProviderResult>;
}
```

The rest of the application depends only on this interface. Configuration selects the provider and model, starting with Gemini.

## Flow

1. Confirm that the plan includes AI. Free-plan audits are marked `not_applicable` and never reach a provider.
2. Build a compact input from the report: scores and issues, grouped and limited. Raw HTML is never sent.
3. Request JSON that matches the recommendation schema.
4. Validate the response with Zod. Discard items whose affected page is not in the report.
5. Save the recommendations with provider, model and token counts.

## Recommendation

`title`, `category` (`seo`, `performance`, `accessibility`, `content`), `priority` (`high`, `medium`, `low`), `problem`, `explanation`, `suggestedImprovement`, `expectedBenefit`, `affectedPage`.

## Failure handling

| Failure | Response |
| --- | --- |
| Rate limited | Retry later, using `Retry-After` when provided |
| Timeout or provider error | Up to three attempts with increasing delay |
| Invalid output | One more attempt, then fail |
| Invalid key or configuration | Fail at once and log an error |

The audit report is always available, even when AI fails. The interface shows the state and offers a retry.

## Cost control

One call per completed audit, a cap on issues sent and on output tokens, and a unique index that prevents paying twice for the same report.
