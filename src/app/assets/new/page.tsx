import Nav from "@/components/Nav";
import NewAssetForm from "@/components/NewAssetForm";

export default function NewAssetPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Nav />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="mb-4 text-xl font-semibold">Add asset</h1>
        <NewAssetForm />
      </main>
    </div>
  );
}
