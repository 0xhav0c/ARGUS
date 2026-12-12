/**
 * Geo-resolver expansion regression tests.
 *
 * Two defects are covered:
 *
 * 1. Missing / colliding place names. The location table had no
 *    'british columbia' key, so the text "British Columbia" matched the
 *    shorter generic key 'british' and resolved to the United Kingdom.
 *    Canada coverage in general stopped at Ottawa: no other Canadian
 *    city, and no province or territory, existed in the table, so items
 *    naming them were dropped at the geo gate (resolveLocation -> null)
 *    or plotted on Ottawa.
 *
 * 2. Substring collisions. Matching was a single raw `includes` pass,
 *    so a key that only matched inside a longer word could outrank a
 *    genuine whole-word place name elsewhere in the same text.
 *    resolveLocation now tries whole-word matches first (longest key
 *    wins, as before) and only then falls back to the legacy substring
 *    pass, so inflected forms (demonym plurals etc.) resolve exactly
 *    as they did before.
 *
 * v2 (Canada edition) adds: comprehensive Canadian coverage in every
 * province and territory, deliberate duplicate-name compound keys
 * (London, Ontario; Sydney, Nova Scotia; Saint John vs St. John's),
 * and a renderer land-box check proving every Canadian coordinate —
 * including Atlantic Canada and Labrador, which fell in a gap between
 * the Canada and US boxes in v1 — is inside a GlobeOverlays land box
 * and outside its water-exclusion zones (with the renderer's own
 * near-coast exception replicated).
 *
 * geo-resolver.ts is a pure module (no Electron/database imports), so
 * unlike the source-check tests used for the cache/feed fixes, these
 * tests exercise resolveLocation() directly. Coordinates are asserted
 * with a tolerance just above the resolver's deterministic jitter for
 * the entry type (city ±0.005°, org ±0.003°, country ±0.02°,
 * region ±0.04°).
 */
import { describe, it, expect } from 'vitest'
import * as fs from 'fs'
import * as path from 'path'
import { resolveLocation } from '../main/services/geo-resolver'

const CITY = 0.006
const COUNTRY = 0.021
const REGION = 0.041

function expectPlace(
  text: string,
  name: string,
  lat: number,
  lng: number,
  tol: number
) {
  const res = resolveLocation(text)
  expect(res, `expected "${text}" to resolve`).not.toBeNull()
  expect(res!.country).toBe(name)
  expect(Math.abs(res!.latitude - lat)).toBeLessThanOrEqual(tol)
  expect(Math.abs(res!.longitude - lng)).toBeLessThanOrEqual(tol)
}

describe('Substring collision: British Columbia is not the United Kingdom', () => {
  it('resolves "British Columbia" to British Columbia, Canada', () => {
    expectPlace(
      'Wildfire crews in British Columbia evacuate two communities',
      'British Columbia',
      53.73,
      -127.0,
      REGION
    )
  })

  it('still resolves "British Columbia, Canada" to British Columbia', () => {
    expectPlace(
      'British Columbia, Canada: province declares state of emergency',
      'British Columbia',
      53.73,
      -127.0,
      REGION
    )
  })

  it('leaves genuine UK references unchanged', () => {
    // 'british' (7 chars) still outranks 'london' (6) as before; both
    // point at London coordinates, and the name stays United Kingdom.
    expectPlace(
      'British prime minister speaks in London',
      'United Kingdom',
      51.51,
      -0.13,
      COUNTRY
    )
    expectPlace('London markets rally at the open', 'London', 51.51, -0.13, CITY)
  })
})

describe('Whole-word pass beats substring-only matches', () => {
  it('a whole-word place beats a longer key matched inside another word', () => {
    // Legacy behaviour: 'european' (8 chars) substring-matches inside
    // "Europeans" and outranks 'chad'. Whole-word pass: only 'chad'
    // is a genuine whole-word match.
    expectPlace('Europeans arrive in Chad for talks', 'Chad', 12.13, 15.05, COUNTRY)
  })

  it('demonym plurals still resolve via the substring fallback', () => {
    expectPlace('Russians vote in regional elections', 'Russia', 55.75, 37.62, COUNTRY)
  })

  it('returns null when no location is present', () => {
    expect(resolveLocation('Local high school team wins championship game on Friday')).toBeNull()
    expect(resolveLocation('')).toBeNull()
  })
})

describe('Canadian provinces and territories now resolve', () => {
  it('Alberta', () => {
    expectPlace('Flooding across Alberta forces evacuations', 'Alberta', 53.55, -113.49, REGION)
  })

  it('Newfoundland and Labrador (long name beats its own prefix)', () => {
    expectPlace(
      'Newfoundland and Labrador declares a public health emergency',
      'Newfoundland and Labrador',
      47.56,
      -52.71,
      REGION
    )
  })

  it('Quebec City resolves as the city, not just the province', () => {
    expectPlace('Quebec City council approves new budget', 'Quebec City', 46.81, -71.21, CITY)
  })

  it('Nunavut', () => {
    expectPlace('Blizzard warning issued for Nunavut communities', 'Nunavut', 63.75, -68.52, REGION)
  })
})

describe('Added cities resolve to their coordinates', () => {
  const cities: Array<[string, string, number, number]> = [
    ['Vancouver port workers reach tentative deal', 'Vancouver', 49.28, -123.12],
    ['Surrey council approves new transit plan', 'Surrey', 49.19, -122.85],
    ['Kelowna airport resumes flights after smoke clears', 'Kelowna', 49.89, -119.5],
    ['Victoria ferry service disrupted by high winds', 'Victoria', 48.43, -123.37],
    ['Toronto mayor announces housing plan', 'Toronto', 43.65, -79.38],
    ['Montreal festival draws record crowds', 'Montreal', 45.5, -73.57],
    ['Calgary energy summit opens downtown', 'Calgary', 51.05, -114.07],
    ['Seattle tech layoffs continue into the new year', 'Seattle', 47.61, -122.33],
    ['Sydney harbour bridge closed for maintenance', 'Sydney', -33.87, 151.21],
    ['Athens heatwave prompts cooling centres', 'Athens', 37.98, 23.73],
    ['Manila typhoon makes landfall overnight', 'Manila', 14.6, 120.98],
  ]

  for (const [text, name, lat, lng] of cities) {
    it(name, () => {
      expectPlace(text, name, lat, lng, CITY)
    })
  }
})

describe('Pre-existing resolutions are unchanged', () => {
  it('Ottawa', () => {
    expectPlace('Ottawa mayor announces transit funding', 'Ottawa', 45.42, -75.7, CITY)
  })

  it('Canada still falls back to Ottawa coordinates', () => {
    expectPlace('Canada announces new sanctions package', 'Canada', 45.42, -75.7, COUNTRY)
  })

  it('Moscow', () => {
    expectPlace('Moscow denies involvement in the incident', 'Moscow', 55.76, 37.62, CITY)
  })

  it('Kyiv', () => {
    expectPlace('Kyiv reports overnight missile strikes', 'Kyiv', 50.45, 30.52, CITY)
  })

  it('Paris', () => {
    expectPlace('Paris hosts emergency climate summit', 'Paris', 48.86, 2.35, CITY)
  })
})


describe('Canada v2: additional cities in every province and territory', () => {
  const cities: Array<[string, string, number, number]> = [
    // British Columbia
    ['Coquitlam council approves new housing plan', 'Coquitlam', 49.28, -122.79],
    ['Prince Rupert port expands container capacity', 'Prince Rupert', 54.32, -130.32],
    ['Whistler resort opens for the ski season', 'Whistler', 50.12, -122.96],
    // Alberta
    ['Red Deer hospital announces expansion', 'Red Deer', 52.27, -113.81],
    ['Fort McMurray wildfire risk rises with hot weather', 'Fort McMurray', 56.73, -111.38],
    ['Banff national park limits visitor numbers', 'Banff', 51.18, -115.57],
    // Saskatchewan
    ['Prince Albert bridge repairs begin this week', 'Prince Albert', 53.2, -105.75],
    ['Moose Jaw festival draws visitors downtown', 'Moose Jaw', 50.39, -105.53],
    ['Yorkton grain terminal ships record load', 'Yorkton', 51.21, -102.46],
    // Manitoba
    ['Brandon winter fair opens to large crowds', 'Brandon', 49.85, -99.95],
    ['Thompson mine announces new hiring round', 'Thompson', 55.74, -97.86],
    ['Churchill polar bear season opens on the bay', 'Churchill', 58.77, -94.17],
    // Ontario
    ['Guelph university expands research campus', 'Guelph', 43.54, -80.25],
    ['Kingston ferry service adds summer sailings', 'Kingston', 44.23, -76.48],
    ['Barrie waterfront project moves ahead', 'Barrie', 44.39, -79.69],
    ['Sudbury mine rescue team wins regional title', 'Sudbury', 46.49, -81.01],
    ['Niagara Falls tourism numbers climb this summer', 'Niagara Falls', 43.09, -79.08],
    // Quebec
    ['Laval transit plan adds new bus routes', 'Laval', 45.56, -73.71],
    ['Sherbrooke hospital opens new wing', 'Sherbrooke', 45.4, -71.89],
    ['Lévis shipyard wins new contract', 'Lévis', 46.8, -71.18],
    ['Trois-Rivieres port receives cargo shipment', 'Trois-Rivières', 46.34, -72.54],
    ['Saguenay river cruise season begins', 'Saguenay', 48.43, -71.07],
    // New Brunswick
    ['Moncton council approves downtown arena repairs', 'Moncton', 46.09, -64.78],
    ['Bathurst pulp mill restarts production line', 'Bathurst', 47.62, -65.65],
    ['Miramichi salmon festival returns this year', 'Miramichi', 47.03, -65.5],
    // Nova Scotia
    ['Truro tidal bore attracts weekend visitors', 'Truro', 45.36, -63.28],
    ['Yarmouth ferry resumes seasonal service', 'Yarmouth', 43.84, -66.12],
    ['Glace Bay museum reopens after renovations', 'Glace Bay', 46.2, -59.96],
    // Prince Edward Island
    ['Summerside harbour dredging project begins', 'Summerside', 46.39, -63.79],
    // Newfoundland and Labrador
    ['Corner Brook paper mill announces maintenance shutdown', 'Corner Brook', 48.95, -57.95],
    ['Gander airport handles diverted transatlantic flights', 'Gander', 48.94, -54.61],
    ['Happy Valley-Goose Bay base hosts exercise', 'Happy Valley-Goose Bay', 53.31, -60.33],
    ['Labrador City iron ore shipments increase', 'Labrador City', 52.94, -66.92],
    // Yukon
    ['Dawson City gold rush festival begins', 'Dawson City', 64.06, -139.43],
    ['Watson Lake highway crews clear spring flooding', 'Watson Lake', 60.06, -128.71],
    // Northwest Territories
    ['Inuvik satellite station receives new data', 'Inuvik', 68.36, -133.55],
    ['Hay River barge season opens for northern resupply', 'Hay River', 60.82, -115.79],
    ['Tuktoyaktuk road traffic increases this summer', 'Tuktoyaktuk', 69.44, -133.03],
    // Nunavut
    ['Rankin Inlet hamlet council meets on housing', 'Rankin Inlet', 62.81, -92.09],
    ['Arviat hunters report early ice formation', 'Arviat', 61.11, -94.06],
    ['Cambridge Bay research station opens for the season', 'Cambridge Bay', 69.12, -105.05],
  ]

  for (const [text, name, lat, lng] of cities) {
    it(name, () => {
      expectPlace(text, name, lat, lng, CITY)
    })
  }
})

describe('Canada v2: duplicate names handled deliberately', () => {
  it('"London, Ontario" resolves to London, Ontario — not London, UK', () => {
    expectPlace('Flood warning issued for London, Ontario after heavy rain', 'London, Ontario', 42.98, -81.25, CITY)
  })

  it('"London, Canada" resolves to London, Ontario', () => {
    expectPlace('London, Canada: mayor unveils transit plan', 'London, Ontario', 42.98, -81.25, CITY)
  })

  it('"London Ontario" (no comma) resolves to London, Ontario', () => {
    expectPlace('London Ontario council debates budget', 'London, Ontario', 42.98, -81.25, CITY)
  })

  it('"Sydney, Nova Scotia" resolves to Sydney, NS — bare Sydney stays Australia', () => {
    expectPlace('Ferry terminal in Sydney, Nova Scotia reopens', 'Sydney, Nova Scotia', 46.14, -60.19, CITY)
    expectPlace('Sydney harbour bridge closed for maintenance', 'Sydney', -33.87, 151.21, CITY)
  })

  it('"Saint John, New Brunswick" resolves to Saint John, NB', () => {
    expectPlace('Saint John, New Brunswick: port reopens after storm', 'Saint John', 45.27, -66.06, CITY)
  })

  it('bare "Saint John" resolves to Saint John, NB', () => {
    expectPlace('Saint John council approves harbour funding', 'Saint John', 45.27, -66.06, CITY)
  })

  it('"St. John\'s" still resolves to St. John\'s, Newfoundland — a different place', () => {
    expectPlace("St. John's council approves snow clearing budget", "St. John's", 47.56, -52.71, CITY)
  })

  it('"Delta, BC" resolves via compound; no bare delta key exists', () => {
    expectPlace('Delta, BC: council debates farmland housing', 'Delta', 49.08, -122.99, CITY)
  })

  it('"Richmond Hill" resolves to the Ontario city, not Richmond, BC', () => {
    expectPlace('Richmond Hill council approves new community centre', 'Richmond Hill', 43.88, -79.44, CITY)
  })
})

describe('Canada v2: Atlantic Canada resolves AND falls inside a renderer land box', () => {
  // GlobeOverlays.tsx is a renderer component importing React/Cesium
  // types, so importing isLikelyOnLand into vitest is fragile. Instead
  // this parses the LAND_BOXES / WATER_ZONES literals out of the real
  // source file and replicates isLikelyOnLand's logic (land box, then
  // water exclusion with its ~2-degree near-coast exception) exactly.
  const globeSrc = fs.readFileSync(
    path.resolve(__dirname, '../renderer/components/globe/GlobeOverlays.tsx'),
    'utf-8'
  )

  function parseBoxes(constName: string): Array<[number, number, number, number]> {
    const block = globeSrc.split(`const ${constName} = [`)[1].split(']')[0]
    const re = /minLat: ([\d.-]+), maxLat: ([\d.-]+), minLng: ([\d.-]+), maxLng: ([\d.-]+)/g
    const boxes: Array<[number, number, number, number]> = []
    let m: RegExpExecArray | null
    while ((m = re.exec(block)) !== null) {
      boxes.push([Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])])
    }
    return boxes
  }

  const LAND = parseBoxes('LAND_BOXES')
  const WATER = parseBoxes('WATER_ZONES')

  function isOnLand(lat: number, lng: number): boolean {
    const inBox = (b: [number, number, number, number]) =>
      lat >= b[0] && lat <= b[1] && lng >= b[2] && lng <= b[3]
    if (!LAND.some(inBox)) return false
    if (WATER.some(inBox)) {
      return LAND.some((b) => {
        if (!inBox(b)) return false
        const distToEdge = Math.min(lat - b[0], b[1] - lat, lng - b[2], b[3] - lng)
        return distToEdge < 2
      })
    }
    return true
  }

  it('the renderer now has Atlantic Canada and Labrador boxes', () => {
    expect(LAND).toContainEqual([43, 52, -67, -52])
    expect(LAND).toContainEqual([52, 60, -67, -52])
  })

  const atlantic: Array<[string, string, number, number]> = [
    ['Halifax waterfront festival opens', 'Halifax', 44.65, -63.57],
    ['Charlottetown council approves harbour plan', 'Charlottetown', 46.24, -63.13],
    ["St. John's harbour reopens after ice clears", "St. John's", 47.56, -52.71],
    ['Saint John port reopens after storm', 'Saint John', 45.27, -66.06],
    ['Moncton council approves downtown arena repairs', 'Moncton', 46.09, -64.78],
    ['Ferry terminal in Sydney, Nova Scotia reopens', 'Sydney, Nova Scotia', 46.14, -60.19],
    ['Corner Brook paper mill announces maintenance shutdown', 'Corner Brook', 48.95, -57.95],
    ['Happy Valley-Goose Bay base hosts exercise', 'Happy Valley-Goose Bay', 53.31, -60.33],
  ]

  for (const [text, name, lat, lng] of atlantic) {
    it(`${name} resolves and is on land`, () => {
      expectPlace(text, name, lat, lng, CITY)
      expect(isOnLand(lat, lng)).toBe(true)
    })
  }

  it('every Canadian entry in the resolver table is on land', () => {
    const src = fs.readFileSync(
      path.resolve(__dirname, '../main/services/geo-resolver.ts'),
      'utf-8'
    )
    const section = src.split('Canadian provinces & territories')[1].split('Turkish cities')[0]
    const entryRe = /\{ lat: ([\d.-]+), lng: ([\d.-]+), name: ('[^']+'|"[^"]+")/g
    let m: RegExpExecArray | null
    let count = 0
    const offLand: string[] = []
    while ((m = entryRe.exec(section)) !== null) {
      count++
      if (!isOnLand(Number(m[1]), Number(m[2]))) offLand.push(`${m[3]} (${m[1]}, ${m[2]})`)
    }
    expect(count).toBeGreaterThanOrEqual(170)
    expect(offLand).toEqual([])
  })
})

describe('Location table hygiene', () => {
  const src = fs.readFileSync(
    path.resolve(__dirname, '../main/services/geo-resolver.ts'),
    'utf-8'
  )

  it('has a british columbia key', () => {
    expect(src).toContain("'british columbia':")
  })

  it('has no bare bc key (would substring-match everywhere)', () => {
    expect(src).not.toMatch(/'bc':\s*\{/)
  })

  it('has no bare delta or york key (generic / substring hazards)', () => {
    expect(src).not.toMatch(/'delta':\s*\{/)
    expect(src).not.toMatch(/'york':\s*\{/)
  })

  it('keeps the british -> United Kingdom entry for genuine UK text', () => {
    expect(src).toMatch(/'british':\s*\{\s*lat: 51\.51, lng: -0\.13, name: 'United Kingdom'/)
  })
})
