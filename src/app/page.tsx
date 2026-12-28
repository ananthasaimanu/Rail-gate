"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Bookmark, MapPin, Navigation, Search, TrainFront, TriangleAlert } from "lucide-react";
import { DEMO_GATES } from "@/lib/demo-data";
import { STATUS_LABELS, type Gate, type Status } from "@/lib/model";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const BOOKMARKS_KEY = "railgate-bookmarks";

const STATUS_STYLES: Record<Status, string> = {
  open: "bg-emerald-100 text-emerald-900 border-emerald-300",
  closed: "bg-red-100 text-red-900 border-red-300",
  likely: "bg-amber-100 text-amber-900 border-amber-300",
  unknown: "bg-slate-200 text-slate-800 border-slate-300",
};

const STATUS_DOT: Record<Status, string> = {
  open: "bg-emerald-600",
  closed: "bg-red-600",
  likely: "bg-amber-500",
  unknown: "bg-slate-500",
};

function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLon = toRad(bLon - aLon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

// Bookmarks live in localStorage (an external store). useSyncExternalStore
// reads them without a hydration mismatch and without setState-in-effect.
const EMPTY_BOOKMARKS = new Set<string>();
let bookmarksRaw: string | null = null;
let bookmarksCache: Set<string> = EMPTY_BOOKMARKS;
const bookmarkListeners = new Set<() => void>();

function subscribeBookmarks(onStoreChange: () => void) {
  bookmarkListeners.add(onStoreChange);
  return () => {
    bookmarkListeners.delete(onStoreChange);
  };
}

function getBookmarksSnapshot(): Set<string> {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(BOOKMARKS_KEY);
  } catch {
    raw = null;
  }
  if (raw !== bookmarksRaw) {
    bookmarksRaw = raw;
    try {
      bookmarksCache = raw ? new Set(JSON.parse(raw) as string[]) : EMPTY_BOOKMARKS;
    } catch {
      bookmarksCache = EMPTY_BOOKMARKS;
    }
  }
  return bookmarksCache;
}

function getServerBookmarksSnapshot(): Set<string> {
  return EMPTY_BOOKMARKS;
}

function toggleStoredBookmark(id: string) {
  const next = new Set(getBookmarksSnapshot());
  if (next.has(id)) next.delete(id);
  else next.add(id);
  const raw = JSON.stringify([...next]);
  try {
    window.localStorage.setItem(BOOKMARKS_KEY, raw);
  } catch {
    // Storage may be unavailable (private mode); keep in-memory state.
  }
  bookmarksRaw = raw;
  bookmarksCache = next;
  bookmarkListeners.forEach((listener) => listener());
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | Status>("all");
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const bookmarks = useSyncExternalStore(
    subscribeBookmarks,
    getBookmarksSnapshot,
    getServerBookmarksSnapshot,
  );
  const [myLocation, setMyLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register(`${basePath}/sw.js`).catch(() => {
        // Offline support is a progressive enhancement; ignore failures.
      });
    }
  }, []);

  const toggleBookmark = toggleStoredBookmark;

  const useMyLocation = () => {
    setLocationError(null);
    if (!("geolocation" in navigator)) {
      setLocationError("Location is not available in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setMyLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => setLocationError("Could not get your location. Check browser permissions and try again."),
    );
  };

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = DEMO_GATES.filter((gate: Gate) => {
      if (statusFilter !== "all" && gate.status !== statusFilter) return false;
      if (bookmarkedOnly && !bookmarks.has(gate.id)) return false;
      if (!q) return true;
      return [gate.name, gate.code, gate.locality, gate.city, gate.state]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
    if (myLocation) {
      return filtered
        .map((gate) => ({ gate, km: distanceKm(myLocation.lat, myLocation.lon, gate.latitude, gate.longitude) }))
        .sort((a, b) => a.km - b.km);
    }
    return filtered.map((gate) => ({ gate, km: null as number | null }));
  }, [query, statusFilter, bookmarkedOnly, bookmarks, myLocation]);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 sm:px-6">
      <header className="flex items-center gap-3 py-6">
        <span className="grid size-11 place-items-center rounded-2xl bg-[#c8f367] text-[#172126]">
          <TrainFront className="size-6" aria-hidden />
        </span>
        <div>
          <p className="font-display text-xl font-extrabold tracking-tight">RailGate India</p>
          <p className="text-sm text-[#52616e]">Railway level crossing status</p>
        </div>
      </header>

      <main>
        <h1 className="font-display max-w-2xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
          Is the gate open, closed, or about to close?
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#52616e]">
          Find a level crossing and see its reported or estimated status. The six
          Bengaluru crossings are shown first — search any other example city by name.
        </p>

        <p className="mt-5 flex max-w-2xl items-start gap-2 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
          <span>
            RailGate is not an official railway service and is not a substitute for a
            physical crossing signal. Always follow the barrier, crossing signals, and
            railway staff. Sample locations and statuses below are illustrative demo data.
          </span>
        </p>

        <section aria-label="Find a crossing" className="mt-8">
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">Search crossings</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-[#52616e]" aria-hidden />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                type="search"
                placeholder="Search by crossing, LC code, locality or city…"
                className="w-full rounded-2xl border border-[#dbe2ea] bg-white py-3.5 pl-12 pr-4 text-base shadow-sm outline-none placeholder:text-[#7a8a97] focus:border-[#172126] focus:ring-2 focus:ring-[#c8f367]"
              />
            </label>
            <button
              type="button"
              onClick={useMyLocation}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#172126] px-5 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-black"
            >
              <Navigation className="size-5" aria-hidden />
              Near me
            </button>
          </div>

          {locationError && (
            <p className="mt-3 text-sm text-red-700" role="alert">{locationError}</p>
          )}
          {myLocation && (
            <p className="mt-3 text-sm text-[#52616e]">
              Sorted by distance from you. Your exact coordinates stay in this browser and
              are never sent anywhere.
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <label className="text-sm font-medium text-[#52616e]" htmlFor="status-filter">
              Status
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | Status)}
              className="rounded-full border border-[#dbe2ea] bg-white px-3 py-1.5 text-sm shadow-sm outline-none focus:border-[#172126]"
            >
              <option value="all">All statuses</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
              <option value="likely">Likely closed</option>
              <option value="unknown">Unknown</option>
            </select>
            <button
              type="button"
              aria-pressed={bookmarkedOnly}
              onClick={() => setBookmarkedOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium shadow-sm ${
                bookmarkedOnly
                  ? "border-[#172126] bg-[#172126] text-white"
                  : "border-[#dbe2ea] bg-white text-[#15242c] hover:border-[#172126]"
              }`}
            >
              <Bookmark className="size-4" aria-hidden />
              Bookmarked only
            </button>
            <span className="ml-auto text-sm text-[#52616e]" aria-live="polite">
              {results.length} {results.length === 1 ? "crossing" : "crossings"}
            </span>
          </div>
        </section>

        <section aria-label="Crossings" className="mt-6">
          {results.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#b9c6d4] bg-white p-10 text-center">
              <p className="font-display text-lg font-bold">No crossings match</p>
              <p className="mt-2 text-sm text-[#52616e]">
                Try a different name, locality, or city — or clear the filters above.
              </p>
            </div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {results.map(({ gate, km }) => {
                const bookmarked = bookmarks.has(gate.id);
                return (
                  <li
                    key={gate.id}
                    className="rounded-3xl border border-[#e2e7ed] bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-display text-lg font-bold leading-snug">{gate.name}</h2>
                      <button
                        type="button"
                        onClick={() => toggleBookmark(gate.id)}
                        aria-pressed={bookmarked}
                        aria-label={bookmarked ? `Remove ${gate.name} bookmark` : `Bookmark ${gate.name}`}
                        className={`grid size-9 shrink-0 place-items-center rounded-full border shadow-sm ${
                          bookmarked
                            ? "border-[#172126] bg-[#c8f367] text-[#172126]"
                            : "border-[#dbe2ea] bg-white text-[#52616e] hover:border-[#172126] hover:text-[#15242c]"
                        }`}
                      >
                        <Bookmark className="size-5" aria-hidden fill={bookmarked ? "currentColor" : "none"} />
                      </button>
                    </div>

                    <p className="mt-1 flex items-center gap-1.5 text-sm text-[#52616e]">
                      <MapPin className="size-4 shrink-0" aria-hidden />
                      {gate.locality}, {gate.city}, {gate.state}
                      <span className="font-mono text-xs">
                        {gate.latitude.toFixed(4)}, {gate.longitude.toFixed(4)}
                      </span>
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[gate.status]}`}
                      >
                        <span className={`size-2 rounded-full ${STATUS_DOT[gate.status]}`} aria-hidden />
                        {STATUS_LABELS[gate.status]}
                      </span>
                      <span className="rounded-full border border-[#dbe2ea] bg-[#f5f7fa] px-2.5 py-1 font-mono text-xs text-[#52616e]">
                        {gate.code}
                      </span>
                      {km !== null && (
                        <span className="rounded-full border border-[#dbe2ea] bg-[#f5f7fa] px-2.5 py-1 text-xs text-[#52616e]">
                          {km < 1 ? `${Math.round(km * 1000)} m away` : `${km.toFixed(1)} km away`}
                        </span>
                      )}
                      {gate.status !== "unknown" && gate.demoAge > 0 && (
                        <span className="text-xs text-[#7a8a97]">reported {gate.demoAge} min ago (demo)</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <footer className="mt-10 space-y-2 text-xs leading-relaxed text-[#7a8a97]">
          <p>
            Demo directory shown above. For train running information, use{" "}
            <a
              className="font-semibold text-[#15242c] underline"
              href="https://enquiry.indianrail.gov.in/ntes/"
              target="_blank"
              rel="noreferrer"
            >
              official train enquiry
            </a>{" "}
            — it does not show verified crossing state.
          </p>
          <p>
            Map coordinates ©{" "}
            <a
              className="underline"
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
            >
              OpenStreetMap contributors
            </a>
            , available under the Open Database License. This is an overview, not a
            navigation service.
          </p>
        </footer>
      </main>
    </div>
  );
}
