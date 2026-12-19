import type {
  BusinessDetailView as Business,
  PhotoView,
  ProductView,
} from "@aqui-suena/api/client";
import {
  formatMoney,
  productPhoto,
  whatsappActionLabel,
} from "@aqui-suena/ui/business-detail/utils/format";
import { CatalogDetailView } from "@aqui-suena/ui/catalog-detail/components/catalog-detail-view";
import { useLocale } from "@aqui-suena/ui/i18n";

export type ProductDetailVariant = "web" | "mobile";

export type ProductDetailViewProps = {
  variant: ProductDetailVariant;
  product: ProductView;
  business: Business;
  photos: readonly PhotoView[];
  onBack?: () => void;
};

export function ProductDetailView({
  variant,
  product,
  business,
  photos,
  onBack,
}: ProductDetailViewProps) {
  const { dictionary } = useLocale();
  const photo = productPhoto(photos, product.id);
  const cta = whatsappActionLabel(business.category, {
    order: dictionary.orderWhatsApp,
    ask: dictionary.askWhatsApp,
    book: dictionary.bookWhatsApp,
  });

  return (
    <CatalogDetailView
      variant={variant}
      business={business}
      name={product.name}
      priceLabel={formatMoney(product.price)}
      description={product.description}
      disclaimer={dictionary.productDisclaimer}
      headerLabel={dictionary.productLabel}
      backLabel={dictionary.backToProducts}
      whatsappCta={cta}
      visual={{
        photoUrl: photo?.url ?? null,
        alt: product.name,
        placeholderIcon: "image",
      }}
      testIDs={{
        root: "product-detail",
        back: "product-detail-back",
        visual: "product-detail-photo",
        whatsapp: "product-detail-whatsapp",
      }}
      onBack={onBack}
    />
  );
}
