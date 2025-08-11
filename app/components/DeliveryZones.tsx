import { useState, useCallback, useEffect } from "react";
import {
  Card,
  BlockStack,
  InlineStack,
  Button,
  IndexTable,
  Modal,
  TextField,
  Text,
} from "@shopify/polaris";
import { useFetcher, useRevalidator } from "@remix-run/react";

interface DeliveryZone {
  id: string;
  name: string;
  rate: number;
  area: string;
  createdAt?: string;
  updatedAt?: string;
}

interface DeliveryZonesProps {
  initialZones: DeliveryZone[];
}

const DeliveryZones = ({ initialZones }: DeliveryZonesProps) => {
  const fetcher = useFetcher();
  const revalidator = useRevalidator();
  const [zones, setZones] = useState<DeliveryZone[]>(initialZones || []);
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [zoneToDelete, setZoneToDelete] = useState<DeliveryZone | null>(null);

  const [form, setForm] = useState({
    name: "",
    rate: "",
    area: "",
  });

  useEffect(() => {
    setZones(initialZones || []);
  }, [initialZones]);

  useEffect(() => {
    if (fetcher.data && fetcher.state === "idle") {
      const data = fetcher.data as any;
      if (data.success) {
        revalidator.revalidate();
        resetForm();
        setLoadingAction(null);
      } else if (data.error) {
        setErrorMessage(data.error);
        setLoadingAction(null);
      }
    }
  }, [fetcher.data, fetcher.state]);

  const resetForm = () => {
    setModalOpen(false);
    setForm({ name: "", rate: "", area: "" });
    setIsEditing(false);
    setEditingId(null);
    setErrorMessage("");
    setIsProcessing(false);
    setLoadingAction(null);
    setDeleteConfirmOpen(false);
    setZoneToDelete(null);
  };

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setForm({ name: "", rate: "", area: "" });
    setIsEditing(false);
    setEditingId(null);
    setErrorMessage("");
    setIsProcessing(false);
    setLoadingAction(null);
    setDeleteConfirmOpen(false);
    setZoneToDelete(null);
  }, []);

  const handleAddNew = () => {
    setForm({ name: "", rate: "", area: "" });
    setIsEditing(false);
    setEditingId(null);
    setErrorMessage("");
    setIsProcessing(false);
    setModalOpen(true);
  };

  const handleEdit = (zone: DeliveryZone) => {
    if (isProcessing) return;

    setIsProcessing(true);
    setForm({
      name: zone.name,
      rate: zone.rate.toString(),
      area: zone.area,
    });
    setIsEditing(true);
    setEditingId(zone.id);
    setErrorMessage("");
    setModalOpen(true);

    setTimeout(() => setIsProcessing(false), 100);
  };

  const handleRemove = (zone: DeliveryZone) => {
    setZoneToDelete(zone);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = () => {
    if (zoneToDelete) {
      setLoadingAction(`delete_${zoneToDelete.id}`);
      setDeleteConfirmOpen(false);
      fetcher.submit(
        {
          _action: "remove_delivery_zone",
          zone_id: zoneToDelete.id,
        },
        { method: "POST" },
      );
    }
  };

  const cancelDelete = () => {
    setDeleteConfirmOpen(false);
    setZoneToDelete(null);
  };

  const handleSave = () => {
    if (!form.name.trim()) {
      setErrorMessage("Zone name is required.");
      return;
    }
    if (!form.rate.trim()) {
      setErrorMessage("Shipping rate is required.");
      return;
    }
    if (!form.area.trim()) {
      setErrorMessage("Area is required.");
      return;
    }

    const rate = parseFloat(form.rate);
    if (isNaN(rate) || rate < 0) {
      setErrorMessage("Please enter a valid shipping rate.");
      return;
    }

    if (isEditing && editingId) {
      setLoadingAction(`edit_${editingId}`);
      fetcher.submit(
        {
          _action: "update_delivery_zone",
          zone_id: editingId,
          zone_name: form.name,
          zone_rate: form.rate,
          zone_area: form.area,
        },
        { method: "POST" },
      );
    } else {
      setLoadingAction("create");
      fetcher.submit(
        {
          _action: "create_delivery_zone",
          zone_name: form.name,
          zone_rate: form.rate,
          zone_area: form.area,
        },
        { method: "POST" },
      );
    }
  };

  return (
    <>
      <Card padding="400">
        <BlockStack gap="300">
          <InlineStack align="end">
            <Button
              size="slim"
              variant="primary"
              onClick={handleAddNew}
              loading={
                loadingAction === "create" && fetcher.state === "submitting"
              }
              disabled={
                isProcessing ||
                (loadingAction !== null && loadingAction !== "create")
              }
            >
              Add Delivery Zone
            </Button>
          </InlineStack>

          {zones.length === 0 ? (
            <Text tone="subdued" variant="bodySm" as="p">
              No delivery zones added.
            </Text>
          ) : (
            <IndexTable
              resourceName={{ singular: "zone", plural: "zones" }}
              itemCount={zones.length}
              headings={[
                { title: "Zone Name" },
                { title: "Shipping Rate" },
                { title: "Area" },
                { title: "Actions" },
              ]}
              selectable={false}
            >
              {zones.map((zone, index) => (
                <IndexTable.Row id={zone.id} key={zone.id} position={index}>
                  <IndexTable.Cell>{zone.name}</IndexTable.Cell>
                  <IndexTable.Cell>${zone.rate.toFixed(2)}</IndexTable.Cell>
                  <IndexTable.Cell>{zone.area}</IndexTable.Cell>
                  <IndexTable.Cell>
                    <InlineStack gap="200">
                      <Button
                        variant="plain"
                        onClick={() => handleEdit(zone)}
                        loading={
                          loadingAction === `edit_${zone.id}` &&
                          fetcher.state === "submitting"
                        }
                        disabled={
                          isProcessing ||
                          (loadingAction !== null &&
                            loadingAction !== `edit_${zone.id}`)
                        }
                      >
                        Edit
                      </Button>
                      <Button
                        tone="critical"
                        variant="plain"
                        onClick={() => handleRemove(zone)}
                        loading={
                          loadingAction === `delete_${zone.id}` &&
                          fetcher.state === "submitting"
                        }
                        disabled={
                          isProcessing ||
                          (loadingAction !== null &&
                            loadingAction !== `delete_${zone.id}`)
                        }
                      >
                        Delete
                      </Button>
                    </InlineStack>
                  </IndexTable.Cell>
                </IndexTable.Row>
              ))}
            </IndexTable>
          )}
        </BlockStack>
      </Card>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={isEditing ? "Edit Delivery Zone" : "Add Delivery Zone"}
        primaryAction={{
          content: isEditing ? "Update Zone" : "Add Zone",
          onAction: handleSave,
          loading: Boolean(
            (loadingAction === "create" ||
              (isEditing &&
                editingId &&
                loadingAction === `edit_${editingId}`)) &&
              fetcher.state === "submitting",
          ),
        }}
        secondaryActions={[
          {
            content: "Cancel",
            onAction: closeModal,
            disabled: fetcher.state === "submitting",
          },
        ]}
      >
        <Modal.Section>
          <BlockStack gap="400">
            <TextField
              label="Zone Name"
              value={form.name}
              onChange={(val) => {
                setForm((prev) => ({ ...prev, name: val }));
                setErrorMessage("");
              }}
              placeholder="e.g., Downtown, Suburban"
              autoComplete="off"
              error={
                errorMessage && errorMessage.includes("name")
                  ? errorMessage
                  : ""
              }
            />
            <TextField
              label="Shipping Rate"
              value={form.rate}
              onChange={(val) => {
                setForm((prev) => ({ ...prev, rate: val }));
                setErrorMessage("");
              }}
              placeholder="e.g., 5.99"
              prefix="$"
              type="number"
              min="0"
              autoComplete="off"
              error={
                errorMessage && errorMessage.includes("rate")
                  ? errorMessage
                  : ""
              }
            />
            <TextField
              label="Area"
              value={form.area}
              onChange={(val) => {
                setForm((prev) => ({ ...prev, area: val }));
                setErrorMessage("");
              }}
              placeholder="e.g., Urban, Suburban, Rural"
              autoComplete="off"
              error={
                errorMessage && errorMessage.includes("area")
                  ? errorMessage
                  : ""
              }
            />
            {errorMessage &&
              !errorMessage.includes("name") &&
              !errorMessage.includes("rate") &&
              !errorMessage.includes("area") && (
                <Text tone="critical" variant="bodySm" as="p">
                  {errorMessage}
                </Text>
              )}
          </BlockStack>
        </Modal.Section>
      </Modal>

      <Modal
        open={deleteConfirmOpen}
        onClose={cancelDelete}
        title="Delete Delivery Zone"
        primaryAction={{
          content: "Delete Zone",
          onAction: confirmDelete,
          destructive: true,
          loading: Boolean(
            zoneToDelete &&
              loadingAction === `delete_${zoneToDelete.id}` &&
              fetcher.state === "submitting",
          ),
        }}
        secondaryActions={[
          {
            content: "Cancel",
            onAction: cancelDelete,
          },
        ]}
      >
        <Modal.Section>
          <Text variant="bodyMd" as="p">
            Are you sure you want to delete the delivery zone{" "}
            <Text variant="bodyMd" fontWeight="bold" as="span">
              "{zoneToDelete?.name}"
            </Text>
            ? This action cannot be undone.
          </Text>
        </Modal.Section>
      </Modal>
    </>
  );
};

export default DeliveryZones;
