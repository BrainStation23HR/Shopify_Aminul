export async function createShopifyShippingZone(
  shop: string,
  accessToken: string,
  zoneName: string,
) {
  // Using Ireland as the default country (no provinces needed)
  const countryCode = "IE";
  const endpoint = `https://${shop}/admin/api/2025-01/graphql.json`;

  try {
    // Step 1: Get the default delivery profile and location group
    const profileData = await getDeliveryProfile(endpoint, accessToken);

    // Step 2: Create the shipping zone
    const result = await createZoneInProfile(
      endpoint,
      accessToken,
      profileData.profileId,
      profileData.locationGroupId,
      zoneName,
      countryCode,
    );

    console.log("Shipping zone created successfully:", result);
    return result;
  } catch (error) {
    if (error instanceof Error) {
      console.error("Error creating shipping zone:", error.message);
    } else {
      console.error("Error creating shipping zone:", error);
    }
    throw error;
  }
}

// Helper function to fetch delivery profile data
async function getDeliveryProfile(endpoint: string, accessToken: string) {
  const getProfileQuery = `
    query {
      deliveryProfiles(first: 1) {
        edges {
          node {
            id
            name
            profileLocationGroups {
              locationGroup {
                id
              }
            }
          }
        }
      }
    }
  `;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "X-Shopify-Access-Token": accessToken,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: getProfileQuery }),
  });

  const json = await res.json();

  if (json.errors) {
    console.error("GraphQL errors:", json.errors);
    throw new Error("Failed to fetch delivery profile");
  }

  const profileNode = json.data.deliveryProfiles.edges[0]?.node;
  if (!profileNode) {
    throw new Error("No delivery profile found");
  }

  const profileId = profileNode.id;
  const locationGroupId =
    profileNode.profileLocationGroups[0]?.locationGroup?.id;

  if (!locationGroupId) {
    throw new Error("No location group found");
  }

  return { profileId, locationGroupId };
}

// Helper function to create the shipping zone
async function createZoneInProfile(
  endpoint: string,
  accessToken: string,
  profileId: string,
  locationGroupId: string,
  zoneName: string,
  countryCode: string,
) {
  const createZoneMutation = `
    mutation deliveryZoneCreate($profileId: ID!, $input: DeliveryZoneInput!) {
      deliveryZoneCreate(profileId: $profileId, input: $input) {
        zone {
          id
          name
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  const variables = {
    profileId: profileId,
    input: {
      name: zoneName,
      locationGroupId: locationGroupId,
      countries: [
        {
          code: countryCode,
          includeAllProvinces: true,
        },
      ],
    },
  };

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "X-Shopify-Access-Token": accessToken,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: createZoneMutation,
      variables: variables,
    }),
  });

  const json = await res.json();

  // Check for GraphQL errors
  if (json.errors) {
    console.error("GraphQL errors:", json.errors);
    throw new Error("Failed to create shipping zone");
  }

  // Check for user errors from Shopify
  if (json.data?.deliveryZoneCreate?.userErrors?.length > 0) {
    console.error("User errors:", json.data.deliveryZoneCreate.userErrors);
    throw new Error("Failed to create shipping zone");
  }

  return json.data.deliveryZoneCreate.zone;
}
