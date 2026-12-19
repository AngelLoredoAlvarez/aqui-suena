import type {
  BusinessDetailView as Business,
  PhotoView,
  ServiceView,
  WorkEntryView,
} from "@aqui-suena/api/client";
import {
  formatMoney,
  servicePhoto,
  whatsappActionLabel,
} from "@aqui-suena/ui/business-detail/utils/format";
import { CatalogDetailView } from "@aqui-suena/ui/catalog-detail/components/catalog-detail-view";
import { useLocale } from "@aqui-suena/ui/i18n";

export type ServiceDetailVariant = "web" | "mobile";

export type ServiceDetailViewProps = {
  variant: ServiceDetailVariant;
  service: ServiceView;
  business: Business;
  photos: readonly PhotoView[];
  workEntries: readonly WorkEntryView[];
  onBack?: () => void;
};

export function ServiceDetailView({
  variant,
  service,
  business,
  photos,
  workEntries,
  onBack,
}: ServiceDetailViewProps) {
  const { dictionary } = useLocale();

  const cta = whatsappActionLabel(business.category, {
    order: dictionary.orderWhatsApp,
    ask: dictionary.askWhatsApp,
    book: dictionary.bookWhatsApp,
  });

  const priceLabel =
    service.basePrice !== null ? formatMoney(service.basePrice) : dictionary.serviceQuote;

  const photo = servicePhoto(photos, workEntries, service);

  return (
    <CatalogDetailView
      variant={variant}
      business={business}
      name={service.name}
      priceLabel={priceLabel}
      description={service.description}
      disclaimer={dictionary.serviceDisclaimer}
      headerLabel={dictionary.serviceLabel}
      backLabel={dictionary.backToServices}
      whatsappCta={cta}
      visual={{
        photoUrl: photo?.url ?? null,
        alt: service.name,
        placeholderIcon: "store",
      }}
      testIDs={{
        root: "service-detail",
        back: "service-detail-back",
        visual: "service-detail-visual",
        whatsapp: "service-detail-whatsapp",
      }}
      onBack={onBack}
    />
  );
}
