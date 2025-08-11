import { Page, Layout, BlockStack, Text, Box } from "@shopify/polaris";
import DashboardSummary from "../components/DashboardSummary";
import DeliveryTimeSlots from "../components/DeliveryTimeSlots";
import BlackoutDates from "../components/BlackoutDates";
// import WebhookNotifications from "../components/WebhookNotifications";
import DeliveryZones from "../components/DeliveryZones";
import ScheduledDeliveries from "../components/ScheduledDeliveries";

interface BlackoutDate {
  id: string;
  date: string;
  reason: string | null;
}

interface DeliveryZone {
  id: string;
  name: string;
  rate: number;
  area: string;
}

interface ScheduledDelivery {
  id: string;
  orderId: string;
  customer: string;
  deliveryDate: string;
  status: string;
  slot: { label: string };
  zone: { name: string };
}

interface DashboardStats {
  scheduledDeliveriesToday: number;
  slotUtilization: number;
  upcomingBlackoutDates: number;
  totalZones: number;
}

interface DeliverySchedulerDashboardProps {
  blackoutDates: BlackoutDate[];
  zones: DeliveryZone[];
  dashboardStats: DashboardStats;
  scheduledDeliveries: ScheduledDelivery[];
}

const DeliverySchedulerDashboard = ({
  blackoutDates,
  zones,
  dashboardStats,
  scheduledDeliveries,
}: DeliverySchedulerDashboardProps) => (
  <Page>
    <Layout>
      <Layout.Section>
        <Box padding="400">
          <Text variant="headingLg" fontWeight="bold" as="h1">
            Dynamic Delivery Scheduler & Cost Estimator
          </Text>
        </Box>
      </Layout.Section>

      <Layout.Section>
        <Box padding="400">
          <DashboardSummary dashboardStats={dashboardStats} />
        </Box>
      </Layout.Section>

      <Layout.Section>
        <Box padding="400">
          <BlockStack gap="200">
            <Text variant="headingMd" fontWeight="semibold" as="h2">
              Delivery Time Slots
            </Text>
            <DeliveryTimeSlots />
          </BlockStack>
        </Box>
      </Layout.Section>

      <Layout.Section>
        <Box padding="400">
          <BlockStack gap="200">
            <Text variant="headingMd" fontWeight="semibold" as="h2">
              Blackout Dates
            </Text>
            <BlackoutDates initialBlackoutDates={blackoutDates} />
          </BlockStack>
        </Box>
      </Layout.Section>

      {/* <Layout.Section>
        <Box padding="400">
          <BlockStack gap="200">
            <Text variant="headingMd" fontWeight="semibold" as="h2">
              Webhook & Notifications
            </Text>
            <WebhookNotifications />
          </BlockStack>
        </Box>
      </Layout.Section> */}

      <Layout.Section>
        <Box padding="400">
          <BlockStack gap="200">
            <Text variant="headingMd" fontWeight="semibold" as="h2">
              Delivery Zones
            </Text>
            <DeliveryZones initialZones={zones} />
          </BlockStack>
        </Box>
      </Layout.Section>

      <Layout.Section>
        <Box padding="400">
          <BlockStack gap="200">
            <Text variant="headingMd" fontWeight="semibold" as="h2">
              Scheduled Deliveries
            </Text>
            <ScheduledDeliveries deliveries={scheduledDeliveries} />
          </BlockStack>
        </Box>
      </Layout.Section>
    </Layout>
  </Page>
);

export default DeliverySchedulerDashboard;
