# Sequence Studio

A browser-only tool for preparing a four-step GitHub prospecting sequence. Choose a company, contact, challenge, and product to create editable messages. The app does not send messages or make calls.

Open `index.html` in a browser to use it locally. Clipboard access requires a secure context, such as GitHub Pages; if it is unavailable, the app selects the message for manual copying. Everything stays in the browser, and regenerating the sequence replaces the current messages.

Each touchpoint has its own colour on the timeline. Use the **Dark mode** button in the header to switch themes; the app follows your system setting until you choose, then remembers your choice in this browser.

The default schedule is Day 1, 3, 6 and 10. Under **Days between activities**, set each gap to a whole number of days from 1 to 30. The timeline updates immediately and keeps any message edits.

Under **Message tone**, choose Friendly, Curious or Professional (the default). The tone applies when you select **Create my sequence**; if you have edited any messages, the app asks before replacing them.

Emails must stay under 100 words. As you edit an email, the counter below it shows how many words you have used, and turns amber when you have 10 or fewer left. At 100 words or more, the message box turns red, a warning says how many words to remove, and the summary at the top shows how many emails are too long. Phone call scripts show a word count but have no limit.

## GitHub Pages

In the repository settings, enable Pages and choose **Deploy from a branch**, using `main` and `/ (root)`. The site will be available at `https://orenshaki.github.io/Sales-Sequence/` after deployment.
