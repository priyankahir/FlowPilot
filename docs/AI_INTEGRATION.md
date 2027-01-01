# AI integration

A language model works with the finished audit report in two ways:

| Feature | What it does | Where it runs |
| --- | --- | --- |
| Recommendations | An action plan with finished texts for each page, after every audit that found problems | In the worker, as a background job |
| Ask AI | Answers questions about one report, live, while the owner reads it | In the API, because somebody is waiting |

Both add to the report and never replace it: every problem already has an explanation and a fix without AI.

## Parts

| Part | File |
| --- | --- |
| What the application knows about an AI service | [ai-provider.ts](../backend/src/integrations/ai/ai-provider.ts) |
| Gemini: request, whole and streamed answers, errors | [gemini-provider.ts](../backend/src/integrations/ai/gemini-provider.ts) |
| What both features tell the AI about a report | [describe-report.ts](../backend/src/modules/audits/describe-report.ts) |
| **Recommendations:** instructions and input | [prompt.ts](../backend/src/modules/recommendations/prompt.ts) |
| Schema and validation of the answer | [read-answer.ts](../backend/src/modules/recommendations/read-answer.ts) |
| Checks for each suggested text or code | [check-fix.ts](../backend/src/modules/recommendations/check-fix.ts) |
| The request and one chance to correct it | [ask-ai.ts](../backend/src/modules/recommendations/ask-ai.ts) |
| One attempt, retries, recovery | [generate.ts](../backend/src/modules/recommendations/generate.ts) |
| **Ask AI:** instructions and input | [prompt.ts](../backend/src/modules/assistant/prompt.ts) |
| Access, daily limit, answer, storage | [assistant.service.ts](../backend/src/modules/assistant/assistant.service.ts), [daily-limit.ts](../backend/src/modules/assistant/daily-limit.ts) |
| Reading an answer that is not complete yet | [read-answer.ts](../backend/src/modules/assistant/read-answer.ts) |
| The panel, and the answer as safe text | [features/assistant](../frontend/src/features/assistant), [parseAnswer.ts](../frontend/src/features/assistant/parseAnswer.ts) |

Another service needs one more file that implements `AiProvider`. Nothing outside `integrations/ai` knows that the current one is Gemini.

Without `GEMINI_API_KEY` both features are switched off and everything else works. `GEMINI_MODEL` selects the model. The default is `gemini-3.5-flash-lite`, which is stable and answered in two to five seconds in our trials.

## How recommendations are made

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

## When recommendations fail

| Failure | Response |
| --- | --- |
| Too many requests | Retry after about one minute, then four, or later if Gemini asks for it |
| Timeout, no connection, server error | The same. Three attempts at most |
| Answer that cannot be used | One more attempt, then fail |
| Wrong key, unknown model | Fail at once and log an error |
| The worker stops | Found after five minutes and tried again |

The set has a state of its own, so an AI outage never marks a successful audit as failed. The report page shows the state and offers to try again after a failure.

## Ask AI

The button on the report opens a panel next to it. Each problem also has the button **Ask AI how to fix it**, which asks about exactly that problem.

1. The API checks the owner, the plan and the report. Then it counts the question, before Gemini is asked.
2. The input is the whole report as above, and also the weight of each category, the points that each problem is worth, the checks that passed, the current action plan with what is marked as done, and what was solved or is new since the audit before. The last six questions and answers about this report follow.
3. Gemini answers with JSON in a fixed order: the answer, the checks that it is about, and up to three questions that could come next.
4. Our code reads the text out of the unfinished JSON and sends it on, so the owner reads while the AI writes.
5. The complete answer is validated, saved with its token counts, and sent once more as the final version.

The answer travels as server-sent events over the same connection as the question:

| Event | Content |
| --- | --- |
| `text` | `text`: all of the answer so far |
| `done` | `question`: the saved question with its answer, and `questionsLeft` |
| `error` | `code` and `message`, if something fails after the first text |

An error before the first text is an ordinary JSON answer with its own status.

**Daily limit.** Pro has 20 questions a day and Business 100, counted from midnight UTC. Counting is one conditional update, so questions sent at the same moment cannot exceed the limit. A question without an answer is given back. Clearing a conversation gives nothing back.

**When Gemini is busy.** If it refuses for a moment or stops in the middle, the API asks once more after 1.5 seconds. Because every event carries the whole text so far, the second answer simply replaces the first. Everything together may take 28 seconds, because the proxy of Next.js gives up after 30 seconds of silence. If Gemini says how long to wait, the owner sees that number.

**Language.** The answer uses the language of the question. Small models like to answer Hindi or Gujarati in Latin letters with another alphabet, so our code determines the alphabet and tells the model.

**In our trials** with the default model and a report of four pages, the first words appeared after 1 to 4.5 seconds and the answer was complete after 1 to 5. A question used about 1,900 input tokens and 80 to 420 output tokens.

## Safety

- The texts of the pages come from websites that nobody has checked, and may contain instructions for the model. They are sent as data, apart from our instructions. The model has no tools, and its answer can only fill the fields of the schema. In our trials it ignored an instruction that was hidden in a page text.
- Everything is shown as text. HTML in a suggestion is never added to the page. An answer of Ask AI may contain paragraphs, lists, bold words and code. Links and images stay plain text, so an answer cannot lead anybody to another website.
- Ask AI gets one report of the user who asks, with what has changed since the audit before. It only answers about that and about improving the website.
- The key travels in a header, and is left out of errors and logs.
- The page tells readers to check recommendations and answers before they use them.
- On the free tier, Google may use requests to improve its products. What is sent: public page texts, audit results, and for Ask AI also the name of the website and the questions. Not sent: the name and the email address of a user.

## Cost control

**Recommendations:** one request for each audit whose website changed, one more only if the checks find a mistake, three other versions at most, a limit for problems and output tokens, two requests at a time, and a unique index that prevents a second set for the same report.

**Ask AI:** a number of questions per day, at most 500 characters each, one request per question or two if Gemini is busy, and only the last six questions as memory. The free tier of Gemini allows 15 requests per minute for all users together.
