export type LeadFieldName =
  | "name"
  | "property"
  | "phone"
  | "email"
  | "propertyType"
  | "interests"
  | "notes";

export type LeadFormValues = {
  name: string;
  property: string;
  phone: string;
  email: string;
  propertyType: string;
  interests: string[];
  notes: string;
  company_website: string;
};

export type LeadFormErrors = Partial<Record<LeadFieldName, string>>;

export const MAX_NOTES_LENGTH = 500;

export function normalizeIndianMobile(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("0091")) digits = digits.slice(4);
  else if (digits.startsWith("091") && digits.length === 13) digits = digits.slice(3);
  else if (digits.startsWith("91") && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);
  return digits;
}

export function validateLeadForm(values: LeadFormValues): LeadFormErrors {
  const errors: LeadFormErrors = {};

  const name = values.name.trim();
  if (!name) errors.name = "Please enter your name.";
  else if (name.length < 2) errors.name = "Name must be at least 2 characters.";
  else if (name.length > 60) errors.name = "Name must be 60 characters or fewer.";

  const property = values.property.trim();
  if (!property) errors.property = "Please enter your property or organisation.";
  else if (property.length < 2)
    errors.property = "Property / organisation must be at least 2 characters.";
  else if (property.length > 120)
    errors.property = "Property / organisation must be 120 characters or fewer.";

  if (!values.phone.trim()) {
    errors.phone = "Please enter your mobile number.";
  } else if (!/^[6-9]\d{9}$/.test(normalizeIndianMobile(values.phone))) {
    errors.phone = "Enter a valid 10-digit Indian mobile number.";
  }

  const email = values.email.trim();
  if (!email) errors.email = "Please enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
    errors.email = "Enter a valid email address.";

  if (values.notes.length > MAX_NOTES_LENGTH) {
    errors.notes = `Notes must be ${MAX_NOTES_LENGTH} characters or fewer.`;
  }

  return errors;
}
