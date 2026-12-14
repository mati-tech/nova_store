import Link from "next/link";
import { redirect } from "next/navigation";
import { Leaf } from "lucide-react";
import { LoginForm } from "./login-form";
import { getCurrentUser, isStaffRole, isSetupComplete } from "@/lib/auth";

export const metadata = { title: "Connexion" };

export default async function LoginPage() {
  // Fresh install with no owner yet → send to the setup wizard.
  if (!(await isSetupComplete())) {
    redirect("/setup");
  }
  // Already signed in as staff → straight to admin.
  const user = await getCurrentUser();
  if (user && isStaffRole(user.role)) {
    redirect("/admin");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-secondary px-4 py-12">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2 font-extrabold">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Leaf className="h-5 w-5" />
          </span>
          <span className="text-2xl">
            Nova <span className="text-primary">Market</span>
          </span>
        </Link>
        <LoginForm />
        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            ← Retour à la boutique
          </Link>
        </p>
      </div>
    </main>
  );
}
