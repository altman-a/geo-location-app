import Nav from "@/components/Nav";
import NewAssetForm from "@/components/NewAssetForm";

export default function NewAssetPage() {
  return (
    <div className="min-h-screen bg-neutral-100">
      <Nav />
      <main className="mx-auto max-w-[1600px] px-4 py-8">
        <p className="eyebrow">New</p>
        <h1 className="mb-5 text-3xl font-extrabold tracking-tight text-neutral-900">Add Asset</h1>
        <NewAssetForm />
      </main>
    </div>
  );
}
