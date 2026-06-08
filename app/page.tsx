import Link from "next/link";

// SaaS marketing / landing page.
export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <header className="flex items-center justify-between">
        <span className="text-xl font-bold">TableCraft</span>
        <nav className="flex gap-4 text-sm">
          <Link href="/login" className="hover:underline">
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded bg-gray-900 px-4 py-2 text-white hover:bg-gray-700"
          >
            Get started
          </Link>
        </nav>
      </header>

      <section className="mt-24 max-w-2xl">
        <h1 className="text-5xl font-bold leading-tight">
          A website for your restaurant — built and styled by AI.
        </h1>
        <p className="mt-6 text-lg text-gray-600">
          Get a ready-made restaurant website with online bookings and a menu
          you upload as a PDF. Then just tell the built-in AI assistant how you
          want it to look and what it should say — no design skills needed.
        </p>
        <div className="mt-8 flex gap-4">
          <Link
            href="/signup"
            className="rounded bg-gray-900 px-6 py-3 text-white hover:bg-gray-700"
          >
            Create your site
          </Link>
          <Link
            href="/r/bella"
            className="rounded border border-gray-300 px-6 py-3 hover:bg-gray-50"
          >
            View a demo site
          </Link>
        </div>
      </section>

      <section className="mt-24 grid gap-8 sm:grid-cols-3">
        <Feature
          title="Online bookings"
          body="Take reservations 24/7. Manage and confirm them from your dashboard."
        />
        <Feature
          title="PDF menu"
          body="Upload your menu as a PDF and it appears on your site instantly."
        />
        <Feature
          title="AI website assistant"
          body="Change your colours, fonts, and wording just by describing them."
        />
      </section>

      <footer className="mt-24 border-t pt-8 text-sm text-gray-500">
        © {new Date().getFullYear()} TableCraft
      </footer>
    </main>
  );
}

function Feature({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-lg border border-gray-200 p-6">
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-gray-600">{body}</p>
    </div>
  );
}
