export function parseFrenchDeliveryPostcodes(input: string): string[] {
  const postcodes = input.split(/[\s,;]+/).filter(Boolean);

  if (postcodes.length === 0) {
    throw new Error("Ajoutez au moins un code postal.");
  }
  if (postcodes.length > 100) {
    throw new Error("Une zone ne peut pas contenir plus de 100 codes postaux.");
  }
  if (postcodes.some((postcode) => !/^\d{5}$/.test(postcode))) {
    throw new Error("Chaque code postal doit contenir exactement 5 chiffres.");
  }
  if (new Set(postcodes).size !== postcodes.length) {
    throw new Error("Un code postal ne peut apparaître qu’une seule fois dans une zone.");
  }

  return postcodes;
}
