import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createStaffAction } from "./actions";

export const metadata = { title: "Administrateurs" };
export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ error?: string; created?: string }>;
};

export default async function AdminTeamPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const admin = createAdminClient();
  const [{ data: profiles }, { data: authUsers }] = await Promise.all([
    admin.from("profiles").select("id, full_name, role, created_at").in("role", ["owner", "staff"]).order("created_at"),
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);
  const emailById = new Map<string, string>();
  for (const authUser of authUsers?.users ?? []) {
    emailById.set(authUser.id, authUser.email ?? "E-mail indisponible");
  }

  const errorMessage = params.error === "invalid"
    ? "Vérifiez le nom, l’adresse e-mail et le mot de passe (12 caractères minimum)."
    : params.error === "profile"
      ? "Le compte a été annulé car son profil administrateur n’a pas pu être créé."
      : params.error
        ? "Impossible de créer ce compte. Vérifiez que l’adresse e-mail n’est pas déjà utilisée."
        : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Administrateurs</h1>
        <p className="text-sm text-muted-foreground">Gérez les personnes autorisées à accéder au tableau de bord.</p>
      </div>

      {params.created === "1" ? (
        <p className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800" role="status">
          Le compte administrateur a été créé. Vous pouvez lui transmettre ses identifiants de manière sécurisée.
        </p>
      ) : null}
      {errorMessage ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" role="alert">
          {errorMessage}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Ajouter un administrateur</CardTitle>
          <CardDescription>Le nouveau compte recevra le rôle staff et pourra se connecter sur la page Connexion admin.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={createStaffAction} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="full_name">Nom complet</Label>
              <Input id="full_name" name="full_name" autoComplete="name" required minLength={2} maxLength={100} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Adresse e-mail</Label>
              <Input id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="password">Mot de passe temporaire</Label>
              <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} />
              <p className="text-xs text-muted-foreground">12 caractères minimum. Utilisez un mot de passe unique et transmettez-le séparément.</p>
            </div>
            <div className="sm:col-span-2">
              <Button type="submit">Créer le compte administrateur</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Comptes autorisés</CardTitle>
          <CardDescription>{profiles?.length ?? 0} compte(s) ayant accès à l’administration.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="divide-y">
            {(profiles ?? []).map((profile) => (
              <div key={profile.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="font-medium">{profile.full_name || "Sans nom"}</p>
                  <p className="text-sm text-muted-foreground">{emailById.get(profile.id) ?? "E-mail indisponible"}</p>
                </div>
                <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium">
                  {profile.role === "owner" ? "Propriétaire" : "Administrateur"}
                </span>
              </div>
            ))}
            {!profiles?.length ? <p className="py-2 text-sm text-muted-foreground">Aucun compte administrateur trouvé.</p> : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
