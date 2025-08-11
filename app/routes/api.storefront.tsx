import {
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "@remix-run/node";
import prisma from "app/db.server";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization",
  "Access-Control-Max-Age": "86400",
};

export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: corsHeaders,
  });
}

export async function loader({ request }: LoaderFunctionArgs) {
  try {
    const [
      zones,
      timeSlots,
      blackoutDates,
      scheduledDeliveries,
      shippingCosts,
    ] = await Promise.all([
      prisma.deliveryZone.findMany({
        select: { id: true, name: true, rate: true, area: true },
        orderBy: { name: "asc" },
      }),
      prisma.deliveryTimeSlot.findMany({
        select: {
          id: true,
          label: true,
          startTime: true,
          endTime: true,
          capacity: true,
          active: true,
          zoneId: true,
        },
        where: { active: true },
        orderBy: { startTime: "asc" },
      }),
      prisma.blackoutDate.findMany({
        select: { id: true, date: true, reason: true },
        where: {
          date: {
            gte: new Date(),
          },
        },
        orderBy: { date: "asc" },
      }),

      prisma.scheduledDelivery.findMany({
        select: { slotId: true },
        where: {
          deliveryDate: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
            lt: new Date(new Date().setHours(23, 59, 59, 999)),
          },
        },
      }),

      prisma.shippingCost.findMany({
        select: {
          id: true,
          zoneId: true,
          cost: true,
        },
      }),
    ]);

    const slotsWithAvailability = timeSlots.map((slot) => {
      const bookedCount = scheduledDeliveries.filter(
        (d) => d.slotId === slot.id,
      ).length;
      return {
        ...slot,
        available: slot.capacity - bookedCount,
        bookedCount,
      };
    });

    const zonesWithShipping = zones.map((zone) => {
      const shippingCost = shippingCosts.find(
        (cost) => cost.zoneId === zone.id,
      );
      return {
        ...zone,
        shippingCost: shippingCost ? shippingCost.cost : zone.rate,
      };
    });

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          zones: zonesWithShipping,
          timeSlots: slotsWithAvailability,
          blackoutDates: blackoutDates.map((b) => ({
            id: b.id,
            date: b.date.toISOString().split("T")[0],
            reason: b.reason ?? null,
          })),
        },
      }),
      {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-cache",
          ...corsHeaders,
        },
      },
    );
  } catch (error) {
    console.error("Error fetching storefront data:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: "Failed to fetch storefront data",
      }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      },
    );
  }
}

export async function action({ request }: ActionFunctionArgs) {
  try {
    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      });
    }

    const body = await request.json();
    const { action: actionType, ...data } = body;

    switch (actionType) {
      case "book_delivery": {
        const { deliveryDate, slotId, zoneId, customerInfo } = data;

        if (!deliveryDate || !slotId || !zoneId) {
          return new Response(
            JSON.stringify({
              success: false,
              error: "Missing required fields: deliveryDate, slotId, zoneId",
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json", ...corsHeaders },
            },
          );
        }

        const slot = await prisma.deliveryTimeSlot.findUnique({
          where: { id: slotId },
        });

        if (!slot || !slot.active) {
          return new Response(
            JSON.stringify({
              success: false,
              error: "Time slot not available",
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json", ...corsHeaders },
            },
          );
        }

        const blackoutDate = await prisma.blackoutDate.findFirst({
          where: {
            date: new Date(deliveryDate),
          },
        });

        if (blackoutDate) {
          return new Response(
            JSON.stringify({
              success: false,
              error: `Delivery not available on this date: ${blackoutDate.reason}`,
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json", ...corsHeaders },
            },
          );
        }

        const existingDeliveries = await prisma.scheduledDelivery.count({
          where: {
            slotId,
            deliveryDate: new Date(deliveryDate),
          },
        });

        if (existingDeliveries >= slot.capacity) {
          return new Response(
            JSON.stringify({
              success: false,
              error: "Time slot is fully booked",
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json", ...corsHeaders },
            },
          );
        }

        const [delivery, _] = await prisma.$transaction([
          prisma.scheduledDelivery.create({
            data: {
              orderId: `WEB-${Date.now()}`,
              deliveryDate: new Date(deliveryDate),
              slotId,
              zoneId,
              customer: customerInfo?.name || "Guest Customer",
              notes: customerInfo?.notes || null,
            },
            include: {
              slot: true,
              zone: true,
            },
          }),
          prisma.deliveryTimeSlot.update({
            where: { id: slotId },
            data: { capacity: { decrement: 1 } },
          }),
        ]);

        return new Response(
          JSON.stringify({
            success: true,
            delivery,
            message: "Delivery booked successfully!",
          }),
          {
            headers: { "Content-Type": "application/json", ...corsHeaders },
          },
        );
      }

      case "calculate_shipping": {
        const { zoneId, cartTotal } = data;

        if (!zoneId) {
          return new Response(
            JSON.stringify({
              success: false,
              error: "Zone ID is required",
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json", ...corsHeaders },
            },
          );
        }

        const zone = await prisma.deliveryZone.findUnique({
          where: { id: zoneId },
          select: { id: true, name: true, rate: true, area: true },
        });

        if (!zone) {
          return new Response(
            JSON.stringify({
              success: false,
              error: "Delivery zone not found",
            }),
            {
              status: 404,
              headers: { "Content-Type": "application/json", ...corsHeaders },
            },
          );
        }

        // Get shipping cost (could include additional logic based on cart total)
        const shippingCost = await prisma.shippingCost.findFirst({
          where: { zoneId },
          select: { cost: true },
        });

        const finalCost = shippingCost?.cost ?? zone.rate;

        return new Response(
          JSON.stringify({
            success: true,
            data: {
              zoneId: zone.id,
              zoneName: zone.name,
              shippingCost: finalCost,
              area: zone.area,
            },
          }),
          {
            headers: { "Content-Type": "application/json", ...corsHeaders },
          },
        );
      }

      case "check_availability": {
        const { deliveryDate, slotId } = data;

        if (!deliveryDate || !slotId) {
          return new Response(
            JSON.stringify({
              success: false,
              error: "Missing required fields",
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json", ...corsHeaders },
            },
          );
        }

        const slot = await prisma.deliveryTimeSlot.findUnique({
          where: { id: slotId },
        });

        if (!slot) {
          return new Response(
            JSON.stringify({
              success: false,
              error: "Slot not found",
            }),
            {
              status: 404,
              headers: { "Content-Type": "application/json", ...corsHeaders },
            },
          );
        }

        const existingDeliveries = await prisma.scheduledDelivery.count({
          where: {
            slotId,
            deliveryDate: new Date(deliveryDate),
          },
        });

        const available = slot.capacity - existingDeliveries;

        return new Response(
          JSON.stringify({
            success: true,
            available,
            capacity: slot.capacity,
            booked: existingDeliveries,
          }),
          {
            headers: { "Content-Type": "application/json", ...corsHeaders },
          },
        );
      }

      default:
        return new Response(
          JSON.stringify({
            success: false,
            error: "Invalid action",
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          },
        );
    }
  } catch (error) {
    console.error("Action error:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: "Failed to perform action",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    );
  }
}
