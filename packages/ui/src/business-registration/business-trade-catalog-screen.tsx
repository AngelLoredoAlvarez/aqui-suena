import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { formatMoney } from "@aqui-suena/ui/business-detail/utils/format";
import { BusinessCatalogPhotoPicker } from "@aqui-suena/ui/business-registration/business-catalog-photo-picker";
import {
  BusinessAddButton,
  BusinessChoiceChip,
} from "@aqui-suena/ui/business-registration/business-chip";
import { BusinessContinueButton } from "@aqui-suena/ui/business-registration/business-continue-button";
import { BusinessField } from "@aqui-suena/ui/business-registration/business-field";
import { BusinessFormSection } from "@aqui-suena/ui/business-registration/business-form-section";
import { BusinessOwnershipCard } from "@aqui-suena/ui/business-registration/business-ownership-card";
import { BusinessScreenLayout } from "@aqui-suena/ui/business-registration/business-registration-layout";
import {
  createBusinessCatalogId,
  formatBusinessPriceInput,
  parseBusinessPriceCents,
  sanitizeBusinessPriceInput,
} from "@aqui-suena/ui/business-registration/catalog";
import type {
  BusinessMediaPicker,
  BusinessMediaSelection,
} from "@aqui-suena/ui/business-registration/media";
import {
  type BusinessServiceFieldErrors,
  type BusinessWorkEntryFieldErrors,
  validateBusinessServiceForm,
  validateBusinessWorkEntryForm,
} from "@aqui-suena/ui/business-registration/rules/business-catalog-validation";
import type { BusinessRegistrationStepTab } from "@aqui-suena/ui/business-registration/step-navigation";
import type {
  BusinessDraftService,
  BusinessDraftWorkEntry,
} from "@aqui-suena/ui/business-registration/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { OptimizedImage } from "@aqui-suena/ui/optimized-image";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { type ReactNode, useState } from "react";
import { Button, Text, XStack, YStack } from "tamagui";

export type BusinessTradeCatalogStep = 1 | 2 | "combined";

type Dictionary = ReturnType<typeof useLocale>["dictionary"];

function servicePriceCents(text: string): number | null {
  return text.trim().length === 0 ? null : parseBusinessPriceCents(text);
}

function ServicesSection({
  variant,
  services,
  quota,
  photoQuota,
  onChange,
  onPickPhoto,
}: {
  readonly variant: AuthVariant;
  readonly services: readonly BusinessDraftService[];
  readonly quota: number;
  readonly photoQuota: number;
  readonly onChange: (services: readonly BusinessDraftService[]) => void;
  readonly onPickPhoto?: BusinessMediaPicker;
}) {
  const { dictionary } = useLocale();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [priceText, setPriceText] = useState("");
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [servicePhotos, setServicePhotos] = useState<
    Readonly<Record<string, readonly BusinessMediaSelection[]>>
  >({});
  const [draftPhotos, setDraftPhotos] = useState<readonly BusinessMediaSelection[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<BusinessServiceFieldErrors>({});
  const quotaReached = services.length >= quota;
  const editing = editingServiceId !== null;

  const validate = (nextName: string, nextPriceText: string): BusinessServiceFieldErrors =>
    validateBusinessServiceForm({
      kind: "trade",
      name: nextName,
      description,
      modality: null,
      priceText: nextPriceText,
    });

  const resetForm = (): void => {
    setName("");
    setDescription("");
    setPriceText("");
    setEditingServiceId(null);
    setDraftPhotos([]);
    setSubmitted(false);
    setErrors({});
  };

  const addOrUpdate = (): void => {
    const nextErrors = validate(name, priceText);
    const priceCents = servicePriceCents(priceText);

    setSubmitted(true);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0 || (!editing && quotaReached)) {
      return;
    }

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    if (editingServiceId !== null) {
      const id = editingServiceId;

      setServicePhotos((current) => ({ ...current, [id]: draftPhotos }));
      onChange(
        services.map((service) =>
          service.id === id
            ? { ...service, name: trimmedName, description: trimmedDescription, priceCents }
            : service,
        ),
      );
    } else {
      const id = createBusinessCatalogId("service");

      setServicePhotos((current) => ({ ...current, [id]: draftPhotos }));
      onChange([
        ...services,
        { id, name: trimmedName, description: trimmedDescription, modality: null, priceCents },
      ]);
    }

    resetForm();
  };

  const startEdit = (service: BusinessDraftService): void => {
    setEditingServiceId(service.id);
    setName(service.name);
    setDescription(service.description);
    setPriceText(
      service.priceCents !== null && service.priceCents !== undefined
        ? formatBusinessPriceInput(service.priceCents)
        : "",
    );
    setDraftPhotos(servicePhotos[service.id] ?? []);
    setSubmitted(false);
    setErrors({});
  };

  const remove = (serviceId: string): void => {
    setServicePhotos((current) => {
      const next = { ...current };

      delete next[serviceId];

      return next;
    });

    if (editingServiceId === serviceId) {
      resetForm();
    }

    onChange(services.filter((item) => item.id !== serviceId));
  };

  const blurPrice = (): void => {
    const cents = parseBusinessPriceCents(priceText);

    if (cents !== null) {
      setPriceText(formatBusinessPriceInput(cents));
    }
  };

  return (
    <YStack width="100%" gap={8}>
      <XStack width="100%" items="center" justify="flex-end" gap={8}>
        <FittedText
          testID="business-trade-services-quota"
          text={dictionary.businessCatalogQuota(services.length, quota)}
          maxFontSize={13}
          minFontSize={10}
          color="muted"
          fill={false}
        />
      </XStack>
      <XStack width="100%" gap={8} items="flex-end">
        <YStack flex={1} minW={0}>
          <BusinessField
            testID="business-trade-service-name"
            label={dictionary.businessServiceName}
            value={name}
            onChangeText={(value) => {
              setName(value);

              if (submitted) {
                setErrors(validate(value, priceText));
              }
            }}
            error={
              submitted && errors.name === "required"
                ? dictionary.businessServiceNameRequired
                : null
            }
          />
        </YStack>
        <YStack width={120}>
          <BusinessField
            testID="business-trade-service-price"
            label={dictionary.businessServicePriceOptional}
            value={priceText}
            placeholder={dictionary.businessProductPricePlaceholder}
            onChangeText={(value) => {
              const sanitized = sanitizeBusinessPriceInput(value);

              setPriceText(sanitized);

              if (submitted) {
                setErrors(validate(name, sanitized));
              }
            }}
            onBlur={blurPrice}
            error={
              submitted && errors.price === "invalid"
                ? dictionary.businessServicePriceInvalid
                : null
            }
          />
        </YStack>
      </XStack>
      <BusinessField
        testID="business-trade-service-description"
        label={dictionary.businessServiceDescriptionOptional}
        value={description}
        onChangeText={setDescription}
        multiline
        minHeight={96}
      />
      <YStack width="100%" gap={6}>
        <FittedText
          text={dictionary.businessServicePhotosLabel}
          maxFontSize={13}
          minFontSize={10}
          color="muted"
          fill={false}
        />
        <BusinessCatalogPhotoPicker
          variant={variant}
          kind="service"
          photos={draftPhotos}
          maxPhotos={photoQuota}
          onChange={setDraftPhotos}
          onPick={onPickPhoto}
          testID="business-trade-service-photos"
          addLabel={dictionary.businessCatalogAddPhoto}
          removeLabel={dictionary.businessCatalogRemovePhoto}
        />
      </YStack>
      <XStack width="100%" gap={8} items="center">
        <BusinessAddButton
          testID="business-trade-service-add"
          label={editing ? dictionary.businessServiceSave : dictionary.businessCatalogAdd}
          onPress={addOrUpdate}
          disabled={!editing && quotaReached}
        />
        {editing ? (
          <Button
            testID="business-trade-service-cancel-edit"
            type="button"
            role="button"
            aria-label={dictionary.businessCatalogCancel}
            onPress={resetForm}
            minH={44}
            px={16}
            bg="transparent"
            borderWidth={1}
            borderColor="borderColor"
            rounded={999}
            items="center"
            justify="center"
          >
            <FittedText
              text={dictionary.businessCatalogCancel}
              maxFontSize={14}
              minFontSize={10}
              color="text"
              fontWeight="600"
              textAlign="center"
            />
          </Button>
        ) : null}
      </XStack>
      {quotaReached ? (
        <Text role="alert" color="error" fontSize={12}>
          {dictionary.businessCatalogQuotaReached(quota)}
        </Text>
      ) : null}
      {services.length === 0 ? (
        <Text color="muted" fontSize={12}>
          {dictionary.businessCatalogEmptyServices}
        </Text>
      ) : (
        <YStack width="100%" gap={0}>
          {services.map((service, index) => {
            const photos = servicePhotos[service.id] ?? [];

            return (
              <YStack
                key={service.id}
                testID={`business-trade-service-${index}`}
                width="100%"
                gap={8}
                py={10}
                borderBottomWidth={1}
                borderBottomColor="borderColor"
              >
                <XStack width="100%" items="center" gap={8}>
                  <YStack flex={1} minW={0}>
                    <FittedText
                      text={service.name}
                      maxFontSize={14}
                      minFontSize={10}
                      color="text"
                      fontWeight="700"
                      fill={false}
                    />
                    {service.description.trim().length > 0 ? (
                      <Text color="muted" fontSize={12}>
                        {service.description}
                      </Text>
                    ) : null}
                    {service.priceCents !== null && service.priceCents !== undefined ? (
                      <FittedText
                        testID={`business-trade-service-${index}-price`}
                        text={formatMoney(service.priceCents)}
                        maxFontSize={13}
                        minFontSize={10}
                        color="muted"
                        fill={false}
                      />
                    ) : null}
                  </YStack>
                  <Button
                    testID={`business-trade-service-${index}-edit`}
                    type="button"
                    role="button"
                    aria-label={dictionary.businessServiceEdit(service.name)}
                    onPress={() => startEdit(service)}
                    width={40}
                    height={40}
                    minH={40}
                    p={0}
                    bg="transparent"
                    borderWidth={0}
                    items="center"
                    justify="center"
                  >
                    <Icon name="pencil" size={18} tone="muted" />
                  </Button>
                  <Button
                    testID={`business-trade-service-${index}-remove`}
                    type="button"
                    role="button"
                    aria-label={dictionary.businessCatalogRemoveItem(service.name)}
                    onPress={() => remove(service.id)}
                    width={40}
                    height={40}
                    minH={40}
                    p={0}
                    bg="transparent"
                    borderWidth={0}
                    items="center"
                    justify="center"
                  >
                    <Icon name="x" size={18} tone="muted" />
                  </Button>
                </XStack>
                {photos.length > 0 ? (
                  <XStack width="100%" gap={6} flexWrap="wrap">
                    {photos.map((photo, photoIndex) => (
                      <YStack
                        key={`${photo.uri}-${photoIndex}`}
                        testID={`business-trade-service-${index}-photo-${photoIndex}`}
                        width={56}
                        height={56}
                        rounded={12}
                        bg="surface2"
                        borderWidth={1}
                        borderColor="borderColor"
                        overflow="hidden"
                      >
                        <OptimizedImage
                          src={photo.uri}
                          alt={`${dictionary.businessServicePhotosLabel} ${photoIndex + 1}`}
                          fill
                          objectFit="cover"
                          rounded={12}
                          priority
                        />
                      </YStack>
                    ))}
                  </XStack>
                ) : null}
              </YStack>
            );
          })}
        </YStack>
      )}
    </YStack>
  );
}

function WorksSection({
  variant,
  services,
  works,
  quota,
  onChange,
  addLabel,
  photosQuota,
  workServiceLinkQuota,
  onPickPhoto,
}: {
  readonly variant: AuthVariant;
  readonly services: readonly BusinessDraftService[];
  readonly works: readonly BusinessDraftWorkEntry[];
  readonly quota: number;
  readonly onChange: (works: readonly BusinessDraftWorkEntry[]) => void;
  readonly addLabel: string;
  readonly photosQuota: number;
  readonly workServiceLinkQuota: number;
  readonly onPickPhoto?: BusinessMediaPicker;
}) {
  const { dictionary } = useLocale();
  const [workTitle, setWorkTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [draftPhotos, setDraftPhotos] = useState<readonly BusinessMediaSelection[]>([]);
  const [workPhotos, setWorkPhotos] = useState<
    Readonly<Record<string, readonly BusinessMediaSelection[]>>
  >({});
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<BusinessWorkEntryFieldErrors>({});
  const quotaReached = works.length >= quota;

  const validate = (nextTitle: string, nextDescription: string): BusinessWorkEntryFieldErrors =>
    validateBusinessWorkEntryForm({
      title: nextTitle,
      description: nextDescription,
    });

  const add = (): void => {
    const nextErrors = validate(workTitle, description);

    setSubmitted(true);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0 || quotaReached) {
      return;
    }

    const id = createBusinessCatalogId("work");

    const selectedServiceExists =
      selectedServiceId !== null && services.some((service) => service.id === selectedServiceId);

    const selectedServiceLinks =
      selectedServiceId === null
        ? 0
        : works.filter((work) => work.serviceId === selectedServiceId).length;

    const serviceId =
      selectedServiceExists && selectedServiceLinks < workServiceLinkQuota
        ? selectedServiceId
        : null;

    setWorkPhotos((current) => ({ ...current, [id]: draftPhotos }));

    onChange([
      ...works,
      {
        id,
        title: workTitle.trim(),
        description: description.trim(),
        serviceId,
      },
    ]);
    setWorkTitle("");
    setDescription("");
    setSelectedServiceId(null);
    setDraftPhotos([]);
    setSubmitted(false);
    setErrors({});
  };

  const remove = (workId: string): void => {
    setWorkPhotos((current) => {
      const next = { ...current };

      delete next[workId];

      return next;
    });

    onChange(works.filter((item) => item.id !== workId));
  };

  const titleField = (
    <BusinessField
      testID="business-trade-work-title"
      label={dictionary.businessWorkTitle}
      value={workTitle}
      onChangeText={(value) => {
        setWorkTitle(value);

        if (submitted) {
          setErrors(validate(value, description));
        }
      }}
      error={submitted && errors.title === "required" ? dictionary.businessWorkTitleRequired : null}
    />
  );

  const descriptionField = (
    <BusinessField
      testID="business-trade-work-description"
      label={dictionary.businessWorkDescription}
      value={description}
      onChangeText={(value) => {
        setDescription(value);

        if (submitted) {
          setErrors(validate(workTitle, value));
        }
      }}
      multiline
      minHeight={96}
      error={
        submitted && errors.description === "required"
          ? dictionary.businessWorkDescriptionRequired
          : null
      }
    />
  );

  return (
    <YStack width="100%" gap={8}>
      <XStack width="100%" items="center" justify="flex-end" gap={8}>
        <FittedText
          testID="business-trade-works-quota"
          text={dictionary.businessCatalogQuota(works.length, quota)}
          maxFontSize={13}
          minFontSize={10}
          color="muted"
          fill={false}
        />
      </XStack>
      <YStack width="100%" gap={8}>
        {titleField}
        {descriptionField}
        <YStack width="100%" gap={6}>
          <FittedText
            text={dictionary.businessWorkRelatedService}
            maxFontSize={13}
            minFontSize={10}
            color="muted"
            fill={false}
          />
          {services.length === 0 ? (
            <Text color="muted" fontSize={12}>
              {dictionary.businessWorkRelatedServiceEmpty}
            </Text>
          ) : (
            <>
              <XStack gap={6} flexWrap="wrap">
                {services.map((service, index) => {
                  const linked = works.filter((work) => work.serviceId === service.id).length;
                  const atLimit = linked >= workServiceLinkQuota;

                  return (
                    <BusinessChoiceChip
                      key={service.id}
                      testID={`business-trade-work-service-${index}`}
                      label={service.name}
                      selected={selectedServiceId === service.id}
                      disabled={atLimit}
                      onPress={() =>
                        setSelectedServiceId(selectedServiceId === service.id ? null : service.id)
                      }
                    />
                  );
                })}
              </XStack>
              <Text color="muted" fontSize={12}>
                {dictionary.businessWorkRelatedServiceLimit(workServiceLinkQuota)}
              </Text>
            </>
          )}
        </YStack>
        <YStack width="100%" gap={6}>
          <FittedText
            text={dictionary.businessWorkPhotosLabel}
            maxFontSize={13}
            minFontSize={10}
            color="muted"
            fill={false}
          />
          <BusinessCatalogPhotoPicker
            variant={variant}
            kind="work"
            photos={draftPhotos}
            maxPhotos={photosQuota}
            onChange={setDraftPhotos}
            onPick={onPickPhoto}
            testID="business-trade-work-photos"
            addLabel={dictionary.businessCatalogAddPhoto}
            removeLabel={dictionary.businessCatalogRemovePhoto}
          />
          <Text color="muted" fontSize={12} lineHeight={1.4}>
            {dictionary.businessWorkPhotosHint}
          </Text>
        </YStack>
        <BusinessAddButton
          testID="business-trade-work-add"
          label={addLabel}
          onPress={add}
          disabled={quotaReached}
        />
      </YStack>
      {quotaReached ? (
        <Text role="alert" color="error" fontSize={12}>
          {dictionary.businessCatalogQuotaReached(quota)}
        </Text>
      ) : null}
      <Text color="muted" fontSize={12} lineHeight={1.4}>
        {dictionary.businessWorkPrivacyWarning}
      </Text>
      {works.length === 0 ? (
        <Text color="muted" fontSize={12}>
          {dictionary.businessCatalogEmptyWorks}
        </Text>
      ) : (
        <YStack width="100%" gap={0}>
          {works.map((work, index) => {
            const photos = workPhotos[work.id] ?? [];
            const relatedService =
              work.serviceId === null
                ? undefined
                : services.find((service) => service.id === work.serviceId);

            return (
              <YStack
                key={work.id}
                testID={`business-trade-work-${index}`}
                width="100%"
                gap={8}
                py={10}
                borderBottomWidth={1}
                borderBottomColor="borderColor"
              >
                <XStack width="100%" items="flex-start" gap={12}>
                  <YStack
                    width={36}
                    height={36}
                    minW={36}
                    rounded={999}
                    bg="surface2"
                    items="center"
                    justify="center"
                  >
                    <Icon name="check" size={18} tone="ok" />
                  </YStack>
                  <YStack flex={1} minW={0} gap={2}>
                    <FittedText
                      text={work.title}
                      maxFontSize={14}
                      minFontSize={10}
                      color="text"
                      fontWeight="700"
                      fill={false}
                    />
                    <Text color="muted" fontSize={12}>
                      {work.description}
                    </Text>
                    {relatedService !== undefined ? (
                      <FittedText
                        testID={`business-trade-work-${index}-service`}
                        text={dictionary.businessWorkRelatedServiceTag(relatedService.name)}
                        maxFontSize={12}
                        minFontSize={9}
                        color="accent"
                        fontWeight="700"
                        fill={false}
                      />
                    ) : null}
                  </YStack>
                  <Button
                    testID={`business-trade-work-remove-${index}`}
                    type="button"
                    role="button"
                    aria-label={dictionary.businessCatalogRemoveItem(work.title)}
                    onPress={() => remove(work.id)}
                    width={40}
                    height={40}
                    minH={40}
                    p={0}
                    bg="transparent"
                    borderWidth={0}
                    items="center"
                    justify="center"
                  >
                    <Icon name="x" size={18} tone="muted" />
                  </Button>
                </XStack>
                {photos.length > 0 ? (
                  <XStack width="100%" gap={6} flexWrap="wrap" pl={48}>
                    {photos.map((photo, photoIndex) => (
                      <YStack
                        key={`${photo.uri}-${photoIndex}`}
                        testID={`business-trade-work-${index}-photo-${photoIndex}`}
                        width={56}
                        height={56}
                        rounded={12}
                        bg="surface2"
                        borderWidth={1}
                        borderColor="borderColor"
                        overflow="hidden"
                      >
                        <OptimizedImage
                          src={photo.uri}
                          alt={`${dictionary.businessWorkPhotosLabel} ${photoIndex + 1}`}
                          fill
                          objectFit="cover"
                          rounded={12}
                          priority
                        />
                      </YStack>
                    ))}
                  </XStack>
                ) : null}
              </YStack>
            );
          })}
        </YStack>
      )}
    </YStack>
  );
}

function tradeCardWidth(step: BusinessTradeCatalogStep, variant: AuthVariant): number | undefined {
  if (step !== "combined") {
    return undefined;
  }

  return variant === "web" ? 1040 : 900;
}

function StepHeading({
  step,
  variant,
  dictionary,
}: {
  readonly step: BusinessTradeCatalogStep;
  readonly variant: AuthVariant;
  readonly dictionary: Dictionary;
}): ReactNode {
  if (step === 1) {
    return (
      <YStack width="100%" gap={4}>
        <FittedText
          text={dictionary.businessTradeServicesTitle}
          maxFontSize={22}
          minFontSize={16}
          color="text"
          fontWeight="700"
          fill={false}
        />
        <Text color="muted" fontSize={14} lineHeight={1.4}>
          {dictionary.businessTradeServicesIntro}
        </Text>
      </YStack>
    );
  }

  if (step === 2) {
    return (
      <YStack width="100%" gap={4}>
        <FittedText
          text={dictionary.businessWorksTitle}
          maxFontSize={22}
          minFontSize={16}
          color="text"
          fontWeight="700"
          fill={false}
        />
        <Text color="muted" fontSize={14} lineHeight={1.4}>
          {dictionary.businessWorksIntro}
        </Text>
      </YStack>
    );
  }

  return (
    <YStack width="100%" gap={4}>
      <FittedText
        text={dictionary.businessTradeCatalogTitle}
        maxFontSize={variant === "mobile" ? 22 : 24}
        minFontSize={16}
        color="text"
        fontWeight="700"
        fill={false}
      />
      <Text color="muted" fontSize={14} lineHeight={1.4}>
        {dictionary.businessTradeCatalogIntro}
      </Text>
    </YStack>
  );
}

function tradeStepLabel(step: BusinessTradeCatalogStep, dictionary: Dictionary): string {
  if (step === 1) {
    return dictionary.businessTradeServicesStep;
  }

  if (step === 2) {
    return dictionary.businessTradeWorksStep;
  }

  return dictionary.businessStepServices;
}

export function BusinessTradeCatalogScreen({
  variant,
  step,
  services,
  servicesQuota,
  works,
  worksQuota,
  workPhotosOwnsMedia,
  photosQuota,
  servicePhotosQuota,
  workServiceLinkQuota,
  onChangeServices,
  onChangeWorks,
  onChangeWorkPhotosOwnsMedia,
  onPickPhoto,
  onContinue,
  onComplete,
  onTerms,
  onPrivacy,
  tabs,
  onSelectStep,
}: {
  readonly variant: AuthVariant;
  readonly step: BusinessTradeCatalogStep;
  readonly services: readonly BusinessDraftService[];
  readonly servicesQuota: number;
  readonly works: readonly BusinessDraftWorkEntry[];
  readonly worksQuota: number;
  readonly workPhotosOwnsMedia: boolean;
  readonly photosQuota: number;
  readonly servicePhotosQuota: number;
  readonly workServiceLinkQuota: number;
  readonly onChangeServices: (services: readonly BusinessDraftService[]) => void;
  readonly onChangeWorks: (works: readonly BusinessDraftWorkEntry[]) => void;
  readonly onChangeWorkPhotosOwnsMedia: (ownsMedia: boolean) => void;
  readonly onPickPhoto?: BusinessMediaPicker;
  readonly onContinue?: () => void;
  readonly onComplete?: () => void;
  readonly onTerms?: () => void;
  readonly onPrivacy?: () => void;
  readonly tabs?: readonly BusinessRegistrationStepTab[];
  readonly onSelectStep?: (tab: BusinessRegistrationStepTab) => void;
}) {
  const { dictionary } = useLocale();
  const combined = step === "combined";

  const handleChangeServices = (nextServices: readonly BusinessDraftService[]): void => {
    const serviceIds = new Set(nextServices.map((service) => service.id));

    onChangeServices(nextServices);

    if (works.some((work) => work.serviceId !== null && !serviceIds.has(work.serviceId))) {
      onChangeWorks(
        works.map((work) =>
          work.serviceId !== null && !serviceIds.has(work.serviceId)
            ? { ...work, serviceId: null }
            : work,
        ),
      );
    }
  };

  const servicesSection = (
    <BusinessFormSection
      testID="business-trade-section-services"
      title={combined ? dictionary.businessTradeServicesTitle : dictionary.businessServicesAdded}
    >
      <ServicesSection
        variant={variant}
        services={services}
        quota={servicesQuota}
        photoQuota={servicePhotosQuota}
        onChange={handleChangeServices}
        onPickPhoto={onPickPhoto}
      />
    </BusinessFormSection>
  );

  const worksSection = (
    <BusinessFormSection
      testID="business-trade-section-works"
      title={combined ? dictionary.businessWorksTitle : dictionary.businessWorksAdded}
    >
      <WorksSection
        variant={variant}
        services={services}
        works={works}
        quota={worksQuota}
        onChange={onChangeWorks}
        addLabel={combined ? dictionary.businessCatalogAdd : dictionary.businessWorkAdd}
        photosQuota={photosQuota}
        workServiceLinkQuota={workServiceLinkQuota}
        onPickPhoto={onPickPhoto}
      />
    </BusinessFormSection>
  );

  const permissionsSection = (
    <BusinessFormSection
      testID="business-trade-section-permissions"
      title={dictionary.businessSectionPermissions}
    >
      <BusinessOwnershipCard
        testID="business-trade-photos-ownership"
        legalTestID="business-trade-photos-legal-text"
        label={dictionary.businessOwnershipDeclaration}
        checked={workPhotosOwnsMedia}
        onToggle={() => onChangeWorkPhotosOwnsMedia(!workPhotosOwnsMedia)}
        onTerms={onTerms}
        onPrivacy={onPrivacy}
      />
    </BusinessFormSection>
  );

  const heading = <StepHeading step={step} variant={variant} dictionary={dictionary} />;

  let content: ReactNode;

  if (combined) {
    content = (
      <>
        {heading}
        <XStack width="100%" gap={24} items="flex-start">
          <YStack flex={1} minW={0} gap={14}>
            {servicesSection}
          </YStack>
          <YStack flex={1} minW={0} gap={12}>
            {worksSection}
            {permissionsSection}
            <BusinessContinueButton
              testID="business-trade-complete"
              label={dictionary.businessCatalogSaveAndContinue}
              disabled={onComplete === undefined}
              onPress={onComplete}
            />
          </YStack>
        </XStack>
      </>
    );
  } else if (step === 1) {
    content = (
      <>
        {heading}
        {servicesSection}
      </>
    );
  } else {
    content = (
      <>
        {heading}
        {worksSection}
        {permissionsSection}
      </>
    );
  }

  let footer: ReactNode = null;

  if (!combined) {
    footer =
      step === 2 ? (
        <BusinessContinueButton
          testID="business-trade-complete"
          label={dictionary.businessCatalogSaveAndContinue}
          disabled={onComplete === undefined}
          onPress={onComplete}
        />
      ) : (
        <BusinessContinueButton
          testID="business-trade-continue"
          label={dictionary.businessContinue}
          disabled={onContinue === undefined}
          onPress={onContinue}
        />
      );
  }

  return (
    <BusinessScreenLayout
      variant={variant}
      testID="business-trade-catalog-screen"
      step={4}
      stepLabel={tradeStepLabel(step, dictionary)}
      tabs={tabs}
      onSelectStep={onSelectStep}
      cardWidth={tradeCardWidth(step, variant)}
    >
      <YStack width="100%" gap={12}>
        {content}
        {footer}
      </YStack>
    </BusinessScreenLayout>
  );
}
