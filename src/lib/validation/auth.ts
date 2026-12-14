import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Adresse e-mail invalide"),
  password: z.string().min(1, "Mot de passe requis"),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const setupOwnerSchema = z.object({
  fullName: z.string().trim().min(2, "Nom trop court").max(120),
  email: z.string().trim().email("Adresse e-mail invalide"),
  password: z
    .string()
    .min(8, "Au moins 8 caractères")
    .max(72, "Mot de passe trop long"),
  shopName: z.string().trim().min(2, "Nom de la boutique requis").max(120),
});
export type SetupOwnerInput = z.infer<typeof setupOwnerSchema>;
