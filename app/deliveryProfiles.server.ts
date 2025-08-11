import { authenticate } from "./shopify.server";

export async function getAllDeliveryProfiles(request) {
  const { admin } = await authenticate.admin(request);

  const query = `
    query {
      deliveryProfiles(first: 10) {
        edges {
          node {
            id
            name
          }
        }
      }
    }
  `;

  const response = await admin.graphql(query);
  const data = await response.json();

  return data.data.deliveryProfiles.edges.map((edge) => edge.node);
}

export async function getDeliveryProfile(request, profileId) {
  const { admin } = await authenticate.admin(request);

  const query = `
    query {
      deliveryProfile(id: "${profileId}") {
        id
        name
        profileLocationGroups {
          locationGroup {
            id
            locations(first: 5) {
              nodes {
                name
                address {
                  country
                }
              }
            }
          }
          locationGroupZones(first: 2) {
            edges {
              node {
                zone {
                  id
                  name
                  countries {
                    code {
                      countryCode
                    }
                    provinces {
                      code
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  `;

  const response = await admin.graphql(query);
  const data = await response.json();

  return data.data.deliveryProfile;
}

export async function getShippingZones(shopDomain: any, accessToken: any) {
  const url = `https://${shopDomain}/admin/api/2023-07/shipping_zones.json`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "X-Shopify-Access-Token": accessToken,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch shipping zones");
  }

  const data = await response.json();
  return data.shipping_zones;
}
