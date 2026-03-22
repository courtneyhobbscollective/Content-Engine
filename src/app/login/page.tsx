import Link from "next/link";
import { loginAction } from "./actions";

export default function LoginPage(props: { searchParams: { error?: string; reason?: string } }) {
  const error = props.searchParams.error;
  const reason = props.searchParams.reason;

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8 bg-off-white">
      <div className="w-full max-w-sm border border-charcoal/10 rounded-lg p-6 bg-white shadow-sm">
        <h1 className="text-xl font-semibold text-charcoal mb-4">Collective Content Engine</h1>
        <p className="text-sm text-charcoal/70 mb-4">Sign in with email and password.</p>

        <form action={loginAction} className="space-y-4">
          <label className="block">
            <span className="text-sm text-charcoal/80">Email</span>
            <input
              type="email"
              name="email"
              required
              className="mt-1 w-full px-3 py-2 border border-charcoal/20 rounded text-charcoal placeholder:charcoal/50 focus:outline-none focus:ring-2 focus:ring-brass"
              placeholder="you@example.com"
            />
          </label>

          <label className="block">
            <span className="text-sm text-charcoal/80">Password</span>
            <input
              type="password"
              name="password"
              required
              minLength={8}
              className="mt-1 w-full px-3 py-2 border border-charcoal/20 rounded text-charcoal placeholder:charcoal/50 focus:outline-none focus:ring-2 focus:ring-brass"
              placeholder="Your password"
            />
          </label>

          {error === "auth" && reason ? (
            <p className="text-sm text-red-600">{decodeURIComponent(reason)}</p>
          ) : null}

          <button
            type="submit"
            className="w-full px-4 py-2 bg-brass text-white rounded hover:bg-brass-light transition disabled:opacity-60"
          >
            Sign in
          </button>
        </form>

        <div className="mt-4 text-sm text-charcoal/70">
          No account yet?{" "}
          <Link href="/signup" className="text-brass hover:underline">
            Sign up
          </Link>
        </div>

        <Link href="/" className="block mt-4 text-sm text-brass hover:underline">
          ← Back home
        </Link>
      </div>
    </main>
  );
}
