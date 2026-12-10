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

const TYPES = ["car", "mpv", "truck"]; // sedans/coupes, SUVs/minivans, pickups
const cache = new Map<string, Promise<string[]>>();

type VpicModel = { Make_Name: string; Model_Name: string };

export function fetchModels(year: string, make: string): Promise<string[]> {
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
          .then((d: { Results?: VpicModel[] }) => d.Results ?? [])
          .catch(() => [] as VpicModel[]),
      ),
    ).then((lists) => {
      const names = new Set<string>();
      for (const r of lists.flat()) {
        // the API matches makes by substring ("Ford" also returns "Bradford")
        if (r.Make_Name.toLowerCase() !== make.toLowerCase()) continue;
        const name = r.Model_Name.trim();
        if (/^[A-Za-z0-9]/.test(name)) names.add(name);
      }
      const models = [...names].sort((a, b) => a.localeCompare(b));
      if (!models.length) cache.delete(key); // retry next time
      return models;
    });
    cache.set(key, hit);
  }
  return hit;
}
