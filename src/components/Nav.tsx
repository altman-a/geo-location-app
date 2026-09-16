import Link from "next/link";
import Logo from "./Logo";
import LogoutButton from "./LogoutButton";

export default function Nav() {
  return (
    <header className="border-b border-neutral-700 bg-neutral-800">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        {/* Plain <a>, not next/link's Link: clicking "home" while already on the
            dashboard should always reset it to a fresh, unfiltered view, and a
            client-side Link to the same route is a no-op that leaves stale
            filter/search state in place. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/">
          <Logo dark />
        </a>
        <nav className="flex items-center gap-5 text-sm font-bold uppercase tracking-wide text-neutral-300">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="hover:text-brand-400">
            Dashboard
          </a>
          <Link href="/analytics" className="hover:text-brand-400">
            Analytics
          </Link>
          <LogoutButton />
          <Link href="/assets/new" className="btn-primary">
            + Add Asset
          </Link>
        </nav>
      </div>
    </header>
  );
}
