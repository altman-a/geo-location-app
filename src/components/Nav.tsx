import Link from "next/link";
import LogoutButton from "./LogoutButton";

export default function Nav() {
  return (
    <header className="bg-brand-700 shadow-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold text-white">
          <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
            <path d="M12 2C7.58 2 4 5.58 4 10c0 5.25 7.05 11.32 7.35 11.58a1 1 0 0 0 1.3 0C13 21.32 20 15.25 20 10c0-4.42-3.58-8-8-8Zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z" />
          </svg>
          Asset Tracker
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link
            href="/"
            className="rounded px-3 py-1.5 text-brand-50 hover:bg-brand-600 hover:text-white"
          >
            Dashboard
          </Link>
          <Link
            href="/assets/new"
            className="ml-1 rounded bg-white px-3 py-1.5 font-medium text-brand-700 hover:bg-brand-50"
          >
            + Add asset
          </Link>
          <LogoutButton />
        </nav>
      </div>
    </header>
  );
}
