import { HomeClient } from "@aqui-suena/web/app/home-client";
import {
  fetchLandingPreviewAd,
  readLandingPreviewManifest,
} from "@aqui-suena/web/app/landing-preview";

export const dynamic = "force-static";

export default async function HomePage() {
  const manifest = readLandingPreviewManifest();
  const previewAd = manifest ?? (await fetchLandingPreviewAd(process.env.NEXT_PUBLIC_API_BASE_URL));

  return <HomeClient previewAd={previewAd ?? undefined} initialAds={manifest?.initialAds} />;
}
