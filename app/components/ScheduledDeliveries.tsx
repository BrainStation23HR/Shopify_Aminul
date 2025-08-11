import { Card, BlockStack, IndexTable, Badge, Button } from "@shopify/polaris";
import { useFetcher } from "@remix-run/react";
import { useState } from "react";

interface ScheduledDelivery {
  id: string;
  orderId: string;
  customer: string;
  deliveryDate: string;
  status: string;
  slot: { label: string };
  zone: { name: string };
}

const ScheduledDeliveries = ({
  deliveries,
}: {
  deliveries: ScheduledDelivery[];
}) => {
  const fetcher = useFetcher();
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const handleStatusToggle = (delivery: ScheduledDelivery) => {
    const nextStatus = delivery.status === "PENDING" ? "CONFIRMED" : "PENDING";
    setSubmittingId(delivery.id);
    fetcher.submit(
      {
        _action: "update_delivery_status",
        delivery_id: delivery.id,
        status: nextStatus,
      },
      { method: "post" },
    );
  };

  if (submittingId && fetcher.state === "idle") {
    setTimeout(() => setSubmittingId(null), 100);
  }

  return (
    <Card padding="400">
      <BlockStack gap="300">
        <IndexTable
          resourceName={{ singular: "delivery", plural: "deliveries" }}
          itemCount={deliveries.length}
          headings={[
            { title: "Order #" },
            { title: "Customer" },
            { title: "Date" },
            { title: "Time Slot" },
            { title: "Zone" },
            { title: "Status" },
          ]}
          selectable={false}
        >
          {deliveries.map((delivery, index) => (
            <IndexTable.Row id={delivery.id} key={delivery.id} position={index}>
              <IndexTable.Cell>{delivery.orderId}</IndexTable.Cell>
              <IndexTable.Cell>{delivery.customer}</IndexTable.Cell>
              <IndexTable.Cell>
                {delivery.deliveryDate.slice(0, 10)}
              </IndexTable.Cell>
              <IndexTable.Cell>{delivery.slot?.label || "-"}</IndexTable.Cell>
              <IndexTable.Cell>{delivery.zone?.name || "-"}</IndexTable.Cell>
              <IndexTable.Cell>
                <div style={{ display: "flex", alignItems: "center" }}>
                  <Badge
                    tone={
                      delivery.status === "CONFIRMED"
                        ? "success"
                        : delivery.status === "PENDING"
                          ? "attention"
                          : "info"
                    }
                  >
                    {delivery.status}
                  </Badge>
                  {(delivery.status === "PENDING" ||
                    delivery.status === "CONFIRMED") && (
                    <div style={{ marginLeft: 12 }}>
                      <Button
                        size="slim"
                        onClick={() => handleStatusToggle(delivery)}
                        variant="primary"
                        tone={
                          delivery.status === "PENDING" ? "success" : "critical"
                        }
                        loading={
                          submittingId === delivery.id &&
                          fetcher.state === "submitting"
                        }
                        disabled={
                          submittingId === delivery.id &&
                          fetcher.state === "submitting"
                        }
                      >
                        {delivery.status === "PENDING"
                          ? "Set Confirmed"
                          : "Set Pending"}
                      </Button>
                    </div>
                  )}
                </div>
              </IndexTable.Cell>
            </IndexTable.Row>
          ))}
        </IndexTable>
      </BlockStack>
    </Card>
  );
};

export default ScheduledDeliveries;
