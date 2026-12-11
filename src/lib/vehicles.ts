// Year → Make → Model data for the auto detailing form.
// Models come from NHTSA's free public vPIC API (no key, CORS open).

export const NOT_SURE = "Not sure";
export const OTHER_MAKE = "__other";

export function vehicleYears(): string[] {
  const last = new Date().getFullYear() + 1;
  const years: string[] = [];
  for (let y = last; y >= 1990; y--) years.push(String(y));
  return years;
}

// Brands most often seen in the US, alphabetical. Anything else: "Other".
export const VEHICLE_MAKES = [
  "Acura", "Alfa Romeo", "Audi", "BMW", "Buick", "Cadillac", "Chevrolet",
  "Chrysler", "Dodge", "Fiat", "Ford", "Genesis", "GMC", "Honda", "Hyundai",
  "Infiniti", "Jaguar", "Jeep", "Kia", "Land Rover", "Lexus", "Lincoln",
  "Lucid", "Maserati", "Mazda", "Mercedes-Benz", "Mini", "Mitsubishi",
  "Nissan", "Polestar", "Porsche", "Ram", "Rivian", "Subaru", "Tesla",
  "Toyota", "Volkswagen", "Volvo",
];

const TYPES = ["car", "mpv", "truck"] as const; // sedans/coupes, SUVs/minivans, pickups/vans
export type NhtsaType = (typeof TYPES)[number];
export type VehicleModel = { name: string; type: NhtsaType };

const RANK: Record<NhtsaType, number> = { car: 0, mpv: 1, truck: 2 };
const cache = new Map<string, Promise<VehicleModel[]>>();

type VpicModel = { Make_Name: string; Model_Name: string };

export function fetchModels(year: string, make: string): Promise<VehicleModel[]> {
  const key = `${year}|${make}`;
  let hit = cache.get(key);
  if (!hit) {
    hit = Promise.all(
      TYPES.map((t) =>
        fetch(
          `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/${encodeURIComponent(
            make,
          )}/modelyear/${year}/vehicletype/${t}?format=json`,
        )
          .then((r) => (r.ok ? r.json() : { Results: [] }))
          .then((d: { Results?: VpicModel[] }) =>
            (d.Results ?? []).map((r) => ({ ...r, type: t })),
          )
          .catch(() => [] as (VpicModel & { type: NhtsaType })[]),
      ),
    ).then((lists) => {
      const byName = new Map<string, NhtsaType>();
      for (const r of lists.flat()) {
        // the API matches makes by substring ("Ford" also returns "Bradford")
        if (r.Make_Name.toLowerCase() !== make.toLowerCase()) continue;
        const name = r.Model_Name.trim();
        if (!/^[A-Za-z0-9]/.test(name)) continue;
        const prev = byName.get(name);
        if (!prev || RANK[r.type] > RANK[prev]) byName.set(name, r.type);
      }
      const models = [...byName]
        .map(([name, type]) => ({ name, type }))
        .sort((a, b) => a.name.localeCompare(b.name));
      if (!models.length) cache.delete(key); // retry next time
      return models;
    });
    cache.set(key, hit);
  }
  return hit;
}

// ---- Vehicle type for pricing -------------------------------------------
// Matches the AUTO_VEHICLES names in auto-quiz-pricing.ts. Lists are matched
// against the start of the model name, case-insensitive. Anything not listed
// falls back to NHTSA's type (car → sedan, SUV/minivan → compact SUV,
// truck → pickup). The customer can always change it on the next step.

const PICKUPS = [
  "f-1", "f-2", "f-3", "f-4", "f-5", "silverado", "sierra", "1500", "2500", "3500",
  "tacoma", "tundra", "ranger", "colorado", "canyon", "frontier", "titan",
  "ridgeline", "gladiator", "maverick", "santa cruz", "cybertruck", "r1t",
  "lightning", "avalanche", "hilux", "dakota",
];
const VANS = [
  "transit", "e-150", "e-250", "e-350", "e-450", "express", "savana", "promaster",
  "sprinter", "metris", "nv", "nv200", "city express", "econoline",
];
const FULL_SIZE = [
  // minivans
  "sienna", "odyssey", "pacifica", "carnival", "grand caravan", "caravan",
  "voyager", "quest", "sedona", "town & country", "town and country",
  // 3-row / full-size SUVs
  "tahoe", "suburban", "yukon", "escalade", "expedition", "navigator", "sequoia",
  "land cruiser", "armada", "qx80", "qx60", "gx", "lx", "highlander",
  "grand highlander", "pilot", "explorer", "traverse", "telluride", "palisade",
  "atlas", "durango", "grand cherokee l", "4runner", "ascent", "enclave",
  "acadia", "aviator", "x5", "x6", "x7", "gle", "gls", "g-class", "q7", "q8",
  "xc90", "model x", "r1s", "pathfinder", "cx-9", "cx-90", "wagoneer",
  "grand wagoneer", "mdx", "range rover", "defender", "discovery", "cayenne",
  "ev9", "id. buzz", "hummer ev", "bronco",
];
const COUPES = [
  "mustang", "camaro", "corvette", "challenger", "86", "gr86", "brz", "mx-5",
  "miata", "supra", "370z", "z", "911", "718", "boxster", "cayman",
  "beetle", "fr-s", "tc", "rc", "m2", "m4", "2 series", "4 series", "tt",
];

// Names that would otherwise hit a list above with the wrong size.
const COMPACT_SUVS = [
  "bronco sport", "mustang mach-e", "atlas cross sport", "range rover evoque",
  "range rover velar", "discovery sport",
];

function startsWithAny(model: string, list: string[]) {
  const m = model.toLowerCase();
  return list.some((k) => m === k || m.startsWith(k + " ") || m.startsWith(k + "-") || (k.length > 3 && m.startsWith(k)));
}

export function guessVehicleType(model: string, type: NhtsaType | undefined): string | null {
  if (!model || model === NOT_SURE) return null;
  if (startsWithAny(model, COMPACT_SUVS)) return "Compact SUV";
  if (startsWithAny(model, VANS)) return "Cargo Van";
  if (startsWithAny(model, PICKUPS)) return "Pickup Truck";
  if (startsWithAny(model, FULL_SIZE)) return "Full-Size SUV / Minivan";
  if (startsWithAny(model, COUPES)) return "Two-Door Car";
  if (type === "truck") return "Pickup Truck";
  if (type === "mpv") return "Compact SUV";
  if (type === "car") return "Four-Door Sedan";
  return null;
}
