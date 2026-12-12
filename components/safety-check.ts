import { contactInfo, crisisLanguage } from "@/lib/content";

/** Pure check shared by server and client code. */
export function detectSafetyConcerns(text: string | null | undefined) {
  const value = text ?? "";
  return {
    /** Email, phone number, @handle or social link — anything that could identify someone. */
    contactInfo: contactInfo.test(value),
    /** Language suggesting someone may be at risk of self-harm. */
    crisis: crisisLanguage.test(value),
  };
}

export const crisisLines = {
  teleManas: { label: "Tele-MANAS", number: "14416", alt: "1-800-891-4416", href: "tel:14416" },
  emergency: { label: "Emergency", number: "112", href: "tel:112" },
} as const;
