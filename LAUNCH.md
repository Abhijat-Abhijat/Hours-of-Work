# Launching Hours of Work on Product Hunt

Work through the steps in order. Product Hunt's form limits change from time to time, so check the character counts shown in the form on the day.

## Step 1. Put it online (about 30 minutes)

1. Make a free Cloudflare Pages account. Choose **Upload assets** and drag in this folder.
   - Leave out `render/` and `launch/`; visitors don't need them.
2. Done: the main address is https://hours-of-work.abhijat789.workers.dev/ (a GitHub Pages mirror stays at abhijat-abhijat.github.io/Hours-of-Work, its canonical pointing here). A paid domain can be added later in Cloudflare.
   - Ideas: `hoursofwork.app`, `costinhours.com`. Search them first.
3. In `index.html`, make two changes:
   - Change `og:image` to the full address: `https://YOURDOMAIN/img/og.png`. Link previews on X, LinkedIn and WhatsApp ignore relative paths.
   - Replace the commented-out canonical link with `<link rel="canonical" href="https://YOURDOMAIN/">`.
4. Replace `YOURDOMAIN` in `robots.txt` and `sitemap.xml` with your domain.
5. After it's live, add the site to Google Search Console (free) and submit `https://YOURDOMAIN/sitemap.xml`. Then check it in Google's Rich Results Test: it should find the web app and the six questions.
6. ~~Change the placeholder email~~ Done: the page uses abhijat.tech@gmail.com.
7. Optional: turn on Cloudflare Web Analytics. It sets no cookies, and your pay still never leaves the browser, so the page's privacy promise stays true.

## Step 2. Test it like a stranger (20 minutes)

On your phone **and** a laptop, using the live address:

- [ ] Fill in your pay, type a price, and see the hours.
- [ ] Reload the page: your pay should still be there.
- [ ] Press **Share result** on your phone and send it to yourself on WhatsApp. Open it in a private window: it should show your hours over the glass and the price, and never your pay.
- [ ] Press **Save image**: a 1080×1350 card should download or open the share sheet. This hasn't been tested on a hosted page yet, so check it carefully.
- [ ] Switch to dark mode, then reload: it should stay dark.
- [ ] Check that the glass moves smoothly and the phone doesn't get warm. If it does, ask Claude to show only the still image on phones.
- [ ] Paste your address into https://www.opengraph.xyz and check that the preview shows the glass card.

## Step 3. Product Hunt account (do this a week before)

- Sign up at producthunt.com with your real name and photo. Fill in a short bio: "AI engineer building 10 small tools in 2026".
- In the week before launch, upvote and comment on a few launches you like. New accounts that only show up on launch day get less reach.
- Click **Submit → Launch a product**. You can hunt it yourself; you don't need a "hunter".

## Step 4. What to write

**Name:** Hours of Work

**Tagline** (60 characters at most; pick one):
- See any price in hours of your life *(35)*
- What does it really cost? Count it in hours *(43)*
- Turn any price into the hours you'd work for it *(48)*

**Links:** your domain. **Pricing:** Free. **Topics** (pick up to 3): Personal Finance, Productivity, Web App.

**Description** (260 characters at most):

> Type your take-home pay once, then any price. Hours of Work shows how many hours, days or weeks of your life it costs, with your result set over live 3D glass. Your pay never leaves your browser. Share a result and friends see your hours beside theirs. Free, no sign-up.

**First comment** (post it yourself the moment the launch goes live):

> Hi Product Hunt 👋
>
> I kept catching myself buying things without thinking about what they really cost. A $1,199 phone sounds fine; 41 hours of my work sounds different.
>
> So I built Hours of Work:
> • Type your take-home pay once (hour, day, week, month or year, in any currency)
> • Type any price, and the answer rolls in as hours, days or weeks
> • Your pay is saved only in your browser. No account, nothing sent to a server
> • Share a result: your friend sees your hours, then theirs beside it. Never your pay
>
> It's the first of 10 small tools I'm launching this year. I'd love to hear: what's the purchase that surprised you most in hours?

## Step 5. Listing images (made for you, in `launch/`)

Upload them in this order:

| File | Size | What it shows |
|---|---|---|
| `thumbnail.png` | 240×240 | The hourglass logo on the glass (the square icon in the list) |
| `gallery-1.png` | 1270×760 | The hero: the live result over the glass, with the calculator |
| `gallery-2.png` | 1270×760 | "Your pay stays in your browser": the glass-bead hours |
| `gallery-3.png` | 1270×760 | "Light and dark, with live 3D glass" |
| `gallery-4.png` | 1270×760 | "Made for checking a price on your phone": two phones |
| `gallery-5.png` | 1270×760 | "Any currency, any pay period": the maths with your numbers |

To remake one: open `render/gallery.html?n=2` (2 to 5, or `t` for the thumbnail) and screenshot it at its size. The source shots are the `shot-*.png` files.

The first image matters most: it's what people see in the feed. A short GIF of the number rolling over the glass works even better as image 1. You can cut one from the video in Step 6 with ezgif.com.

## Step 6. Demo video (30 to 45 seconds)

Record the screen with **Clipchamp** (built into Windows) or OBS at 1920×1080, with the browser in full screen. No talking is needed; add soft music in Clipchamp. Upload to YouTube as **Unlisted** and paste the link into the listing.

| Time | Show on screen | Text on screen |
|---|---|---|
| 0–3 s | The hero with the word "hours" over the moving glass | "What does it really cost?" |
| 3–10 s | Type the pay: 5000, USD, month, 40 hours | "Your pay, once. It stays in your browser." |
| 10–16 s | Type 1199 and "New phone"; the number rolls to 41 h 34 min | "Any price → hours of your life" |
| 16–22 s | Scroll to the glass beads dropping in | "Every bead is an hour" |
| 22–28 s | Change the price to 4.50 ("Coffee"): 9 minutes | (no text) |
| 28–34 s | Press the theme toggle: dark mode with emerald glass | "Light and dark" |
| 34–40 s | On a phone: press Share and send it in WhatsApp | "Share the price, never your pay" |
| 40–45 s | The footer's "Hours of Work" wordmark, then your domain | "Free. No sign-up." |

Tips:
- Move the mouse slowly.
- Use round numbers.
- Hide your bookmarks bar.
- Record the phone part with the phone's own screen recorder, then drop it into Clipchamp.

## Step 7. Launch day

- **Timing:** launches go live at **12:01 AM Pacific**, which is **1:31 PM IST** in winter and 12:31 PM IST in summer. Tuesday to Thursday get the most traffic but the most competition. Saturday and Sunday are quieter and easier for a first launch.
- **Schedule it:** in the form, a day ahead.
- **First hour:** post your first comment, then share the link where people already know you: LinkedIn, X, WhatsApp groups, friends. Ask for **feedback**, never for upvotes. Product Hunt penalises upvote requests and vote rings.
- **Reply to every comment** within the hour, all day. Replies push the launch up more than anything else.
- **Post once in a community:** for example r/SideProject or Indie Hackers. Show the product, not "please upvote".

## Step 8. After launch

- Add "Featured on Product Hunt" to the footer if you place (Product Hunt gives you the badge code).
- Note what people asked for. Likely asks: exchange rates for shared links, a Chrome extension that shows hours next to prices (your planned next step), and saving several items.
- Read Cloudflare Analytics after a week: visits, and which sites sent people.
