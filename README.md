# Permaculture Property Finder

**[Open the Two Waters atlas](index.html)** — download and open in a browser, or enable GitHub Pages from main.

An open, agent-driven land research project, starting with Michigan ecovillage candidates. Eight imported historical leads are not live verified. No strict two-river match or development approval is implied.

## Search and filtering

Use All properties, strict dual rivers, starter village (20+ acres, up to $500k), large campus (80+ acres), West Michigan, land value ($5k/acre or less), advertised listings, historical leads and shortlist presets. Combine price range, acreage range, price per acre, county, region, status, waterway type, text and shortlist. Save named custom filters locally; load, delete, export and import JSON. The comparison table and map follow the current filters. Display filters never alter repository research criteria or inventory. Map is a Michigan schematic, not a survey.

## Agent research

Fork, edit queries/ecovillage.json, and ask an authorized research agent to read AGENTS.md. Run python tools/atlas.py plan, conduct genuine research, ingest a JSON evidence report, regenerate the atlas and open a PR. See AGENTS.md for the report format. Do not store credentials, private owner data or copied listing descriptions. Existing LICENSE applies.

## Actions and required checks

The validation workflow runs on pull requests and merge groups. Bootstrap is explicitly separate from evidence freshness: an imported seed is not verified. After the first merge configure main branch rules to require maintainer review and the property-freshness check; the gate deliberately fails for stale or missing evidence. A passing ordinary PR check can age; enable merge queue where supported or rerun immediately before merging.

The optional scheduled research-request workflow opens or updates an issue for a visiting agent, not a fake research report. An actual provider integration still needs an authorized web/GIS-capable agent or service; Actions alone cannot perform comprehensive searches. Never execute untrusted fork code with provider secrets. Scheduled Actions in forks may need enabling manually.

## Development

Python 3.10+ standard library. Run python -m unittest discover -s tests and python tools/atlas.py build. Do not edit generated index.html directly; edit templates/atlas.html. Geographic narrative and schematic are currently Michigan-specific.
