import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8">
      <h1 className="text-3xl font-semibold text-charcoal mb-2">Collective Content Engine</h1>
      <p className="text-charcoal/80 mb-6">Proactive and reactive content planning for multiple workspaces.</p>
      <Link
        href="/login"
        className="px-4 py-2 bg-brass text-white rounded hover:bg-brass-light transition"
      >
        Sign in
      </Link>
    </main>
  );
}
