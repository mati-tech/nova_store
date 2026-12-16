import Link from "next/link";
import { redirect } from "next/navigation";
import Image from "next/image";
import { LoginForm } from "./login-form";
import { getCurrentUser, isStaffRole } from "@/lib/auth";

export const metadata = { title: "Connexion" };
export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user && isStaffRole(user.role)) redirect("/admin");
  return <main className="flex min-h-screen items-center justify-center bg-secondary px-4 py-12"><div className="w-full max-w-sm">
    <Link href="/" className="mb-8 flex justify-center" aria-label="Retour à Nova Market"><Image src="/logo-nova-market.jpg" alt="Nova Market" width={192} height={128} priority className="h-28 w-auto object-contain" /></Link>
    <LoginForm /><p className="mt-6 text-center text-sm text-muted-foreground"><Link href="/" className="hover:text-foreground">← Retour à la boutique</Link></p>
  </div></main>;
}