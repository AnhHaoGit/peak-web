import Link from "next/link";

export default function NotFoundScreen() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center bg-background px-6">
      <h1 className="mb-2 font-sans-bold text-3xl text-text-primary">404</h1>
      <p className="mb-6 text-center font-sans-regular text-text-secondary">No data found.</p>
      <Link href="/" replace className="rounded-full bg-white px-6 py-3 font-sans-semibold text-black">
        Return to Home
      </Link>
    </main>
  );
}
