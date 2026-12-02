/** Accepts the ways Nigerians write numbers and returns +234XXXXXXXXXX, or null. */
export function normalisePhone(input: string): string | null {
  const local = input.replace(/\D/g, "").replace(/^(?:234)?0?/, "");
  return /^[789][01]\d{8}$/.test(local) ? `+234${local}` : null;
}

export function displayPhone(phone: string) {
  const local = phone.replace("+234", "0");
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
}

export function whatsappLink(phone: string, text: string) {
  return `https://wa.me/${phone.replace("+", "")}?text=${encodeURIComponent(text)}`;
}
