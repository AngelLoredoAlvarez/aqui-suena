export function whatsappUrl(phone: string | null): string | null {
  if (phone === null) {
    return null;
  }

  const digits = phone.replace(/\D/gu, "");

  if (digits.length === 0) {
    return null;
  }

  return `https://wa.me/${digits.length === 10 ? `52${digits}` : digits}`;
}

export function callUrl(phone: string | null): string | null {
  return phone === null || phone.trim().length === 0 ? null : `tel:${phone.replace(/\s+/gu, "")}`;
}

export function mapsUrl(address: string | null): string | null {
  if (address === null || address.trim().length === 0) {
    return null;
  }

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}
