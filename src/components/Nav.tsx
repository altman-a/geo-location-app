"use client";

import { useState } from "react";
import Link from "next/link";
import Logo from "./Logo";
import LogoutButton from "./LogoutButton";

export default function Nav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-black/40 bg-neutral-800/90 shadow-[0_1px_0_rgba(255,255,255,0.04),0_8px_24px_-12px_rgba(0,0,0,0.5)] backdrop-blur-md supports-[backdrop-filter]:bg-neutral-800/80">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-3">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="shrink-0 transition-opacity hover:opacity-90" onClick={() => setOpen(false)}>
          <Logo dark size="sm" />
        </a>

        <nav className="hidden items-center gap-6 text-sm font-bold uppercase tracking-wide text-neutral-300 md:flex">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="transition-colors hover:text-brand-400">
            Dashboard
          </a>
          <Link href="/analytics" className="transition-colors hover:text-brand-400">
            Analytics
          </Link>
          <LogoutButton />
          <Link href="/assets/new" className="btn-primary">
            + Add Asset
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={open}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-300 transition-colors hover:bg-neutral-700 md:hidden"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-6 w-6">
            {open ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {open && (
        <nav className="flex flex-col gap-1 border-t border-neutral-700 px-4 py-3 text-sm font-bold uppercase tracking-wide text-neutral-300 md:hidden">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="rounded-lg px-2 py-2 hover:bg-neutral-700 hover:text-brand-400" onClick={() => setOpen(false)}>
            Dashboard
          </a>
          <Link
            href="/analytics"
            className="rounded-lg px-2 py-2 hover:bg-neutral-700 hover:text-brand-400"
            onClick={() => setOpen(false)}
          >
            Analytics
          </Link>
          <div className="px-2 py-2">
            <LogoutButton />
          </div>
          <Link href="/assets/new" className="btn-primary mt-1 text-center" onClick={() => setOpen(false)}>
            + Add Asset
          </Link>
        </nav>
      )}
    </header>
  );
}
