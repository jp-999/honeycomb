# Honeycomb feedback

The website and standalone HTML submit directly to the Honeycomb Google Form. Contributors stay in the Hub. The Google Form writes each submission to its linked response sheet. The sheet can read the fields with its own formulas, with no external script.

## Setup

1. Use a dedicated Google Form with a single required paragraph question. Turn off email collection and the response summary for respondents. The submission endpoint must accept responses without authentication because the Hub sends no account credentials. Anyone with access to the Hub code can discover that endpoint. Keep edit access and the spreadsheet restricted to the team.
2. In Google Forms, link responses to the private Honeycomb spreadsheet. Keep the form’s timestamp and the original response column intact.
3. In the form editor, get a prefilled link with a harmless sample in the paragraph field. Use the local helper below. It discards the sample and updates only the responder endpoint and entry key in `content/site.json`.
4. Run `npm test` and `npm run build`. Use the new website or standalone file. The private preview always blocks submissions. An empty or invalid endpoint or field turns sending off.
5. Check receipt in the sheet after a clearly labelled test from **Help → Send feedback**. A request can be sent from a browser even if Google later rejects it. The Hub cannot verify that Google stored the response.

## Local configuration

Run each command from the project root and paste the full prefilled link on its own line when prompted. The first command validates it without writing. The second applies it. Neither contacts Google or prints the link.

```sh
node support/configure-feedback.mjs --dry-run
node support/configure-feedback.mjs
```

The helper accepts a Google Forms responder link with exactly one prefilled entry. Keep shortened links, edit URLs and credentials out of the Hub. Run `node --test support/configure-feedback.test.mjs` to check the helper against disposable fixtures.

## Reading the sheet

One form response creates one record. The linked spreadsheet supplies its own timestamp. A sample payload is shown below.

```text
HC1|web|en|form|task|proof|An idea|4|desktop|More examples
```

| Position | Meaning | Possible values |
|---|---|---|
| 1 | Schema | HC1 |
| 2 | Build | web, file |
| 3 | Language selected in the Hub | en, de, ko |
| 4 | Source | form, page |
| 5 | Section | Section slug or general |
| 6 | Page | Page slug or general |
| 7 | Topic | English category label or blank |
| 8 | Rating | 1 through 5, helpful, not-helpful or blank |
| 9 | Window size | phone below 921 CSS pixels, desktop otherwise |
| 10 | Feedback | Masked, single-line text or blank |

Use `SPLIT(B2,"|",FALSE,FALSE)` for a single record in cell B2. Retaining empty fields keeps columns aligned. Treat all responses as untrusted text. Count page votes only when the source is `page` and the rating is `helpful` or `not-helpful`. A follow-up comment after a negative vote creates a separate page record with an empty rating. No shared ID connects it to the vote.

## Privacy and reliability

The Hub sends explicit feedback and page votes only. It adds no account, ID, cookies or referrer. It normalizes text, masks common email addresses, links, handles, IDs and long numbers, and replaces pipe characters with a broken bar. Masking can miss sensitive information. Keep personal details and credentials out of feedback. Google receives the submission and its normal network metadata.

All included tests use intercepted or simulated requests. They never submit feedback to a live form.
