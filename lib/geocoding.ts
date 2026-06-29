import { StructuredAddress } from "./auth-store";

/**
 * Mocks a realistic reverse geocoding API for Andhra Pradesh.
 * In a production app, you would replace this with Google Maps Geocoding API.
 */
export const reverseGeocode = async (lat: number, lng: number): Promise<StructuredAddress> => {
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`, {
      headers: {
        'Accept-Language': 'en'
      }
    });

    if (!response.ok) {
      throw new Error("Failed to fetch address");
    }

    const data = await response.json();
    const ad = data.address || {};

    // 1. village
    // 2. suburb
    // 3. residential
    // 4. neighbourhood
    // 5. hamlet
    // 6. locality
    // 7. quarter
    // 8. city_district
    const locality = ad.village || ad.suburb || ad.residential || ad.neighbourhood || ad.hamlet || ad.locality || ad.quarter || ad.city_district || "";

    const address: StructuredAddress = {
      houseNo: ad.house_number || "",
      street: ad.road || ad.pedestrian || ad.path || "",
      locality: locality,
      city: ad.city || ad.town || ad.county || "",
      district: ad.state_district || ad.county || "",
      state: ad.state || "",
      pincode: ad.postcode || "",
    };

    return address;
  } catch (error) {
    console.error("Reverse geocoding error:", error);
    // Fallback if API fails
    return {
      houseNo: "",
      street: "",
      locality: "Unknown Locality",
      city: "",
      district: "",
      state: "",
      pincode: "",
    };
  }
};

/**
 * Formats a StructuredAddress (or fallback string) into a human readable multi-line string.
 */
export const formatAddress = (addressParam: StructuredAddress | string | null | undefined): string => {
  if (!addressParam) return "No address provided";
  
  let address: StructuredAddress;

  if (typeof addressParam === "string") {
    // Attempt to parse if it was stored as JSON string in DB
    try {
      const parsed = JSON.parse(addressParam);
      if (parsed && typeof parsed === "object" && parsed.city) {
        address = parsed as StructuredAddress;
      } else {
        return addressParam;
      }
    } catch {
      return addressParam;
    }
  } else {
    address = addressParam;
  }

  const parts = [];
  if (address.houseNo) parts.push(`House No/Flat: ${address.houseNo}`);
  if (address.street) parts.push(address.street);
  if (address.locality) parts.push(address.locality);
  if (address.city) parts.push(address.city);
  if (address.district) parts.push(address.district);
  if (address.state) parts.push(`${address.state} - ${address.pincode}`);
  
  return parts.filter(Boolean).join(", ");
};
