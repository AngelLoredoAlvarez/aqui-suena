import type { SupportedLocale } from "@aqui-suena/ui/i18n";

export type BusinessCountry = {
  readonly iso: string;
  readonly dialCode: string;
  readonly nameEs: string;
  readonly nameEn: string;
};

export const DEFAULT_BUSINESS_COUNTRY = "MX";

export const BUSINESS_COUNTRIES: readonly BusinessCountry[] = [
  { iso: "MX", dialCode: "52", nameEs: "México", nameEn: "Mexico" },
  { iso: "US", dialCode: "1", nameEs: "Estados Unidos", nameEn: "United States" },
  { iso: "CA", dialCode: "1", nameEs: "Canadá", nameEn: "Canada" },
  { iso: "GT", dialCode: "502", nameEs: "Guatemala", nameEn: "Guatemala" },
  { iso: "BZ", dialCode: "501", nameEs: "Belice", nameEn: "Belize" },
  { iso: "SV", dialCode: "503", nameEs: "El Salvador", nameEn: "El Salvador" },
  { iso: "HN", dialCode: "504", nameEs: "Honduras", nameEn: "Honduras" },
  { iso: "NI", dialCode: "505", nameEs: "Nicaragua", nameEn: "Nicaragua" },
  { iso: "CR", dialCode: "506", nameEs: "Costa Rica", nameEn: "Costa Rica" },
  { iso: "PA", dialCode: "507", nameEs: "Panamá", nameEn: "Panama" },
  { iso: "CU", dialCode: "53", nameEs: "Cuba", nameEn: "Cuba" },
  { iso: "DO", dialCode: "1", nameEs: "República Dominicana", nameEn: "Dominican Republic" },
  { iso: "PR", dialCode: "1", nameEs: "Puerto Rico", nameEn: "Puerto Rico" },
  { iso: "JM", dialCode: "1", nameEs: "Jamaica", nameEn: "Jamaica" },
  { iso: "HT", dialCode: "509", nameEs: "Haití", nameEn: "Haiti" },
  { iso: "CO", dialCode: "57", nameEs: "Colombia", nameEn: "Colombia" },
  { iso: "VE", dialCode: "58", nameEs: "Venezuela", nameEn: "Venezuela" },
  { iso: "EC", dialCode: "593", nameEs: "Ecuador", nameEn: "Ecuador" },
  { iso: "PE", dialCode: "51", nameEs: "Perú", nameEn: "Peru" },
  { iso: "BO", dialCode: "591", nameEs: "Bolivia", nameEn: "Bolivia" },
  { iso: "CL", dialCode: "56", nameEs: "Chile", nameEn: "Chile" },
  { iso: "AR", dialCode: "54", nameEs: "Argentina", nameEn: "Argentina" },
  { iso: "PY", dialCode: "595", nameEs: "Paraguay", nameEn: "Paraguay" },
  { iso: "UY", dialCode: "598", nameEs: "Uruguay", nameEn: "Uruguay" },
  { iso: "BR", dialCode: "55", nameEs: "Brasil", nameEn: "Brazil" },
  { iso: "GY", dialCode: "592", nameEs: "Guyana", nameEn: "Guyana" },
  { iso: "SR", dialCode: "597", nameEs: "Surinam", nameEn: "Suriname" },
  { iso: "ES", dialCode: "34", nameEs: "España", nameEn: "Spain" },
  { iso: "GB", dialCode: "44", nameEs: "Reino Unido", nameEn: "United Kingdom" },
  { iso: "FR", dialCode: "33", nameEs: "Francia", nameEn: "France" },
  { iso: "DE", dialCode: "49", nameEs: "Alemania", nameEn: "Germany" },
  { iso: "IT", dialCode: "39", nameEs: "Italia", nameEn: "Italy" },
  { iso: "PT", dialCode: "351", nameEs: "Portugal", nameEn: "Portugal" },
  { iso: "NL", dialCode: "31", nameEs: "Países Bajos", nameEn: "Netherlands" },
  { iso: "CH", dialCode: "41", nameEs: "Suiza", nameEn: "Switzerland" },
  { iso: "CN", dialCode: "86", nameEs: "China", nameEn: "China" },
  { iso: "JP", dialCode: "81", nameEs: "Japón", nameEn: "Japan" },
  { iso: "IN", dialCode: "91", nameEs: "India", nameEn: "India" },
];

const COUNTRIES_BY_ISO = new Map(BUSINESS_COUNTRIES.map((country) => [country.iso, country]));

const MEXICO = COUNTRIES_BY_ISO.get(DEFAULT_BUSINESS_COUNTRY) ?? BUSINESS_COUNTRIES[0];

export function resolveBusinessCountry(iso: string | null | undefined): BusinessCountry {
  if (iso !== null && iso !== undefined) {
    const country = COUNTRIES_BY_ISO.get(iso);

    if (country !== undefined) {
      return country;
    }
  }

  return (
    MEXICO ?? {
      iso: DEFAULT_BUSINESS_COUNTRY,
      dialCode: "52",
      nameEs: "México",
      nameEn: "Mexico",
    }
  );
}

export function businessCountryDialCode(iso: string | null | undefined): string {
  return `+${resolveBusinessCountry(iso).dialCode}`;
}

export function businessCountryName(country: BusinessCountry, locale: SupportedLocale): string {
  return locale === "en" ? country.nameEn : country.nameEs;
}

export function businessCountryFlag(iso: string): string {
  const code = iso.trim().toUpperCase();

  if (!/^[A-Z]{2}$/.test(code)) {
    return "";
  }

  return String.fromCodePoint(
    ...[...code].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - "A".charCodeAt(0)),
  );
}

function normalizeCountrySearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase();
}

export function filterBusinessCountries(
  query: string,
  locale: SupportedLocale,
): readonly BusinessCountry[] {
  const normalizedQuery = normalizeCountrySearchText(query);

  if (normalizedQuery === "") {
    return BUSINESS_COUNTRIES;
  }

  return BUSINESS_COUNTRIES.filter((country) =>
    [
      businessCountryName(country, locale),
      country.nameEs,
      country.nameEn,
      country.iso,
      country.dialCode,
    ].some((term) => normalizeCountrySearchText(term).includes(normalizedQuery)),
  );
}
