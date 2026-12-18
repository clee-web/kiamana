export function normalizePhone(phone: string) {
  let p = phone.replace(/[\s-]/g, "");
  if (p.startsWith("+254")) p = "0" + p.slice(4);
  if (p.startsWith("254")) p = "0" + p.slice(3);
  return p;
}
