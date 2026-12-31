import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { pickBusinessMedia } from "@aqui-suena/mobile/lib/business-media";
import {
  BusinessProductFormScreen,
  businessRegistrationCatalogRouteGuard,
  businessRegistrationRoutes,
  removeBusinessProduct,
  upsertBusinessProduct,
} from "@aqui-suena/ui/business-registration";
import { useBusinessRegistrationDraft } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef } from "react";

export default function BusinessProductFormRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const productId = typeof params.id === "string" && params.id.length > 0 ? params.id : null;
  const { ready, draft, updateCatalog } = useBusinessRegistrationDraft();

  const guard =
    ready && draft !== undefined
      ? businessRegistrationCatalogRouteGuard({
          classification: draft.classification,
          details: draft.details,
          plan: draft.plan,
          flyer: draft.flyer,
          allowed: ["products"],
        })
      : null;

  const initialProduct =
    productId === null
      ? null
      : (draft?.catalog.products.find((product) => product.id === productId) ?? null);

  const missingProduct =
    ready && draft !== undefined && guard === null && productId !== null && initialProduct === null;

  const redirectTarget = guard ?? (missingProduct ? businessRegistrationRoutes.products : null);
  const redirected = useRef(false);

  useEffect(() => {
    if (!ready || redirected.current || redirectTarget === null) {
      return;
    }

    redirected.current = true;
    router.replace(redirectTarget);
  }, [ready, redirectTarget, router]);

  return (
    <AuthRouteShell>
      {(variant) =>
        ready && draft !== undefined && redirectTarget === null ? (
          <BusinessProductFormScreen
            variant={variant}
            category={draft.classification.category}
            planId={draft.plan.planId}
            initialProduct={productId === null ? null : initialProduct}
            onPickPhoto={pickBusinessMedia}
            onSave={(product) => {
              updateCatalog({
                products: upsertBusinessProduct(draft.catalog.products, product),
              });
              router.push(businessRegistrationRoutes.products);
            }}
            onDelete={(productIdToDelete) => {
              updateCatalog({
                products: removeBusinessProduct(draft.catalog.products, productIdToDelete),
              });
              router.push(businessRegistrationRoutes.products);
            }}
          />
        ) : null
      }
    </AuthRouteShell>
  );
}
