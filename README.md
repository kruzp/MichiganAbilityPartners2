# Michigan Ability Partners — redesign concept

A pitch build by Affine for mapagency.org. It's a static site with no build step and no dependencies. To see it, open `index.html` in a browser.

## Concept

**"Navigation for Real Life"**: MAP's own tagline turned into a full visual system.

- **NPS Unigrid bones.** Vignelli's National Park brochure system gives the site a black band header, a strict grid, real photography and figure captions. It reads as civic and trustworthy, and it is clearly not a template.
- **The four programs are transit lines.** Housing (teal), Representative Payee (violet), Veterans (brick) and Eviction Prevention (ochre). Each line has a station for each step. Every color comes from MAP's logo except the ochre.
- **Trip planner (home page).** Visitors pick their county and their situation. The planner shows the right program, the first step, what to bring and the nearest office, along with honest eligibility rules (Washtenaw-only eviction funds, the $3,000 cap, HAWC referrals first).
- **Accessibility as a feature.** The whole site is set in Atkinson Hyperlegible Next and Mono, the typefaces the Braille Institute designed for low-vision readers. It has a three-step text-size toggle, 44px+ tap targets, visible focus states and reduced-motion support.
- **Live office status.** The site shows whether each office is open right now in Michigan time, including the lunch hour and the 2026 closures.

## Pages

| File | Page |
| --- | --- |
| `index.html` | Home: hero, system map, trip planner, impact, quote, service area, get involved |
| `housing.html` | Line 01: Housing |
| `representative-payee.html` | Line 02: Representative Payee |
| `veteran-services.html` | Line 03: Veteran Services (HVRP) |
| `eviction-prevention.html` | Line 04: Eviction Prevention, with an inquiry form |
| `about.html` | Mission, CEO quote, values, history timeline, document library |
| `get-involved.html` | Ways to give, volunteer roles, events, careers |
| `contact.html` | Offices, contact form, 2026 closures |
| `events.html` | 2027 event timetable, Bowling & Billiards tickets with a branded receipt, Cornhole, PickleFest |
| `sponsor.html` | Sponsorship store: filters, slots left, cart, pay online or request an invoice, $10K+ conversation form |
| `stories.html` | Media & Success Stories: Roxann's winter message, plus a story card for each program with its own give button |

## Editing

All pages are generated from `tools/build.py`, which holds one shared header and footer. Change copy there, then run:

```
python3 tools/build.py
```

You can also edit the generated `.html` files directly. A later build overwrites those edits.

- Styles: `css/map.css`
- Behavior: `js/map.js` (text size, menu, line drawing, trip planner, office hours, forms)

## Dec 1, 2026 update (MAP's 2027 sponsorship booklet + leave-behind)

- **Programs:** Eviction Prevention was removed (grant ended). Food Pantry is now Line 04, open to the public Mon/Wed/Fri with Food Gatherers, using 2025 numbers (24,225 lbs, 19,736 meals, 79 people a month). Housing stays as Line 01.
- **Sponsor store:** all packages now come from MAP's 2027 booklet (PickleFest, Toss for the Cause, Match My Mocha, Community Impact Days, program and building sponsorships).
- **Events:** real venues, dates and times; bowling couple ticket is $150; Toss check-in 10 AM at Cobblestone Farm Park.
- **About:** the six real housing sites.
- [ ] Confirm PickleFest year (booklet sponsor page says June 11–12, 2027; flyer and calendar say June 9–10, 2028).
- [ ] Confirm where the pantry is and its hours.
- [ ] Add MAP's video (embed link needed).
- Target launch: mid-January 2027.

## Nov 27, 2026 update (from Mara's annual report + partner flyer)

- **Representative Payee online intake (mockup).** A five-stop intake on `representative-payee.html#intake`: about you, benefits, bills, documents, review and sign. As the applicant types, a live **case file** builds the payee team's view: monthly budget, spending money left, payment calendar, document status and flags (rent burden, benefits arriving after rent is due, payee required, outside the service area). Nothing is sent yet. At launch it posts to the payee team's queue.
- **MAP Financial Services** block on the payee page: Representative Payee, Bill Payment, Budgeting and Financial Coaching.
- **Annual report numbers:** housing retention 98% (was 96%), 800 people served each year (was 1,000+), 30 staff at two sites.
- **About:** the report's vision, a Who We Serve section, MAP properties (38 units at six sites), the 2027–28 Board of Directors, and new history stops (Camp Take Notice 2012, Built for Zero 2015, the 40th anniversary moved to 2026).
- **Housing:** a Housing Support section (PSH, case management, life skills, SOAR).
- **Get Involved:** a food pantry feature (36,545 lbs of food distributed).
- **Sponsor:** "Housing stability is healthcare stability" partner case, a Community Impact flyer badge on $2,000+ event packages, and ticket line ext. 222 (Mara or Jan).
- Footer tagline from the new business card: People · Opportunity · Stronger Tomorrows.

## Fill in from MAP's emails (Nov 2026 preview)

These are set at the top of `tools/build.py`. Change them there, then rebuild.

- [ ] `ROXANN_VIDEO`: the embed URL for Roxann's winter message. Until it's set, the player shows a placeholder.
- [ ] `BONFIRE`: MAP's Bonfire store or campaign URL. The three tee designs on Get Involved are concept art, so swap in the real campaigns.
- [ ] The new business card / logo: once it's approved, swap `LOGO` and recheck colors.
- [ ] Confirm the board member's firm spelling (the report says "Philbreck"; the site uses "Philbrick").
- [ ] Payee intake: choose where submissions go (secure form service or case system) before turning it on.
- [ ] `BOWLING_VENUE`: the venue from the event calendar PDF.
- [ ] `SPONSORS`: the packages are **stand-ins** until the 2027 sponsor booklet is loaded. The only names and prices taken from MAP are $250 Helping Hand and $100,000 Willow Pond. Names, prices, slot counts and perks all need checking against the booklet.
- [ ] `EVENTS`: dates for Match My Mocha mornings 2 and 3, and for both Community Impact Days.
- [ ] Ticket and sponsor checkout opens a preview receipt for now. At launch, it gets wired to MAP's Qgiv event and sponsorship packages.

## Photos

Run `python3 tools/localize.py && python3 tools/build.py` once while online. That saves every photo into `img/` so the site stops depending on Wix.

## Before this goes live

- [ ] **Photos and logo are hotlinked from MAP's current Wix media library.** Download them and self-host them in an `img/` folder. If MAP cancels Wix, those URLs die.
- [ ] **Forms open the visitor's email app** (mailto to info@mapagency.org). Swap them to Formspree or another form service so submissions arrive without an email client.
- [ ] Confirm that the About page photo is Jan Little. It is the only photo on their current About page.
- [ ] Confirm the mailing address for checks. The current site says "the address listed below" and lists both offices. This build uses the Ann Arbor address.
- [ ] The Cornhole fundraiser has no date on the current site. It shows "Date to be announced."
- [ ] Staff, Board, Partners, Newsletters, Financials, Advocate, Jobs, Resources, Maintenance Requests and the payee application still link to the old site's pages. Migrate them or rebuild them.
- [ ] Office hours and closures are hard-coded in `js/map.js` (`HOURS`, `CLOSED`). Update them each year.
