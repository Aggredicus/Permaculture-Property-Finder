# Parcel Analysis Engine — development roadmap

December 2026 | Proposed engineering specification, not completed functionality.

## Mission and baseline
Extend Property Finder from listing discovery into evidence-linked parcel, ecological, physical, legal, economic and community feasibility analysis. Incorporate Earth Care, People Care and Fair Share, inspired by the Soul Fire Forest community feasibility proposal. Support both listing-first and zoning-first discovery. Preserve the current Python standard-library atlas, Leaflet UI, stable IDs, saved filters, PDF/CSV exports and research gate; add optional GIS processing rather than forcing heavyweight dependencies into the static demo. Existing locality points and listing zoning leads are not verified parcel geometry or permissions. See AGENTS.md and queries/ecovillage.json; do not weaken freshness checks or change research criteria to pass CI.

## Progressive milestones
All checkpoints below are proposed; mark complete only with linked implementation, reproducible tests and evidence. Pilot Kent, Ottawa and Muskegon counties, then expand Michigan and other regions through adapters.

### P01 — Parcel resolution and provider registry
- [ ] Discover authorized county ArcGIS FeatureServer/MapServer layers and other official parcel sources; record coverage, endpoint, layer, field mapping, CRS, license, redistribution rights, rate limits and last verified date.
- [ ] Resolve address, coordinates, parcel ID or drawn polygon; handle ambiguous addresses, multiple parcels, retired IDs, multipart geometry and mismatched mailing/governing jurisdictions. Never substitute locality coordinates.
- [ ] Query attributes and polygons with pagination, spatial filters, retries, caching and explicit unavailable states. Parcel Fabric record history and boundary lines are optional where exposed; ordinary feature layers need not be Parcel Fabric.
- [ ] Match actual county geometry to authoritative jurisdiction and zoning maps; preserve overlays and conflicting evidence.
- Acceptance: known public fixtures in pilot counties, ambiguous and no-match cases, CRS/area checks, documented coverage gaps. GIS boundaries are not surveys.

### P02 — Unified parcel exchange
- [ ] Versioned schema with stable parcel/assemblage IDs, geometry, source IDs, timestamps, spatial precision, units, CRS, uncertainty, licensing and evidence links; distinguish advertised vs measured vs official data.
- [ ] Proposed portable .ppf ZIP container: manifest.json, parcel.geojson, jurisdiction.json, zoning.json, terrain/ (GeoTIFF elevation/slope/aspect, GeoJSON contours), hydrology/, soils/, structures/, vegetation/, constraints/, community/, economics/, scenarios/, design/, evidence/, reports/. Use established formats internally, checksums, safe paths, bounded decompression, schema validation and migrations.
- [ ] Preserve existing listing data and separate listing freshness from parcel, ordinance, contact and environmental verification.
- Acceptance: deterministic round-trip, backward compatibility, invalid geometry and malicious archive tests.

### P03 — Environmental acquisition
- [ ] Fetch elevation/LiDAR, hydrography, flood hazards, wetlands, soils, imagery, land cover, climate, buildings, roads and infrastructure for parcel plus appropriate context buffer.
- [ ] Harmonize CRS, vertical datum, resolution, nodata and units; record source acquisition dates, accuracy, coverage, attribution and license.
- [ ] Cache authorized data; do not bulk-download restricted tiles or expose credentials/private owner data.
- Acceptance: repeatable source manifests, missing-layer tests and real pilot intersections with evidence.

### P04 — Terrain, water and energy
- [ ] Elevation, contours, slope, aspect, curvature, roughness, hillshade, solar exposure and terrain meshes.
- [ ] Hydrologically conditioned DEM, flow direction/accumulation, catchments, drainage, erosion screening and candidate pond/swale locations; include precipitation, infiltration, roughness and boundary assumptions for runoff estimates.
- [ ] Soil productivity, drainage, erosion, septic screening, vegetation/canopy and habitat analysis; distinguish modeled from field-measured values.
- Acceptance: analytic plane/slope benchmarks, watershed conservation and convergence tests, known raster fixtures; no engineering-grade claims.

### P05 — Constraint geometry
- [ ] Activity-specific development envelopes: parcel minus union of applicable exclusions; avoid double counting overlaps. Distinguish legal exclusions, physical limitations and optional conservation preferences.
- [ ] Setbacks, frontage, easements, wetlands, floodplains, slopes, existing structures, access, contiguous usable acreage and utility corridors.
- [ ] Detect/ingest building footprints and vegetation with confidence; retain original geometry and human corrections.
- Acceptance: valid polygon operations, holes/multipart fixtures, area conservation and uncertainty propagation.

### P06 — Regulatory and approval engine
- [ ] Model use-specific statuses: permitted by right, objective conditions, discretionary approval, alternative pathway, prohibited, ordinance change/rezoning required, unknown/conflicting.
- [ ] Exact adopted ordinance section, district, overlays, source/date, conditions, confidence, outstanding questions and responsible authority for each determination. Separate current law, potential approval and master-plan policy alignment; no approval probability invented.
- [ ] Housing: dwelling density, lot size, frontage, setbacks, occupancy/family definitions, multiple households, ADUs, clustered/cohousing, manufactured/modular, foundation vs wheeled tiny homes, RV/bus/yurt, temporary occupancy, farm worker housing, land division.
- [ ] Agriculture/economics: market gardens, orchards, livestock, nurseries, farm stands, processing, home occupations, workshops, agritourism, retreats, camping and apprentice housing; distinguish accessory uses and scale conditions.
- [ ] Natural building/technology: cob, adobe, straw bale, earthbag, timber, cordwood, owner-built, shared facilities, composting toilets, greywater, wells, septic, rainwater, solar, microhydro, storage and biochar. Separate zoning, building, health and other approvals.
- [ ] Approval pathways: conditional/special use, PUD, conservation subdivision, variance/appeal, rezoning and amendments; eligibility, fees, studies, procedures and published timelines.
- [ ] Official contact directory: zoning/planning, clerk, supervisor/manager, planning commission, appeals board, building, health, road/fire, extension/conservation and regional planning; delegated authority, public office contacts, forms, meetings, verification dates and tailored editable inquiries. Never send automatically.
- [ ] Search adopted master plans, public precedents and ordinance language; keep precedents distinct from parcel-specific permission.
- Acceptance: restrictive zoning despite excellent ecology, mailing-city mismatch, conflicting listing, foundation vs wheels, supportive plan without enacted rule, discretionary process without eligibility, delegated authority, stale sources and unknown essential requirements.

### P07 — Community capacity and affordability

**Partial implementation** · The [community screen](README.md#find-land-for-a-community) uses inventory tags, equal purchase shares and local visit observations. See [scenario tests](tests/test_community.cjs) and [browser tests](tests/browser-smoke.js). Official parcel matches, service capacity, regional source integration, use-specific approvals and cost modeling remain open.

- [ ] User scenarios with essential/preferred/irrelevant requirements, household count, housing types, agriculture, shared infrastructure and activities.
- [ ] Separate physical capacity, legal feasibility, approval pathways, infrastructure barriers, policy alignment and regional connectivity. Unknown essential requirements remain flagged; ecological score cannot override legal barriers.
- [ ] Model water, wastewater, access, emergency routes, utilities and costs using sourced estimates/ranges; no invented prices. Evaluate deed restrictions, covenants, title and easements as unknown until verified.
- [ ] Cooperative ownership, land trusts, ground leases, tenancy-in-common, parcel assembly and adaptive reuse; ownership does not imply zoning permission.
- [ ] Public regional networks: farms, intentional communities, food co-ops, markets, natural builders, skilled trades, education, healthcare, jobs, broadband, transit and services. No private profiling or demographic inference.
- Acceptance: physical capacity exceeding legal limit, missing septic capacity, conflicting essential constraints, source-backed cost sensitivity.

### P08 — Optimization and preliminary design
- [ ] Activity-specific suitability maps and candidate layouts for homes, gardens, orchards, ponds, roads, solar and conservation.
- [ ] Spatial indexing (R-tree), computational geometry, connected components, Voronoi/Delaunay, gradient fields, discrete exterior calculus, graph routing (A*/Dijkstra), constraint satisfaction and mixed-integer optimization; use Pareto trade-offs and uncertainty simulations only with defensible inputs.
- [ ] Separate hard legal/physical constraints from preferences; report infeasibility and alternatives, not fabricated solutions.
- Acceptance: known feasible/infeasible layouts, non-overlap, setbacks, access connectivity, deterministic seeds and independent geometric validation.

### P09 — Discovery and cross-tool integration
- [ ] Zoning-first search by scenario, district and ordinance precedent independently of listings; connect districts to official maps and parcels where licensed.
- [ ] Integrate with Property Finder cards, map, comparison, filters and saved searches; retain unknowns and existing Boolean compatibility as legacy screening.
- [ ] Portable exchange with Terrain Explorer, Sacred Geometry Studio, Hex Grid Designer and PermaSurvey; stable plant/structure IDs and coordinate alignment; optional drone-derived orthophotos/3D models.
- Acceptance: cross-tool round-trip, aligned layers, legacy saved searches and browser regression tests.

### P10 — Reports and release quality
- [ ] One-click parcel analysis and export: map, 3D terrain, environmental layers, constraints, capacity, evidence-linked zoning, contacts, approval pathways, preliminary layouts and due diligence questions.
- [ ] PDF/CSV and portable project exports; source citations, data age, confidence, missing data, assumptions and limitations.
- [ ] Unit/integration/browser tests, reproducible fixtures, live provider smoke tests where authorized, dependency/license review, privacy/security checks, performance and accessibility budgets.
- [ ] Keep AGENTS.md research contract, full configured query and freshness gate intact; run tests and build, apply the full gate to research changes under the change policy and obtain maintainer review before merge. Never stamp research as fresh without actual evidence.
- Acceptance: complete end-to-end pilot report with reproducible provenance and honest unresolved issues; no claim of legal approval or survey accuracy.

## GIS resource catalog
Candidate sources, not verified integrations. Confirm current endpoints, licensing, coverage, accuracy and terms before enabling each adapter. Prefer official county data; statewide Michigan parcel access/redistribution must be checked rather than assumed.

| Resource | Purpose |
|---|---|
| [ArcGIS Parcel Fabric query tutorial](https://developers.arcgis.com/python/latest/guide/part4-query-parcels/) | Parcel polygons, lines, records and history where available |
| [ArcGIS REST API](https://developers.arcgis.com/rest/) | Public authorized feature services and spatial queries |
| [Michigan tax parcel directory](https://www.michigan.gov/dtmb/services/maps/mgf-data-hub/boundaries-and-mgf/tax-parcels) | County parcel source discovery |
| [Michigan GIS Open Data](https://gis-michigan.opendata.arcgis.com/) | State layers and service discovery |
| [US Census Geocoder](https://geocoding.geo.census.gov/) | Address candidates, not parcel proof |
| [TIGERweb](https://tigerweb.geo.census.gov/) | Administrative boundaries and locality context |
| [USGS National Map / 3DEP](https://apps.nationalmap.gov/downloader/) | DEM, LiDAR, topography and hydrography |
| [USDA Web Soil Survey](https://websoilsurvey.nrcs.usda.gov/) | SSURGO soils and interpretations |
| [NRCS Soil Data Access](https://sdmdataaccess.nrcs.usda.gov/) | Automated soil queries |
| [FEMA Flood Map Service](https://msc.fema.gov/) | Flood hazard screening |
| [USFWS National Wetlands Inventory](https://www.fws.gov/program/national-wetlands-inventory) | Wetland screening, not jurisdictional determination |
| [Michigan EGLE maps/data](https://www.michigan.gov/egle/maps-data) | Environmental constraints and water |
| [OpenStreetMap](https://www.openstreetmap.org/) | Roads, paths and infrastructure; honor ODbL and tile policy |
| [Overture Maps](https://overturemaps.org/) | Building footprints and transportation |
| [NASA POWER](https://power.larc.nasa.gov/) | Climate and solar inputs |
| [NOAA NCEI](https://www.ncei.noaa.gov/) | Historical weather |
| [PRISM](https://prism.oregonstate.edu/) | Climate grids |
| [USDA NAIP](https://www.fsa.usda.gov/resources/programs/national-agricultural-imagery-program) | Aerial imagery |
| [Copernicus Data Space](https://dataspace.copernicus.eu/) | Sentinel-2 multispectral imagery |
| [MRLC/NLCD](https://www.mrlc.gov/) | Land cover and change |
| Official municipal zoning maps, adopted ordinances, master plans and public meeting records | Parcel-specific regulatory evidence |
| [Michigan PUD statute](https://www.legislature.mi.gov/Laws/MCL?objectName=MCL-125-3503) | State framework, not parcel approval |

## Candidate open-source stack
[GDAL](https://gdal.org/), [GeoPandas](https://geopandas.org/), [Shapely](https://shapely.readthedocs.io/), [PROJ](https://proj.org/), [Rasterio](https://rasterio.readthedocs.io/), [WhiteboxTools](https://www.whiteboxgeo.com/), [GRASS GIS](https://grass.osgeo.org/), [PostGIS](https://postgis.net/), [DuckDB Spatial](https://duckdb.org/docs/stable/core_extensions/spatial/overview), [SciPy](https://scipy.org/), [OR-Tools](https://developers.google.com/optimization), [Z3](https://github.com/Z3Prover/z3), [Turf.js](https://turfjs.org/), [MapLibre](https://maplibre.org/), [CesiumJS](https://cesium.com/platform/cesiumjs/). Retain Leaflet unless migration is justified. Verify licenses and optional dependency boundaries; no paid ArcGIS runtime required for authorized REST access.

## Architecture and safeguards
Resolver → provider adapters → normalized parcel/evidence store → geometry, terrain, ecology, regulatory, economic and optimization modules → scenario evaluator → existing atlas and portable exports. Local-first processing where feasible; static demo uses precomputed licensed outputs, never embedded secrets. Manual engineering roles: data acquisition, GIS/math, regulatory evidence, integration and validation; these are proposed responsibilities, not approved ownership or independent agent execution.

GIS cannot establish surveyed boundaries, title restrictions, legal access, wetland jurisdiction, septic suitability, well yield, contamination, final zoning interpretation, engineering feasibility or actual utility costs. Require appropriate professional/authority review and field verification. Screening is not a permit, survey or guarantee. Do not publish private owner information or contact anyone without authorization.
