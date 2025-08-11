import { Card, Text, BlockStack, InlineStack, Box } from "@shopify/polaris";

interface DashboardStats {
  scheduledDeliveriesToday: number;
  slotUtilization: number;
  upcomingBlackoutDates: number;
  totalZones: number;
}

interface DashboardSummaryProps {
  dashboardStats: DashboardStats;
}

const DashboardSummary = ({ dashboardStats }: DashboardSummaryProps) => {
  const summaryItems = [
    {
      label: "Scheduled Deliveries Today",
      value: dashboardStats.scheduledDeliveriesToday.toString(),
    },
    {
      label: "Slot Utilization",
      value: `${dashboardStats.slotUtilization}%`,
    },
    {
      label: "Upcoming Blackout Dates",
      value: dashboardStats.upcomingBlackoutDates.toString(),
    },
    {
      label: "Shipping Zones",
      value: dashboardStats.totalZones.toString(),
    },
  ];

  return (
    <InlineStack gap="400" wrap>
      {summaryItems.map((item, idx) => (
        <Card key={idx} padding="400">
          <BlockStack align="center" inlineAlign="center" gap="200">
            <Text variant="bodySm" as="p">
              {item.label}
            </Text>
            <Text variant="heading2xl" fontWeight="bold" as="p">
              {item.value}
            </Text>
          </BlockStack>
        </Card>
      ))}
    </InlineStack>
  );
};

export default DashboardSummary;
