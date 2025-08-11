// Helper to fetch all delivery profiles and zones from Shopify
export async function getShopifyProfilesAndZones(
  shop: string,
  accessToken: string,
) {
  const endpoint = `https://${shop}/admin/api/2023-07/graphql.json`;
  const query = `
    query DeliveryZoneList {
      deliveryProfiles(first: 10) {
        edges {
          node {
            id
            profileLocationGroups {
              locationGroup {
                id
              }
              locationGroupZones(first: 10) {
                edges {
                  node {
                    zone {
                      id
                      name
                      countries {
                        code {
                          countryCode
                          restOfWorld
                        }
                        provinces {
                          name
                          code
                        }
                      }
                    }
                    methodDefinitions(first: 10) {
                      edges {
                        node {
                          id
                          active
                          description
                          methodConditions {
                            field
                            operator
                            conditionCriteria {
                              __typename
                              ... on MoneyV2 {
                                amount
                                currencyCode
                              }
                              ... on Weight {
                                unit
                                value
                              }
                            }
                          }
                        }
                      }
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
  let res, json;
  try {
    res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "X-Shopify-Access-Token": accessToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query }),
    });
    json = await res.json();
  } catch (err) {
    console.error("Network or fetch error when calling Shopify GraphQL:", err);
    throw new Error("Network error when calling Shopify GraphQL: " + err);
  }
  if (!res.ok) {
    console.error("Shopify GraphQL response not ok:", res.status, json);
    throw new Error("Shopify GraphQL response not ok: " + res.status + ", " + JSON.stringify(json));
  }
  if (json.errors) {
    console.error("Shopify GraphQL returned errors:", json.errors);
    throw new Error(
      "Failed to fetch delivery profiles: " + JSON.stringify(json.errors)
    );
  }
  if (!json.data || !json.data.deliveryProfiles) {
    console.error("Shopify GraphQL missing deliveryProfiles:", json);
    throw new Error("Shopify GraphQL missing deliveryProfiles: " + JSON.stringify(json));
  }
  console.log(
    "Received Shopify profiles and zones:",
    json.data.deliveryProfiles.edges,
  );
  return json.data.deliveryProfiles.edges.map((edge: any) => edge.node);
}
