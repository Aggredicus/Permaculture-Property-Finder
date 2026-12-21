# Permaculture Property Finder

**[Launch the live Permaculture Property Finder](https://aggredicus.github.io/Permaculture-Property-Finder/)** — explore the interactive map, property filters and downloadable PDF briefs.

For local development, run `python -m http.server 8000` from the repository root.

An open, agent-driven land research tool for permaculture, regenerative farms, homesteads, ecological restoration and intentional communities. The current inventory is Michigan-focused and listing evidence is not independently verified.

## Request new properties

Select **Request New Properties** at the top of the finder. Enter a search area and optionally a price ceiling, minimum acreage and priorities. Only these fields go into the GitHub draft. Leave private information out of the URL and public issue. Sign in to GitHub, review the draft and choose **Create**. Follow the issue for replies.

[Open request queue](https://github.com/Aggredicus/Permaculture-Property-Finder/issues?q=is%3Aissue+is%3Aopen+%22Property+request%22+in%3Atitle) · [GitHub notification settings](https://github.com/settings/notifications)

On issue creation, the property request workflow assigns @Aggredicus if the title starts with `[Property request]` or the draft marker survives a title edit. Enable assignment notifications in GitHub Mobile for prompt alerts. The workflow checks the assignment and fails visibly if GitHub declines it. It runs only in this repository. Fork maintainers should configure their own destination and assignee.

Requests are public suggestions for human review. They cannot start an agent, edit the inventory or change the research query. Check for duplicates, confirm the scope and apply the usual evidence checks before adding listings.

## Find land for a community

Choose **Explore village sites** or select a teaching farm, appropriate technology site or housing cooperative under **Community model**. Adjust households, target gross acres and an optional purchase budget per household. Each starting model is editable. The village example starts with three households on at least eight gross acres. These are example preferences.

1. Open **Edit priorities**. Mark features essential, preferred or irrelevant under Earth Care, People Care and Fair Share. Use **Status** to show only advertised sites. The existing Min acres and Max price filters remove results. The model's acreage and budget targets flag conflicts so you can still inspect them.
2. Choose **Community priorities** to rank by known conflicts last, advertised availability first, fewer unresolved checks, more essential signals, more total signals and lower equal price share. A signal counts once per criterion from inventory tags or a visit observation. Missing tags leave the feature unknown. The feature screens exclude conflicts. They cannot confirm a legal right or predict community success.
3. Open **Evidence & visit questions** on a card. Check the parcel and rules, assess productive land, shared facilities, water and wastewater, then record observations about quiet space, learning areas, material reuse and public connections. An essential visit concern flags a conflict. Observations follow the listing in this browser across scenarios. Change a field to Unknown to clear it.
4. Save a named search in **More filters & saved searches**. Use the map, comparison table or **Saved** to compare leads. The results **CSV** includes model settings, unresolved checks, visit observations and questions. Review before sharing. PDF briefs include a compact screen. Saved-filter JSON contains preferences only.

One permanent home per household is assumed. Equal shares divide the advertised asking price only, excluding closing costs, financing and infrastructure. Historical or pending prices do not supply a current share. Gross land area includes constrained land. A broad housing designation cannot establish an exact permitted home count. Verify the applicable district, current use rules, access, service capacity and occupancy with the relevant authorities. Listing observations have their own dates. This feature does not refresh source data.

For local checks also run `node --test tests/test_community.cjs`, `node tests/test_brief.cjs` and `python tests/browser_smoke.py` with Chrome available.

## Search and filtering

Choose project shortcuts or presets for food production, homesteads, nurseries, woodland, conservation, energy-ready land, restoration and communities. General presets do not require surface water; optional advanced water configuration filters remain available. Combine price range, acreage range, price per acre, county, region, status, waterway type, text and shortlist. Save named custom filters locally; load, delete, export and import JSON. The comparison table and map follow the current filters. Display filters never alter repository research criteria or inventory. The interactive map uses Leaflet 1.9.4 with OpenStreetMap, USGS topographic and USGS aerial basemaps; no API key is required. Locality markers are approximate, not a survey.

## Agent research

Fork, edit queries/ecovillage.json, and ask an authorized research agent to read AGENTS.md. Run python tools/atlas.py plan, conduct genuine research, ingest a JSON evidence report, regenerate the atlas and open a PR. See AGENTS.md for the report format. Do not store credentials, private owner data or copied listing descriptions. Existing LICENSE applies.

## Actions and required checks

### GitHub Pages deployment

In Settings → Pages → Build and deployment, select **GitHub Actions** as the source. The `Build and deploy atlas` workflow tests and regenerates the HTML, checks that the committed snapshot is reproducible, stages the generated page and its local scripts, and deploys from the default branch. It can also be run manually from Actions after merging. Pull requests and other branches build without deployment credentials. Restrict the `github-pages` environment to the default branch. Forks can enable Pages independently; no external API key is needed for publication. Research freshness remains required for data and query changes; an unverified seed remains visibly unverified.


The validation workflow runs on pull requests and merge groups. Bootstrap is explicitly separate from evidence freshness: an imported seed is not verified. After the first merge configure main branch rules to require maintainer review and the property-freshness check; the gate deliberately fails for stale or missing evidence on research changes. A passing ordinary PR check can age; enable merge queue where supported or rerun immediately before merging.

The optional scheduled research-request workflow opens or updates an issue for a visiting agent, not a fake research report. An actual provider integration still needs an authorized web/GIS-capable agent or service; Actions alone cannot perform comprehensive searches. Never execute untrusted fork code with provider secrets. Scheduled Actions in forks may need enabling manually.

### Which changes need fresh listings?

The required `property-freshness` job reads the full Git diff for PRs and merge groups. Root and docs Markdown get integrity checks. Application code and regenerated pages get regression tests, including a check that the HTML matches the database. Agent instructions, CI and validator changes require policy tests. All PRs retain the build and test checks. Data, research archives, queries and unclassified paths also require the full evidence gate, even in mixed changes. Manual runs default to full verification. Daily refresh requests continue independently. A green software check makes no claim about listing age.

## Development

Python 3.10+ standard library. Run python -m unittest discover -s tests and python tools/atlas.py build. Do not edit generated index.html directly; edit templates/atlas.html. Geographic narrative and seed locality references are Michigan-specific. Use sourced latitude/longitude for new locations; missing coordinates are left unmapped.

## Public map and security

Map tiles and the pinned Leaflet CDN assets load on explicit user request. Browser cache is honored; no bulk downloads or geocoding. Keep OSM attribution visible and follow https://operations.osmfoundation.org/policies/tiles/; for high traffic use a suitable hosted or self-hosted tile service. USGS services are best effort, not guaranteed. Leaflet is BSD-2-Clause (https://github.com/Leaflet/Leaflet/blob/v1.9.4/LICENSE). Locality references: US Census TIGERweb incorporated places https://tigerweb.geo.census.gov/tigerwebmain/Files/bas27/tigerweb_bas27_incplace_mi.html and CDPs https://tigerweb.geo.census.gov/tigerwebmain/Files/acs26/tigerweb_acs26_cdp_mi.html; Ewen weather station locality https://iem.weather.im/sites/networks.php?network=MI_DCP&station=CRYM4 . These are not parcel points; Twin Lake is a mailing locality, not the property county centroid. CSP restricts executable scripts and external requests; Leaflet assets use SRI; no credentials, tracking or private records are deployed. For local testing serve the files together; the public version is no longer a single-file offline HTML.

### Current Michigan research target

Below $1 million, across diverse permaculture and ecovillage applications. Surface water is optional; assess reliable water supply and site feasibility. The December 13 partial research snapshot rechecks eight earlier leads and adds six. Full GIS validation and all-strategy freshness remain outstanding; the gate deliberately rejects this partial snapshot. Select the flowing-water preset for advertised active candidates below the limit. Verify creek permanence, buildable acreage, soils and zoning separately.

### Landscape discovery

28 records, including 14 new diverse candidates. Select a vision tile or combine vision, infrastructure, water evidence, evidence level, budget and location. Cards or compact review, filter chips, saved custom searches, CSV export of filtered results. Flowing-water preset excludes seasonal and pond-only/undocumented alternatives. Tags describe advertised features or potential uses, not certified suitability. Research remains partial.

## Runtime maintenance

JavaScript syntax checks resolve the latest stable Node.js release on every run (`current`, `check-latest: true`), rejecting prereleases. Actions themselves use their verified released commit SHAs; weekly Dependabot PRs propose upgrades for review. The browser atlas does not require Node in production. Follow the [profile runtime maintenance policy](https://github.com/Aggredicus/Aggredicus/blob/main/RUNTIME_MAINTENANCE.md) once adopted, without overriding local research freshness or security rules.

## Compact browser

The primary screen is a property browser: short header, quick filters, concise cards and a synchronized map. Each card provides Map, Listing, Google Maps and Save actions. Details and research tools are collapsed by default. Added locality reference points for Saranac and Ypsilanti (https://tigerweb.geo.census.gov/tigerwebmain/Files/bas27/tigerweb_bas27_incplace_mi.html), Republic (https://tigerweb.geo.census.gov/tigerwebmain/Files/acs26/tigerweb_acs26_cdp_mi.html), and Sand Creek (https://geo.mytopo.com/feature/michigan/lenawee/populated-place/637163/sand-creek/). These are approximate places, not parcels; no new listing status or research timestamps were asserted.

### Export PDF Brief

Each card downloads a one-page, letter-size PDF locally with asking price, acreage, unit price, water evidence, site characteristics, design potential, purchase risks, and clickable source links. No PDF service, external library, or upload is used. Long future fields may be abbreviated to fit; the document directs readers to the full atlas. CI generates and validates briefs for every record and tests the local interface in Chrome. External mapping services still require separate live testing.

The Map and Export PDF Brief actions sit together on every card. Export starts a property-specific PDF download immediately, with no print dialog. The browser determines the download directory and whether it prompts for a location.

The top Export PDF control downloads a single combined document (one page per property). Choose all records or current filtered results. Page numbers and clickable source links are included; no external service is used. An empty filtered result cannot be exported.

## Buyer-journey UX review

A simulated inventory-based walkthrough found hidden multiple-waterway restrictions in starter community, large community and West Michigan presets. Removed those restrictions, surfaced project shortcuts and availability, added multi-word search across feature tags, one-tap saved view and empty-state recovery. Existing saved search criteria remain intact, including any explicitly selected water preferences. The Michigan database is unchanged; the broadened query requires fresh research. Browser regression tests exercise the buyer journeys. No human eye-tracking or field research was performed.

## Daily listing freshness and merge workflow

Each property is checked once per Michigan calendar day. `python tools/atlas.py review-plan` reports reusable observations and due records. The complete research gate accepts unchanged same-day observations and rejects stale/modified reused evidence. A research-related push to main, daily schedule, or manual trigger recalculates the review plan and opens/updates a research request for outstanding work. The workflow does not scrape MLS sites or impersonate an evidence provider. An authorized agent or licensed data provider is required to actually fetch and update listings; configure required status checks in repository settings to enforce the gate before merge. No provider integration is configured yet.

December 13 broader search adds 24 listing-backed candidates (23 advertised active, one pending), retains the earlier 28 same-day observations, and remains a partial evidence snapshot. The data is not live broker verification; GIS and full strategy research remain outstanding.

## Zoning and housing compatibility

Filter by normalized zoning category, raw zoning text/code, and ecovillage, tiny-home and multi-dwelling compatibility; sort by category or each compatibility status. Each compatibility value is Boolean true/false or null (unknown); research-lead flags are separate, and a listing claim does not constitute a local legal determination. The card, expanded sources, CSV and PDF briefs show legal screening. December 13 zoning screen reviewed listing text for all 52 prior properties, and added 8 candidates. Official parcel zoning and legal permissions remain unverified. Use the local authority/parcel links to obtain written determinations. The separate zoning research strategy and review-plan follow-up list preserve outstanding work. State PUD framework: https://www.legislature.mi.gov/Laws/MCL?objectName=MCL-125-3503; construction permits: https://www.michigan.gov/lara/bureau-list/bcc/sections/permit-section/permits/building-permit-information; campgrounds: https://www.michigan.gov/egle/about/organization/drinking-water-and-environmental-health/campgrounds/starting-a-campground. Campground licenses do not establish permanent housing eligibility.

## Parcel zoning research phase 1

Parcel progress filter, searchable parcel identifiers, county lookup and current-rule links, separate review timestamps and prioritized follow-up queue. Twelve priority leads screened; ten have reported identifiers (Perry has two), two have descriptions or incomplete identifiers. Dover jurisdiction unzoned status is confirmed by the county assessor directory; exact legal extent and housing rights remain unverified. Fennville current map reviewed, but older rezoning paperwork concerns a different parcel. No official parcel geometry matched or residential permission established. The other 48 records remain queued. All prior listing observations are unchanged.


## Parcel Analysis Engine — development checkpoints

Expand land discovery into Earth Care, People Care and Fair Share feasibility analysis, including zoning-first discovery. See the [full development roadmap and GIS resource catalog](PARCEL_ANALYSIS_ROADMAP.md). These checkpoints track the new engine, not existing partial research; check off only after implementation, evidence and acceptance tests.

- [ ] **P01:** County GIS registry, address-to-parcel resolution and authoritative geometry.
- [ ] **P02:** Unified parcel schema and portable .ppf exchange format.
- [ ] **P03:** Environmental GIS acquisition and provenance.
- [ ] **P04:** Terrain, hydrology, soils, ecology and solar analysis.
- [ ] **P05:** Buildable-area geometry, setbacks, hazards and structure footprints.
- [ ] **P06:** Use-specific zoning, approval pathways, policy and official contacts.
- [ ] **P07:** Community scenarios, capacity, affordability and regional networks.
- [ ] **P08:** Constraint optimization and preliminary site design.
- [ ] **P09:** Zoning-first discovery and cross-tool integration.
- [ ] **P10:** One-click analysis, due diligence reports, exports and release verification.

Proposed pilot: Kent, Ottawa and Muskegon counties, followed by statewide expansion. Core resources: [ArcGIS parcel queries](https://developers.arcgis.com/python/latest/guide/part4-query-parcels/), [Michigan parcel directory](https://www.michigan.gov/dtmb/services/maps/mgf-data-hub/boundaries-and-mgf/tax-parcels), [USGS 3DEP](https://apps.nationalmap.gov/downloader/), [NRCS soils](https://sdmdataaccess.nrcs.usda.gov/), [FEMA](https://msc.fema.gov/), [National Wetlands Inventory](https://www.fws.gov/program/national-wetlands-inventory), [Michigan EGLE](https://www.michigan.gov/egle/maps-data), [Overture Maps](https://overturemaps.org/), and the full catalog in the roadmap. These are candidate sources, not verified integrations.

Preserve existing research gates, explicit unknowns and independent verification dates. GIS screening is not a survey, permit or guarantee of development feasibility.

### Parcel exchange pilot

Under **Map → Parcel search**, search a numbered Kent County, Michigan street or parcel number, or import parcel-1 GeoJSON from Living Geometry. Select the correct lot and load the map to inspect it. Search sends the street prefix or parcel ID directly to the county on request. Local review and GeoJSON export do not modify the listing inventory, zoning evidence or saved shortlist. Tax maps are planning references. Check the linked county records and survey evidence before relying on boundaries.

The module is embedded in assets/atlas.js for static deployment. Its canonical source is in the [Garden parcel modules](https://github.com/Aggredicus/Sacred-Geometry-Garden-Templates/tree/feature/rainfall-exports/shared). Run the sync script there against this checkout to update or verify both copies. Coverage is limited to Kent County and a single selected parcel. This implements part of P01 and P02.
