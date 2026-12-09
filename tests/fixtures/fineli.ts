// Representative fields retrieved from Fineli's public food 11060 response; not application fallback data.
export const fineliFood = (overrides = {}) => ({
  id: 11060, unit: "G", amount: 100, mass: 100,
  name: { fi: "Omena, kotimainen, kuorittu", en: "Apple, Domestic, Without Skin" },
  sugar: 8.21000003814697, energy: 169.577499389648, ...overrides,
});
export const fineliComponents = [
  { code: "SUGAR", unitOfMeasurement: { code: "G" } },
  { code: "ENERC", unitOfMeasurement: { code: "KJ" } },
];
