import { getCountryCallingCode, isSupportedCountry, parsePhoneNumberFromString } from 'libphonenumber-js/min';

export const meetingReasons = {
  project: 'Conocer un proyecto',
  quote: 'Solicitar una cotización',
  job: 'Oportunidad laboral',
  collaboration: 'Colaboración',
  other: 'Otra consulta',
} as const;

export function meetingReason(value: string) {
  return Object.hasOwn(meetingReasons, value) ? meetingReasons[value as keyof typeof meetingReasons] : undefined;
}

export function internationalPhone(value: string, country: string) {
  if (!isSupportedCountry(country) || value.length > 32 || !/^\+?[\d ().-]+$/.test(value)) return;
  const phone = parsePhoneNumberFromString(value, { defaultCountry: country, extract: false });
  if (phone?.isPossible() && phone.countryCallingCode === getCountryCallingCode(country) &&
    (!phone.country || phone.country === country)) return phone.number;
}
