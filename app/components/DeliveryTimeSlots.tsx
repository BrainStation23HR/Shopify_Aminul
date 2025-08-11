// import {
//   Card,
//   BlockStack,
//   InlineStack,
//   Button,
//   Modal,
//   TextField,
//   DatePicker,
//   ChoiceList,
//   IndexTable,
//   Text,
// } from "@shopify/polaris";
// import { useState, useCallback, useEffect } from "react";
// import { useFetcher, useLoaderData } from "@remix-run/react";
// import "./styles.css";
// import type { loader } from "app/routes/app._index";

// const TIME_SLOT_OPTIONS = [
//   { label: "9 AM - 12 PM", value: "9 AM - 12 PM" },
//   { label: "12 PM - 5 PM", value: "12 PM - 5 PM" },
//   { label: "3 PM - 9 PM", value: "3 PM - 9 PM" },
//   { label: "6 PM - 0 PM", value: "6 PM - 0 PM" },
// ];

// const DeliveryTimeSlots = () => {
//   const { deliveryTimeSlots } = useLoaderData<typeof loader>();
//   const fetcher = useFetcher();
//   const toggleFetcher = useFetcher();

//   const [isModalOpen, setIsModalOpen] = useState(false);
//   const [selectedDate, setSelectedDate] = useState(new Date());
//   const [month, setMonth] = useState(selectedDate.getMonth());
//   const [year, setYear] = useState(selectedDate.getFullYear());
//   const [maxCapacity, setMaxCapacity] = useState("");
//   const [selectedTimeRange, setSelectedTimeRange] = useState<string>("");

//   const toggleModal = useCallback(() => setIsModalOpen((prev) => !prev), []);
//   const formattedDate = selectedDate.toISOString().slice(0, 10);

//   const handleDateChange = useCallback(({ start }: { start: Date }) => {
//     setSelectedDate(start);
//   }, []);

//   const handleSubmit = useCallback(() => {
//     fetcher.submit(
//       {
//         _action: "create_delivery_slot",
//         delivery_slot_date: formattedDate,
//         delivery_max_capacity: maxCapacity,
//         delivery_time_range: selectedTimeRange,
//       },
//       { method: "POST" },
//     );
//   }, [fetcher, formattedDate, maxCapacity, selectedTimeRange]);

//   const handleToggleActive = useCallback(
//     (slotId: string, currentActive: boolean) => {
//       toggleFetcher.submit(
//         {
//           _action: "toggle_delivery_slot",
//           slot_id: slotId,
//           active: String(!currentActive),
//         },
//         { method: "POST" },
//       );
//     },
//     [toggleFetcher],
//   );

//   // Reset form on successful submission
//   useEffect(() => {
//     if (
//       fetcher.data &&
//       typeof fetcher.data === "object" &&
//       "success" in fetcher.data &&
//       (fetcher.data as { success?: boolean }).success
//     ) {
//       setIsModalOpen(false);
//       setMaxCapacity("");
//       setSelectedTimeRange("");
//     }
//   }, [fetcher.data]);

//   return (
//     <Card padding="400">
//       <BlockStack gap="300">
//         <InlineStack align="end">
//           <Button size="slim" variant="primary" onClick={toggleModal}>
//             Add Time Slot
//           </Button>
//         </InlineStack>

//         {deliveryTimeSlots.length === 0 ? (
//           <Text as="p" tone="subdued">
//             No delivery time slots available
//           </Text>
//         ) : (
//           <div style={{ overflowX: "auto" }}>
//             <IndexTable
//               resourceName={{ singular: "time slot", plural: "time slots" }}
//               itemCount={deliveryTimeSlots.length}
//               headings={[
//                 { title: "Time" },
//                 { title: "Max Capacity" },
//                 { title: "Status" },
//               ]}
//               selectable={false}
//             >
//               {deliveryTimeSlots.map((slot) => (
//                 <IndexTable.Row
//                   id={slot.id}
//                   key={slot.id}
//                   position={deliveryTimeSlots.indexOf(slot)}
//                 >
//                   <IndexTable.Cell>
//                     <Text as="span" fontWeight="medium">
//                       {slot.label}
//                     </Text>
//                   </IndexTable.Cell>
//                   <IndexTable.Cell>{slot.capacity}</IndexTable.Cell>
//                   <IndexTable.Cell>
//                     <label className="switch">
//                       <input
//                         type="checkbox"
//                         checked={slot.active}
//                         onChange={() =>
//                           handleToggleActive(slot.id, slot.active)
//                         }
//                         disabled={toggleFetcher.state === "submitting"}
//                       />
//                       <span className="slider round"></span>
//                     </label>
//                     {toggleFetcher.state === "submitting" && (
//                       <span style={{ marginLeft: "8px" }}>Updating...</span>
//                     )}
//                   </IndexTable.Cell>
//                 </IndexTable.Row>
//               ))}
//             </IndexTable>
//           </div>
//         )}

//         <Modal
//           open={isModalOpen}
//           onClose={toggleModal}
//           title="Add Delivery Time Slot"
//           primaryAction={{
//             content: "Submit",
//             onAction: handleSubmit,
//             loading: fetcher.state === "submitting",
//             disabled: !maxCapacity || !selectedTimeRange,
//           }}
//           secondaryActions={[
//             {
//               content: "Cancel",
//               onAction: toggleModal,
//               disabled: fetcher.state === "submitting",
//             },
//           ]}
//         >
//           <Modal.Section>
//             <BlockStack gap="400">
//               <DatePicker
//                 month={month}
//                 year={year}
//                 onChange={handleDateChange}
//                 onMonthChange={(m, y) => {
//                   setMonth(m);
//                   setYear(y);
//                 }}
//                 selected={selectedDate}
//                 disableDatesBefore={new Date()}
//               />

//               <TextField
//                 label="Max Capacity"
//                 type="number"
//                 value={maxCapacity}
//                 onChange={setMaxCapacity}
//                 placeholder="e.g., 10"
//                 autoComplete="off"
//                 min={1}
//                 disabled={fetcher.state === "submitting"}
//               />

//               <ChoiceList
//                 title="Select Time Slot"
//                 choices={TIME_SLOT_OPTIONS}
//                 selected={[selectedTimeRange]}
//                 onChange={(values) => setSelectedTimeRange(values[0] || "")}
//                 allowMultiple={false}
//                 disabled={fetcher.state === "submitting"}
//               />
//             </BlockStack>
//           </Modal.Section>
//         </Modal>
//       </BlockStack>
//     </Card>
//   );
// };

// export default DeliveryTimeSlots;

import {
  Card,
  BlockStack,
  InlineStack,
  Button,
  Modal,
  TextField,
  DatePicker,
  ChoiceList,
  IndexTable,
  Text,
  Spinner,
} from "@shopify/polaris";
import { useState, useCallback, useEffect } from "react";
import { useFetcher, useLoaderData, useRevalidator } from "@remix-run/react";
import type { loader } from "app/routes/app._index";
import "./styles.css";

const TIME_SLOT_OPTIONS = [
  { label: "9 AM - 12 PM", value: "9 AM - 12 PM" },
  { label: "12 PM - 5 PM", value: "12 PM - 5 PM" },
  { label: "3 PM - 9 PM", value: "3 PM - 9 PM" },
  { label: "6 PM - 0 PM", value: "6 PM - 0 PM" },
];

const DeliveryTimeSlots = () => {
  const { deliveryTimeSlots, zones } = useLoaderData<typeof loader>();
  const fetcher = useFetcher();
  const revalidator = useRevalidator();
  const toggleFetcher = useFetcher();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [month, setMonth] = useState(selectedDate.getMonth());
  const [year, setYear] = useState(selectedDate.getFullYear());
  const [maxCapacity, setMaxCapacity] = useState("");
  const [selectedTimeRange, setSelectedTimeRange] = useState<string>("");
  const [selectedZone, setSelectedZone] = useState<string>(
    zones.length > 0 ? zones[0].id : "",
  );
  const [currentlyUpdatingId, setCurrentlyUpdatingId] = useState<string | null>(
    null,
  );
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [slotToDelete, setSlotToDelete] = useState<any>(null);

  const toggleModal = useCallback(() => setIsModalOpen((prev) => !prev), []);
  const formattedDate = selectedDate.toISOString().slice(0, 10);

  const resetForm = () => {
    setIsModalOpen(false);
    setMaxCapacity("");
    setSelectedTimeRange("");
    setSelectedZone(zones.length > 0 ? zones[0].id : "");
    setIsEditing(false);
    setEditingId(null);
    setErrorMessage("");
    setSelectedDate(new Date());
  };

  const handleDateChange = useCallback(({ start }: { start: Date }) => {
    setSelectedDate(start);
  }, []);

  const handleSubmit = useCallback(() => {
    if (!maxCapacity.trim()) {
      setErrorMessage("Max capacity is required.");
      return;
    }
    if (!selectedTimeRange) {
      setErrorMessage("Please select a time slot.");
      return;
    }
    if (!selectedZone) {
      setErrorMessage("Please select a delivery zone.");
      return;
    }

    if (isEditing && editingId) {
      fetcher.submit(
        {
          _action: "update_delivery_slot",
          slot_id: editingId,
          delivery_slot_date: formattedDate,
          delivery_max_capacity: maxCapacity,
          delivery_time_range: selectedTimeRange,
          delivery_zone_id: selectedZone,
        },
        { method: "POST" },
      );
    } else {
      fetcher.submit(
        {
          _action: "create_delivery_slot",
          delivery_slot_date: formattedDate,
          delivery_max_capacity: maxCapacity,
          delivery_time_range: selectedTimeRange,
          delivery_zone_id: selectedZone,
        },
        { method: "POST" },
      );
    }
  }, [
    fetcher,
    formattedDate,
    maxCapacity,
    selectedTimeRange,
    selectedZone,
    isEditing,
    editingId,
  ]);

  const handleEdit = (slot: any) => {
    setIsEditing(true);
    setEditingId(slot.id);
    setMaxCapacity(String(slot.capacity));
    setSelectedTimeRange(slot.label);
    setSelectedZone(slot.zoneId || "");
    setIsModalOpen(true);
  };

  const handleDelete = (slot: any) => {
    setSlotToDelete(slot);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = () => {
    if (slotToDelete) {
      setDeleteConfirmOpen(false);
      fetcher.submit(
        {
          _action: "remove_delivery_slot",
          slot_id: slotToDelete.id,
        },
        { method: "POST" },
      );
    }
  };

  const cancelDelete = () => {
    setDeleteConfirmOpen(false);
    setSlotToDelete(null);
  };

  const handleToggleActive = useCallback(
    (slotId: string, currentActive: boolean) => {
      setCurrentlyUpdatingId(slotId);
      toggleFetcher.submit(
        {
          _action: "toggle_delivery_slot",
          slot_id: slotId,
          active: String(!currentActive),
        },
        { method: "POST" },
      );
    },
    [toggleFetcher],
  );

  useEffect(() => {
    if (
      fetcher.data &&
      typeof fetcher.data === "object" &&
      "success" in fetcher.data &&
      (fetcher.data as { success?: boolean }).success
    ) {
      resetForm();
      revalidator.revalidate();
    } else if (
      fetcher.data &&
      typeof fetcher.data === "object" &&
      "error" in fetcher.data
    ) {
      setErrorMessage((fetcher.data as { error: string }).error);
    }
  }, [fetcher.data, revalidator]);

  useEffect(() => {
    if (toggleFetcher.state === "idle") {
      setCurrentlyUpdatingId(null);
    }
  }, [toggleFetcher.state]);

  return (
    <Card padding="400">
      <BlockStack gap="300">
        <InlineStack align="end">
          <Button size="slim" variant="primary" onClick={toggleModal}>
            Add Time Slot
          </Button>
        </InlineStack>

        {deliveryTimeSlots.length === 0 ? (
          <Text as="p" tone="subdued">
            No delivery time slots available
          </Text>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <IndexTable
              resourceName={{ singular: "time slot", plural: "time slots" }}
              itemCount={deliveryTimeSlots.length}
              headings={[
                { title: "Time" },
                { title: "Zone" },
                { title: "Max Capacity" },
                { title: "Status" },
                { title: "Actions" },
              ]}
              selectable={false}
            >
              {deliveryTimeSlots.map((slot) => {
                const isUpdating = currentlyUpdatingId === slot.id;
                return (
                  <IndexTable.Row
                    id={slot.id}
                    key={slot.id}
                    position={deliveryTimeSlots.indexOf(slot)}
                  >
                    <IndexTable.Cell>
                      <Text as="span" fontWeight="medium">
                        {slot.label}
                      </Text>
                    </IndexTable.Cell>
                    <IndexTable.Cell>
                      <Text as="span" tone="subdued">
                        {slot.zone?.name || "Unknown Zone"}
                      </Text>
                    </IndexTable.Cell>
                    <IndexTable.Cell>{slot.capacity}</IndexTable.Cell>
                    <IndexTable.Cell>
                      {isUpdating ? (
                        <InlineStack>
                          <Spinner size="small" />
                        </InlineStack>
                      ) : (
                        <label className="switch">
                          <input
                            type="checkbox"
                            checked={slot.active}
                            onChange={() =>
                              handleToggleActive(slot.id, slot.active)
                            }
                            disabled={isUpdating}
                          />
                          <span className="slider round"></span>
                        </label>
                      )}
                    </IndexTable.Cell>
                    <IndexTable.Cell>
                      <InlineStack gap="200">
                        <Button
                          variant="plain"
                          onClick={() => handleEdit(slot)}
                          disabled={fetcher.state === "submitting"}
                        >
                          Edit
                        </Button>
                        <Button
                          tone="critical"
                          variant="plain"
                          onClick={() => handleDelete(slot)}
                          disabled={fetcher.state === "submitting"}
                        >
                          Delete
                        </Button>
                      </InlineStack>
                    </IndexTable.Cell>
                  </IndexTable.Row>
                );
              })}
            </IndexTable>
          </div>
        )}

        <Modal
          open={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            resetForm();
          }}
          title={
            isEditing ? "Edit Delivery Time Slot" : "Add Delivery Time Slot"
          }
          primaryAction={{
            content: isEditing ? "Update" : "Submit",
            onAction: handleSubmit,
            loading: fetcher.state === "submitting",
            disabled: !maxCapacity || !selectedTimeRange,
          }}
          secondaryActions={[
            {
              content: "Cancel",
              onAction: () => {
                setIsModalOpen(false);
                resetForm();
              },
              disabled: fetcher.state === "submitting",
            },
          ]}
        >
          <Modal.Section>
            <BlockStack gap="400">
              {errorMessage && (
                <Text tone="critical" variant="bodySm" as="p">
                  {errorMessage}
                </Text>
              )}

              <DatePicker
                month={month}
                year={year}
                onChange={handleDateChange}
                onMonthChange={(m, y) => {
                  setMonth(m);
                  setYear(y);
                }}
                selected={selectedDate}
                disableDatesBefore={new Date()}
              />

              <TextField
                label="Max Capacity"
                type="number"
                value={maxCapacity}
                onChange={(value) => {
                  setMaxCapacity(value);
                  setErrorMessage("");
                }}
                placeholder="e.g., 10"
                autoComplete="off"
                min={1}
                disabled={fetcher.state === "submitting"}
                error={
                  errorMessage && !maxCapacity.trim() ? "Required" : undefined
                }
              />

              <ChoiceList
                title="Select Time Slot"
                choices={TIME_SLOT_OPTIONS}
                selected={[selectedTimeRange]}
                onChange={(values) => {
                  setSelectedTimeRange(values[0] || "");
                  setErrorMessage("");
                }}
                allowMultiple={false}
                disabled={fetcher.state === "submitting"}
                error={
                  errorMessage && !selectedTimeRange ? "Required" : undefined
                }
              />

              <ChoiceList
                title="Select Delivery Zone"
                choices={zones.map((zone: any) => ({
                  label: `${zone.name} - ${zone.area}`,
                  value: zone.id,
                }))}
                selected={[selectedZone]}
                onChange={(values) => {
                  setSelectedZone(values[0] || "");
                  setErrorMessage("");
                }}
                allowMultiple={false}
                disabled={fetcher.state === "submitting"}
                error={errorMessage && !selectedZone ? "Required" : undefined}
              />
            </BlockStack>
          </Modal.Section>
        </Modal>

        <Modal
          open={deleteConfirmOpen}
          onClose={cancelDelete}
          title="Delete Time Slot"
          primaryAction={{
            content: "Delete Slot",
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
              Are you sure you want to delete the time slot{" "}
              <Text variant="bodyMd" fontWeight="bold" as="span">
                {slotToDelete?.label}
              </Text>{" "}
              with capacity of{" "}
              <Text variant="bodyMd" fontWeight="bold" as="span">
                {slotToDelete?.capacity}
              </Text>
              ? This action cannot be undone.
            </Text>
          </Modal.Section>
        </Modal>
      </BlockStack>
    </Card>
  );
};

export default DeliveryTimeSlots;
