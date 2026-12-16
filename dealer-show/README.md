# Generation Hot Tubs dealer show pages

Landing pages that recruit dealers to Generation Hot Tubs at The Pool & Spa Show (Atlantic City, January 26 to 28, 2027, booth 4109).
They look like the Factory Sale pages (same fonts, colors, buttons and sunburst) and reuse `../styles.css`. Everything specific to
these pages is in `dealer.css`. No build step: open the files, or upload the folder.

## The pages

| File | When it is used | Live address |
|---|---|---|
| `index.html` | Before the show (ads send people here) | `/dealer-show/` |
| `thank-you.html` | After the before-the-show form; has an "Add the show to my calendar" button | `/dealer-show/thank-you/` |
| `at-the-show.html` | During the show (phone first, live "floor open now" strip in Eastern time) | `/dealer-show/at-the-show/` |
| `at-the-show-thank-you.html` | After the during-the-show form | `/dealer-show/at-the-show/thank-you/` |
| `after-the-show.html` | After the show (has an extra "How many hot tubs do you sell a year?" question) | `/dealer-show/after-the-show/` |
| `after-the-show-thank-you.html` | After the after-the-show form | `/dealer-show/after-the-show/thank-you/` |
| `scan.html` | Where the booth QR code lands: four fields on one phone screen | `/dealer-show/scan/` |
| `scan-thank-you.html` | After the QR form | `/dealer-show/scan/thank-you/` |
| `booth-sign.html` and `booth-sign.pdf` | Printable 8.5 x 11 portrait sign with the QR code (one page) | print file, not a web page |

The thank-you pages and the scan page are marked "noindex" so Google leaves them out.

## Before going live (the preview switch)

`config.js` ships with `preview: true` and an empty `formEndpoint`. In that state a form goes straight to its thank-you page and
**sends nothing**. Each form shows a small "Preview build" note so nobody mistakes it for live.

To go live:
1. Paste the GoHighLevel inbound webhook address into `formEndpoint` in `config.js`.
2. Change `preview` to `false`.
3. Run `python3 dealer-show/build-wp.py` and paste each bundle into its WordPress page (see below).

With `preview: false` the form only moves to the thank-you page when the webhook answers with success. If the address is empty, the
request fails, or it takes more than 8 seconds, the visitor sees "We could not send that just now. Please call Rich Thompson, US Sales Manager, at (440) 667-4243" and
stays on the form. A lead is never silently dropped. (One catch: a visitor can see that message even when the webhook did receive the
lead, if the webhook's reply is blocked by the browser. A duplicate is better than a lost lead, so this is on purpose.)

Optional tracking, both empty and loaded only when filled in: `metaPixelId` (Meta pixel; PageView everywhere, Lead on thank-you pages)
and `revealScriptUrl` (the Website Reveal script address).

## What each form sends

One flat JSON object, so every key maps onto a GoHighLevel field: `first_name`, `last_name`, `full_name`, `business_name`,
`city_state`, `phone` (+1 format), `email`, `tubs_per_year` (only filled on the after-the-show form), `pricing_request` ("Yes" when the dealer ticked "Send me dealer pricing", else "No"; the tag `dealer-pricing-request` is added too), `consent`, `form_name`,
`lead_source`, `event` ("The Pool & Spa Show 2027"), `page_url`, `submitted_at`, `tags`, plus `utm_source`, `utm_medium`,
`utm_campaign`, `utm_content`, `utm_term`, `fbclid`, `gclid`, `ttclid`.

| Page | `form_name` | `lead_source` | `tags` |
|---|---|---|---|
| before | Dealer Show Before Form | dealer-show-before-form | dealer-show-2027,dealer-show-before |
| during | Dealer Show During Form | dealer-show-during-form | dealer-show-2027,dealer-show-during |
| after | Dealer Show After Form | dealer-show-after-form | dealer-show-2027,dealer-show-after |
| scan | Dealer Show QR Scan Form | dealer-show-qr-scan | dealer-show-2027,dealer-show-qr |

The QR page has one "Your name" box; the first word becomes `first_name` and the rest `last_name`. Ad tracking in the address
(`utm_...`, `fbclid`) is remembered in the browser and sent with the lead. These pages use their own browser storage names
(`ght_dealer_lead`, `ght_dealer_utm`), so they never mix with the Factory Sale pages.

## Things to change in one place

- Show dates, floor hours, booth number, address, phone: `config.js`. The hours table, countdown, live status and calendar file all read from it.
- Wording: edit the HTML directly.
- Dealer testimonials: two real quotes (Tony Williams, Outside In Leisure Products; Stephanie Thompson, Ohio Hot Tub Warehouse) are in the `#dealers` section of `index.html`, `at-the-show.html` and `after-the-show.html`. Keep them word for word and change all three together. Never invent one.
- The free hot tub offer (buy 11 get the 12th, buy 16 get the 17th) ends when the show closes, so `after-the-show.html` does not mention it.
- Testing the live-status strip: while `preview` is true, add `?now=2027-01-27T11:00:00-05:00` to `at-the-show.html` to pretend it is that moment.

## Review link

`review.html` holds all eight pages and the booth sign in one file (about 1 MB; fonts come from Google), with a bar at the top to
switch between them. Links and forms move between pages inside it and the forms send nothing. Rebuild it with
`python3 dealer-show/build-review.py` after editing any page.

## The booth sign

`booth-sign.html` is the printable sign; `booth-sign.pdf` is exactly one letter page made from it with headless Chrome. The QR code is
black on white with a quiet zone and error correction level Q, drawn as inline SVG (no outside service). It points to
`https://generationhottubs.com/dealer-show/scan/?utm_source=booth-sign`, so every scan
is tagged as coming from the sign. If that address ever changes, the QR must be regenerated (it was made with the npm `qrcode`
package: `QRCode.toString(url, {type: "svg", errorCorrectionLevel: "Q", margin: 4})`) and the PDF re-exported.

## Photos

`img/` holds web-size copies (about 1000 pixels wide, WebP) of photos from generationhottubs.com. `build-wp.py` maps each one back to
its original file in the site's Media Library. Several originals are large (Silent and Millennial are about 2 MB PNGs), so the live
pages will load them slowly. Upload the WebP copies to the Media Library and change the matching line in `IMAGES` in `build-wp.py` to use them.

## Publishing on generationhottubs.com (WordPress)

Each page is a WordPress page using the **Elementor Canvas** template with one Custom HTML block, the same as the Factory Sale pages.
Run `python3 dealer-show/build-wp.py`. It writes one file per page into `wp-bundles/`, and each is pasted into the page with the address in the table above.
Create the parent page `/dealer-show/` first, then its children (`thank-you`, `at-the-show`, `after-the-show`, `scan`), then the grandchildren.
Purge the LiteSpeed cache after pasting.
