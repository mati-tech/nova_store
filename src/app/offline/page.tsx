import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="container flex min-h-screen items-center justify-center py-16">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-2xl">
          N
        </div>
        <h1 className="text-2xl font-bold">Vous êtes hors ligne</h1>
        <p className="mt-3 text-muted-foreground">
          Reconnectez-vous à Internet pour accéder à Nova Market.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          Réessayer
        </Link>
      </div>
    </main>
  );
}
