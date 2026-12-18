/* ============================================================
   Generation Hot Tubs dealer show pages: site settings
   Everything a non-developer might need to change lives here.
   ============================================================ */
window.GHT = {
  // PREVIEW SWITCH. While true, a form goes straight to its thank-you page and sends nothing.
  // Set to false (and fill in formEndpoint) before the pages go live.
  preview: false,

  // Where lead data is POSTed as flat JSON (a GoHighLevel inbound webhook).
  // With preview false and this empty, a submit shows "please call us" and does NOT go to the thank-you page.
  formEndpoint: "https://services.leadconnectorhq.com/hooks/opaag6b94UoGQNHdGYfw/webhook-trigger/616bb887-cf51-4d1f-8c26-4ceae204f1f7",

  // Optional tracking. Each one loads only when it is filled in.
  metaPixelId: "",
  revealScriptUrl: "",

  // Event
  eventName: "The Pool & Spa Show 2027",
  booth: "4109",
  // Countdown target: opening bell on day one, 10:00 am Eastern.
  showStart: "2027-01-26T10:00:00-05:00",
  // Last closing bell: Thursday 2:00 pm Eastern.
  showEnd: "2027-01-28T14:00:00-05:00",
  // Exhibit floor hours (the show's own site), Eastern time. open/close are 24-hour clock hours.
  days: [
    { date: "2027-01-26", name: "Tuesday",   short: "Jan 26", open: 10, close: 17 },
    { date: "2027-01-27", name: "Wednesday", short: "Jan 27", open: 10, close: 17 },
    { date: "2027-01-28", name: "Thursday",  short: "Jan 28", open: 10, close: 14 }
  ],
  venue: "Atlantic City Convention Center",
  showAddress1: "1 Convention Boulevard",
  showAddress2: "Atlantic City, NJ 08401",
  showMapsUrl: "https://www.google.com/maps/search/?api=1&query=Atlantic+City+Convention+Center+1+Convention+Boulevard+Atlantic+City+NJ+08401",

  // Factory, contact
  address1: "300 Garfield Street",
  address2: "McMinnville, TN 37110",
  // Rich Thompson, US Sales Manager, is the phone contact on every page.
  // Later, Kevin may add a factory extension that rings Rich. If so, change these two lines (and nothing else).
  phone: "(440) 667-4243",
  phoneHref: "tel:+14406674243",
  privacyUrl: "https://generationhottubs.com/privacy-notice/",
  siteUrl: "https://generationhottubs.com/"
};
