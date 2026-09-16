"use client";

import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await fetch("/api/logout", { method: "POST" });
        router.replace("/login");
        router.refresh();
      }}
      className="ml-1 rounded px-3 py-1.5 text-brand-50 hover:bg-brand-600 hover:text-white"
    >
      Sign out
    </button>
  );
}
