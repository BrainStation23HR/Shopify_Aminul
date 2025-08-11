// Helper to add a shipping rate to an existing shipping zone in Shopify
// Uses the REST Admin API (not GraphQL)

export async function addShippingRateToZone(
  shop: string,
  accessToken: string,
  profileId: string,
  zoneId: string,
  rate: { name: string; price: number },
) {
  // Shopify REST Admin API endpoint for delivery profiles
  const endpoint = `https://${shop}/admin/api/2023-07/delivery_profiles/${profileId}/shipping_zones/${zoneId}/shipping_rates.json`;

  const body = {
    shipping_rate: {
      name: rate.name,
      price: rate.price,
      service_code: "STANDARD",
      // You can add more fields as needed (min/max order, etc)
    },
  };

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "X-Shopify-Access-Token": accessToken,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(
      json.errors ? JSON.stringify(json.errors) : "Failed to add shipping rate",
    );
  }
  return json.shipping_rate;
}
