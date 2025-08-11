import { Card, BlockStack, InlineStack, Text, Badge } from "@shopify/polaris";
import { useState } from "react";
import "./styles.css";

const WebhookNotifications = () => {
  const [enabled, setEnabled] = useState(true);

  return (
    <BlockStack gap="400">
      <Card padding="400">
        <BlockStack gap="300">
          <Text as="h2" variant="headingSm">
            Webhook & Notifications
          </Text>
          <InlineStack align="space-between">
            <Text variant="bodySm" as="span">
              Webhook Status
            </Text>
            <Badge tone="success">Subscribed</Badge>
          </InlineStack>
        </BlockStack>
      </Card>

      {/* Toggle Notifications */}
      <Card padding="400">
        <InlineStack align="space-between">
          <Text as="span" variant="bodyMd" fontWeight="medium">
            Enable Customer Notifications
          </Text>
          <label className="switch">
            <input
              type="checkbox"
              checked={enabled}
              onChange={() => setEnabled((prev) => !prev)}
            />
            <span className="slider round"></span>
          </label>
        </InlineStack>
      </Card>
    </BlockStack>
  );
};

export default WebhookNotifications;
