# What the AI teacher relies on, and where it was checked
Checked on December 26 and 27, 2026, in the official docs. Nothing here was tried with a real key.

## The call
| Fact | Where |
| --- | --- |
| `POST https://api.anthropic.com/v1/messages`. `anthropic-version: 2026-10-21` is the newest version. With it, `temperature`, `top_p` and `top_k` return a 400, so we send none. | [versions](https://platform.claude.com/docs/en/api/versioning), [moving to it](https://platform.claude.com/docs/en/api/migration-2026-10-21) |
| The key goes in `Authorization: Bearer`. The old `x-api-key` header still works. | [API overview](https://platform.claude.com/docs/en/api/overview), [keys](https://platform.claude.com/docs/en/manage-claude/api-keys) |
| A browser needs `anthropic-dangerous-direct-browser-access: true`. | [authentication](https://platform.claude.com/docs/en/manage-claude/authentication), under "Browser-based applications" |
| **Anthropic advises against this.** The same page says to call from your own back end, because whoever uses a page can read a key in it. This game has no server, so Dad's page says so and asks for a key made only for this, with an end date and a low limit. | the same page |
| A key gets its end date when it is made: 3 hours, 1, 7 or 30 days, a chosen date, or never. It cannot be changed later. | [keys](https://platform.claude.com/docs/en/manage-claude/api-keys) |
| A preflight (OPTIONS, no key, no message) from this machine allowed our four headers from any website. | tried here |
| Accounts with (legacy) zero data retention or HIPAA readiness refuse browser calls with a 401, even with a good key. Dad's page mentions that next to "mistyped". | [authentication](https://platform.claude.com/docs/en/manage-claude/authentication) |
| A key for the whole organization also needs a workspace header, or it gets a 400. Dad's page asks for a key made for one workspace. | [keys](https://platform.claude.com/docs/en/manage-claude/api-keys) |
| Keys start with `sk-ant-`. `sk-ant-admin01-` keys manage the account and cannot call Claude, so we refuse them. | [admin keys](https://platform.claude.com/docs/en/manage-claude/admin-api-keys) |

## Models and prices (dollars for a million tokens)
| Our name | Model | In | Out | Cache write, 5 min | Cache read |
| --- | --- | --- | --- | --- | --- |
| Strong teacher, quick (default) | `claude-sonnet-5-6` | 2 | 10 | 2.50 | 0.10 |
| Best teacher | `claude-opus-5-6` | 4 | 20 | 5 | 0.20 |
| Faster and cheaper | `claude-haiku-5-5`, prompts up to 100k tokens | 0.10 | 0.50 | 0.125 | 0.01 |

Sources: [models](https://platform.claude.com/docs/en/about-claude/models/overview), [prices](https://platform.claude.com/docs/en/about-claude/pricing).

Why Sonnet is the default: the docs rate it fast and Opus moderate, it costs half as much, and it has no 30 day retention rule. Opus 5.6 does have one ([data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)). To change the default, move another line to the top of `MODELS` in `ai.js`.

## Thinking, shape, streaming, caching
- Sonnet 5.6 and Opus 5.6 decide by themselves how much to think, and it cannot be switched off. Sending `thinking: disabled` is a 400, so we leave the field out and set `output_config.effort` to `low`, which the docs suggest for quick chat. Thinking is billed as output and counts toward `max_tokens`. [settings](https://platform.claude.com/docs/en/build-with-claude/thinking/reference/configuration), [effort](https://platform.claude.com/docs/en/build-with-claude/effort), [cost](https://platform.claude.com/docs/en/build-with-claude/thinking/pricing)
- The shape of the reply is set with `output_config.format` (`json_schema`), no beta header. Objects need `additionalProperties: false`. Length limits are not enforced and number limits are refused, so `verify.js` checks those. Required keys keep their order, which is why `care` comes first and `say` second: nothing is shown before the game knows he is all right. The board is a string with JSON in it, because a schema for 28 kinds of picture could be too complex to compile. [structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs), [schema rules](https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules)
- Only `stop_reason: end_turn` is used. `max_tokens`, `refusal` and `schema_enforcement_failed` are not. [troubleshooting](https://platform.claude.com/docs/en/build-with-claude/structured-outputs/troubleshooting)
- Stream events used: `message_start`, `content_block_delta` with `text_delta`, `message_delta` (stop reason and final usage), `error`. [streaming](https://platform.claude.com/docs/en/build-with-claude/streaming)
- The system prompt has `cache_control: {type: "ephemeral"}`. A prompt must be at least 512 tokens to be cached. Ours are about 3,000. [caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)

## When it says no
| Answer | Our code | What happens |
| --- | --- | --- |
| 401, 403 | `key` | built-in help for an hour or until Dad tests again |
| 402, or a message about the credit balance | `credit` | the same |
| 400 with "reached your specified API usage limits", or 429 with `enforced_spend_limit_reached` | `limit` | the same |
| 429 | `rate` | rest for `retry-after`, or 30 seconds |
| 500, 504, 529 | `busy` | rest 30 seconds |

Sources: [errors](https://platform.claude.com/docs/en/api/errors), [limits](https://platform.claude.com/docs/en/api/rate-limits).

## Money and plans
- The API is billed apart from a Claude subscription. [help article](https://support.claude.com/en/articles/9876003)
- Max, Ultra and Team plans include monthly API credit once it is linked to a Console organization (Max $100, Ultra $200, Team $20 or $100 a seat after seven days on the plan). It does not roll over. Dad's page only says "some paid plans". [help article](https://support.claude.com/en/articles/17154008-monthly-api-credits-for-max-ultra-and-team-plans)
- A monthly limit is set at [platform.claude.com/spending/spend-limits](https://platform.claude.com/spending/spend-limits).
- Anthropic has rules for products that serve minors: safeguards, saying that it is an AI, and following child privacy law. They speak to organizations and do not say how they treat a parent's own project. Read them before sharing this with other families. [guidelines](https://support.claude.com/en/articles/9307344)

## How the cost guess is made
Tokens cannot be counted exactly without a key, so `guessTokens` uses 3 letters a token, which leans high. One question is the prompt (written to the cache once in six turns, then read), about 900 tokens of talk, and about 520 tokens out with thinking, plus 15% for replies sent back. The 900 and the 520 are guesses. After 20 real questions the page uses the real average.

## Inside Claude (private page, no key)
From the page contract, version 0.2.113: declare `sample`, `tts`, `dictation` and `speech`.
- `claude.use('sample')` shows nothing by itself. The first real call in a view asks the viewer for permission, and a no holds for the rest of the view. `null` means not available.
  A page cannot see beforehand whether it will be asked again after it was opened anew. So Dad's yes is kept (`on`), and on his second opening
  he is asked once whether Claude asked again (`stays`: 1 no, 0 yes). Until he has said no, a new page starts with the built-in help.
- So the teacher starts off, Dad's switch makes the first call (`testPower`), and inside Claude that is needed each time the page is opened. A child can never start the first call.
- The page must not time out while he reads the question, so his test waits up to 3 minutes. Answers can take 5 to 60 seconds before the first word.
- `dictation` works only in a Chromium browser tab and the desktop app, and `speech` is off in the phone and tablet apps. On an iPad inside Claude he types, or uses the microphone on the iPad keyboard.
- The microphone question belongs to Dad: "Try the microphone" on his page. The child sees the button only when `navigator.permissions` says
  `granted`, or after Dad's try worked in the same visit (inside Claude there is no other way to know).

## What is kept
- API inputs and outputs are deleted within 30 days. Flagged ones are kept up to 2 years, safety scores up to 7 years, and longer if the law asks. Some models have their own rules. Dad's page uses this longer answer for every model. [privacy article](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data)

## Help lines on the grown-up page (US)
- Childhelp 1-800-422-4453, call or text, day and night. [childhelphotline.org](https://childhelphotline.org/text/), [childwelfare.gov](https://www.childwelfare.gov/how-report-child-abuse-and-neglect)
- 988, call or text, day and night. [SAMHSA](https://www.samhsa.gov/mental-health/988/faqs)
