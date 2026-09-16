import Nav from "@/components/Nav";
import NewAssetForm from "@/components/NewAssetForm";

export default function NewAssetPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Nav />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="mb-5 text-2xl font-bold text-slate-900">Add asset</h1>
        <NewAssetForm />
      </main>
    </div>
  );
}
