import { createClient } from "@/lib/supabase/server";

export async function createSignedAssetUrls(
  bucket: "damage-photos" | "recovery-evidence",
  paths: string[],
  expiresInSeconds = 300
): Promise<Record<string, string>> {
  if (paths.length === 0) return {};

  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrls(paths, expiresInSeconds);

  if (error || !data) {
    return {};
  }

  const urlMap: Record<string, string> = {};
  for (const item of data) {
    if (item.path && item.signedUrl) {
      urlMap[item.path] = item.signedUrl;
    }
  }
  return urlMap;
}
