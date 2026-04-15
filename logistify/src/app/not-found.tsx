import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <h1 className="text-[72px] font-bold leading-none tracking-tight text-[--color-primary]">
        404
      </h1>
      <p className="mt-3 text-[18px] font-semibold text-[--color-navy]">
        Page not found
      </p>
      <p className="mt-2 text-[14px] text-[--color-gray-500]">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <Link
        href="/"
        className="abstract-art-bg mt-8 rounded-2xl px-8 py-3 text-[14px] font-semibold text-white shadow-[0_4px_20px_rgba(249,115,22,0.35)] transition-all hover:brightness-110"
      >
        Back to Search
      </Link>
    </div>
  );
}
