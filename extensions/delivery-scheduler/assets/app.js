document.addEventListener("DOMContentLoaded", () => {
  const style = document.createElement("style");
  style.textContent = `
  .custom-bottom-box {
    margin: 16px 0 0 auto;
    padding: 24px;
    width: 360px;
    background: white;
    border: 1px solid #e3e6ef;
    border-radius: 12px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.08);
    font-family: Arial, sans-serif;
  }
  
  .custom-bottom-box h3 {
    margin: 0 0 20px;
    font-size: 20px;
    font-weight: bold;
  }
  
  .custom-field {
    margin-bottom: 16px;
  }
  
  .custom-label {
    display: block;
    margin-bottom: 8px;
    font-size: 14px;
    font-weight: 600;
  }
  
  .custom-select, #delivery-date {
    width: 100%;
    height: 44px;
    padding: 10px 12px;
    border: 1px solid #d1d5db;
    border-radius: 8px;
    font-size: 14px;
  }
  
  .date-picker-container {
    display: flex;
    align-items: center;
  }
  
  .calendar-btn {
    background: none;
    border: none;
    cursor: pointer;
    margin-left: 8px;
  }
  
  .calendar-icon {
    stroke: #888;
  }
  
  .shipping-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin: 8px 0 20px;
    font-size: 14px;
  }
  
  .shipping-price {
    font-size: 22px;
    font-weight: bold;
  }
  
  .cta-btn {
    width: 100%;
    height: 48px;
    background: black;
    color: white;
    border: none;
    border-radius: 8px;
    font-size: 16px;
    font-weight: 600;
    cursor: pointer;
  }
  
  .cta-btn:hover { background: #222; }
  .cta-btn:disabled { background: #ccc; cursor: not-allowed; }
  
  .error-message { color: #d32f2f; }
  .success-message { color: #2e7d32; }
  .message { font-size: 12px; margin-top: 4px; }
  
  @media (max-width: 749px) {
    .custom-bottom-box {
      width: 100%;
      margin-left: 0;
      border-radius: 10px;
    }
  }
`;
  document.head.appendChild(style);

  const API_BASE_URL =
    "https://ff-present-xhtml-wheel.trycloudflare.com/api/storefront";
  let deliveryData = null;
  let selectedZone = null;

  const card = document.createElement("div");
  card.className = "custom-bottom-box";
  card.innerHTML = `
  <h3>Select delivery date and time</h3>
  
  <div class="custom-field">
  <label class="custom-label">Delivery date</label>
  <div class="date-picker-container">
    <input type="date" id="delivery-date" class="custom-select" aria-label="Delivery date">
    <button class="calendar-btn" id="calendar-btn" aria-label="Open calendar" style="display:none"></button>
  </div>
</div>

  
  <div class="custom-field">
    <label class="custom-label">Delivery zone</label>
    <select id="delivery-zone" class="custom-select">
      <option value="">Select your area...</option>
    </select>
  </div>
  
  <div class="custom-field">
    <label class="custom-label">Time slot</label>
    <select id="time-slot" class="custom-select"></select>
  </div>
  
  <div class="shipping-row">
    <span>Shipping cost</span>
    <strong class="shipping-price" id="shipping-price">$0.00</strong>
  </div>
  
  <div class="message-container"></div>
  <button class="cta-btn" type="button" style="opacity:0; visibility: hidden; height: 1px;">Continue</button>
`;

  const cartForm = document.querySelector(".cart__contents");
  if (cartForm) {
    cartForm.insertAdjacentElement("afterend", card);
  } else {
    const cartItems = document.getElementById("main-cart-items");
    if (cartItems && cartItems.parentNode) {
      cartItems.parentNode.insertBefore(card, cartItems.nextSibling);
    }
  }

  const dateInput = card.querySelector("#delivery-date");
  const calendarBtn = card.querySelector("#calendar-btn");
  const zoneSelect = card.querySelector("#delivery-zone");
  const timeSelect = card.querySelector("#time-slot");
  const shippingPrice = card.querySelector("#shipping-price");
  const ctaButton = card.querySelector(".cta-btn");
  const messageContainer = card.querySelector(".message-container");

  const today = new Date();
  const minDate = new Date(today);
  minDate.setDate(today.getDate() + 3);
  const minDateStr = minDate.toISOString().split("T")[0];
  dateInput.min = minDateStr;
  dateInput.value = minDateStr;

  calendarBtn.addEventListener("click", () => {
    dateInput.showPicker ? dateInput.showPicker() : dateInput.focus();
  });

  function showMessage(message, isError = false) {
    messageContainer.innerHTML = `<div class="${isError ? "error-message" : "success-message"}">${message}</div>`;
    if (!isError) setTimeout(() => (messageContainer.innerHTML = ""), 5000);
  }

  function updateAvailableTimeSlots() {
    if (!deliveryData || !deliveryData.timeSlots) return;
    timeSelect.innerHTML = "";
    const availableSlots = deliveryData.timeSlots.filter(
      (slot) => slot.active && slot.available > 0,
    );
    if (availableSlots.length === 0) {
      timeSelect.innerHTML =
        "<option disabled>No available time slots</option>";
      ctaButton.disabled = true;
    } else {
      availableSlots.forEach((slot) => {
        const option = document.createElement("option");
        option.value = slot.id;
        option.textContent = `${slot.label} (${slot.available} spots available)`;
        timeSelect.appendChild(option);
      });
      ctaButton.disabled = false;
    }
  }

  function updateShippingCost() {
    if (!deliveryData || !deliveryData.zones || !selectedZone) {
      shippingPrice.textContent = "$0.00";
      return;
    }
    const zone = deliveryData.zones.find((z) => z.id === selectedZone);
    const cost = zone ? zone.shippingCost || zone.rate : 0;
    shippingPrice.textContent = `$${parseFloat(cost).toFixed(2)}`;
  }

  function populateZoneDropdown() {
    if (!deliveryData || !deliveryData.zones) return;
    zoneSelect.innerHTML = '<option value="">Select your area...</option>';
    deliveryData.zones.forEach((zone) => {
      const option = document.createElement("option");
      option.value = zone.id;
      const cost = zone.shippingCost || zone.rate;
      option.textContent = `${zone.name} - $${parseFloat(cost).toFixed(2)}`;
      zoneSelect.appendChild(option);
    });
  }

  async function fetchDeliveryData() {
    try {
      card.classList.add("loading");
      const response = await fetch(API_BASE_URL);
      const result = await response.json();
      if (result.success && result.data) {
        if (result.data.blackoutDates) delete result.data.blackoutDates;
        deliveryData = result.data;
        populateZoneDropdown();
        selectedZone = null;
        updateShippingCost();
        updateAvailableTimeSlots();
        // showMessage("Delivery options loaded successfully!");
      } else {
        throw new Error(result.error || "Failed to load delivery data");
      }
    } catch (error) {
      showMessage(`Failed to load delivery options: ${error.message}`, true);
    } finally {
      card.classList.remove("loading");
    }
  }

  async function saveDeliveryToCart() {
    try {
      const deliveryDate = dateInput.value;
      const slotId = timeSelect.value;
      if (!selectedZone)
        return showMessage("Please select a delivery zone", true);
      if (!deliveryDate || !slotId)
        return showMessage("Please select a delivery date and time slot", true);

      ctaButton.disabled = true;
      ctaButton.textContent = "Saving...";

      // Get delivery details
      const selectedZoneData = deliveryData.zones.find(
        (z) => z.id === selectedZone,
      );
      const selectedSlotData = deliveryData.timeSlots.find(
        (s) => s.id == slotId,
      );

      if (!selectedZoneData || !selectedSlotData) {
        throw new Error("Invalid selection data");
      }

      // Prepare cart attributes data
      const cartAttributes = {
        delivery_date: deliveryDate,
        delivery_zone_id: selectedZone,
        delivery_zone_name: selectedZoneData.name,
        delivery_slot_id: slotId,
        delivery_slot_time: selectedSlotData.label,
        delivery_shipping_cost: (
          selectedZoneData.shippingCost || selectedZoneData.rate
        ).toString(),
        has_delivery_selection: "true",
      };

      // Add to cart using Shopify Ajax API
      const formData = new FormData();
      Object.keys(cartAttributes).forEach((key) => {
        formData.append(`attributes[${key}]`, cartAttributes[key]);
      });

      console.log("Saving delivery data to cart:", cartAttributes);

      const response = await fetch("/cart/update.js", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to update cart");
      }

      const result = await response.json();

      showMessage("✅ Delivery information saved to cart!");
      ctaButton.textContent = "Saved!";

      // Also save to localStorage as backup
      localStorage.setItem(
        "delivery_selection",
        JSON.stringify(cartAttributes),
      );

      setTimeout(() => {
        ctaButton.textContent = "Continue";
        ctaButton.disabled = false;
      }, 2000);
    } catch (error) {
      showMessage(`Failed to save delivery info: ${error.message}`, true);
      ctaButton.disabled = false;
      ctaButton.textContent = "Continue";
    }
  }

  zoneSelect.addEventListener("change", () => {
    selectedZone = zoneSelect.value;
    updateShippingCost();
  });
  dateInput.addEventListener("change", updateAvailableTimeSlots);
  ctaButton.addEventListener("click", saveDeliveryToCart);
  fetchDeliveryData();
});
