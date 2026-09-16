import Link from "next/link";
import Logo from "./Logo";
import LogoutButton from "./LogoutButton";

export default function Nav() {
  return (
    <header className="border-b border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/">
          <Logo />
        </Link>
        <nav className="flex items-center gap-5 text-sm font-bold uppercase tracking-wide text-neutral-800">
          <Link href="/" className="hover:text-brand-600">
            Dashboard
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
