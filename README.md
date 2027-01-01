# Carryon

[Try Carryon](https://carryon-wardrobe-26.vercel.app/) · [Watch the captioned demo (1:58)](https://github.com/aniketgrimdall-cell/carryon/releases/download/v2.0.0/Carryon-judging-demo.mp4) · [Devpost entry](https://devpost.com/software/carryon-az4ufs)

Aniket Varshney · HackTheFashion Global ’26 · Styling & Wardrobe

![Mira and Elle in Clothsy AI previews](docs/cover.jpg)

**Is the dress worth 135 grams?** The dress weighs 340 g. But it can replace a 205 g vest on two different days. Carryon shows both looks and calculates what each choice means for the whole trip. You decide which one earns space in your bag.

## Try it in a minute

1. Open the [Lisbon trip](https://carryon-wardrobe-26.vercel.app/) and choose **Dinner**. Switch between Mira and [Elle](https://carryon-wardrobe-26.vercel.app/?model=elle). Each synthetic adult model has six saved Clothsy AI previews. Tap **Show original** to compare. No account, personal photo or credit needed.
2. Choose **Compare plans**. The planner runs twice, once keeping your pick on that day and once removing it from the trip. Both runs honor your other pins. See the dress and vest side by side, the days each covers and every piece that goes in the bag.
3. Choose **Pin this look** for the dress, then **Pack lighter**. The original five pieces weigh 1,555 g. Three now cover all five days at 795 g. Without the dress, the lighter option weighs 660 g.
4. Select **Use this plan**, check off a piece and **Save packing card**. The [downloadable PNG](docs/packing-card.png) includes garment pictures and daily assignments and omits your portrait. You can also export text or undo the plan.
5. Try **Edit pieces** to change weights or exclude an item. The trip editor accepts dates, activities and temperatures. Change a day to 5°C to see how the planner handles a gap in the sample wardrobe.

![Two feasible packing plans with AI previews and the weight difference](docs/compare.jpg)

Each day gets one focal garment. Add bottoms, base layers, shoes and essentials separately. Temperatures, garment weights and comfort ranges are illustrative inputs.

## Live try-ons

The [hosted app](https://carryon-wardrobe-26.vercel.app/) and [GitHub Pages mirror](https://aniketgrimdall-cell.github.io/carryon/) use the same Vercel function. While shared credits last, select **Live try-on** on a saved preview, or **Try on me** for your own adult photo. The hosted function checks the provider balance before generation and closes on January 30, 2027 at 00:00 UTC. The twelve saved looks, comparison, planner and exports work independently of live access. See the [consent screen](docs/consent.jpg) and [live result](docs/live.jpg). The video shows a hosted request starting around 0:42.

### Run locally

Use Node.js 24 and npm. These commands also work without a key for the saved edition.

```sh
git clone https://github.com/aniketgrimdall-cell/carryon.git
cd carryon
npm ci
npm start
```

Visit [127.0.0.1:4186](http://127.0.0.1:4186). For new generations, obtain your own developer key from [Clothsy](https://app.clothsyai.fabricvton.com/), copy `.env.example` to `.env`, set `CLOTHSY_API_KEY` there and restart. Never place it under public or commit it. This single-user server binds to loopback. Keep it local.

- For a personal preview, use a front-facing, fully clothed photo of yourself as an adult. No minors, third-party portraits or explicit content. Only use images you have permission to process.
- Confirm the pair and consent to sending it to Clothsy. Each new successful generation costs one credit. The server uses the [official SDK](https://clothsyai.fabricvton.com/docs/api), uploads both images, creates a job with a repeatable idempotency key and polls every 2.5 seconds. Results display with an AI disclosure. Fit, drape and color can differ. A timed-out job may still complete.
- Personal files are decoded and re-encoded as JPEG in the browser. The app keeps photos and results in memory, writes no personal image files on the server and sends no images to Clothsy until confirmed. Uploaded IDs and result links are valid for 24 hours. Links are bearer URLs, so keep them private. Clearing your photo does not delete provider copies. The model preference, sample-based plans and checklist progress use local storage. Reloading discards custom pieces and restores the last sample-based plan.

## How the planner works

The planner filters each day by manually specified temperature range, activity and pins. It enumerates legal assignments using memoized dynamic programming. Each base-three digit records a garment's wear count. The previous garment prevents consecutive repeats. The sum of the digits determines the next day. Each piece gets two wears at most.

The objective minimizes distinct pieces, then total grams, then changes to the current plan. Limits of seven days, ten pieces and 3,000 grams per piece make the integer priorities exact. The rules are enforced for automatic proposals. Manual picks allow exceptions. Sample weights, temperatures and comfort bands are illustrative. Carryon offers visual previews and planning, without predicting size or fetching forecasts.

## How much does the order of the trip matter?

Run `node evaluate.mjs` to reorder the same five activity and temperature pairs in every possible way. Each starts with the same 1,555 g of sample garments. The script checks eligibility, pins and repeat limits on every result.

| Rule | Three pieces | Four pieces | Median saved | Range saved |
| --- | ---: | ---: | ---: | ---: |
| No pins | 120/120 | 0/120 | 895 g | 860–895 g |
| Dress pinned for dinner | 68/120 | 52/120 | 760 g | 520–760 g |

A favourite can cost an extra piece when the days are rearranged. These are simulations of one wardrobe. Actual travel behaviour and savings remain unmeasured.

![Packing checklist](docs/checklist.jpg)

## Verification

- `npm test` covers the optimizer against exhaustive enumeration, consent, the local API boundary, uploads, polling and idempotency.
- `npx playwright test` runs responsive checks with installed Chrome. The test server disables live calls. A simulated credit failure checks the consent gate and recovery to saved looks.
- `node assets.mjs` rebuilds the vendored fonts and icon sprite from the locked development packages. Runtime needs only the official SDK.
- `node --env-file=.env samples.mjs mira` or `node --env-file=.env samples.mjs elle` regenerates missing samples for the selected model. It skips existing results and can spend up to six credits if all six are missing. Preserve the original AI metadata in saved results.

## Credits

Created for this event with OpenAI Codex assistance on design, implementation, testing and demo production. OpenAI image generation supplied both fictional adult models and original garment product images. Clothsy AI generated all twelve saved looks and the live demo preview. The demo uses synthetic narration and [English captions](docs/demo.en.srt). No real person's photograph is included. See [consent](docs/consent.jpg), [live result](docs/live.jpg) and [pinned dress](docs/pinned.jpg).

Code is [MIT licensed](LICENSE). DM Sans and Instrument Serif use the SIL Open Font License. Lucide icons carry their [upstream notices](public/assets/lucide-LICENSE.txt). Font licenses accompany the files under public/assets. Third-party services and media remain subject to their applicable terms.
