import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useFetcher, useLoaderData } from "@remix-run/react";
import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import DeliverySchedulerDashboard from "app/pages/DeliverySchedulerDashboard";
import prisma from "app/db.server";
import {
  // createDeliveryProfile,
  getAllDeliveryProfiles,
  getDeliveryProfile,
  getShippingZones,
} from "app/deliveryProfiles.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);

  const zones = await prisma.deliveryZone.findMany();

  const deliveryTimeSlots = await prisma.deliveryTimeSlot.findMany({
    include: {
      zone: true,
    },
  });

  const blackoutDates = await prisma.blackoutDate.findMany({
    orderBy: {
      date: "asc",
    },
  });

  // Get today's date range
  const today = new Date();
  const startOfToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  const endOfToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + 1,
  );

  // Get upcoming blackout dates (next 30 days)
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

  const upcomingBlackoutDates = await prisma.blackoutDate.count({
    where: {
      date: {
        gte: today,
        lte: thirtyDaysFromNow,
      },
    },
  });

  // Get scheduled deliveries (all)
  const scheduledDeliveries = await prisma.scheduledDelivery.findMany({
    include: {
      slot: true,
      zone: true,
    },
    orderBy: { deliveryDate: "desc" },
  });

  // Get scheduled deliveries for today (for dashboard stat)
  const scheduledDeliveriesToday = scheduledDeliveries.filter((d) => {
    const date = new Date(d.deliveryDate);
    return date >= startOfToday && date < endOfToday;
  }).length;

  // Calculate slot utilization (active slots vs total slots)
  const totalSlots = deliveryTimeSlots.length;
  const activeSlots = deliveryTimeSlots.filter((slot) => slot.active).length;
  const slotUtilization =
    totalSlots > 0 ? Math.round((activeSlots / totalSlots) * 100) : 0;

  return {
    deliveryTimeSlots,
    zones,
    blackoutDates,
    scheduledDeliveries,
    dashboardStats: {
      scheduledDeliveriesToday,
      slotUtilization,
      upcomingBlackoutDates,
      totalZones: zones.length,
    },
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);

  const response = await admin.graphql(
    `#graphql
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
  }`,
  );

  const data = await response.json();

  const formData = await request.formData();
  const { _action, ...values } = Object.fromEntries(formData);

  const jsonResponse = (data: any, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" },
    });

  try {
    switch (_action) {
      case "create_delivery_slot": {
        const {
          delivery_slot_date,
          delivery_max_capacity,
          delivery_time_range,
          delivery_zone_id,
        } = values;

        if (
          !delivery_slot_date ||
          !delivery_max_capacity ||
          !delivery_time_range ||
          !delivery_zone_id
        ) {
          return jsonResponse({ error: "Missing required fields" }, 400);
        }

        const [startTime, endTime] = String(delivery_time_range).split(" - ");
        const date = new Date(String(delivery_slot_date));

        if (isNaN(date.getTime())) {
          return jsonResponse({ error: "Invalid date format" }, 400);
        }

        // Verify the zone exists
        const zone = await prisma.deliveryZone.findUnique({
          where: { id: String(delivery_zone_id) },
        });
        if (!zone) return jsonResponse({ error: "Zone not found" }, 404);

        const slot = await prisma.deliveryTimeSlot.create({
          data: {
            label: `${startTime} - ${endTime}`,
            startTime,
            endTime,
            capacity: Number(delivery_max_capacity),
            zoneId: String(delivery_zone_id),
            active: true,
          },
        });

        return jsonResponse({ success: true, deliveryTimeSlot: slot }, 201);
      }

      case "create_blackout_date": {
        const { blackout_date, blackout_reason } = values;

        if (!blackout_date || !blackout_reason) {
          return jsonResponse({ error: "Missing required fields" }, 400);
        }

        const date = new Date(String(blackout_date));
        if (isNaN(date.getTime())) {
          return jsonResponse({ error: "Invalid date format" }, 400);
        }

        const existing = await prisma.blackoutDate.findFirst({
          where: { date },
        });
        if (existing) {
          return jsonResponse({ error: "Date already blacked out" }, 409);
        }

        const newBlackout = await prisma.blackoutDate.create({
          data: {
            date,
            reason: String(blackout_reason),
          },
        });

        return jsonResponse({ success: true, blackoutDate: newBlackout }, 201);
      }

      case "toggle_delivery_slot": {
        const { slot_id, active } = values;

        if (!slot_id || active === undefined) {
          return jsonResponse({ error: "Missing required fields" }, 400);
        }

        const slot = await prisma.deliveryTimeSlot.findUnique({
          where: { id: String(slot_id) },
        });

        if (!slot) {
          return jsonResponse({ error: "Time slot not found" }, 404);
        }

        const updatedSlot = await prisma.deliveryTimeSlot.update({
          where: { id: String(slot_id) },
          data: { active: active === "true" },
        });

        return jsonResponse({
          success: true,
          deliveryTimeSlot: updatedSlot,
        });
      }

      case "update_delivery_slot": {
        const {
          slot_id,
          delivery_slot_date,
          delivery_max_capacity,
          delivery_time_range,
          delivery_zone_id,
        } = values;

        if (
          !slot_id ||
          !delivery_slot_date ||
          !delivery_max_capacity ||
          !delivery_time_range ||
          !delivery_zone_id
        ) {
          return jsonResponse({ error: "Missing required fields" }, 400);
        }

        const existingSlot = await prisma.deliveryTimeSlot.findUnique({
          where: { id: String(slot_id) },
        });

        if (!existingSlot) {
          return jsonResponse({ error: "Time slot not found" }, 404);
        }

        // Verify the zone exists
        const zone = await prisma.deliveryZone.findUnique({
          where: { id: String(delivery_zone_id) },
        });
        if (!zone) return jsonResponse({ error: "Zone not found" }, 404);

        const [startTime, endTime] = String(delivery_time_range).split(" - ");
        const capacity = Number(delivery_max_capacity);

        if (isNaN(capacity) || capacity < 1) {
          return jsonResponse({ error: "Invalid capacity value" }, 400);
        }

        const updatedSlot = await prisma.deliveryTimeSlot.update({
          where: { id: String(slot_id) },
          data: {
            label: String(delivery_time_range),
            startTime,
            endTime,
            capacity,
            zoneId: String(delivery_zone_id),
          },
        });

        return jsonResponse({
          success: true,
          deliveryTimeSlot: updatedSlot,
        });
      }

      case "remove_delivery_slot": {
        const { slot_id } = values;

        if (!slot_id) {
          return jsonResponse({ error: "Missing required fields" }, 400);
        }

        const existingSlot = await prisma.deliveryTimeSlot.findUnique({
          where: { id: String(slot_id) },
          include: {
            deliveries: true,
          },
        });

        if (!existingSlot) {
          return jsonResponse({ error: "Time slot not found" }, 404);
        }

        if (existingSlot.deliveries.length > 0) {
          return jsonResponse(
            {
              error:
                "Cannot delete time slot with existing scheduled deliveries",
            },
            409,
          );
        }

        await prisma.deliveryTimeSlot.delete({
          where: { id: String(slot_id) },
        });

        return jsonResponse(
          { success: true, message: "Time slot removed" },
          200,
        );
      }

      case "update_blackout_date": {
        const { blackout_id, blackout_reason, blackout_date } = values;

        if (!blackout_id || !blackout_reason || !blackout_date) {
          return jsonResponse({ error: "Missing required fields" }, 400);
        }

        const existingBlackout = await prisma.blackoutDate.findUnique({
          where: { id: String(blackout_id) },
        });

        if (!existingBlackout) {
          return jsonResponse({ error: "Blackout date not found" }, 404);
        }

        const date = new Date(String(blackout_date));
        date.setDate(date.getDate() + 1);

        const updatedBlackout = await prisma.blackoutDate.update({
          where: { id: String(blackout_id) },
          data: {
            reason: String(blackout_reason),
            date,
          },
        });

        return jsonResponse(
          { success: true, blackoutDate: updatedBlackout },
          200,
        );
      }

      case "update_delivery_status": {
        const { delivery_id, status } = values;
        if (!delivery_id || !status) {
          return jsonResponse({ error: "Missing required fields" }, 400);
        }
        const validStatuses = [
          "PENDING",
          "CONFIRMED",
          "CANCELLED",
          "DELIVERED",
        ];
        if (!validStatuses.includes(String(status))) {
          return jsonResponse({ error: "Invalid status value" }, 400);
        }
        const updated = await prisma.scheduledDelivery.update({
          where: { id: String(delivery_id) },
          data: { status: status as any },
        });
        return jsonResponse({ success: true, scheduledDelivery: updated }, 200);
      }
      case "remove_blackout_date": {
        const { blackout_id } = values;

        if (!blackout_id) {
          return jsonResponse({ error: "Missing required fields" }, 400);
        }

        const existingBlackout = await prisma.blackoutDate.findUnique({
          where: { id: String(blackout_id) },
        });

        if (!existingBlackout) {
          return jsonResponse({ error: "Blackout date not found" }, 404);
        }

        await prisma.blackoutDate.delete({
          where: { id: String(blackout_id) },
        });

        return jsonResponse(
          { success: true, message: "Blackout date removed" },
          200,
        );
      }

      case "create_delivery_zone": {
        const { zone_name, zone_rate, zone_area } = values;

        if (!zone_name || !zone_rate || !zone_area) {
          return jsonResponse({ error: "Missing required fields" }, 400);
        }

        const rate = parseFloat(String(zone_rate));
        if (isNaN(rate) || rate < 0) {
          return jsonResponse({ error: "Invalid rate value" }, 400);
        }

        const existingZone = await prisma.deliveryZone.findFirst({
          where: { name: String(zone_name) },
        });

        if (existingZone) {
          return jsonResponse(
            { error: "Zone with this name already exists" },
            409,
          );
        }

        // const sessionData = session.shop
        // const profileIds = await getAllDeliveryProfiles(request);
        // const firstProfileId = profileIds[0]?.id;
        // console.log("First Profile ID ::", firstProfileId);
        // const profile = await getDeliveryProfile(request, firstProfileId);

        const zones = await getShippingZones(session.shop, session.accessToken);

        // console.log("ZONES", zones);

        zones.forEach((zone: any) => {
          console.log(`Zone ID: ${zone.id}`);
          console.log(`Name: ${zone.name}`);
          console.log(`Profile ID: ${zone.profile_id}`);
          console.log(`Location Group ID: ${zone.location_group_id}`);
          console.log(`Admin GraphQL API ID: ${zone.admin_graphql_api_id}`);

          // Countries can be nested objects, so let's log them
          zone.countries.forEach((country: any, index: number) => {
            console.log(`Country ${index + 1}:`, country);
          });

          // Shipping rates (assuming they are objects too)
          if (zone.weight_based_shipping_rates.length > 0) {
            console.log(
              "Weight-based Shipping Rates:",
              zone.weight_based_shipping_rates,
            );
          } else {
            console.log("No weight-based shipping rates.");
          }

          if (zone.price_based_shipping_rates.length > 0) {
            console.log(
              "Price-based Shipping Rates:",
              zone.price_based_shipping_rates,
            );
          } else {
            console.log("No price-based shipping rates.");
          }

          // Carrier shipping rate providers (if any)
          if (zone.carrier_shipping_rate_providers.length > 0) {
            console.log(
              "Carrier Shipping Rate Providers:",
              zone.carrier_shipping_rate_providers,
            );
          } else {
            console.log("No carrier shipping rate providers.");
          }

          console.log("----------------------------------------");
        });
        const newZone = await prisma.deliveryZone.create({
          data: {
            name: String(zone_name),
            rate: rate,
            area: String(zone_area),
          },
        });

        return jsonResponse({ success: true, deliveryZone: newZone }, 201);
      }

      case "update_delivery_zone": {
        const { zone_id, zone_name, zone_rate, zone_area } = values;

        if (!zone_id || !zone_name || !zone_rate || !zone_area) {
          return jsonResponse({ error: "Missing required fields" }, 400);
        }

        const rate = parseFloat(String(zone_rate));
        if (isNaN(rate) || rate < 0) {
          return jsonResponse({ error: "Invalid rate value" }, 400);
        }

        const existingZone = await prisma.deliveryZone.findUnique({
          where: { id: String(zone_id) },
        });

        if (!existingZone) {
          return jsonResponse({ error: "Delivery zone not found" }, 404);
        }

        const duplicateZone = await prisma.deliveryZone.findFirst({
          where: {
            name: String(zone_name),
            NOT: { id: String(zone_id) },
          },
        });

        if (duplicateZone) {
          return jsonResponse(
            { error: "Zone with this name already exists" },
            409,
          );
        }

        const updatedZone = await prisma.deliveryZone.update({
          where: { id: String(zone_id) },
          data: {
            name: String(zone_name),
            rate: rate,
            area: String(zone_area),
          },
        });

        return jsonResponse({ success: true, deliveryZone: updatedZone }, 200);
      }

      case "remove_delivery_zone": {
        const { zone_id } = values;

        if (!zone_id) {
          return jsonResponse({ error: "Missing required fields" }, 400);
        }

        const existingZone = await prisma.deliveryZone.findUnique({
          where: { id: String(zone_id) },
          include: {
            timeSlots: true,
            deliveries: true,
          },
        });

        if (!existingZone) {
          return jsonResponse({ error: "Delivery zone not found" }, 404);
        }

        if (
          existingZone.timeSlots.length > 0 ||
          existingZone.deliveries.length > 0
        ) {
          const errorDetails = [];
          if (existingZone.timeSlots.length > 0) {
            errorDetails.push(`${existingZone.timeSlots.length} time slot(s)`);
          }
          if (existingZone.deliveries.length > 0) {
            errorDetails.push(
              `${existingZone.deliveries.length} delivery(ies)`,
            );
          }

          return jsonResponse(
            {
              error: `Cannot delete zone "${existingZone.name}" because it has ${errorDetails.join(" and ")}. Please delete these items first.`,
            },
            409,
          );
        }

        await prisma.deliveryZone.delete({
          where: { id: String(zone_id) },
        });

        return jsonResponse(
          { success: true, message: "Delivery zone removed" },
          200,
        );
      }

      default:
        return jsonResponse({ error: "Invalid action type" }, 400);
    }
  } catch (error) {
    console.error("Action error:", error);
    return jsonResponse({ error: "Internal server error" }, 500);
  }
};

export default function Index() {
  const fetcher = useFetcher<typeof action>();
  const {
    deliveryTimeSlots,
    zones,
    blackoutDates,
    dashboardStats,
    scheduledDeliveries,
  } = useLoaderData<typeof loader>();
  const shopify = useAppBridge();

  return (
    <div>
      <DeliverySchedulerDashboard
        blackoutDates={blackoutDates}
        zones={zones}
        dashboardStats={dashboardStats}
        scheduledDeliveries={scheduledDeliveries}
      />
    </div>
  );
}
