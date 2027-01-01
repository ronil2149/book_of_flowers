# Sending a flower book

**Offline.** Save the gift file in the book and share the HTML file yourself. The recipient opens it in a browser. The optional opening time relies on their device clock and can be bypassed. Save a calendar reminder to remind yourself to send the gift.

**Hosted.** Put the built HTML on a public HTTPS site and copy a gift link there. Keep that page available. The link contains the entire letter and bouquet, so anyone with a copy can read it. Check the link in a separate browser before sharing.

## Optional scheduled email

Use this only from a private terminal. You need Node 24, a [Resend account with a verified sender](https://resend.com/docs/dashboard/domains/introduction), a hosted gift link and a recipient who wants the email. The provider receives the full link and both addresses. Its usage terms and limits apply. Disable link tracking if it alters URL fragments.

1. From the source folder, run `node tools/schedule.mjs`. Paste the gift link, sender address, recipient address and delivery time when prompted. Enter an ISO timestamp with a time zone, such as `2028-02-14T09:00-05:00`, adjusted to a future date within [the 30-day window](https://resend.com/docs/dashboard/emails/schedule-email). The default mode checks your inputs locally.
2. For real delivery, make a sending key available to that terminal through the `RESEND_API_KEY` environment variable. Keep it out of the HTML, source files, Git and browser.
3. Run `node tools/schedule.mjs --schedule`. Review the recipient, website and UTC delivery time. Type `SCHEDULE` only when ready. Save the returned ID. Resend handles the schedule, so you can close the terminal.
4. Review or cancel the scheduled message in Resend. In case of an interrupted request, check the dashboard before trying again.

The optional opening time in the browser and the email delivery time are independent. For fewer steps, leave the gift available to open anytime and use only the scheduled email.

Run `node --test tests/schedule.test.mjs` for two offline tests with a simulated provider. See the [send API](https://resend.com/docs/api-reference/emails/send-email) and [cancellation API](https://resend.com/docs/api-reference/emails/cancel-email).

