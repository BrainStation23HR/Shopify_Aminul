import { useState, useCallback, useEffect } from "react";
import {
  Card,
  BlockStack,
  InlineStack,
  Text,
  Button,
  Popover,
  DatePicker,
  Box,
  TextField,
  Modal,
} from "@shopify/polaris";
import { CalendarIcon } from "@shopify/polaris-icons";
import { useFetcher, useRevalidator } from "@remix-run/react";

interface BlackoutDate {
  id: string;
  date: string;
  reason: string | null;
  createdAt?: string;
  updatedAt?: string;
}

interface BlackoutDatesProps {
  initialBlackoutDates: BlackoutDate[];
}

const BlackoutDates = ({ initialBlackoutDates }: BlackoutDatesProps) => {
  const fetcher = useFetcher();
  const revalidator = useRevalidator();
  const [popoverActive, setPopoverActive] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [blackoutDates, setBlackoutDates] = useState<BlackoutDate[]>(
    initialBlackoutDates || [],
  );
  const [blackoutReason, setBlackoutReason] = useState<string>("");
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [dateToDelete, setDateToDelete] = useState<BlackoutDate | null>(null);

  useEffect(() => {
    setBlackoutDates(initialBlackoutDates || []);
  }, [initialBlackoutDates]);

  useEffect(() => {
    if (fetcher.data && fetcher.state === "idle") {
      const data = fetcher.data as any;
      if (data.success) {
        revalidator.revalidate();
        resetForm();
      } else if (data.error) {
        setErrorMessage(data.error);
      }
    }
  }, [fetcher.data, fetcher.state]);

  const resetForm = () => {
    setPopoverActive(false);
    setBlackoutReason("");
    setIsEditing(false);
    setEditingId(null);
    setErrorMessage("");
    setSelectedDate(new Date());
    setIsProcessing(false);
    setDeleteConfirmOpen(false);
    setDateToDelete(null);
  };

  const closePopover = useCallback(() => {
    resetForm();
  }, []);

  const handleDateChange = useCallback(
    ({ start }: { start: Date; end: Date }) => {
      setSelectedDate(start);
    },
    [],
  );

  const handleReasonChange = (value: string) => {
    setBlackoutReason(value);
    setErrorMessage("");
  };

  const handleSubmit = () => {
    if (!blackoutReason.trim()) {
      setErrorMessage("Please provide a reason for the blackout date.");
      return;
    }

    if (isEditing && editingId) {
      fetcher.submit(
        {
          _action: "update_blackout_date",
          blackout_id: editingId,
          blackout_reason: blackoutReason,
          blackout_date: selectedDate.toISOString().slice(0, 10),
        },
        { method: "POST" },
      );
    } else {
      fetcher.submit(
        {
          _action: "create_blackout_date",
          blackout_date: selectedDate.toISOString().slice(0, 10),
          blackout_reason: blackoutReason,
        },
        { method: "POST" },
      );
    }
  };

  const togglePopover = useCallback(() => {
    if (isProcessing) return;

    if (popoverActive) {
      closePopover();
    } else {
      resetForm();
      setPopoverActive(true);
    }
  }, [popoverActive, isProcessing, closePopover]);

  const handleEdit = (blackoutDate: BlackoutDate) => {
    if (isProcessing) return;

    setIsProcessing(true);
    setPopoverActive(false);

    setTimeout(() => {
      setIsEditing(true);
      setEditingId(blackoutDate.id);
      setBlackoutReason(blackoutDate.reason || "");
      setSelectedDate(new Date(blackoutDate.date));
      setPopoverActive(true);
      setIsProcessing(false);
    }, 150);
  };

  const handleRemove = (blackoutDate: BlackoutDate) => {
    setDateToDelete(blackoutDate);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = () => {
    if (dateToDelete) {
      setDeleteConfirmOpen(false);
      fetcher.submit(
        {
          _action: "remove_blackout_date",
          blackout_id: dateToDelete.id,
        },
        { method: "POST" },
      );
    }
  };

  const cancelDelete = () => {
    setDeleteConfirmOpen(false);
    setDateToDelete(null);
  };

  return (
    <Card padding="400">
      <BlockStack gap="300">
        <InlineStack align="end">
          <Popover
            active={popoverActive}
            onClose={closePopover}
            activator={
              <Button
                size="slim"
                variant="primary"
                // icon={CalendarIcon}
                loading={fetcher.state === "submitting" || isProcessing}
                onClick={togglePopover}
              >
                Add Blackout Date
              </Button>
            }
          >
            <Box padding="400">
              <TextField
                label="Blackout Reason"
                name="blackout_reason"
                value={blackoutReason}
                onChange={handleReasonChange}
                placeholder="e.g., This date is a holiday or special event"
                autoComplete="off"
                error={errorMessage}
              />
            </Box>

            <Box padding="400">
              <Text variant="bodySm" tone="subdued" as="h1">
                {isEditing
                  ? `Editing date: ${selectedDate.toLocaleDateString()}`
                  : "Select Blackout Date"}
              </Text>
            </Box>

            <input
              type="hidden"
              name="blackout_date"
              value={selectedDate.toISOString().slice(0, 10)}
            />
            <Box padding="400">
              <DatePicker
                month={selectedDate.getMonth()}
                year={selectedDate.getFullYear()}
                onMonthChange={(month, year) =>
                  setSelectedDate(new Date(year, month, 1))
                }
                onChange={handleDateChange}
                selected={{ start: selectedDate, end: selectedDate }}
              />
            </Box>

            <Box padding="400">
              <InlineStack align="end" gap="200">
                <Button
                  variant="secondary"
                  onClick={closePopover}
                  disabled={fetcher.state === "submitting"}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={handleSubmit}
                  loading={fetcher.state === "submitting"}
                >
                  {isEditing ? "Save Changes" : "Submit"}
                </Button>
              </InlineStack>
            </Box>
          </Popover>
        </InlineStack>

        {blackoutDates.length === 0 ? (
          <Text tone="subdued" variant="bodySm" as="h1">
            No blackout dates added.
          </Text>
        ) : (
          blackoutDates.map((entry) => (
            <InlineStack key={entry.id} align="space-between">
              <Text variant="bodySm" as="h1">
                {new Date(entry.date).toLocaleDateString(undefined, {
                  weekday: "short",
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
                {entry.reason && ` - ${entry.reason}`}
              </Text>
              <InlineStack gap="200">
                <Button
                  tone="critical"
                  variant="plain"
                  onClick={() => handleRemove(entry)}
                  loading={fetcher.state === "submitting"}
                  disabled={isProcessing}
                >
                  Remove
                </Button>
                <Button
                  variant="plain"
                  onClick={() => handleEdit(entry)}
                  loading={fetcher.state === "submitting"}
                  disabled={isProcessing}
                >
                  Edit
                </Button>
              </InlineStack>
            </InlineStack>
          ))
        )}
      </BlockStack>

      <Modal
        open={deleteConfirmOpen}
        onClose={cancelDelete}
        title="Delete Blackout Date"
        primaryAction={{
          content: "Delete Date",
          onAction: confirmDelete,
          destructive: true,
          loading: fetcher.state === "submitting",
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
            Are you sure you want to delete the blackout date{" "}
            <Text variant="bodyMd" fontWeight="bold" as="span">
              {dateToDelete &&
                new Date(dateToDelete.date).toLocaleDateString(undefined, {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
            </Text>
            {dateToDelete?.reason && (
              <>
                {" "}
                for{" "}
                <Text variant="bodyMd" fontWeight="bold" as="span">
                  "{dateToDelete.reason}"
                </Text>
              </>
            )}
            ? This action cannot be undone.
          </Text>
        </Modal.Section>
      </Modal>
    </Card>
  );
};

export default BlackoutDates;
