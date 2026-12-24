# Feedback

## Where it goes

The hub sends feedback to the Google Form that the Beekeeper Hub already uses. The form only carries it: the Beekeeper script reads each entry into the team's private sheet, tab **Feedback**. Nothing had to be changed there.

To tell the two hubs apart, every Honeycomb entry has `honeycomb-` in front of its page and section, for example `honeycomb-proof`. In the sheet, filter the column **Page** or **Section** by `honeycomb-`. The words start with the language they were written in: `[en]`, `[de]` or `[ko]`.

What is sent: what it's about, the page, the rating, the words, and "phone" or "desktop". The hub adds no account, no ID and no cookie. Emails, links, @names, IDs and long numbers in the words are masked before they leave the browser, in every script (for example 홍길동@예시.테스트 or @jörg), and once more by the script.

That isn't anonymity: people can write anything about themselves, and Google sees the connection like any website does. The hub also can't read Google's answer, so it says that feedback was handed over, not that it arrived. To be sure, look into the sheet.

The Claude preview sends nothing: it stops before a request is made, online or offline.

Page counts are off (`usage: false` in `content/site.json`).

## A form of its own

If Honeycomb should have its own sheet:

1. Copy the Beekeeper's Google Form and its sheet with the script (`support/hub-collector.gs` in the Beekeeper repository).
2. Open the copied form, choose **Get pre-filled link**, type anything, and copy the link. It contains the form's address and `entry.<number>`.
3. In `content/site.json` → `feedback`, set `form` to the form's address ending in `/formResponse`, and `field` to `entry.<number>`.
4. Run `npm run build`, open the page and send one test.

Leave `form` or `field` empty to turn sending off. The feedback page then says so and keeps what was typed.
