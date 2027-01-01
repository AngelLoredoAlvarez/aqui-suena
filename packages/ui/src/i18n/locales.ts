// Shared locale contract. Spanish and English ship now; adding a language
// means adding one dictionary below plus one entry in SupportedLocale.
// The parity test in i18n.test.ts fails when a key is missing, so drift
// between languages is caught at test time, not in production.

export type SupportedLocale = "es" | "en";

export type Dictionary = {
  readonly playing: string;
  readonly paused: string;
  readonly loading: string;
  readonly pause: string;
  readonly resume: string;
  readonly tapToEnableSound: string;
  readonly tapToPlay: string;
  readonly movePlayer: string;
  readonly sheetTitle: string;
  readonly changeStation: (name: string) => string;
  readonly liveBadge: string;
  readonly closeSheet: string;
  readonly signalUnavailable: string;
  readonly playbackFailed: string;
  readonly listening: (count: number) => string;
  readonly appTitle: string;
  readonly goHome: string;
  readonly trayPlay: string;
  readonly trayPause: string;
  readonly trayStations: string;
  readonly trayCloseToTray: string;
  readonly trayToggleWindow: string;
  readonly trayQuit: string;
  readonly open: string;
  readonly closed: string;
  readonly delivery: string;
  readonly deliveryBadge: string;
  readonly category: (value: string) => string;
  readonly opensAt: (time: string) => string;
  readonly viewBusiness: string;
  readonly viewServices: string;
  readonly noSponsoredBusinesses: string;
  readonly noSponsoredBusinessesHint: string;
  readonly adGroupLabel: (index: number, count: number) => string;
  readonly previousAd: string;
  readonly nextAd: string;
  readonly previousImage: string;
  readonly nextImage: string;
  readonly showImage: (index: number, count: number) => string;
  readonly openFlyer: string;
  readonly closeFlyer: string;
  readonly fullscreenFlyer: string;
  readonly zoomIn: string;
  readonly zoomOut: string;
  readonly resetZoom: string;
  readonly downloadFlyer: string;
  readonly saveFlyer: string;
  readonly shareFlyer: string;
  readonly saveFlyerDeniedTitle: string;
  readonly saveFlyerDeniedMessage: string;
  readonly openSettings: string;
  readonly searchBusinesses: string;
  readonly searchBusinessesAria: string;
  readonly categories: string;
  readonly back: string;
  readonly assistant: string;
  readonly assistantAria: string;
  readonly changeLanguage: string;
  readonly languageLabel: string;
  readonly openMenu: string;
  readonly menuTitle: string;
  readonly menuBusinessTitle: string;
  readonly menuBusinessDescription: string;
  readonly menuLoginTitle: string;
  readonly menuLoginDescription: string;
  readonly menuSignOut: string;
  readonly menuDeleteAccount: string;
  readonly ownerEmptyTitle: string;
  readonly ownerEmptyDescription: string;
  readonly ownerRegisterBusiness: string;
  readonly ownerLoadError: string;
  readonly spotTitle: string;
  readonly spotSectionTitle: string;
  readonly spotCaptureTitle: string;
  readonly spotCaptureHint: string;
  readonly spotEmptyTitle: string;
  readonly spotEmptyBody: string;
  readonly spotOwnershipDeclaration: string;
  readonly spotUploadAction: string;
  readonly spotBlockedTitle: string;
  readonly spotBlockedBody: string;
  readonly spotSeePlans: string;
  readonly spotPreviewPlay: string;
  readonly spotPreviewPause: string;
  readonly spotDurationOfMax: (duration: string, max: number) => string;
  readonly spotMaxDuration: (max: number) => string;
  readonly spotReplace: string;
  readonly spotDelete: string;
  readonly spotNormalizeNote: string;
  readonly spotFrequencyTitle: string;
  readonly spotFrequencyBody: string;
  readonly spotActiveLabel: string;
  readonly spotSave: string;
  readonly spotUploadingProgress: (progress: number) => string;
  readonly spotNormalizeAfterUpload: string;
  readonly spotUploadLegalPrefix: string;
  readonly spotCancelUpload: string;
  readonly spotUploadError: string;
  readonly spotRetry: string;
  readonly spotLoadError: string;
  readonly closeMenu: string;
  readonly labsTagline: string;
  readonly labsDescription: string;
  readonly changeTheme: string;
  readonly advertisements: string;
  readonly myBusinesses: string;
  readonly businesses: string;
  readonly privacyNotice: string;
  readonly termsAndConditions: string;
  readonly reportContent: string;
  readonly reportQuestion: string;
  readonly reportIntro: string;
  readonly reportReasonIllegal: string;
  readonly reportReasonUnauthorized: string;
  readonly reportReasonSexualViolence: string;
  readonly reportReasonImpersonation: string;
  readonly reportReasonOther: string;
  readonly reportSubmit: string;
  readonly reportCancel: string;
  readonly reportSending: string;
  readonly reportError: string;
  readonly allFilter: string;
  readonly openNowFilter: string;
  readonly deliveryFilter: string;
  readonly searchPlaceholder: string;
  readonly clearSearch: string;
  readonly searchResults: (count: number) => string;
  readonly searchSourceName: string;
  readonly searchSourceCategory: string;
  readonly searchSourceProduct: string;
  readonly searchSourceMixed: string;
  readonly searchCategory: (name: string) => string;
  readonly paidPlansFirst: string;
  readonly searchNoResults: string;
  readonly searchNoResultsFor: (term: string) => string;
  readonly searchNoResultsHint: string;
  readonly searchError: string;
  readonly recentSearches: string;
  readonly recentSearchName: string;
  readonly recentSearchCategory: string;
  readonly productMatch: (name: string, price: string) => string;
  readonly phone: string;
  readonly whatsapp: string;
  readonly address: string;
  readonly schedule: string;
  readonly call: string;
  readonly directions: string;
  readonly weekdays: readonly string[];
  readonly assistantSubtitle: string;
  readonly assistantGreeting: string;
  readonly assistantDisclaimer: string;
  readonly assistantPlaceholder: string;
  readonly assistantSend: string;
  readonly assistantAttach: string;
  readonly assistantThinking: string;
  readonly assistantError: string;
  readonly assistantClose: string;
  readonly assistantPromptCategory: (category: string) => string;
  readonly assistantPromptOpenNow: string;
  readonly assistantPromptDelivery: string;
  readonly assistantSuggestionsLabel: string;
  readonly linkKindBusiness: string;
  readonly linkKindProduct: string;
  readonly linkKindFlyer: string;
  readonly viewAllBusinesses: string;
  readonly viewAllLinks: string;
  readonly detailError: string;
  readonly businessNotFound: string;
  readonly productNotFound: string;
  readonly productLabel: string;
  readonly serviceNotFound: string;
  readonly serviceLabel: string;
  readonly productsCount: (count: number) => string;
  readonly productsFrom: (price: string) => string;
  readonly viewProducts: string;
  readonly viewProductsAvailable: (count: number) => string;
  readonly backToProducts: string;
  readonly productDisclaimer: string;
  readonly backToServices: string;
  readonly serviceDisclaimer: string;
  readonly orderWhatsApp: string;
  readonly askWhatsApp: string;
  readonly bookWhatsApp: string;
  readonly retry: string;
  readonly productsTitle: string;
  readonly servicesTitle: string;
  readonly servicesCount: (count: number) => string;
  readonly serviceQuote: string;
  readonly pricesInMxn: string;
  readonly assistantImageAttached: string;
  readonly assistantRemoveImage: string;
  readonly signIn: string;
  readonly createAccount: string;
  readonly emailLabel: string;
  readonly passwordLabel: string;
  readonly confirmPasswordLabel: string;
  readonly showPassword: string;
  readonly hidePassword: string;
  readonly continueWithGoogle: string;
  readonly continueWithFacebook: string;
  readonly orWithEmail: string;
  readonly forgotPassword: string;
  readonly signingIn: string;
  readonly creatingAccount: string;
  readonly savingPassword: string;
  readonly emailUsageHint: string;
  readonly invalidCredentials: string;
  readonly emailAlreadyRegistered: string;
  readonly weakPassword: string;
  readonly authGenericError: string;
  readonly tooManyAttempts: string;
  readonly tryAgainIn: (time: string) => string;
  readonly verifyEmailTitle: string;
  readonly enterCode: string;
  readonly codeSentTo: (email: string) => string;
  readonly codeSentToShort: (email: string) => string;
  readonly resendCodeIn: (time: string) => string;
  readonly resendCode: string;
  readonly verifyAction: string;
  readonly codeInvalid: string;
  readonly codeExpired: string;
  readonly sendNewCode: string;
  readonly recoverPasswordTitle: string;
  readonly recoverIntro: string;
  readonly sendCode: string;
  readonly checkEmailTitle: string;
  readonly checkEmailBody: (email: string) => string;
  readonly enterCodeAction: string;
  readonly newPasswordTitle: string;
  readonly newPasswordHeading: string;
  readonly newPasswordIntro: string;
  readonly savePassword: string;
  readonly passwordUpdatedTitle: string;
  readonly passwordUpdatedBody: string;
  readonly authTermsPrefix: string;
  readonly authTermsConjunction: string;
  readonly authTermsSuffix: string;
  readonly requiredField: string;
  readonly invalidEmail: string;
  readonly passwordTooShort: (minimum: number) => string;
  readonly passwordMismatch: string;
  readonly codeRequired: string;
  readonly otpDigitLabel: (index: number) => string;
  readonly businessRegistrationTitle: string;
  readonly businessStepLabel: (step: number, label: string) => string;
  readonly businessStepCategory: string;
  readonly businessStepTrade: string;
  readonly businessStepProfessional: string;
  readonly businessStepBusiness: string;
  readonly businessStepPlan: string;
  readonly businessStepPublish: string;
  readonly businessStepFlyer: string;
  readonly businessStepProducts: string;
  readonly businessStepServices: string;
  readonly businessStepSpot: string;
  readonly businessPublishTitle: string;
  readonly businessPublishTermsTitle: string;
  readonly businessPublishTermsBody: string;
  readonly businessPublishPrivacySummary: string;
  readonly businessPublishAgeDeclaration: string;
  readonly businessPublishTermsDeclaration: string;
  readonly businessPublishAgeRequired: string;
  readonly businessPublishTermsRequired: string;
  readonly businessPublishAcceptAndPublish: string;
  readonly businessPublishContinueToPayment: string;
  readonly businessPaymentTitle: string;
  readonly businessPaymentPlanLabel: string;
  readonly businessPaymentAmountLabel: string;
  readonly businessPaymentChargeNote: (period: string) => string;
  readonly businessPaymentPeriodMonth: string;
  readonly businessPaymentPeriodYear: string;
  readonly businessPaymentMethodLabel: string;
  readonly businessPaymentMethodCard: string;
  readonly businessPaymentMethodCash: string;
  readonly businessPaymentMethodSpei: string;
  readonly businessPaymentCardSecureNote: string;
  readonly businessPaymentCardNumberLabel: string;
  readonly businessPaymentCardNumberPlaceholder: string;
  readonly businessPaymentCardNumberRequired: string;
  readonly businessPaymentCardNumberInvalid: string;
  readonly businessPaymentCardNameLabel: string;
  readonly businessPaymentCardNamePlaceholder: string;
  readonly businessPaymentCardNameRequired: string;
  readonly businessPaymentCardExpiryLabel: string;
  readonly businessPaymentCardExpiryPlaceholder: string;
  readonly businessPaymentCardExpiryRequired: string;
  readonly businessPaymentCardExpiryInvalid: string;
  readonly businessPaymentCardCvvLabel: string;
  readonly businessPaymentCardCvvPlaceholder: string;
  readonly businessPaymentCardCvvRequired: string;
  readonly businessPaymentCardCvvInvalid: string;
  readonly businessPaymentCashNote: string;
  readonly businessPaymentSpeiNote: string;
  readonly businessPaymentPayAmount: (amount: string) => string;
  readonly businessPaymentGenerateCash: string;
  readonly businessPaymentGenerateSpei: string;
  readonly businessPaymentSubmitError: string;
  readonly businessPaymentRefreshError: string;
  readonly businessPaymentSuccessTitle: string;
  readonly businessPaymentSuccessHeading: string;
  readonly businessPaymentSuccessBody: string;
  readonly businessPaymentReceiptEmail: (email: string) => string;
  readonly businessPaymentViewBusiness: string;
  readonly businessPaymentCashTitle: string;
  readonly businessPaymentSpeiTitle: string;
  readonly businessPaymentCashReferenceLabel: string;
  readonly businessPaymentSpeiReferenceLabel: string;
  readonly businessPaymentCopy: string;
  readonly businessPaymentCopied: string;
  readonly businessPaymentExpiresLabel: string;
  readonly businessPaymentCashAfterNote: string;
  readonly businessPaymentSpeiAfterNote: string;
  readonly businessPaymentHaveReference: string;
  readonly businessPaymentHaveTransfer: string;
  readonly businessPaymentPendingTitle: string;
  readonly businessPaymentPendingHeading: string;
  readonly businessPaymentPendingBody: string;
  readonly businessPaymentPendingNote: string;
  readonly businessPaymentCheckPayment: string;
  readonly businessPaymentViewReference: string;
  readonly businessPaymentChangeMethod: string;
  readonly businessPaymentExpiredHeading: string;
  readonly businessPaymentExpiredBody: string;
  readonly businessPaymentNewReference: string;
  readonly businessPaymentPayWithCard: string;
  readonly businessPaymentDeclinedHeading: string;
  readonly businessPaymentDeclinedBody: string;
  readonly businessPaymentRetry: string;
  readonly businessPaymentPayWithCashOrSpei: string;
  readonly businessPaymentRedirectHeading: string;
  readonly businessPaymentRedirectBody: string;
  readonly businessPaymentContinueVerification: string;
  readonly businessPaymentRefundedHeading: string;
  readonly businessPaymentRefundedBody: string;
  readonly businessPaymentMethodValueCash: string;
  readonly businessPaymentFolioLabel: string;
  readonly businessPublishedTitle: string;
  readonly businessPublishedHeading: string;
  readonly businessPublishedBody: string;
  readonly businessPublishedViewBusiness: string;
  readonly businessAllergen: (value: string) => string;
  readonly businessCatalogQuota: (used: number, max: number) => string;
  readonly businessCatalogQuotaReached: (max: number) => string;
  readonly businessCatalogEmptyProducts: string;
  readonly businessCatalogEmptyServices: string;
  readonly businessCatalogEmptyWorks: string;
  readonly businessCatalogAdd: string;
  readonly businessCatalogRemoveItem: (label: string) => string;
  readonly businessCatalogAddPhoto: string;
  readonly businessCatalogRemovePhoto: (index: number) => string;
  readonly businessCatalogSaveProduct: string;
  readonly businessCatalogEditProduct: (name: string) => string;
  readonly businessCatalogPublish: string;
  readonly businessCatalogSaveAndContinue: string;
  readonly businessCatalogSaveAndPublish: string;
  readonly businessCatalogDeleteConfirm: string;
  readonly businessCatalogCancel: string;
  readonly businessCatalogDelete: string;
  readonly businessProductsTitle: string;
  readonly businessProductsAdd: string;
  readonly businessProductsPhotoPlaceholder: string;
  readonly businessProductsNote: string;
  readonly businessProductNewTitle: string;
  readonly businessProductEditTitle: string;
  readonly businessProductPhotos: string;
  readonly businessProductPhoto: string;
  readonly businessProductName: string;
  readonly businessProductPrice: string;
  readonly businessProductPricePlaceholder: string;
  readonly businessProductDescription: string;
  readonly businessProductIngredients: string;
  readonly businessProductIngredientOptions: readonly string[];
  readonly businessProductIngredientLabel: string;
  readonly businessProductContains: string;
  readonly businessProductPartCode: string;
  readonly businessProductBrand: string;
  readonly businessProductCondition: string;
  readonly businessProductConditionNew: string;
  readonly businessProductConditionUsed: string;
  readonly businessProductConditionRebuilt: string;
  readonly businessProductWarranty: string;
  readonly businessProductCompatibility: string;
  readonly businessProductCompatibilityLabel: string;
  readonly businessProductAddCompatibility: string;
  readonly businessProductDelete: string;
  readonly businessProductDeleteQuestion: string;
  readonly businessProductNameRequired: string;
  readonly businessProductPriceRequired: string;
  readonly businessProductPriceInvalid: string;
  readonly businessProductConditionRequired: string;
  readonly businessProfessionalServicesTitle: string;
  readonly businessProfessionalServicesIntro: (max: number) => string;
  readonly businessServiceName: string;
  readonly businessServiceDescription: string;
  readonly businessServiceModality: string;
  readonly businessServiceModalityInPerson: string;
  readonly businessServiceModalityOnline: string;
  readonly businessServiceModalityHome: string;
  readonly businessServiceQuoteTitle: string;
  readonly businessServiceQuoteBody: string;
  readonly businessServiceAdd: string;
  readonly businessServiceAdded: (count: number) => string;
  readonly businessServicesAdded: string;
  readonly businessServiceNameRequired: string;
  readonly businessServiceDescriptionRequired: string;
  readonly businessServiceModalityRequired: string;
  readonly businessServicePriceOptional: string;
  readonly businessServicePriceInvalid: string;
  readonly businessServiceDescriptionOptional: string;
  readonly businessServiceSave: string;
  readonly businessServiceEdit: (name: string) => string;
  readonly businessServicePhotosLabel: string;
  readonly businessTradeServicesTitle: string;
  readonly businessTradeServicesIntro: string;
  readonly businessTradeServicesStep: string;
  readonly businessTradeWorksStep: string;
  readonly businessWorksTitle: string;
  readonly businessWorksIntro: string;
  readonly businessWorkTitle: string;
  readonly businessWorkDescription: string;
  readonly businessWorkRelatedService: string;
  readonly businessWorkRelatedServiceEmpty: string;
  readonly businessWorkRelatedServiceLimit: (max: number) => string;
  readonly businessWorkRelatedServiceTag: (name: string) => string;
  readonly businessWorkAdd: string;
  readonly businessWorkPrivacyWarning: string;
  readonly businessWorksAdded: string;
  readonly businessWorkTitleRequired: string;
  readonly businessWorkDescriptionRequired: string;
  readonly businessWorkPhotosLabel: string;
  readonly businessWorkPhotosHint: string;
  readonly businessTradeCatalogTitle: string;
  readonly businessTradeCatalogIntro: string;
  readonly businessSectionIdentity: string;
  readonly businessSectionDetails: string;
  readonly businessSectionHours: string;
  readonly businessSectionService: string;
  readonly businessSectionPermissions: string;
  readonly businessCategoryTitle: string;
  readonly businessCategoryIntro: string;
  readonly businessCategoryHint: (value: string) => string;
  readonly businessCategoryRequired: string;
  readonly businessSubcategoryRequired: string;
  readonly businessTradeTitle: string;
  readonly businessTradeIntro: string;
  readonly businessProfessionalTitle: string;
  readonly businessProfessionalIntro: string;
  readonly businessContinue: string;
  readonly businessNameLabel: string;
  readonly businessNameInvalid: string;
  readonly businessCountryCodeTitle: string;
  readonly businessCountryCodeLabel: string;
  readonly businessCountrySearchLabel: string;
  readonly businessCountrySearchPlaceholder: string;
  readonly businessCountryNoResults: string;
  readonly businessClose: string;
  readonly businessScheduleLabel: string;
  readonly businessScheduleInvalid: string;
  readonly businessAddHours: string;
  readonly businessRemoveHours: string;
  readonly businessOpenTimeLabel: string;
  readonly businessCloseTimeLabel: string;
  readonly businessOpenTimePlaceholder: string;
  readonly businessCloseTimePlaceholder: string;
  readonly businessSpecialHoursLabel: string;
  readonly businessSpecialHoursHint: string;
  readonly businessSpecialHoursAdd: string;
  readonly businessSpecialHoursRemove: string;
  readonly businessSpecialHoursNameLabel: string;
  readonly businessSpecialHoursNamePlaceholder: string;
  readonly businessSpecialHoursDateLabel: string;
  readonly businessSpecialHoursDatePlaceholder: string;
  readonly businessSpecialHoursClosed: string;
  readonly businessSpecialHoursInvalid: string;
  readonly businessDeliveryQuestion: string;
  readonly businessEmergency24hQuestion: string;
  readonly business24hServiceQuestion: string;
  readonly businessDeliveryPricingLabel: string;
  readonly businessDeliveryFree: string;
  readonly businessDeliveryPaid: string;
  readonly businessDeliveryConditionsLabel: string;
  readonly businessDeliveryConditionDistance: string;
  readonly businessDeliveryConditionZone: string;
  readonly businessDeliveryConditionMinimumOrder: string;
  readonly businessDeliveryConditionSchedule: string;
  readonly businessDeliveryConditionOther: string;
  readonly businessDeliveryConditionOtherLabel: string;
  readonly businessDeliveryConditionsRequired: string;
  readonly businessDeliveryConditionOtherRequired: string;
  readonly businessLogoUpload: string;
  readonly businessCoverUpload: string;
  readonly businessMediaUploadError: string;
  readonly businessOwnershipDeclaration: string;
  readonly businessLegalSeePrefix: string;
  readonly businessLegalConjunction: string;
  readonly businessLegalSuffix: string;
  readonly businessOwnershipRequired: string;
  readonly businessFlyerTitle: string;
  readonly businessFlyerIntro: string;
  readonly businessFlyerUpload: string;
  readonly businessFlyerChangeImage: string;
  readonly businessFlyerFormatHint: string;
  readonly businessFlyerOwnershipDeclaration: string;
  readonly businessFlyerRequired: string;
  readonly businessFlyerSave: string;
  readonly businessPhoneInvalid: string;
  readonly businessWhatsappInvalid: string;
  readonly businessPlanTitle: string;
  readonly businessPlanGroupLabel: string;
  readonly businessPlanBillingPeriodLabel: string;
  readonly businessPlanMonthly: string;
  readonly businessPlanAnnual: string;
  readonly businessPlanRecommended: string;
  readonly businessPlanName: (plan: string) => string;
  readonly businessPlanAudience: (plan: string) => string;
  readonly businessPlanPricePerYear: string;
  readonly businessPlanPricePerMonth: string;
  readonly businessPlanFreePrice: string;
  readonly businessPlanNoCard: string;
  readonly businessPlanNoCost: string;
  readonly businessPlanVatIncluded: string;
  readonly businessPlanMonthlyEquivalent: (amount: string) => string;
  readonly businessPlanAnnualSavings: string;
  readonly businessPlanLegalNotice: string;
  readonly businessPlanCompare: string;
  readonly businessPlanCompareTitle: string;
  readonly businessPlanCompareUsage: string;
  readonly businessPlanCompareFeatures: string;
  readonly businessPlanCompareVisibility: string;
  readonly businessPlanCompareSupport: string;
  readonly businessPlanCompareStats: string;
  readonly businessPlanCompareBilling: string;
  readonly businessPlanCompareBusinesses: string;
  readonly businessPlanCompareServices: string;
  readonly businessPlanCompareProducts: string;
  readonly businessPlanCompareContact: string;
  readonly businessPlanCompareWorkGallery: string;
  readonly businessPlanCompareProductCatalog: string;
  readonly businessPlanCompareEmergency: string;
  readonly businessPlanComparePush: string;
  readonly businessPlanCompareSpot: string;
  readonly businessPlanCompareCarousel: string;
  readonly businessPlanCompareSupportChannel: string;
  readonly businessPlanCompareSupportCommunity: string;
  readonly businessPlanCompareSupportTrades: string;
  readonly businessPlanCompareSupportCommerce: string;
  readonly businessPlanCompareStatsContact: string;
  readonly businessPlanCompareStatsActions: string;
  readonly businessPlanCompareStatsProducts: string;
  readonly businessPlanCompareAnnualPrice: string;
  readonly businessPlanCompareReceipt: string;
  readonly businessPlanCompareNotIncluded: string;
  readonly businessPlanStartFree: string;
  readonly businessPlanChoose: (planName: string) => string;
  readonly businessPlanFeatureBusinesses: (count: number) => string;
  readonly businessPlanFeatureFlyerCooldown: (days: number) => string;
  readonly businessPlanFeatureContact: string;
  readonly businessPlanFeatureBasicStats: string;
  readonly businessPlanFeatureServices: (count: number) => string;
  readonly businessPlanFeatureWorkGallery: (jobs: number, photos: number) => string;
  readonly businessPlanFeatureEmergency: string;
  readonly businessPlanFeaturePrioritySupport: string;
  readonly businessPlanFeatureProducts: (products: number, photos: number) => string;
  readonly businessPlanFeatureFeaturedProduct: string;
  readonly businessPlanFeatureAdvancedStats: string;
  readonly businessPlanFeaturePush: string;
  readonly businessPlanFeatureSpot: string;
  readonly businessPlanFeatureDedicatedSupport: string;
};

const categoryLabelsEs: Readonly<Record<string, string>> = {
  food: "Comida",
  beverages: "Bebidas",
  health: "Salud",
  "auto-parts": "Autopartes",
  hardware: "Ferretería",
  computing: "Cómputo",
  clothing: "Ropa y calzado",
  beauty: "Belleza",
  trades: "Oficios",
  professional: "Asesorías",
  other: "Otro",
  dentist: "Dentistas",
  electrician: "Electricistas",
  plumber: "Plomeros",
  mason: "Albañiles",
  carpenter: "Carpinteros",
  painter: "Pintores",
  welder: "Herreros",
  locksmith: "Cerrajeros",
  hvac: "Clima y A/C",
  gardener: "Jardineros",
  mechanic: "Mecánicos",
  cleaning: "Limpieza",
  laundry: "Lavanderías",
  "pest-control": "Fumigación",
  "other-trade": "Otro oficio",
  lawyer: "Abogados",
  accountant: "Contadores",
  notary: "Notarios",
  "paperwork-agent": "Gestores",
  "tax-advisor": "Fiscalistas",
  "insurance-advisor": "Seguros",
  "real-estate-advisor": "Inmobiliario",
  "financial-advisor": "Financieros",
  "business-consultant": "Consultores",
  "labor-advisor": "Laborales",
  appraiser: "Peritos",
  "foreign-trade": "Comercio ext.",
  "other-professional": "Otra asesoría",
};

const categoryLabelsEn: Readonly<Record<string, string>> = {
  food: "Food",
  beverages: "Beverages",
  health: "Health",
  "auto-parts": "Auto parts",
  hardware: "Hardware",
  computing: "Computing",
  clothing: "Clothing & footwear",
  beauty: "Beauty",
  trades: "Trades",
  professional: "Professional services",
  other: "Other",
  dentist: "Dentists",
  electrician: "Electricians",
  plumber: "Plumbers",
  mason: "Masons",
  carpenter: "Carpenters",
  painter: "Painters",
  welder: "Welders",
  locksmith: "Locksmiths",
  hvac: "HVAC",
  gardener: "Gardeners",
  mechanic: "Mechanics",
  cleaning: "Cleaning",
  laundry: "Laundries",
  "pest-control": "Pest control",
  "other-trade": "Other trade",
  lawyer: "Lawyers",
  accountant: "Accountants",
  notary: "Notaries",
  "paperwork-agent": "Paperwork agents",
  "tax-advisor": "Tax advisors",
  "insurance-advisor": "Insurance advisors",
  "real-estate-advisor": "Real estate",
  "financial-advisor": "Financial advisors",
  "business-consultant": "Business consultants",
  "labor-advisor": "Labor advisors",
  appraiser: "Appraisers",
  "foreign-trade": "Foreign trade",
  "other-professional": "Other professional service",
};

const businessCategoryHintsEs: Readonly<Record<string, string>> = {
  food: "Taquerías, cafeterías",
  beverages: "Bebidas frías y licores",
  health: "Dentistas, consultorios",
  "auto-parts": "Refacciones y llantas",
  hardware: "Herramientas y materiales",
  computing: "Equipos y refacciones",
  clothing: "Tiendas y boutiques",
  beauty: "Estéticas, barberías",
  trades: "Electricistas, plomeros",
  professional: "Abogados, contadores",
  other: "Escribe tu giro",
  dentist: "Dentistas",
  electrician: "Instalaciones y reparaciones",
  plumber: "Fugas, tinacos, drenaje",
  mason: "Obra y acabados",
  carpenter: "Muebles y puertas",
  painter: "Interiores y fachadas",
  welder: "Portones y rejas",
  locksmith: "Llaves y chapas",
  hvac: "Instalación y servicio",
  gardener: "Poda y mantenimiento",
  mechanic: "Taller y a domicilio",
  cleaning: "Casas y oficinas",
  laundry: "Ropa y tintorería",
  "pest-control": "Plagas y control",
  "other-trade": "Escribe tu oficio",
  lawyer: "Civil y penal",
  accountant: "Contabilidad",
  notary: "Escrituras",
  "paperwork-agent": "Trámites",
  "tax-advisor": "SAT",
  "insurance-advisor": "Vida y auto",
  "real-estate-advisor": "Compra y renta",
  "financial-advisor": "Ahorro y crédito",
  "business-consultant": "Negocios",
  "labor-advisor": "Contratos",
  appraiser: "Avalúos",
  "foreign-trade": "Import/export",
  "other-professional": "Escribe tu especialidad",
};

const businessCategoryHintsEn: Readonly<Record<string, string>> = {
  food: "Taquerias, cafés",
  beverages: "Cold drinks and spirits",
  health: "Dentists, clinics",
  "auto-parts": "Parts and tires",
  hardware: "Tools and materials",
  computing: "Equipment and parts",
  clothing: "Shops and boutiques",
  beauty: "Salons, barbershops",
  trades: "Electricians, plumbers",
  professional: "Lawyers, accountants",
  other: "Describe your category",
  dentist: "Dentists",
  electrician: "Installations and repairs",
  plumber: "Leaks, tanks, drains",
  mason: "Construction and finishes",
  carpenter: "Furniture and doors",
  painter: "Interiors and facades",
  welder: "Gates and railings",
  locksmith: "Keys and locks",
  hvac: "Installation and service",
  gardener: "Pruning and maintenance",
  mechanic: "Shop and mobile",
  cleaning: "Homes and offices",
  laundry: "Laundry and dry cleaning",
  "pest-control": "Pests and control",
  "other-trade": "Describe your trade",
  lawyer: "Civil and criminal",
  accountant: "Accounting",
  notary: "Deeds",
  "paperwork-agent": "Paperwork",
  "tax-advisor": "Tax authority",
  "insurance-advisor": "Life and auto",
  "real-estate-advisor": "Buying and renting",
  "financial-advisor": "Savings and credit",
  "business-consultant": "Business",
  "labor-advisor": "Contracts",
  appraiser: "Appraisals",
  "foreign-trade": "Import/export",
  "other-professional": "Describe your specialty",
};

const businessPlanNamesEs: Readonly<Record<string, string>> = {
  community: "Comunidad",
  trades: "Oficios & Servicios",
  commerce: "Comercios & Catálogo",
};

const businessPlanNamesEn: Readonly<Record<string, string>> = {
  community: "Community",
  trades: "Trades & Services",
  commerce: "Retail & Catalog",
};

const businessPlanAudiencesEs: Readonly<Record<string, string>> = {
  community: "Para negocios locales que quieren darse a conocer",
  trades: "Para electricistas, plomeros, técnicos y asesores",
  commerce: "Para tiendas, restaurantes y comercios con productos",
};

const businessPlanAudiencesEn: Readonly<Record<string, string>> = {
  community: "For local businesses that want to be discovered",
  trades: "For electricians, plumbers, technicians and advisors",
  commerce: "For stores, restaurants and businesses with products",
};

const businessAllergenLabelsEs: Readonly<Record<string, string>> = {
  gluten: "Gluten",
  egg: "Huevo",
  dairy: "Lácteos",
  "tree-nuts": "Frutos secos",
  soy: "Soya",
  shellfish: "Mariscos",
};

const businessAllergenLabelsEn: Readonly<Record<string, string>> = {
  gluten: "Gluten",
  egg: "Egg",
  dairy: "Dairy",
  "tree-nuts": "Tree nuts",
  soy: "Soy",
  shellfish: "Shellfish",
};

export const es: Dictionary = {
  playing: "Reproduciendo",
  paused: "En pausa",
  loading: "Cargando…",
  pause: "Pausar",
  resume: "Reanudar",
  tapToPlay: "Toca para escuchar",
  movePlayer: "Mover reproductor arriba o abajo",
  sheetTitle: "Estaciones",
  changeStation: (name: string) => `Cambiar estación, actual: ${name}`,
  liveBadge: "En vivo",
  closeSheet: "Cerrar",
  tapToEnableSound: "Toca para activar el sonido",
  signalUnavailable: "Señal no disponible, probando espejo…",
  playbackFailed: "Falló la reproducción.",
  listening: (count: number) => `${count} escuchando`,
  appTitle: "Aquí Suena",
  goHome: "Ir al inicio",
  trayPlay: "Reproducir",
  trayPause: "Pausar",
  trayStations: "Estaciones",
  trayCloseToTray: "Cerrar a la bandeja",
  trayToggleWindow: "Mostrar/Ocultar ventana",
  trayQuit: "Salir",
  open: "Abierto",
  closed: "Cerrado",
  delivery: "Servicio a domicilio",
  deliveryBadge: "A domicilio",
  category: (value: string) => categoryLabelsEs[value] ?? value,
  opensAt: (time: string) => `Abre ${time}`,
  viewBusiness: "Ver negocio",
  viewServices: "Ver servicios",
  noSponsoredBusinesses: "Aún no hay negocios patrocinados",
  noSponsoredBusinessesHint: "Vuelve pronto: aquí verás los negocios cerca de ti.",
  adGroupLabel: (index: number, count: number) => `Anuncio ${index} de ${count}`,
  previousAd: "Anuncio anterior",
  nextAd: "Anuncio siguiente",
  previousImage: "Imagen anterior",
  nextImage: "Imagen siguiente",
  showImage: (index: number, count: number) => `Ver imagen ${index} de ${count}`,
  openFlyer: "Ver flyer completo",
  closeFlyer: "Cerrar flyer",
  fullscreenFlyer: "Flyer a pantalla completa",
  zoomIn: "Acercar",
  zoomOut: "Alejar",
  resetZoom: "Restablecer zoom",
  downloadFlyer: "Descargar flyer",
  saveFlyer: "Guardar flyer",
  shareFlyer: "Compartir flyer",
  saveFlyerDeniedTitle: "No se pudo guardar el flyer",
  saveFlyerDeniedMessage: "Permite el acceso a tus fotos para guardar el flyer en tu galería.",
  openSettings: "Abrir ajustes",
  searchBusinesses: "Buscar",
  searchBusinessesAria: "Buscar negocios por nombre, categoría o producto",
  categories: "Categorías",
  back: "Volver",
  assistant: "Asistente",
  assistantAria: "Asistente de negocios con IA",
  changeLanguage: "Cambiar idioma",
  languageLabel: "Idioma",
  openMenu: "Abrir menú",
  menuTitle: "Menú",
  menuBusinessTitle: "Tengo un negocio",
  menuBusinessDescription: "Crea tu cuenta y publica tu anuncio",
  menuLoginTitle: "Iniciar sesión",
  menuLoginDescription: "Ya tengo una cuenta",
  menuSignOut: "Cerrar sesión",
  menuDeleteAccount: "Eliminar cuenta",
  ownerEmptyTitle: "Aún no has registrado tu negocio",
  ownerEmptyDescription: "Regístralo para aparecer en Aquí Suena. Solo te toma unos minutos.",
  ownerRegisterBusiness: "Registrar mi negocio",
  ownerLoadError: "No pudimos cargar tus negocios.",
  spotTitle: "Tu spot de audio",
  spotSectionTitle: "Spot de audio",
  spotCaptureTitle: "Agrega tu spot de audio",
  spotCaptureHint: "Opcional · suena entre canciones",
  spotEmptyTitle: "Aún no tienes spots",
  spotEmptyBody: "Sube un audio de hasta 30 segundos para que suene entre canciones.",
  spotOwnershipDeclaration:
    "Declaro ser titular de este audio o tener permiso para usarlo, y que no infringe derechos de terceros.",
  spotUploadAction: "Subir spot",
  spotBlockedTitle: "Los spots son del plan Comercios & Catálogo",
  spotBlockedBody:
    "Sube un audio de hasta 30 segundos y haz que suene entre canciones para todos los oyentes.",
  spotSeePlans: "Ver planes",
  spotPreviewPlay: "Escuchar spot",
  spotPreviewPause: "Pausar spot",
  spotDurationOfMax: (duration: string, max: number) => `${duration} de ${max} s máximo`,
  spotMaxDuration: (max: number) => `Hasta ${max} s máximo`,
  spotReplace: "Reemplazar",
  spotDelete: "Eliminar",
  spotNormalizeNote: "Normalizamos el volumen para que suene parejo con la música.",
  spotFrequencyTitle: "Cada cuánto suena",
  spotFrequencyBody: "La frecuencia la define Aquí Suena. Tu spot sonará entre canciones.",
  spotActiveLabel: "Spot activo",
  spotSave: "Guardar spot",
  spotUploadingProgress: (progress: number) => `Subiendo… ${progress} %`,
  spotNormalizeAfterUpload:
    "Después normalizaremos el volumen para que suene parejo con la música.",
  spotUploadLegalPrefix:
    "Al subir este audio declaraste ser titular o tener permiso para usarlo. Consulta los ",
  spotCancelUpload: "Cancelar subida",
  spotUploadError:
    "No pudimos subir el audio. Revisa tu conexión e inténtalo de nuevo. El archivo debe durar hasta 30 segundos.",
  spotRetry: "Reintentar",
  spotLoadError: "No pudimos cargar tu spot de audio.",
  closeMenu: "Cerrar menú",
  labsTagline: "Software a medida",
  labsDescription: "Creamos apps, sistemas y sitios web a la medida de tu negocio.",
  changeTheme: "Cambiar tema",
  advertisements: "Anuncios",
  myBusinesses: "Mis negocios",
  businesses: "Negocios",
  privacyNotice: "Aviso de privacidad",
  termsAndConditions: "Términos y condiciones",
  reportContent: "Reportar contenido",
  reportQuestion: "¿Qué pasa con este contenido?",
  reportIntro: "Revisamos cada reporte. Puedes reportar flyers, imágenes y spots de audio.",
  reportReasonIllegal: "Ilegal, engañoso o fraudulento",
  reportReasonUnauthorized: "Usa imagen, música o voz sin permiso",
  reportReasonSexualViolence: "Contenido sexual o violento",
  reportReasonImpersonation: "Suplanta a otro negocio o persona",
  reportReasonOther: "Otro motivo",
  reportSubmit: "Enviar reporte",
  reportCancel: "Cancelar",
  reportSending: "Enviando…",
  reportError: "No se pudo enviar el reporte. Intenta de nuevo.",
  allFilter: "Todos",
  openNowFilter: "Abierto ahora",
  deliveryFilter: "A domicilio",
  searchPlaceholder: "Nombre, categoría o producto",
  clearSearch: "Borrar búsqueda",
  searchResults: (count) => `${count} ${count === 1 ? "negocio" : "negocios"}`,
  searchSourceName: "coincidencias en el nombre",
  searchSourceCategory: "coincidencias en la categoría",
  searchSourceProduct: "coinciden con un producto",
  searchSourceMixed: "coincidencias",
  searchCategory: (name) => `categoría ${name}`,
  paidPlansFirst: "planes de pago primero",
  searchNoResults: "0 negocios encontrados",
  searchNoResultsFor: (term) => `Sin resultados para «${term}»`,
  searchNoResultsHint:
    "Revisa la ortografía, prueba con una parte del nombre o busca por categoría.",
  searchError: "No se pudo buscar. Intenta de nuevo.",
  recentSearches: "Recientes",
  recentSearchName: "Nombre",
  recentSearchCategory: "Categoría",
  productMatch: (name, price) => `Producto: ${name} · ${price}`,
  phone: "Teléfono",
  whatsapp: "WhatsApp",
  address: "Dirección",
  schedule: "Horario",
  call: "Llamar",
  directions: "Cómo llegar",
  weekdays: ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"],
  assistantSubtitle: "Asistente de IA · Negocios Locales",
  assistantGreeting:
    "Hola, soy el asistente de Aquí Suena. Te ayudo a encontrar negocios, horarios y servicios de tu ciudad.",
  assistantDisclaimer: "Respuesta generada por IA. Confirma horarios y precios con el negocio.",
  assistantPlaceholder: "Escribe tu pregunta",
  assistantSend: "Enviar",
  assistantAttach: "Adjuntar imagen",
  assistantThinking: "Pensando…",
  assistantError: "No se pudo conectar con el asistente. Intenta de nuevo.",
  assistantClose: "Cerrar asistente",
  assistantPromptCategory: (category) => {
    const prompts: Readonly<Record<string, string>> = {
      food: "¿Qué negocios de comida hay?",
      hardware: "¿Qué negocios de ferretería hay?",
      "auto-parts": "¿Qué negocios de autopartes hay?",
      computing: "¿Qué negocios de cómputo hay?",
      dentist: "¿Qué dentistas hay?",
      beauty: "¿Qué negocios de belleza hay?",
      health: "¿Qué negocios de salud hay?",
      trades: "¿Qué oficios y servicios hay?",
      professional: "¿Qué servicios profesionales hay?",
    };

    return prompts[category] ?? `¿Qué ${category} hay?`;
  },
  assistantPromptOpenNow: "¿Qué negocios están abiertos ahora?",
  assistantPromptDelivery: "¿Qué negocios ofrecen servicio a domicilio?",
  assistantSuggestionsLabel: "Sugerencias",
  linkKindBusiness: "Negocio",
  linkKindProduct: "Producto",
  linkKindFlyer: "Flyer",
  viewAllBusinesses: "Ver todos los negocios",
  viewAllLinks: "Ver todos",
  detailError: "No se pudo cargar la información. Intenta de nuevo.",
  businessNotFound: "No encontramos este negocio.",
  productNotFound: "No encontramos este producto.",
  productLabel: "Producto",
  serviceNotFound: "No encontramos este servicio.",
  serviceLabel: "Servicio",
  productsCount: (count) => `${count} ${count === 1 ? "producto" : "productos"}`,
  productsFrom: (price) => `desde ${price}`,
  viewProducts: "Ver productos",
  viewProductsAvailable: (count) => `Ver productos, ${count} disponibles`,
  backToProducts: "Volver a productos",
  productDisclaimer: "Información proporcionada por el negocio.",
  backToServices: "Volver a servicios",
  serviceDisclaimer: "Información proporcionada por el negocio.",
  orderWhatsApp: "Pedir por WhatsApp",
  askWhatsApp: "Preguntar por WhatsApp",
  bookWhatsApp: "Agendar por WhatsApp",
  retry: "Intentar de nuevo",
  productsTitle: "Productos",
  servicesTitle: "Servicios",
  servicesCount: (count) => `${count} ${count === 1 ? "servicio" : "servicios"}`,
  serviceQuote: "Precio a cotizar",
  pricesInMxn: "Precios en MXN",
  assistantImageAttached: "Imagen adjunta",
  assistantRemoveImage: "Quitar imagen",
  signIn: "Iniciar sesión",
  createAccount: "Crear cuenta",
  emailLabel: "Correo",
  passwordLabel: "Contraseña",
  confirmPasswordLabel: "Confirmar contraseña",
  showPassword: "Mostrar contraseña",
  hidePassword: "Ocultar contraseña",
  continueWithGoogle: "Continuar con Google",
  continueWithFacebook: "Continuar con Facebook",
  orWithEmail: "o con tu correo",
  forgotPassword: "¿Olvidaste tu contraseña?",
  signingIn: "Iniciando sesión…",
  creatingAccount: "Creando cuenta…",
  savingPassword: "Guardando…",
  emailUsageHint: "Usaremos tu correo para iniciar sesión y recuperar tu cuenta.",
  invalidCredentials: "Correo o contraseña incorrectos. Revisa tus datos e intenta de nuevo.",
  emailAlreadyRegistered:
    "Ya existe una cuenta con este correo. Inicia sesión o recupera tu contraseña.",
  weakPassword: "La contraseña no es segura. Usa al menos 8 caracteres y combina letras y números.",
  authGenericError: "No pudimos completar la operación. Intenta de nuevo.",
  tooManyAttempts:
    "Demasiados intentos. Por seguridad, espera para volver a intentar. También puedes recuperar tu contraseña.",
  tryAgainIn: (time: string) => `Intentar de nuevo en ${time}`,
  verifyEmailTitle: "Verifica tu correo",
  enterCode: "Ingresa el código",
  codeSentTo: (email: string) =>
    `Enviamos un código de 6 dígitos a ${email}. Vence en 10 minutos y solo funciona una vez.`,
  codeSentToShort: (email: string) => `Enviamos un código de 6 dígitos a ${email}.`,
  resendCodeIn: (time: string) => `Reenviar código en ${time}`,
  resendCode: "Reenviar código",
  verifyAction: "Verificar",
  codeInvalid: "El código no es correcto. Inténtalo de nuevo.",
  codeExpired: "El código venció. Solicita uno nuevo; cada código solo funciona una vez.",
  sendNewCode: "Enviar código nuevo",
  recoverPasswordTitle: "Recuperar contraseña",
  recoverIntro:
    "Te enviaremos un código de 6 dígitos para restablecerla. Vence en 10 minutos y solo funciona una vez.",
  sendCode: "Enviar código",
  checkEmailTitle: "Revisa tu correo",
  checkEmailBody: (email: string) =>
    `Enviamos un código a ${email}. Escríbelo en la siguiente pantalla.`,
  enterCodeAction: "Ingresar código",
  newPasswordTitle: "Nueva contraseña",
  newPasswordHeading: "Crea una contraseña nueva",
  newPasswordIntro: "Código verificado. Elige tu nueva contraseña.",
  savePassword: "Guardar contraseña",
  passwordUpdatedTitle: "Contraseña actualizada",
  passwordUpdatedBody: "Ya puedes iniciar sesión con tu nueva contraseña.",
  authTermsPrefix: "Al continuar aceptas los ",
  authTermsConjunction: " y el ",
  authTermsSuffix: ".",
  requiredField: "Este campo es obligatorio.",
  invalidEmail: "Escribe un correo válido.",
  passwordTooShort: (minimum: number) => `La contraseña debe tener al menos ${minimum} caracteres.`,
  passwordMismatch: "Las contraseñas no coinciden.",
  codeRequired: "Escribe el código de 6 dígitos.",
  otpDigitLabel: (index: number) => `Dígito ${index}`,
  businessRegistrationTitle: "Registra tu negocio",
  businessStepLabel: (step: number, label: string) => `Paso ${step} de 4 · ${label}`,
  businessStepCategory: "Giro",
  businessStepTrade: "Oficio",
  businessStepProfessional: "Asesoría",
  businessStepBusiness: "Tu negocio",
  businessStepPlan: "Plan",
  businessStepPublish: "Publicar",
  businessStepFlyer: "Flyer",
  businessSectionIdentity: "Logo y portada",
  businessSectionDetails: "Datos del negocio",
  businessSectionHours: "Horarios de atención",
  businessSectionService: "Entrega y disponibilidad",
  businessSectionPermissions: "Permisos y legal",
  businessCategoryTitle: "¿Qué vendes u ofreces?",
  businessCategoryIntro:
    "Tu giro define los campos que podrás llenar en tus productos o servicios.",
  businessCategoryHint: (value: string) => businessCategoryHintsEs[value] ?? "",
  businessCategoryRequired: "Elige un giro para continuar.",
  businessSubcategoryRequired: "Elige una opción para continuar.",
  businessTradeTitle: "¿Cuál es tu oficio?",
  businessTradeIntro:
    "Los clientes te encontrarán por tu oficio. Después podrás publicar tus servicios, zona de cobertura y si atiendes urgencias.",
  businessProfessionalTitle: "¿Qué asesoría ofreces?",
  businessProfessionalIntro:
    "Los clientes te encontrarán por tu especialidad. Publicarás tus servicios sin precio: cada caso se cotiza contigo.",
  businessContinue: "Continuar",
  businessNameLabel: "Nombre del negocio",
  businessNameInvalid: "Ingresa solo letras y espacios.",
  businessCountryCodeTitle: "Código de país",
  businessCountryCodeLabel: "Seleccionar código de país",
  businessCountrySearchLabel: "Buscar país",
  businessCountrySearchPlaceholder: "Buscar por nombre de país",
  businessCountryNoResults: "No se encontró ese país.",
  businessClose: "Cerrar",
  businessScheduleLabel: "Días y horarios de trabajo",
  businessScheduleInvalid:
    "Revisa los horarios: usa formato de 12 horas (h:mm AM/PM) y horas distintas.",
  businessAddHours: "Agregar horario",
  businessRemoveHours: "Quitar horario",
  businessOpenTimeLabel: "Hora de apertura",
  businessCloseTimeLabel: "Hora de cierre",
  businessOpenTimePlaceholder: "9:00 AM",
  businessCloseTimePlaceholder: "6:00 PM",
  businessSpecialHoursLabel: "Horarios especiales",
  businessSpecialHoursHint: "Agrega fechas con horario especial o cerrado.",
  businessSpecialHoursAdd: "Agregar horario especial",
  businessSpecialHoursRemove: "Quitar horario especial",
  businessSpecialHoursNameLabel: "Motivo",
  businessSpecialHoursNamePlaceholder: "Ej. Navidad",
  businessSpecialHoursDateLabel: "Fecha",
  businessSpecialHoursDatePlaceholder: "DD/MM/AAAA",
  businessSpecialHoursClosed: "Cerrado todo el día",
  businessSpecialHoursInvalid:
    "Revisa los horarios especiales: motivo, fecha DD/MM/AAAA y horas válidas.",
  businessDeliveryQuestion: "¿Ofreces servicio a domicilio?",
  businessEmergency24hQuestion: "¿Ofreces servicios de emergencia las 24 Horas?",
  business24hServiceQuestion: "¿Ofreces servicio las 24 Horas?",
  businessDeliveryPricingLabel: "Costo del servicio a domicilio",
  businessDeliveryFree: "Sin costo extra",
  businessDeliveryPaid: "Con costo extra",
  businessDeliveryConditionsLabel: "¿Cuándo tiene costo extra?",
  businessDeliveryConditionDistance: "Por distancia",
  businessDeliveryConditionZone: "Por zona de entrega",
  businessDeliveryConditionMinimumOrder: "Por monto mínimo de compra",
  businessDeliveryConditionSchedule: "Por horario",
  businessDeliveryConditionOther: "Otra condición",
  businessDeliveryConditionOtherLabel: "Describe la condición",
  businessDeliveryConditionsRequired: "Elige al menos una condición.",
  businessDeliveryConditionOtherRequired: "Describe la condición.",
  businessLogoUpload: "Subir foto o logo",
  businessCoverUpload: "Subir portada",
  businessMediaUploadError: "No se pudo cargar la imagen. Intenta con otra.",
  businessOwnershipDeclaration:
    "Declaro ser titular de estas imágenes o tener permiso para usarlas, y que no infringen derechos de terceros.",
  businessLegalSeePrefix: "Consulta los ",
  businessLegalConjunction: " y el ",
  businessLegalSuffix: ".",
  businessOwnershipRequired: "Acepta la declaración de titularidad.",
  businessFlyerTitle: "Tu flyer",
  businessFlyerIntro: "Sube el flyer de tu negocio. Así se verá en el carrusel.",
  businessFlyerUpload: "Subir flyer",
  businessFlyerChangeImage: "Cambiar imagen",
  businessFlyerFormatHint: "Formato vertical recomendado. JPG o PNG.",
  businessFlyerOwnershipDeclaration:
    "Declaro ser titular de este flyer o tener permiso para usarlo, y que no infringe derechos de terceros.",
  businessFlyerRequired: "Selecciona el flyer de tu negocio.",
  businessFlyerSave: "Guardar flyer",
  businessStepProducts: "Productos",
  businessStepServices: "Servicios",
  businessStepSpot: "Spot",
  businessPublishTitle: "Antes de publicar",
  businessPublishTermsTitle: "Términos y Condiciones",
  businessPublishTermsBody: "Al publicar tu negocio aceptas las condiciones de uso de Aquí Suena.",
  businessPublishPrivacySummary: "Ver resumen del Aviso de Privacidad",
  businessPublishAgeDeclaration:
    "Declaro ser mayor de 18 años y titular de los flyers, imágenes y spots que subiré (o tener permiso para usarlos).",
  businessPublishTermsDeclaration: "Acepto los Términos y Condiciones y el Aviso de Privacidad.",
  businessPublishAgeRequired: "Confirma que eres mayor de 18 años y titular del contenido.",
  businessPublishTermsRequired: "Acepta los Términos y Condiciones y el Aviso de Privacidad.",
  businessPublishAcceptAndPublish: "Aceptar y publicar",
  businessPublishContinueToPayment: "Aceptar y continuar al pago",
  businessPaymentTitle: "Pagar plan",
  businessPaymentPlanLabel: "Plan",
  businessPaymentAmountLabel: "Monto",
  businessPaymentChargeNote: (period) => `Se cobra hoy y cada ${period}. Sin periodo de prueba.`,
  businessPaymentPeriodMonth: "mes",
  businessPaymentPeriodYear: "año",
  businessPaymentMethodLabel: "Método de pago",
  businessPaymentMethodCard: "Tarjeta",
  businessPaymentMethodCash: "Efectivo",
  businessPaymentMethodSpei: "SPEI",
  businessPaymentCardSecureNote:
    "Campos seguros de Conekta · los datos de tu tarjeta no pasan por nuestros servidores",
  businessPaymentCardNumberLabel: "Número de tarjeta",
  businessPaymentCardNumberPlaceholder: "0000 0000 0000 0000",
  businessPaymentCardNumberRequired: "Escribe el número de tarjeta.",
  businessPaymentCardNumberInvalid: "Escribe un número de tarjeta válido.",
  businessPaymentCardNameLabel: "Nombre en la tarjeta",
  businessPaymentCardNamePlaceholder: "Como aparece en la tarjeta",
  businessPaymentCardNameRequired: "Escribe el nombre en la tarjeta.",
  businessPaymentCardExpiryLabel: "Vence",
  businessPaymentCardExpiryPlaceholder: "MM/AA",
  businessPaymentCardExpiryRequired: "Escribe la fecha de vencimiento.",
  businessPaymentCardExpiryInvalid: "Escribe una fecha válida MM/AA.",
  businessPaymentCardCvvLabel: "CVV",
  businessPaymentCardCvvPlaceholder: "•••",
  businessPaymentCardCvvRequired: "Escribe el CVV.",
  businessPaymentCardCvvInvalid: "Escribe un CVV válido.",
  businessPaymentCashNote:
    "Te damos un número de referencia para pagar en efectivo en tiendas participantes. Tu plan se activa en cuanto recibimos el pago.",
  businessPaymentSpeiNote:
    "Te damos una CLABE para transferir desde tu banca en línea. Tu plan se activa en cuanto recibimos la transferencia.",
  businessPaymentPayAmount: (amount) => `Pagar ${amount} MXN`,
  businessPaymentGenerateCash: "Generar referencia",
  businessPaymentGenerateSpei: "Generar CLABE SPEI",
  businessPaymentSubmitError: "No pudimos procesar el pago. Intenta de nuevo.",
  businessPaymentRefreshError: "No pudimos verificar el pago. Intenta de nuevo.",
  businessPaymentSuccessTitle: "Pago",
  businessPaymentSuccessHeading: "¡Pago recibido!",
  businessPaymentSuccessBody: "Tu plan ya está activo.",
  businessPaymentReceiptEmail: (email) => `Te enviamos el recibo a ${email}`,
  businessPaymentViewBusiness: "Ver mi negocio",
  businessPaymentCashTitle: "Paga en efectivo",
  businessPaymentSpeiTitle: "Paga por SPEI",
  businessPaymentCashReferenceLabel: "Número de referencia",
  businessPaymentSpeiReferenceLabel: "CLABE interbancaria",
  businessPaymentCopy: "Copiar",
  businessPaymentCopied: "Copiado",
  businessPaymentExpiresLabel: "Vigente hasta",
  businessPaymentCashAfterNote:
    "Presenta este número de referencia en una tienda participante y paga en efectivo. También te lo enviamos por correo.",
  businessPaymentSpeiAfterNote:
    "Transfiere el monto exacto desde tu banca en línea. También te enviamos la CLABE por correo.",
  businessPaymentHaveReference: "Listo, ya tengo mi referencia",
  businessPaymentHaveTransfer: "Listo, ya hice la transferencia",
  businessPaymentPendingTitle: "Pago pendiente",
  businessPaymentPendingHeading: "Esperando tu pago",
  businessPaymentPendingBody:
    "Tu plan sigue en Comunidad hasta que recibamos el pago. Te avisamos por correo y en la app.",
  businessPaymentPendingNote: "Si pagaste por SPEI o en efectivo no necesitas hacer nada más.",
  businessPaymentCheckPayment: "Ya pagué, verificar",
  businessPaymentViewReference: "Ver mi referencia",
  businessPaymentChangeMethod: "Cambiar método de pago",
  businessPaymentExpiredHeading: "Tu referencia venció",
  businessPaymentExpiredBody: "Ya no se puede pagar con esta referencia. No se hizo ningún cargo.",
  businessPaymentNewReference: "Generar nueva referencia",
  businessPaymentPayWithCard: "Pagar con tarjeta",
  businessPaymentDeclinedHeading: "Tu tarjeta fue rechazada",
  businessPaymentDeclinedBody:
    "El banco no autorizó el cargo. Revisa los datos o prueba con otra tarjeta. No se hizo ningún cargo.",
  businessPaymentRetry: "Reintentar pago",
  businessPaymentPayWithCashOrSpei: "Pagar en efectivo o SPEI",
  businessPaymentRedirectHeading: "Verificación de pago",
  businessPaymentRedirectBody: "Tu banco pide confirmar el cargo antes de continuar.",
  businessPaymentContinueVerification: "Continuar verificación",
  businessPaymentRefundedHeading: "Pago reembolsado",
  businessPaymentRefundedBody: "El cargo fue reembolsado. Puedes intentar de nuevo.",
  businessPaymentMethodValueCash: "Efectivo",
  businessPaymentFolioLabel: "Folio",
  businessPublishedTitle: "Registro",
  businessPublishedHeading: "¡Tu negocio está publicado!",
  businessPublishedBody: "Ya aparece en Aquí Suena.",
  businessPublishedViewBusiness: "Ver mi negocio en la app",
  businessAllergen: (value: string) => businessAllergenLabelsEs[value] ?? "",
  businessCatalogQuota: (used: number, max: number) => `${used} de ${max}`,
  businessCatalogQuotaReached: (max: number) => `Llegaste al límite de ${max}.`,
  businessCatalogEmptyProducts: "Aún no has agregado productos.",
  businessCatalogEmptyServices: "Aún no has agregado servicios.",
  businessCatalogEmptyWorks: "Aún no has agregado trabajos.",
  businessCatalogAdd: "Agregar",
  businessCatalogRemoveItem: (label: string) => `Quitar: ${label}`,
  businessCatalogAddPhoto: "Agregar foto",
  businessCatalogRemovePhoto: (index: number) => `Quitar foto ${index}`,
  businessCatalogSaveProduct: "Guardar producto",
  businessCatalogEditProduct: (name: string) => `Editar ${name}`,
  businessCatalogPublish: "Publicar mi negocio",
  businessCatalogSaveAndContinue: "Guardar y continuar",
  businessCatalogSaveAndPublish: "Guardar y publicar",
  businessCatalogDeleteConfirm: "Eliminar",
  businessCatalogCancel: "Cancelar",
  businessCatalogDelete: "Eliminar",
  businessProductsTitle: "Tus productos",
  businessProductsAdd: "Agregar producto",
  businessProductsPhotoPlaceholder: "Foto",
  businessProductsNote: "Puedes publicar ahora y seguir agregando productos después.",
  businessProductNewTitle: "Nuevo producto",
  businessProductEditTitle: "Editar producto",
  businessProductPhotos: "Fotos",
  businessProductPhoto: "Foto",
  businessProductName: "Nombre",
  businessProductPrice: "Precio",
  businessProductPricePlaceholder: "$ 0.00",
  businessProductDescription: "Descripción del producto",
  businessProductIngredients: "Ingredientes",
  businessProductIngredientOptions: [
    "Queso",
    "Jamón",
    "Pollo",
    "Carne de res",
    "Cerdo",
    "Pescado",
    "Camarón",
    "Huevo",
    "Leche",
    "Crema",
    "Mantequilla",
    "Harina",
    "Azúcar",
    "Chocolate",
    "Fresa",
    "Plátano",
    "Manzana",
    "Aguacate",
    "Jitomate",
    "Cebolla",
    "Chile",
    "Frijoles",
    "Arroz",
    "Tortilla",
    "Pan",
    "Miel",
  ],
  businessProductIngredientLabel: "Ingrediente",
  businessProductContains: "Contiene",
  businessProductPartCode: "Código de parte",
  businessProductBrand: "Marca",
  businessProductCondition: "Estado",
  businessProductConditionNew: "Nuevo",
  businessProductConditionUsed: "Usado",
  businessProductConditionRebuilt: "Reconstruido",
  businessProductWarranty: "Garantía",
  businessProductCompatibility: "Compatible con",
  businessProductCompatibilityLabel: "Vehículo compatible",
  businessProductAddCompatibility: "Agregar vehículo",
  businessProductDelete: "Eliminar producto",
  businessProductDeleteQuestion: "¿Eliminar este producto? Esta acción no se puede deshacer.",
  businessProductNameRequired: "Escribe el nombre del producto.",
  businessProductPriceRequired: "Escribe el precio del producto.",
  businessProductPriceInvalid: "Escribe un precio válido mayor a cero.",
  businessProductConditionRequired: "Elige el estado de la pieza.",
  businessProfessionalServicesTitle: "Agrega tus servicios",
  businessProfessionalServicesIntro: (max: number) =>
    `Publica lo que ofreces sin precio. Con Oficios & Servicios puedes agregar hasta ${max} servicios.`,
  businessServiceName: "Nombre del servicio",
  businessServiceDescription: "Descripción",
  businessServiceModality: "Modalidad de atención",
  businessServiceModalityInPerson: "Presencial",
  businessServiceModalityOnline: "En línea",
  businessServiceModalityHome: "A domicilio",
  businessServiceQuoteTitle: "Precio: cotización personalizada",
  businessServiceQuoteBody:
    "Los honorarios dependen de cada caso, por eso las asesorías no muestran precios. El cliente te solicita una cotización.",
  businessServiceAdd: "Agregar servicio",
  businessServiceAdded: (count: number) => `Servicios agregados · ${count}`,
  businessServicesAdded: "Servicios agregados",
  businessServiceNameRequired: "Escribe el nombre del servicio.",
  businessServiceDescriptionRequired: "Escribe la descripción del servicio.",
  businessServiceModalityRequired: "Elige la modalidad de atención.",
  businessServicePriceOptional: "Precio (opcional)",
  businessServicePriceInvalid: "Escribe un precio válido mayor a cero.",
  businessServiceDescriptionOptional: "Descripción (opcional)",
  businessServiceSave: "Guardar",
  businessServiceEdit: (name: string) => `Editar ${name}`,
  businessServicePhotosLabel: "Fotos del servicio",
  businessTradeServicesTitle: "Servicios que ofreces",
  businessTradeServicesIntro:
    "Lista lo que haces para que tus clientes te encuentren por servicio.",
  businessTradeServicesStep: "Servicios (1 de 2)",
  businessTradeWorksStep: "Trabajos realizados (2 de 2)",
  businessWorksTitle: "Trabajos que ya realizaste",
  businessWorksIntro: "Cuéntales a tus clientes qué trabajos has hecho antes.",
  businessWorkTitle: "Título del trabajo",
  businessWorkDescription: "Descripción del trabajo",
  businessWorkRelatedService: "Servicio relacionado (opcional)",
  businessWorkRelatedServiceEmpty: "Agrega un servicio para relacionarlo con este trabajo.",
  businessWorkRelatedServiceLimit: (max: number) =>
    `Puedes relacionar hasta ${max} trabajos por servicio.`,
  businessWorkRelatedServiceTag: (name: string) => `Servicio: ${name}`,
  businessWorkAdd: "Agregar trabajo",
  businessWorkPrivacyWarning: "No incluyas nombres ni datos personales de tus clientes.",
  businessWorksAdded: "Trabajos agregados",
  businessWorkTitleRequired: "Escribe el título del trabajo.",
  businessWorkDescriptionRequired: "Escribe la descripción del trabajo.",
  businessWorkPhotosLabel: "Fotos del trabajo",
  businessWorkPhotosHint:
    "Hasta 3 fotos en JPG o PNG. Evita mostrar personas o datos de tus clientes.",
  businessTradeCatalogTitle: "Servicios y trabajos",
  businessTradeCatalogIntro: "Cuenta a tus clientes qué haces y muéstrales tu trabajo.",
  businessPhoneInvalid: "Ingresa un teléfono válido de 7 a 10 dígitos.",
  businessWhatsappInvalid: "Ingresa un WhatsApp válido de 7 a 10 dígitos.",
  businessPlanTitle: "Elige tu plan",
  businessPlanGroupLabel: "Planes",
  businessPlanBillingPeriodLabel: "Periodo de cobro",
  businessPlanMonthly: "Mensual",
  businessPlanAnnual: "Anual · 2 meses gratis",
  businessPlanRecommended: "Recomendado",
  businessPlanName: (plan: string) => businessPlanNamesEs[plan] ?? "",
  businessPlanAudience: (plan: string) => businessPlanAudiencesEs[plan] ?? "",
  businessPlanPricePerYear: "/año",
  businessPlanPricePerMonth: "/mes",
  businessPlanFreePrice: "Gratis",
  businessPlanNoCard: "Sin tarjeta · ",
  businessPlanNoCost: "Sin costo",
  businessPlanVatIncluded: "Precio con IVA incluido",
  businessPlanMonthlyEquivalent: (amount: string) => `${amount} al mes`,
  businessPlanAnnualSavings: "2 meses gratis",
  businessPlanLegalNotice:
    "Precios en MXN, con IVA incluido. Cancelas cuando quieras y tu plan sigue activo hasta el fin del periodo pagado. Sin reembolsos parciales.",
  businessPlanCompare: "Comparar planes",
  businessPlanCompareTitle: "Comparar planes",
  businessPlanCompareUsage: "Uso y capacidad",
  businessPlanCompareFeatures: "Funcionalidades",
  businessPlanCompareVisibility: "Visibilidad",
  businessPlanCompareSupport: "Soporte",
  businessPlanCompareStats: "Estadísticas",
  businessPlanCompareBilling: "Facturación",
  businessPlanCompareBusinesses: "Negocios por cuenta",
  businessPlanCompareServices: "Servicios por negocio",
  businessPlanCompareProducts: "Productos por negocio",
  businessPlanCompareContact: "Contacto y mapa",
  businessPlanCompareWorkGallery: "Galería de trabajos",
  businessPlanCompareProductCatalog: "Catálogo por categorías",
  businessPlanCompareEmergency: "Urgencias / 24 Horas",
  businessPlanComparePush: "Notificaciones push",
  businessPlanCompareSpot: "Spot de audio",
  businessPlanCompareCarousel: "Apariciones en el carrusel por ciclo",
  businessPlanCompareSupportChannel: "Canal",
  businessPlanCompareSupportCommunity: "Autoayuda y correo",
  businessPlanCompareSupportTrades: "Correo prioritario",
  businessPlanCompareSupportCommerce: "Canal dedicado",
  businessPlanCompareStatsContact: "Vistas, visitas y clics de contacto",
  businessPlanCompareStatsActions: "Clics por acción y conversiones",
  businessPlanCompareStatsProducts: "Por producto, categoría y CSV",
  businessPlanCompareAnnualPrice: "Precio anual (MXN, IVA incluido)",
  businessPlanCompareReceipt: "Recibo automático y CFDI a solicitud",
  businessPlanCompareNotIncluded: "—",
  businessPlanStartFree: "Empezar gratis",
  businessPlanChoose: (planName: string) => `Elegir ${planName}`,
  businessPlanFeatureBusinesses: (count: number) =>
    count === 1 ? "1 negocio por cuenta" : `Hasta ${count} negocios por cuenta`,
  businessPlanFeatureFlyerCooldown: (days: number) =>
    `1 flyer en el carrusel (cambio cada ${days} días)`,
  businessPlanFeatureContact: "Contacto directo, horario abierto/cerrado y mapa",
  businessPlanFeatureBasicStats: "Estadísticas básicas",
  businessPlanFeatureServices: (count: number) =>
    `Hasta ${count} servicios con tarifa base opcional`,
  businessPlanFeatureWorkGallery: (jobs: number, photos: number) =>
    `Galería de ${jobs} trabajos con ${photos} fotos cada uno`,
  businessPlanFeatureEmergency: "Insignia Urgencias / 24 Horas",
  businessPlanFeaturePrioritySupport: "Soporte prioritario por correo",
  businessPlanFeatureProducts: (products: number, photos: number) =>
    `Catálogo de ${products} productos, ${photos} fotos cada uno`,
  businessPlanFeatureFeaturedProduct: "Producto estrella, redes y métodos de pago",
  businessPlanFeatureAdvancedStats: "Estadísticas avanzadas con exportación CSV",
  businessPlanFeaturePush: "Notificaciones push a tus oyentes",
  businessPlanFeatureSpot: "Spot de audio entre canciones",
  businessPlanFeatureDedicatedSupport: "Soporte dedicado",
};

export const en: Dictionary = {
  playing: "Playing",
  paused: "Paused",
  loading: "Loading…",
  pause: "Pause",
  resume: "Resume",
  tapToPlay: "Tap to listen",
  movePlayer: "Move player up or down",
  sheetTitle: "Stations",
  changeStation: (name: string) => `Change station, current: ${name}`,
  liveBadge: "Live",
  closeSheet: "Close",
  tapToEnableSound: "Tap to enable sound",
  signalUnavailable: "Signal unavailable, trying mirror…",
  playbackFailed: "Playback failed.",
  listening: (count: number) => `${count} listening`,
  appTitle: "Aquí Suena",
  goHome: "Go home",
  trayPlay: "Play",
  trayPause: "Pause",
  trayStations: "Stations",
  trayCloseToTray: "Close to tray",
  trayToggleWindow: "Show/Hide window",
  trayQuit: "Quit",
  open: "Open",
  closed: "Closed",
  delivery: "Home delivery",
  deliveryBadge: "Delivery",
  category: (value: string) => categoryLabelsEn[value] ?? value,
  opensAt: (time: string) => `Opens ${time}`,
  viewBusiness: "View business",
  viewServices: "View services",
  noSponsoredBusinesses: "No sponsored businesses yet",
  noSponsoredBusinessesHint: "Check back soon — you'll see businesses near you here.",
  adGroupLabel: (index: number, count: number) => `Ad ${index} of ${count}`,
  previousAd: "Previous ad",
  nextAd: "Next ad",
  previousImage: "Previous image",
  nextImage: "Next image",
  showImage: (index: number, count: number) => `Show image ${index} of ${count}`,
  openFlyer: "View full flyer",
  closeFlyer: "Close flyer",
  fullscreenFlyer: "Fullscreen flyer",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  resetZoom: "Reset zoom",
  downloadFlyer: "Download flyer",
  saveFlyer: "Save flyer",
  shareFlyer: "Share flyer",
  saveFlyerDeniedTitle: "Couldn't save the flyer",
  saveFlyerDeniedMessage: "Allow photo access to save the flyer to your photo library.",
  openSettings: "Open settings",
  searchBusinesses: "Search",
  searchBusinessesAria: "Search businesses by name, category, or product",
  categories: "Categories",
  back: "Back",
  assistant: "Assistant",
  assistantAria: "AI business assistant",
  changeLanguage: "Change language",
  languageLabel: "Language",
  openMenu: "Open menu",
  menuTitle: "Menu",
  menuBusinessTitle: "I have a business",
  menuBusinessDescription: "Create your account and publish your ad",
  menuLoginTitle: "Sign in",
  menuLoginDescription: "I already have an account",
  menuSignOut: "Sign out",
  menuDeleteAccount: "Delete account",
  ownerEmptyTitle: "You haven't registered your business yet",
  ownerEmptyDescription: "Register it to appear on Aquí Suena. It only takes a few minutes.",
  ownerRegisterBusiness: "Register my business",
  ownerLoadError: "We couldn't load your businesses.",
  spotTitle: "Your audio spot",
  spotSectionTitle: "Audio spot",
  spotCaptureTitle: "Add your audio spot",
  spotCaptureHint: "Optional · plays between songs",
  spotEmptyTitle: "You don't have spots yet",
  spotEmptyBody: "Upload audio up to 30 seconds long so it plays between songs.",
  spotOwnershipDeclaration:
    "I declare that I own this audio or have permission to use it, and that it does not infringe third-party rights.",
  spotUploadAction: "Upload spot",
  spotBlockedTitle: "Spots are for the Retail & Catalog plan",
  spotBlockedBody:
    "Upload audio up to 30 seconds long and play it between songs for every listener.",
  spotSeePlans: "See plans",
  spotPreviewPlay: "Listen to spot",
  spotPreviewPause: "Pause spot",
  spotDurationOfMax: (duration: string, max: number) => `${duration} of ${max} s max`,
  spotMaxDuration: (max: number) => `Up to ${max} s max`,
  spotReplace: "Replace",
  spotDelete: "Delete",
  spotNormalizeNote: "We normalize the volume so it sounds even with the music.",
  spotFrequencyTitle: "How often it plays",
  spotFrequencyBody: "Aquí Suena defines the frequency. Your spot will play between songs.",
  spotActiveLabel: "Spot active",
  spotSave: "Save spot",
  spotUploadingProgress: (progress: number) => `Uploading… ${progress}%`,
  spotNormalizeAfterUpload:
    "Afterwards we will normalize the volume so it sounds even with the music.",
  spotUploadLegalPrefix:
    "By uploading this audio you declared that you own it or have permission to use it. See the ",
  spotCancelUpload: "Cancel upload",
  spotUploadError:
    "We couldn't upload the audio. Check your connection and try again. The file must last up to 30 seconds.",
  spotRetry: "Retry",
  spotLoadError: "We couldn't load your audio spot.",
  closeMenu: "Close menu",
  labsTagline: "Custom software",
  labsDescription: "We build apps, systems and websites tailored to your business.",
  changeTheme: "Change theme",
  advertisements: "Advertisements",
  myBusinesses: "My businesses",
  businesses: "Businesses",
  privacyNotice: "Privacy notice",
  termsAndConditions: "Terms and conditions",
  reportContent: "Report content",
  reportQuestion: "What is wrong with this content?",
  reportIntro: "We review every report. You can report flyers, images and audio spots.",
  reportReasonIllegal: "Illegal, misleading or fraudulent",
  reportReasonUnauthorized: "Uses image, music or voice without permission",
  reportReasonSexualViolence: "Sexual or violent content",
  reportReasonImpersonation: "Impersonates another business or person",
  reportReasonOther: "Other reason",
  reportSubmit: "Send report",
  reportCancel: "Cancel",
  reportSending: "Sending…",
  reportError: "The report could not be sent. Try again.",
  allFilter: "All",
  openNowFilter: "Open now",
  deliveryFilter: "Delivery",
  searchPlaceholder: "Name, category or product",
  clearSearch: "Clear search",
  searchResults: (count) => `${count} ${count === 1 ? "business" : "businesses"}`,
  searchSourceName: "name matches",
  searchSourceCategory: "category matches",
  searchSourceProduct: "product matches",
  searchSourceMixed: "matches",
  searchCategory: (name) => `category ${name}`,
  paidPlansFirst: "paid plans first",
  searchNoResults: "0 businesses found",
  searchNoResultsFor: (term) => `No results for “${term}”`,
  searchNoResultsHint: "Check the spelling, try part of the name, or browse by category.",
  searchError: "Search failed. Try again.",
  recentSearches: "Recent",
  recentSearchName: "Name",
  recentSearchCategory: "Category",
  productMatch: (name, price) => `Product: ${name} · ${price}`,
  phone: "Phone",
  whatsapp: "WhatsApp",
  address: "Address",
  schedule: "Hours",
  call: "Call",
  directions: "Get directions",
  weekdays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  assistantSubtitle: "AI assistant · local businesses",
  assistantGreeting:
    "Hi, I'm the Aquí Suena assistant. I help you find businesses, hours and services in your city.",
  assistantDisclaimer: "AI-generated answer. Confirm hours and prices with the business.",
  assistantPlaceholder: "Type your question",
  assistantSend: "Send",
  assistantAttach: "Attach image",
  assistantThinking: "Thinking…",
  assistantError: "Could not reach the assistant. Try again.",
  assistantClose: "Close assistant",
  assistantPromptCategory: (category) => {
    const prompts: Readonly<Record<string, string>> = {
      food: "What food businesses are there?",
      hardware: "What hardware stores are there?",
      "auto-parts": "What auto parts stores are there?",
      computing: "What computing businesses are there?",
      dentist: "What dentists are there?",
      beauty: "What beauty businesses are there?",
      health: "What health businesses are there?",
      trades: "What trade services are there?",
      professional: "What professional services are there?",
    };

    return prompts[category] ?? `What ${category} businesses are there?`;
  },
  assistantPromptOpenNow: "What businesses are open now?",
  assistantPromptDelivery: "What businesses offer delivery?",
  assistantSuggestionsLabel: "Suggestions",
  linkKindBusiness: "Business",
  linkKindProduct: "Product",
  linkKindFlyer: "Flyer",
  viewAllBusinesses: "View all businesses",
  viewAllLinks: "View all",
  detailError: "Could not load the information. Try again.",
  businessNotFound: "We couldn't find this business.",
  productNotFound: "We couldn't find this product.",
  productLabel: "Product",
  serviceNotFound: "We couldn't find this service.",
  serviceLabel: "Service",
  productsCount: (count) => `${count} ${count === 1 ? "product" : "products"}`,
  productsFrom: (price) => `from ${price}`,
  viewProducts: "View products",
  viewProductsAvailable: (count) => `View products, ${count} available`,
  backToProducts: "Back to products",
  productDisclaimer: "Information provided by the business.",
  backToServices: "Back to services",
  serviceDisclaimer: "Information provided by the business.",
  orderWhatsApp: "Order on WhatsApp",
  askWhatsApp: "Ask on WhatsApp",
  bookWhatsApp: "Book on WhatsApp",
  retry: "Try again",
  productsTitle: "Products",
  servicesTitle: "Services",
  servicesCount: (count) => `${count} ${count === 1 ? "service" : "services"}`,
  serviceQuote: "Quote required",
  pricesInMxn: "Prices in MXN",
  assistantImageAttached: "Image attached",
  assistantRemoveImage: "Remove image",
  signIn: "Sign in",
  createAccount: "Create account",
  emailLabel: "Email",
  passwordLabel: "Password",
  confirmPasswordLabel: "Confirm password",
  showPassword: "Show password",
  hidePassword: "Hide password",
  continueWithGoogle: "Continue with Google",
  continueWithFacebook: "Continue with Facebook",
  orWithEmail: "or with your email",
  forgotPassword: "Forgot your password?",
  signingIn: "Signing in…",
  creatingAccount: "Creating account…",
  savingPassword: "Saving…",
  emailUsageHint: "We'll use your email to sign in and recover your account.",
  invalidCredentials: "Incorrect email or password. Check your details and try again.",
  emailAlreadyRegistered:
    "An account already exists with this email. Sign in or recover your password.",
  weakPassword:
    "That password isn't strong enough. Use at least 8 characters with letters and numbers.",
  authGenericError: "We couldn't complete that. Try again.",
  tooManyAttempts:
    "Too many attempts. For security, wait before trying again. You can also recover your password.",
  tryAgainIn: (time: string) => `Try again in ${time}`,
  verifyEmailTitle: "Verify your email",
  enterCode: "Enter the code",
  codeSentTo: (email: string) =>
    `We sent a 6-digit code to ${email}. It expires in 10 minutes and works only once.`,
  codeSentToShort: (email: string) => `We sent a 6-digit code to ${email}.`,
  resendCodeIn: (time: string) => `Resend code in ${time}`,
  resendCode: "Resend code",
  verifyAction: "Verify",
  codeInvalid: "The code is incorrect. Try again.",
  codeExpired: "The code expired. Request a new one; each code works only once.",
  sendNewCode: "Send new code",
  recoverPasswordTitle: "Recover password",
  recoverIntro:
    "We'll send you a 6-digit code to reset it. It expires in 10 minutes and works only once.",
  sendCode: "Send code",
  checkEmailTitle: "Check your email",
  checkEmailBody: (email: string) => `We sent a code to ${email}. Enter it on the next screen.`,
  enterCodeAction: "Enter code",
  newPasswordTitle: "New password",
  newPasswordHeading: "Create a new password",
  newPasswordIntro: "Code verified. Choose your new password.",
  savePassword: "Save password",
  passwordUpdatedTitle: "Password updated",
  passwordUpdatedBody: "You can now sign in with your new password.",
  authTermsPrefix: "By continuing you accept the ",
  authTermsConjunction: " and the ",
  authTermsSuffix: ".",
  requiredField: "This field is required.",
  invalidEmail: "Enter a valid email.",
  passwordTooShort: (minimum: number) => `Password must be at least ${minimum} characters.`,
  passwordMismatch: "Passwords do not match.",
  codeRequired: "Enter the 6-digit code.",
  otpDigitLabel: (index: number) => `Digit ${index}`,
  businessRegistrationTitle: "Register your business",
  businessStepLabel: (step: number, label: string) => `Step ${step} of 4 · ${label}`,
  businessStepCategory: "Category",
  businessStepTrade: "Trade",
  businessStepProfessional: "Professional service",
  businessStepBusiness: "Your business",
  businessStepPlan: "Plan",
  businessStepPublish: "Publish",
  businessStepFlyer: "Flyer",
  businessSectionIdentity: "Logo and cover",
  businessSectionDetails: "Business details",
  businessSectionHours: "Business hours",
  businessSectionService: "Delivery and availability",
  businessSectionPermissions: "Permissions and legal",
  businessCategoryTitle: "What do you sell or offer?",
  businessCategoryIntro:
    "Your category defines the fields you can fill in for your products or services.",
  businessCategoryHint: (value: string) => businessCategoryHintsEn[value] ?? "",
  businessCategoryRequired: "Choose a category to continue.",
  businessSubcategoryRequired: "Choose an option to continue.",
  businessTradeTitle: "What is your trade?",
  businessTradeIntro:
    "Customers will find you by your trade. Later you can publish your services, coverage area and whether you handle emergencies.",
  businessProfessionalTitle: "What professional service do you offer?",
  businessProfessionalIntro:
    "Customers will find you by your specialty. You will publish services without prices: each case is quoted with you.",
  businessContinue: "Continue",
  businessNameLabel: "Business name",
  businessNameInvalid: "Enter letters and spaces only.",
  businessCountryCodeTitle: "Country code",
  businessCountryCodeLabel: "Select country code",
  businessCountrySearchLabel: "Search country",
  businessCountrySearchPlaceholder: "Search by country name",
  businessCountryNoResults: "No country found.",
  businessClose: "Close",
  businessScheduleLabel: "Working days and hours",
  businessScheduleInvalid: "Check the hours: use h:mm AM/PM format and different times.",
  businessAddHours: "Add hours",
  businessRemoveHours: "Remove hours",
  businessOpenTimeLabel: "Opening time",
  businessCloseTimeLabel: "Closing time",
  businessOpenTimePlaceholder: "9:00 AM",
  businessCloseTimePlaceholder: "6:00 PM",
  businessSpecialHoursLabel: "Special hours",
  businessSpecialHoursHint: "Add dates with special hours or closed.",
  businessSpecialHoursAdd: "Add special hours",
  businessSpecialHoursRemove: "Remove special hours",
  businessSpecialHoursNameLabel: "Occasion",
  businessSpecialHoursNamePlaceholder: "e.g. Christmas",
  businessSpecialHoursDateLabel: "Date",
  businessSpecialHoursDatePlaceholder: "MM/DD/YYYY",
  businessSpecialHoursClosed: "Closed all day",
  businessSpecialHoursInvalid: "Check special hours: occasion, MM/DD/YYYY date and valid times.",
  businessDeliveryQuestion: "Do you offer home delivery?",
  businessEmergency24hQuestion: "Do you offer 24-hour emergency services?",
  business24hServiceQuestion: "Do you offer 24-hour service?",
  businessDeliveryPricingLabel: "Delivery cost",
  businessDeliveryFree: "No extra cost",
  businessDeliveryPaid: "Extra cost",
  businessDeliveryConditionsLabel: "When does it cost extra?",
  businessDeliveryConditionDistance: "By distance",
  businessDeliveryConditionZone: "By delivery zone",
  businessDeliveryConditionMinimumOrder: "Minimum order amount",
  businessDeliveryConditionSchedule: "By time",
  businessDeliveryConditionOther: "Other condition",
  businessDeliveryConditionOtherLabel: "Describe the condition",
  businessDeliveryConditionsRequired: "Choose at least one condition.",
  businessDeliveryConditionOtherRequired: "Describe the condition.",
  businessLogoUpload: "Upload photo or logo",
  businessCoverUpload: "Upload cover",
  businessMediaUploadError: "Could not load the image. Try another one.",
  businessOwnershipDeclaration:
    "I declare that I own these images or have permission to use them, and that they do not infringe third-party rights.",
  businessLegalSeePrefix: "See the ",
  businessLegalConjunction: " and the ",
  businessLegalSuffix: ".",
  businessOwnershipRequired: "Accept the ownership declaration.",
  businessFlyerTitle: "Your flyer",
  businessFlyerIntro: "Upload your business flyer. This is how it will look in the carousel.",
  businessFlyerUpload: "Upload flyer",
  businessFlyerChangeImage: "Change image",
  businessFlyerFormatHint: "Vertical format recommended. JPG or PNG.",
  businessFlyerOwnershipDeclaration:
    "I declare I own this flyer or have permission to use it, and that it does not infringe third-party rights.",
  businessFlyerRequired: "Select your business flyer.",
  businessFlyerSave: "Save flyer",
  businessStepProducts: "Products",
  businessStepServices: "Services",
  businessStepSpot: "Spot",
  businessPublishTitle: "Before publishing",
  businessPublishTermsTitle: "Terms and Conditions",
  businessPublishTermsBody: "By publishing your business you accept Aquí Suena's terms of use.",
  businessPublishPrivacySummary: "View privacy notice summary",
  businessPublishAgeDeclaration:
    "I declare that I am 18 or older and own the flyers, images and spots I will upload (or have permission to use them).",
  businessPublishTermsDeclaration: "I accept the Terms and Conditions and the Privacy Notice.",
  businessPublishAgeRequired: "Confirm that you are 18 or older and own the content.",
  businessPublishTermsRequired: "Accept the Terms and Conditions and the Privacy Notice.",
  businessPublishAcceptAndPublish: "Accept and publish",
  businessPublishContinueToPayment: "Accept and continue to payment",
  businessPaymentTitle: "Pay plan",
  businessPaymentPlanLabel: "Plan",
  businessPaymentAmountLabel: "Amount",
  businessPaymentChargeNote: (period) => `Charged today and every ${period}. No trial period.`,
  businessPaymentPeriodMonth: "month",
  businessPaymentPeriodYear: "year",
  businessPaymentMethodLabel: "Payment method",
  businessPaymentMethodCard: "Card",
  businessPaymentMethodCash: "Cash",
  businessPaymentMethodSpei: "SPEI",
  businessPaymentCardSecureNote:
    "Secure Conekta fields · your card details never pass through our servers",
  businessPaymentCardNumberLabel: "Card number",
  businessPaymentCardNumberPlaceholder: "0000 0000 0000 0000",
  businessPaymentCardNumberRequired: "Enter the card number.",
  businessPaymentCardNumberInvalid: "Enter a valid card number.",
  businessPaymentCardNameLabel: "Name on card",
  businessPaymentCardNamePlaceholder: "As it appears on the card",
  businessPaymentCardNameRequired: "Enter the name on the card.",
  businessPaymentCardExpiryLabel: "Expires",
  businessPaymentCardExpiryPlaceholder: "MM/YY",
  businessPaymentCardExpiryRequired: "Enter the expiration date.",
  businessPaymentCardExpiryInvalid: "Enter a valid MM/YY date.",
  businessPaymentCardCvvLabel: "CVV",
  businessPaymentCardCvvPlaceholder: "•••",
  businessPaymentCardCvvRequired: "Enter the CVV.",
  businessPaymentCardCvvInvalid: "Enter a valid CVV.",
  businessPaymentCashNote:
    "We give you a reference number to pay cash at participating stores. Your plan activates as soon as we receive the payment.",
  businessPaymentSpeiNote:
    "We give you a CLABE to transfer from your online banking. Your plan activates as soon as we receive the transfer.",
  businessPaymentPayAmount: (amount) => `Pay ${amount} MXN`,
  businessPaymentGenerateCash: "Generate reference",
  businessPaymentGenerateSpei: "Generate SPEI CLABE",
  businessPaymentSubmitError: "We couldn't process the payment. Try again.",
  businessPaymentRefreshError: "We couldn't verify the payment. Try again.",
  businessPaymentSuccessTitle: "Payment",
  businessPaymentSuccessHeading: "Payment received!",
  businessPaymentSuccessBody: "Your plan is now active.",
  businessPaymentReceiptEmail: (email) => `We sent the receipt to ${email}`,
  businessPaymentViewBusiness: "View my business",
  businessPaymentCashTitle: "Pay cash",
  businessPaymentSpeiTitle: "Pay by SPEI",
  businessPaymentCashReferenceLabel: "Reference number",
  businessPaymentSpeiReferenceLabel: "CLABE",
  businessPaymentCopy: "Copy",
  businessPaymentCopied: "Copied",
  businessPaymentExpiresLabel: "Valid until",
  businessPaymentCashAfterNote:
    "Show this reference number at a participating store and pay cash. We also email it to you.",
  businessPaymentSpeiAfterNote:
    "Transfer the exact amount from your online banking. We also email you the CLABE.",
  businessPaymentHaveReference: "Done, I have my reference",
  businessPaymentHaveTransfer: "Done, I made the transfer",
  businessPaymentPendingTitle: "Payment pending",
  businessPaymentPendingHeading: "Waiting for your payment",
  businessPaymentPendingBody:
    "Your plan stays on Community until we receive the payment. We notify you by email and in the app.",
  businessPaymentPendingNote: "If you paid by SPEI or cash you don't need to do anything else.",
  businessPaymentCheckPayment: "I've paid, verify",
  businessPaymentViewReference: "View my reference",
  businessPaymentChangeMethod: "Change payment method",
  businessPaymentExpiredHeading: "Your reference expired",
  businessPaymentExpiredBody: "This reference can no longer be paid. No charge was made.",
  businessPaymentNewReference: "Generate new reference",
  businessPaymentPayWithCard: "Pay with card",
  businessPaymentDeclinedHeading: "Your card was declined",
  businessPaymentDeclinedBody:
    "The bank did not authorize the charge. Check the details or try another card. No charge was made.",
  businessPaymentRetry: "Retry payment",
  businessPaymentPayWithCashOrSpei: "Pay with cash or SPEI",
  businessPaymentRedirectHeading: "Payment verification",
  businessPaymentRedirectBody: "Your bank asks you to confirm the charge before continuing.",
  businessPaymentContinueVerification: "Continue verification",
  businessPaymentRefundedHeading: "Payment refunded",
  businessPaymentRefundedBody: "The charge was refunded. You can try again.",
  businessPaymentMethodValueCash: "Cash",
  businessPaymentFolioLabel: "Folio",
  businessPublishedTitle: "Registration",
  businessPublishedHeading: "Your business is published!",
  businessPublishedBody: "It now appears on Aquí Suena.",
  businessPublishedViewBusiness: "View my business in the app",
  businessAllergen: (value: string) => businessAllergenLabelsEn[value] ?? "",
  businessCatalogQuota: (used: number, max: number) => `${used} of ${max}`,
  businessCatalogQuotaReached: (max: number) => `You reached the ${max} limit.`,
  businessCatalogEmptyProducts: "You haven't added products yet.",
  businessCatalogEmptyServices: "You haven't added services yet.",
  businessCatalogEmptyWorks: "You haven't added jobs yet.",
  businessCatalogAdd: "Add",
  businessCatalogRemoveItem: (label: string) => `Remove: ${label}`,
  businessCatalogAddPhoto: "Add photo",
  businessCatalogRemovePhoto: (index: number) => `Remove photo ${index}`,
  businessCatalogSaveProduct: "Save product",
  businessCatalogEditProduct: (name: string) => `Edit ${name}`,
  businessCatalogPublish: "Publish my business",
  businessCatalogSaveAndContinue: "Save and continue",
  businessCatalogSaveAndPublish: "Save and publish",
  businessCatalogDeleteConfirm: "Delete",
  businessCatalogCancel: "Cancel",
  businessCatalogDelete: "Delete",
  businessProductsTitle: "Your products",
  businessProductsAdd: "Add product",
  businessProductsPhotoPlaceholder: "Photo",
  businessProductsNote: "You can publish now and keep adding products later.",
  businessProductNewTitle: "New product",
  businessProductEditTitle: "Edit product",
  businessProductPhotos: "Photos",
  businessProductPhoto: "Photo",
  businessProductName: "Name",
  businessProductPrice: "Price",
  businessProductPricePlaceholder: "$ 0.00",
  businessProductDescription: "Product description",
  businessProductIngredients: "Ingredients",
  businessProductIngredientOptions: [
    "Cheese",
    "Ham",
    "Chicken",
    "Beef",
    "Pork",
    "Fish",
    "Shrimp",
    "Egg",
    "Milk",
    "Cream",
    "Butter",
    "Flour",
    "Sugar",
    "Chocolate",
    "Strawberry",
    "Banana",
    "Apple",
    "Avocado",
    "Tomato",
    "Onion",
    "Chili",
    "Beans",
    "Rice",
    "Tortilla",
    "Bread",
    "Honey",
  ],
  businessProductIngredientLabel: "Ingredient",
  businessProductContains: "Contains",
  businessProductPartCode: "Part code",
  businessProductBrand: "Brand",
  businessProductCondition: "Condition",
  businessProductConditionNew: "New",
  businessProductConditionUsed: "Used",
  businessProductConditionRebuilt: "Rebuilt",
  businessProductWarranty: "Warranty",
  businessProductCompatibility: "Compatible with",
  businessProductCompatibilityLabel: "Compatible vehicle",
  businessProductAddCompatibility: "Add vehicle",
  businessProductDelete: "Delete product",
  businessProductDeleteQuestion: "Delete this product? This action cannot be undone.",
  businessProductNameRequired: "Enter the product name.",
  businessProductPriceRequired: "Enter the product price.",
  businessProductPriceInvalid: "Enter a valid price greater than zero.",
  businessProductConditionRequired: "Choose the part condition.",
  businessProfessionalServicesTitle: "Add your services",
  businessProfessionalServicesIntro: (max: number) =>
    `Publish what you offer without a price. With Trades & Services you can add up to ${max} services.`,
  businessServiceName: "Service name",
  businessServiceDescription: "Description",
  businessServiceModality: "Service mode",
  businessServiceModalityInPerson: "In person",
  businessServiceModalityOnline: "Online",
  businessServiceModalityHome: "At home",
  businessServiceQuoteTitle: "Price: custom quote",
  businessServiceQuoteBody:
    "Fees depend on each case, so advisory services don't show prices. The client requests a quote.",
  businessServiceAdd: "Add service",
  businessServiceAdded: (count: number) => `Added services · ${count}`,
  businessServicesAdded: "Added services",
  businessServiceNameRequired: "Enter the service name.",
  businessServiceDescriptionRequired: "Enter the service description.",
  businessServiceModalityRequired: "Choose the service mode.",
  businessServicePriceOptional: "Price (optional)",
  businessServicePriceInvalid: "Enter a valid price greater than zero.",
  businessServiceDescriptionOptional: "Description (optional)",
  businessServiceSave: "Save",
  businessServiceEdit: (name: string) => `Edit ${name}`,
  businessServicePhotosLabel: "Service photos",
  businessTradeServicesTitle: "Services you offer",
  businessTradeServicesIntro: "List what you do so customers can find you by service.",
  businessTradeServicesStep: "Services (1 of 2)",
  businessTradeWorksStep: "Completed jobs (2 of 2)",
  businessWorksTitle: "Jobs you've completed",
  businessWorksIntro: "Tell your customers what jobs you've done before.",
  businessWorkTitle: "Job title",
  businessWorkDescription: "Job description",
  businessWorkRelatedService: "Related service (optional)",
  businessWorkRelatedServiceEmpty: "Add a service to link it to this job.",
  businessWorkRelatedServiceLimit: (max: number) => `You can link up to ${max} jobs per service.`,
  businessWorkRelatedServiceTag: (name: string) => `Service: ${name}`,
  businessWorkAdd: "Add job",
  businessWorkPrivacyWarning: "Don't include your clients' names or personal data.",
  businessWorksAdded: "Added jobs",
  businessWorkTitleRequired: "Enter the job title.",
  businessWorkDescriptionRequired: "Enter the job description.",
  businessWorkPhotosLabel: "Job photos",
  businessWorkPhotosHint:
    "Up to 3 photos in JPG or PNG. Avoid showing people or your clients' data.",
  businessTradeCatalogTitle: "Services and jobs",
  businessTradeCatalogIntro: "Tell your customers what you do and show them your work.",
  businessPhoneInvalid: "Enter a valid phone number with 7 to 10 digits.",
  businessWhatsappInvalid: "Enter a valid WhatsApp number with 7 to 10 digits.",
  businessPlanTitle: "Choose your plan",
  businessPlanGroupLabel: "Plans",
  businessPlanBillingPeriodLabel: "Billing period",
  businessPlanMonthly: "Monthly",
  businessPlanAnnual: "Annual · 2 months free",
  businessPlanRecommended: "Recommended",
  businessPlanName: (plan: string) => businessPlanNamesEn[plan] ?? "",
  businessPlanAudience: (plan: string) => businessPlanAudiencesEn[plan] ?? "",
  businessPlanPricePerYear: "/year",
  businessPlanPricePerMonth: "/month",
  businessPlanFreePrice: "Free",
  businessPlanNoCard: "No card · ",
  businessPlanNoCost: "No cost",
  businessPlanVatIncluded: "Price includes VAT",
  businessPlanMonthlyEquivalent: (amount: string) => `${amount}/month`,
  businessPlanAnnualSavings: "2 months free",
  businessPlanLegalNotice:
    "Prices in MXN, VAT included. Cancel anytime and your plan stays active until the end of the paid period. No partial refunds.",
  businessPlanCompare: "Compare plans",
  businessPlanCompareTitle: "Compare plans",
  businessPlanCompareUsage: "Usage and capacity",
  businessPlanCompareFeatures: "Features",
  businessPlanCompareVisibility: "Visibility",
  businessPlanCompareSupport: "Support",
  businessPlanCompareStats: "Statistics",
  businessPlanCompareBilling: "Billing",
  businessPlanCompareBusinesses: "Businesses per account",
  businessPlanCompareServices: "Services per business",
  businessPlanCompareProducts: "Products per business",
  businessPlanCompareContact: "Contact and map",
  businessPlanCompareWorkGallery: "Work gallery",
  businessPlanCompareProductCatalog: "Category catalog",
  businessPlanCompareEmergency: "Emergency / 24 Hours",
  businessPlanComparePush: "Push notifications",
  businessPlanCompareSpot: "Audio spot",
  businessPlanCompareCarousel: "Carousel appearances per cycle",
  businessPlanCompareSupportChannel: "Channel",
  businessPlanCompareSupportCommunity: "Self-help and email",
  businessPlanCompareSupportTrades: "Priority email",
  businessPlanCompareSupportCommerce: "Dedicated channel",
  businessPlanCompareStatsContact: "Views, visits and contact clicks",
  businessPlanCompareStatsActions: "Action clicks and conversions",
  businessPlanCompareStatsProducts: "By product, category and CSV",
  businessPlanCompareAnnualPrice: "Annual price (MXN, VAT included)",
  businessPlanCompareReceipt: "Automatic receipt and CFDI on request",
  businessPlanCompareNotIncluded: "—",
  businessPlanStartFree: "Start free",
  businessPlanChoose: (planName: string) => `Choose ${planName}`,
  businessPlanFeatureBusinesses: (count: number) =>
    count === 1 ? "1 business per account" : `Up to ${count} businesses per account`,
  businessPlanFeatureFlyerCooldown: (days: number) =>
    `1 carousel flyer (replaceable every ${days} days)`,
  businessPlanFeatureContact: "Direct contact, open/closed hours and map",
  businessPlanFeatureBasicStats: "Basic statistics",
  businessPlanFeatureServices: (count: number) => `Up to ${count} services with optional base rate`,
  businessPlanFeatureWorkGallery: (jobs: number, photos: number) =>
    `Gallery of ${jobs} jobs with ${photos} photos each`,
  businessPlanFeatureEmergency: "Emergency / 24 Hours badge",
  businessPlanFeaturePrioritySupport: "Priority email support",
  businessPlanFeatureProducts: (products: number, photos: number) =>
    `Catalog of ${products} products, ${photos} photos each`,
  businessPlanFeatureFeaturedProduct: "Featured product, social links and payment methods",
  businessPlanFeatureAdvancedStats: "Advanced statistics with CSV export",
  businessPlanFeaturePush: "Push notifications to your listeners",
  businessPlanFeatureSpot: "Audio spot between songs",
  businessPlanFeatureDedicatedSupport: "Dedicated support",
};

export const defaultLocale: SupportedLocale = "es";

const dictionaries: Record<SupportedLocale, Dictionary> = { es, en };

function isSupportedLocale(value: string): value is SupportedLocale {
  return value === "es" || value === "en";
}

// Exact match first, then the base language tag ("es-MX" -> "es",
// "en_US" -> "en"), then the default locale. Never throws.
export function resolveLocale(input: string | undefined): SupportedLocale {
  const tag = input?.trim().toLowerCase().replace("_", "-");
  if (!tag) {
    return defaultLocale;
  }
  if (isSupportedLocale(tag)) {
    return tag;
  }
  const base = tag.split("-")[0];
  if (base && isSupportedLocale(base)) {
    return base;
  }
  return defaultLocale;
}

export function getDictionary(locale: string | undefined): Dictionary {
  return dictionaries[resolveLocale(locale)];
}
