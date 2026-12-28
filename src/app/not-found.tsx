import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="max-w-md rounded-3xl border border-[#e2e7ed] bg-white p-10 text-center shadow-sm">
        <p className="font-display text-sm font-bold uppercase tracking-widest text-[#7a8a97]">
          404
        </p>
        <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight">
          Page not found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#52616e]">
          That page doesn’t exist on RailGate. Head back to search for a crossing.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-xl bg-[#c8f367] px-5 py-3 font-semibold text-[#172126] hover:brightness-95"
        >
          Back to RailGate
        </Link>
      </div>
    </main>
  );
}
