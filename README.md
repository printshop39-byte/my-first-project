# MAP ZONE – गाव नकाशा, गट वर्तुळ व Zone तपासणी tool

महाराष्ट्रातील कोणत्याही गावाचा Mahabhumi DXF नकाशा satellite वर बसवणे, गट निवडून व्यास/त्रिज्या वर्तुळ काढणे,
वर्तुळात / हद्दीपासून ठराविक अंतरात येणारे गट, आणि Zone / PWD / सिंचन / MSETCL अंतरे काढणे – आणि scale वर print.

Live: https://raw.githack.com/printshop39-byte/my-first-project/malagewadi-map/index.html

## Folder रचना
| Folder | काय आहे |
|---|---|
| `web/index.html` | पूर्ण app (एकच file – Leaflet, data, tool सगळे आत). Chrome/Edge मध्ये उघडा. |
| `web/src/` | app मधील code चे भाग (वेगळे वाचायला/बदलायला): `tool_geo.js` (geometry, UTM, Kruti Dev→Unicode), `tool_main.js` (गट/वर्तुळ tool + DXF upload + georeference + export), `layers_village.js` (शिये/बावडा layers), `print_addon*.js` (scale print, PDF, high-res JPG) |
| `pipeline/` | नवीन गावासाठी data तयार करणारे Python scripts |
| `data/` | DXF, transform (fit) files, गट polygons, layer data |
| `output/` | pipeline चे DXF / KMZ outputs |

## नवीन गाव जोडण्याची पद्धत (A→Z)
1. **DXF**: Mahabhumi गाव नकाशा DXF `data/` मध्ये ठेवा.
2. **जागेवर बसवणे**: app मध्ये "📂 दुसरे गाव जोडा" → DXF → शोधा व ठेवा → Control points (2–4) → ✔ पूर्ण.
   किंवा आपोआप: `python pipeline/fitlocal.py data/<गाव>.dxf <lat> <lng> <scale>` (OSM रस्त्यांशी जुळवते → `data/<गाव>.dxf.fit.json`).
3. **OSM data**: `pipeline/osm_fetch.js` browser console मध्ये चालवा (BBOX बदला) → `data/osm_full.json`.
4. **Bhuvan**: `BBOX=lon0,lat0,lon1,lat1 GRID=25 python pipeline/bhuvan_harvest.py mmi:MH_ROAD_NETWORK_Q4_2022 data/mmi_roads.json`
   आणि `... basemap:MH_LULC data/lulc.geojson` (रस्ते वर्ग NH/SH/MDR + वन/वस्ती).
5. **Contours**: Copernicus DEM tile `data/cop.tif` → `python pipeline/contours.py lon0 lat0 lon1 lat1`.
6. **Layers**: `kop_build.py` (VILL मध्ये गाव जोडा) → `kop_layers.py` → `data/layers_D2.json` (HTML मध्ये `const D2=`).
7. **Outputs**: `kop_out.py` → `output/*_UTM43N_All_Layers.dxf` + `*_GoogleEarth.kmz`.

## Kolhapur Regional Plan – Proposed Land Use (PLU)
- स्रोत: `plu-final-5-2_-18.dxf` (357 MB, 118 layers, स्वतःचे coordinates).
- Georeference: DXF चे NH/SH/जिल्हा रस्ते OSM रस्त्यांशी (कोल्हापूर) व SH130/MDR (मालगेवाडी) जुळवले → एक global transform (scale 0.99996, rotation 0.49°); `data/plu_transform.json`. दोन भागांतील फरक < 10 m; RP नकाशा 1:50k असल्याने अचूकता ±50–200 m.
- Layers: गावठाण, बागायत, वन, Regional Park, WWF पट्टा, command area, नगरपरिषद, MIDC, जलाशय/तलाव/नदी, Urban/Rural complex, growth centre, रस्ते, रेल्वे (प्रस्तावित), कालवे, gas pipeline, eco-sensitive/देवराई/भूस्खलन खुणा.
- Slope layers DXF मध्ये चुकीच्या origin वर आहेत → वगळले (DEM वरून काढता येतील).
- Pipeline: `pipeline/plu/convert*.py`, `fitroads.py`, `plu_out.py`; web: `web/src/layers_plu.js`.

## Zone / नियम (सध्या वापरलेले)
- NH/SH: Building line 40 m, Control line 75 m (मध्यरेषेपासून) – PWD circular.
- Yellow: गावठाणापासून 200 m (indicative), Green: उरलेले शेती क्षेत्र (indicative) – फक्त ग्रामीण गावांसाठी; महापालिका हद्दीत DP लागू.
- नदीकाठ 50 m (indicative); पूर-प्रवण = DEM वरून नदी पातळीपासून 0–5 / 5–10 m (indicative) – अधिकृत: जलसंपदा blue/red line.
- वीज RoW (indicative): 400 kV 52 m, 220 kV 35 m, 110 kV 22 m – UDCPR 3.1.2 तपासा.
- वन/वस्ती: NRSC LULC 1:50k (land cover, कायदेशीर हद्द नव्हे). ESA: MoEFCC Western Ghats draft यादी.

## पुढचे काम (Roadmap)
- [ ] Phase 3: नवीन गाव upload होताच OSM/Bhuvan/DEM layers browser मधूनच आपोआप
- [ ] MDR/ODR building/control line नियम (PWD notification) जोडणे
- [ ] Supabase (PrintsHubh.shop) मध्ये गावे/projects साठवणे, login, report शुल्क
- [ ] Report (PDF/Docs) आपोआप – गट, वर्तुळ, zone तक्ता
