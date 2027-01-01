# AI integration

Recommendations are written by a language model from the finished audit report. They add to the report and never replace it: every problem already has an explanation and a fix without AI.

## Parts

| Part | File |
| --- | --- |
| What the application knows about an AI service | [ai-provider.ts](../backend/src/integrations/ai/ai-provider.ts) |
| Gemini: request, answer, errors | [gemini-provider.ts](../backend/src/integrations/ai/gemini-provider.ts) |
| Instructions and input | [prompt.ts](../backend/src/modules/recommendations/prompt.ts) |
| Schema and validation of the answer | [read-answer.ts](../backend/src/modules/recommendations/read-answer.ts) |
| Checks for each suggested text or code | [check-fix.ts](../backend/src/modules/recommendations/check-fix.ts) |
| The request and one chance to correct it | [ask-ai.ts](../backend/src/modules/recommendations/ask-ai.ts) |
| One attempt, retries, recovery | [generate.ts](../backend/src/modules/recommendations/generate.ts) |

Another service needs one more file that implements `AiProvider`. Nothing outside `integrations/ai` knows that the current one is Gemini.

Without `GEMINI_API_KEY` the feature is switched off and everything else works. `GEMINI_MODEL` selects the model. The default is `gemini-3.5-flash-lite`, which is stable and answered in two to five seconds in our trials.

## Flow

1. The worker saves the report. If the plan includes AI and there are problems, it stores a pending set of recommendations in the same transaction, then queues a job.
2. The job builds a compact input: scores, at most 15 problems, and for each page its address, title, description, language, headings, the first 800 characters of its text and the addresses of images without a description. HTML is never sent.
3. If an earlier set of this website was written for the same problems, titles and descriptions, it is reused and nothing is requested. Nothing in it is marked as done, because the new audit still found everything.
4. Gemini answers with JSON that follows a schema made for this report.
5. Our own code checks the answer. See below.
6. If something is wrong, the AI gets its answer back with the list of mistakes, once. The better of the two answers is used, and what is still wrong is left out.
7. The set is saved with provider, model and token counts.

Audits from before an upgrade have no recommendations. Their owner can request them on the report page.

## Recommendation

A set has a `summary` of two or three sentences and at most six recommendations:

| Field | Meaning |
| --- | --- |
| `title`, `category`, `priority`, `effort` | `effort` is `small` (minutes), `medium` (hours) or `large` (days) |
| `problem`, `explanation`, `expectedBenefit` | Why it matters for this website |
| `suggestedImprovement`, `steps` | What to do, in order |
| `checks` | The checks of the audit that this work solves |
| `affectedPage` | The page to start with |
| `fixes` | Finished texts or code: `page`, `kind`, `before` (from the audit) and `after` |
| `isDone` | Marked by the owner |

## Checks of the answer

A language model cannot count characters and sometimes writes broken code. Whatever can be decided without one is decided by our code:

- Titles, descriptions, headings and image descriptions have the right length, no placeholder such as `[city]`, and differ from the current text. The limits are those of the audit itself, so a suggestion never fails the next audit.
- No two pages get the same title or description.
- Structured data is valid JSON with `@context` and `@type`. It is formatted again, and no text in it can close the script element.
- A robots.txt is valid and never hides the whole website.
- Only pages and problems of the report can be named, and every problem of the report has to be covered.

## Points

The AI does not say what a change is worth. It only names the checks that the work solves. `getScoreGain` in [score-site.ts](../backend/src/modules/audits/engine/score-site.ts) then calculates the score again as if those checks had passed, with the same weights as the audit. A check counts once, also if two recommendations name it.

## Another version

The owner can ask for other words, three times for each report. The AI gets the earlier texts and the request to write clearly different ones. The current version stays readable until the new one is ready, and also if it fails.

## Failure handling

| Failure | Response |
| --- | --- |
| Too many requests | Retry after about one minute, then four, or later if Gemini asks for it |
| Timeout, no connection, server error | The same. Three attempts at most |
| Answer that cannot be used | One more attempt, then fail |
| Wrong key, unknown model | Fail at once and log an error |
| The worker stops | Found after five minutes and tried again |

The set has a state of its own, so an AI outage never marks a successful audit as failed. The report page shows the state and offers to try again after a failure.

## Safety

- The texts of the pages come from websites that nobody has checked, and may contain instructions for the model. They are sent as data, apart from our instructions. The model has no tools, and its answer can only fill the fields above.
- The answer is shown as text. HTML in a suggestion is never added to the page.
- The key travels in a header, and is left out of errors and logs.
- The page tells readers to check the recommendations before they use them.
- On the free tier, Google may use requests to improve its products. Only public page texts and audit results are sent, never the name or email address of a user.

## Cost control

One request for each audit whose website changed, one more only if the checks find a mistake, three other versions at most, a limit for problems and output tokens, two requests at a time, and a unique index that prevents a second set for the same report.
