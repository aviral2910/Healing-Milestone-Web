import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#09090b] px-5 text-zinc-100">
      <div className="w-full max-w-md rounded-3xl border border-[#D4AF37]/25 bg-zinc-900/80 p-8 text-center shadow-2xl">
        <p className="text-xs font-extrabold tracking-[0.22em] text-[#D4AF37] uppercase">
          404 · Page Not Found
        </p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
          The link may have moved or expired. You can return home, manage your
          Vehicle Safety QR tag, or visit our Help Center.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="rounded-full bg-[#D4AF37] px-6 py-2.5 text-sm font-extrabold text-zinc-950 transition hover:bg-[#e5c453]"
          >
            Go Home
          </Link>
          <Link
            href="/tag"
            className="rounded-full border border-zinc-700 bg-zinc-800/80 px-6 py-2.5 text-sm font-bold text-zinc-200 transition hover:bg-zinc-800"
          >
            Vehicle QR Tag
          </Link>
        </div>

        <p className="mt-5 text-xs text-zinc-500">
          Need help?{" "}
          <Link href="/help" className="text-[#D4AF37] hover:underline">
            Visit Help &amp; Support
          </Link>
        </p>
      </div>
    </div>
  );
}
