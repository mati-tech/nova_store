import { redirect } from "next/navigation";
import { Leaf } from "lucide-react";
import { isSetupComplete } from "@/lib/auth";
import { SetupForm } from "./setup-form";

export const metadata = { title: "Configuration" };

export default async function SetupPage() {
  // Once an owner exists, the wizard is locked (server-side check).
  if (await isSetupComplete()) {
    redirect("/login");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-secondary px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center justify-center gap-2 font-extrabold">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Leaf className="h-5 w-5" />
          </span>
          <span className="text-2xl">
            Nova <span className="text-primary">Market</span>
          </span>
        </div>
        <SetupForm />
      </div>
    </main>
  );
}
