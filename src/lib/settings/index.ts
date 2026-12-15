import { unstable_cache } from "next/cache";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/supabase/database.types";

export interface SettingValueMap {
  shop: Record<string, Json>;
  appearance: Record<string, Json>;
  announcement: Record<string, Json>;
  ordering: Record<string, Json>;
  payments: Record<string, Json>;
  notifications: Record<string, Json>;
  legal: Record<string, Json>;
  [key: string]: Record<string, Json>;
}

export const getSettings = unstable_cache(
  async (): Promise<SettingValueMap> => {
    const supabase = createSupabaseClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    const { data, error } = await supabase
      .from("settings")
      .select("key, value")
      .in("key", [
        "shop",
        "appearance",
        "announcement",
        "ordering",
        "payments",
        "notifications",
        "legal",
      ]);

    if (error) throw error;

    const result: SettingValueMap = {
      shop: {},
      appearance: {},
      announcement: {},
      ordering: {},
      payments: {},
      notifications: {},
      legal: {},
    };

    for (const setting of data ?? []) {
      if (setting.value && typeof setting.value === "object" && !Array.isArray(setting.value)) {
        result[setting.key] = setting.value as Record<string, Json>;
      }
    }

    return result;
  },
  ["nova-market-settings"],
  { tags: ["settings"] }
);
