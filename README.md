# Carryon

[Open the trip planner](https://aniketgrimdall-cell.github.io/carryon/) · [Watch the demo](https://github.com/aniketgrimdall-cell/carryon/releases/download/v1.0.0/Carryon-demo.mp4)

Aniket Varshney · HackTheFashion Global ’26 · Styling & Wardrobe

![Five days in Lisbon and a saved AI-generated Clothsy try-on](docs/planner.jpg)

**Does the dinner dress earn its spot?** Carryon lets you try it on, pin it, and see how that decision changes the rest of your suitcase. Each day gets one focal garment. Remember to add your everyday basics, shoes and accessories separately.

![Elle wearing the chore jacket in a Clothsy AI preview](docs/elle.jpg)

## Judge walkthrough

1. Open the public app. No sign-in, photo or credits required. Select Mira or [Elle](https://aniketgrimdall-cell.github.io/carryon/?model=elle) in the preview to switch between two synthetic adult models. Each has six original Clothsy generations. Your model choice is saved separately from your trip. Tap a garment and toggle the split rectangle to see the original photo.
2. Select Dinner and pin the dress. Click **Pack lighter** to see which days can share a piece. Close the proposal and unpin the dress.
3. **Pack lighter** again. Five sample pieces weighing 1,555 g become three at 660 g. The 895 g difference reflects example inputs. Try **Use this plan**, check items off and download the text itinerary.
4. Edit the destination, dates and expected weather with the pencil. Try a 5°C day to see why the sample wardrobe cannot cover it. Add your own garment with a photo, weight, activity tags and comfort range. Use Help to reset.

The public site serves only the contents of `public/`. Personal try-ons use the local server below. The video includes an actual live generation.

## Live try-ons

Use Node.js 24 and npm. These commands also work without a key for the saved edition.

```sh
git clone https://github.com/aniketgrimdall-cell/carryon.git
cd carryon
npm ci
npm start
```

Visit [127.0.0.1:4186](http://127.0.0.1:4186). For new generations, obtain your own developer key from [Clothsy](https://app.clothsyai.fabricvton.com/), copy `.env.example` to `.env`, set `CLOTHSY_API_KEY` there and restart. Never place it under public or commit it. This single-user server binds to loopback. Keep it local.

- On a saved look, expand the photo and choose **Generate live try-on**. Or select **Try on me** for your own front-facing, fully clothed adult photo. No minors, third-party portraits or explicit content. Only use images you have permission to process.
- Confirm the pair and consent to sending it to Clothsy. Each new successful generation costs one credit. The server uses the [official SDK](https://clothsyai.fabricvton.com/docs/api), uploads both images, creates a job with a repeatable idempotency key and polls every 2.5 seconds. Results display with an AI disclosure. Fit, drape and color can differ. A timed-out job may still complete.
- Personal files are decoded and re-encoded as JPEG in the browser. The app keeps photos and results in memory, writes no personal image files on the server and sends no images to Clothsy until confirmed. Uploaded IDs and result links are valid for 24 hours. Links are bearer URLs, so keep them private. Clearing your photo does not delete provider copies. The model preference, sample-based plans and checklist progress use local storage. Reloading discards custom pieces and restores the last sample-based plan.

## How the planner works

The planner filters each day by manually specified temperature range, activity and pins. It enumerates legal assignments using memoized dynamic programming. Each base-three digit records a garment's wear count. The previous garment prevents consecutive repeats. The sum of the digits determines the next day. Each piece gets two wears at most.

The objective minimizes distinct pieces, then total grams, then changes to the current plan. Limits of seven days, ten pieces and 3,000 grams per piece make the integer priorities exact. The rules are enforced for automatic proposals. Manual picks allow exceptions. Sample weights, temperatures and comfort bands are illustrative. Carryon offers visual previews and planning, without predicting size or fetching forecasts.

![Proposed capsule](docs/plan.jpg)
![Packing checklist](docs/checklist.jpg)

## Verification

- `npm test` covers the optimizer against exhaustive enumeration, consent, the local API boundary, uploads, polling and idempotency.
- `npx playwright test` runs responsive checks with installed Chrome. The test server disables live calls.
- `node assets.mjs` rebuilds the vendored fonts and icon sprite from the locked development packages. Runtime needs only the official SDK.
- `node --env-file=.env samples.mjs mira` or `node --env-file=.env samples.mjs elle` regenerates missing samples for the selected model. It skips existing results and can spend up to six credits if all six are missing. Preserve the original AI metadata in saved results.

## Credits

Created for this event with OpenAI Codex assistance on design, implementation, testing and demo production. OpenAI image generation supplied both fictional adult models and original garment product images. Clothsy AI generated all twelve saved looks and the live demo preview. No real person's photograph is included. See [consent](docs/consent.jpg), [live result](docs/live.jpg) and [pinned dress](docs/pinned.jpg).

Code is [MIT licensed](LICENSE). DM Sans and Instrument Serif use the SIL Open Font License. Lucide icons carry their [upstream notices](public/assets/lucide-LICENSE.txt). Font licenses accompany the files under public/assets. Third-party services and media remain subject to their applicable terms.
