import Link from "next/link";
import LogoutButton from "./LogoutButton";

export default function Nav() {
  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="font-semibold">
          Asset Tracker
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/" className="text-gray-600 hover:text-gray-900">
            Dashboard
          </Link>
          <Link href="/assets/new" className="text-gray-600 hover:text-gray-900">
            Add asset
          </Link>
          <LogoutButton />
        </nav>
      </div>
    </header>
  );
}
