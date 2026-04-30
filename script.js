const STORAGE_KEY = "hotel-room-crud-data-v1";

const facilityCatalog = [
  { name: "Wi-Fi", icon: "📶" },
  { name: "AC", icon: "❄️" },
  { name: "TV", icon: "📺" },
  { name: "Bathtub", icon: "🛁" },
  { name: "Mini Bar", icon: "🥤" },
  { name: "Breakfast", icon: "🍳" },
  { name: "Balcony", icon: "🌇" },
  { name: "Safe Box", icon: "🔐" },
  { name: "Work Desk", icon: "💻" }
];

const defaultRooms = [
  {
    id: crypto.randomUUID(),
    number: "101",
    type: "Standard",
    price: 450000,
    floor: 1,
    status: "Available",
    view: "City view",
    facilities: ["Wi-Fi", "AC", "TV", "Breakfast"],
    description: "Kamar nyaman dengan pemandangan kota, cocok untuk perjalanan bisnis singkat.",
    lastCleaned: "2026-04-27",
    cleaningNote: "Linen diganti, lantai di pel, dan amenities diisi ulang."
  },
  {
    id: crypto.randomUUID(),
    number: "205",
    type: "Deluxe",
    price: 850000,
    floor: 2,
    status: "Occupied",
    view: "Garden view",
    facilities: ["Wi-Fi", "AC", "TV", "Mini Bar", "Work Desk"],
    description: "Deluxe room dengan ruang kerja, nuansa hangat, dan akses cepat ke area taman.",
    lastCleaned: "2026-04-26",
    cleaningNote: "Kamar dibersihkan sebelum check-in tamu."
  },
  {
    id: crypto.randomUUID(),
    number: "501",
    type: "Suite",
    price: 1750000,
    floor: 5,
    status: "Under Maintenance",
    view: "Sea view",
    facilities: ["Wi-Fi", "AC", "TV", "Bathtub", "Mini Bar", "Balcony", "Safe Box"],
    description: "Suite premium menghadap laut dengan balkon pribadi dan bathtub besar.",
    lastCleaned: "2026-04-25",
    cleaningNote: "Menunggu perbaikan lampu balkon dan pengecekan AC."
  }
];

let rooms = loadRooms();
let currentMode = "add";

const tableBody = document.getElementById("roomTableBody");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const roomModal = document.getElementById("roomModal");
const detailModal = document.getElementById("detailModal");
const roomForm = document.getElementById("roomForm");
const modalTitle = document.getElementById("modalTitle");
const facilityOptions = document.getElementById("facilityOptions");
const toast = document.getElementById("toast");

renderFacilityOptions();
renderRooms();
updateStats();
setTodayAsDefaultDate();

searchInput.addEventListener("input", renderRooms);
statusFilter.addEventListener("change", renderRooms);
document.getElementById("openAddBtn").addEventListener("click", openAddModal);
document.getElementById("closeModalBtn").addEventListener("click", () => roomModal.close());
document.getElementById("closeDetailBtn").addEventListener("click", () => detailModal.close());
document.getElementById("resetBtn").addEventListener("click", resetForm);
roomForm.addEventListener("submit", handleSubmit);

tableBody.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const id = button.dataset.id;
  const action = button.dataset.action;

  if (action === "detail") openDetailModal(id);
  if (action === "edit") openEditModal(id);
  if (action === "delete") deleteRoom(id);
});

function loadRooms() {
  const savedRooms = localStorage.getItem(STORAGE_KEY);
  if (!savedRooms) return defaultRooms;

  try {
    const parsedRooms = JSON.parse(savedRooms);
    return Array.isArray(parsedRooms) ? parsedRooms : defaultRooms;
  } catch {
    return defaultRooms;
  }
}

function saveRooms() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
}

function renderFacilityOptions(selectedFacilities = []) {
  facilityOptions.innerHTML = facilityCatalog
    .map((facility) => {
      const checked = selectedFacilities.includes(facility.name) ? "checked" : "";
      return `
        <label class="facility-option">
          <input type="checkbox" name="facilities" value="${facility.name}" ${checked} />
          <span>${facility.icon}</span>
          ${facility.name}
        </label>
      `;
    })
    .join("");
}

function renderRooms() {
  const keyword = searchInput.value.trim().toLowerCase();
  const selectedStatus = statusFilter.value;

  const filteredRooms = rooms.filter((room) => {
    const matchesKeyword =
      room.number.toLowerCase().includes(keyword) ||
      room.type.toLowerCase().includes(keyword) ||
      room.view.toLowerCase().includes(keyword);

    const matchesStatus = selectedStatus === "All" || room.status === selectedStatus;
    return matchesKeyword && matchesStatus;
  });

  tableBody.innerHTML = filteredRooms.map(roomRowTemplate).join("");
  emptyState.hidden = filteredRooms.length > 0;
}

function roomRowTemplate(room) {
  return `
    <tr>
      <td><strong>${escapeHTML(room.number)}</strong></td>
      <td>
        <div class="room-type">
          <span class="room-thumb"><img src="${roomPhotoUrl(room.type)}" alt="Foto ${escapeHTML(room.type)}" /></span>
          <div>
            <strong>${escapeHTML(room.type)}</strong><br />
            <small>${escapeHTML(room.view)}</small>
          </div>
        </div>
      </td>
      <td>${formatRupiah(room.price)}</td>
      <td>Lantai ${room.floor}</td>
      <td>${statusPill(room.status)}</td>
      <td>
        <div class="actions">
          <button class="action-btn detail" data-action="detail" data-id="${room.id}">Detail</button>
          <button class="action-btn" data-action="edit" data-id="${room.id}">Edit</button>
          <button class="action-btn delete" data-action="delete" data-id="${room.id}">Hapus</button>
        </div>
      </td>
    </tr>
  `;
}

function updateStats() {
  document.getElementById("totalRooms").textContent = rooms.length;
  document.getElementById("availableRooms").textContent = rooms.filter((room) => room.status === "Available").length;
  document.getElementById("occupiedRooms").textContent = rooms.filter((room) => room.status === "Occupied").length;
  document.getElementById("maintenanceRooms").textContent = rooms.filter((room) => room.status === "Under Maintenance").length;
}

function openAddModal() {
  currentMode = "add";
  modalTitle.textContent = "Tambah Kamar";
  resetForm();
  roomModal.showModal();
}

function openEditModal(id) {
  const room = findRoom(id);
  if (!room) return;

  currentMode = "edit";
  modalTitle.textContent = `Edit Kamar ${room.number}`;

  document.getElementById("roomId").value = room.id;
  document.getElementById("roomNumber").value = room.number;
  document.getElementById("roomType").value = room.type;
  document.getElementById("roomPrice").value = room.price;
  document.getElementById("roomFloor").value = room.floor;
  document.getElementById("roomStatus").value = room.status;
  document.getElementById("roomView").value = room.view;
  document.getElementById("roomDescription").value = room.description;
  document.getElementById("lastCleaned").value = room.lastCleaned;
  document.getElementById("cleaningNote").value = room.cleaningNote;
  renderFacilityOptions(room.facilities);

  roomModal.showModal();
}

function openDetailModal(id) {
  const room = findRoom(id);
  if (!room) return;

  const facilities = room.facilities
    .map((facility) => {
      const catalog = facilityCatalog.find((item) => item.name === facility);
      return `<span class="facility-chip">${catalog?.icon || "✨"} ${escapeHTML(facility)}</span>`;
    })
    .join("");

  document.getElementById("detailContent").innerHTML = `
    <div class="detail-hero">
      <div class="detail-photo" style="background-image: ${roomPhoto(room)}">
        <div>
          <h3>Kamar ${escapeHTML(room.number)}</h3>
          <p>${escapeHTML(room.type)} • ${escapeHTML(room.view)}</p>
        </div>
      </div>
      <div class="detail-info">
        ${statusPill(room.status)}
        <dl>
          <div>
            <dt>Harga / Malam</dt>
            <dd>${formatRupiah(room.price)}</dd>
          </div>
          <div>
            <dt>Lantai</dt>
            <dd>${room.floor}</dd>
          </div>
          <div>
            <dt>Tipe</dt>
            <dd>${escapeHTML(room.type)}</dd>
          </div>
          <div>
            <dt>View</dt>
            <dd>${escapeHTML(room.view)}</dd>
          </div>
        </dl>
        <p>${escapeHTML(room.description)}</p>
      </div>
    </div>
    <div class="detail-section">
      <h4>Fasilitas Kamar</h4>
      <div class="facility-list">${facilities || "<span class='facility-chip'>Belum ada fasilitas</span>"}</div>
      <h4>Riwayat Pembersihan Terakhir</h4>
      <div class="cleaning-box">
        <strong>${formatDate(room.lastCleaned)}</strong><br />
        ${escapeHTML(room.cleaningNote)}
      </div>
    </div>
  `;

  detailModal.showModal();
}

function handleSubmit(event) {
  event.preventDefault();

  const selectedFacilities = Array.from(document.querySelectorAll('input[name="facilities"]:checked')).map((checkbox) => checkbox.value);

  if (selectedFacilities.length === 0) {
    showToast("Pilih minimal satu fasilitas kamar.");
    return;
  }

  const roomData = {
    id: document.getElementById("roomId").value || crypto.randomUUID(),
    number: document.getElementById("roomNumber").value.trim(),
    type: document.getElementById("roomType").value,
    price: Number(document.getElementById("roomPrice").value),
    floor: Number(document.getElementById("roomFloor").value),
    status: document.getElementById("roomStatus").value,
    view: document.getElementById("roomView").value,
    facilities: selectedFacilities,
    description: document.getElementById("roomDescription").value.trim(),
    lastCleaned: document.getElementById("lastCleaned").value,
    cleaningNote: document.getElementById("cleaningNote").value.trim()
  };

  const duplicateNumber = rooms.some((room) => room.number === roomData.number && room.id !== roomData.id);
  if (duplicateNumber) {
    showToast("No. kamar sudah digunakan. Gunakan nomor lain.");
    return;
  }

  if (currentMode === "edit") {
    rooms = rooms.map((room) => (room.id === roomData.id ? roomData : room));
    showToast("Data kamar berhasil diperbarui.");
  } else {
    rooms.unshift(roomData);
    showToast("Data kamar berhasil ditambahkan.");
  }

  saveRooms();
  renderRooms();
  updateStats();
  roomModal.close();
  resetForm();
}

function deleteRoom(id) {
  const room = findRoom(id);
  if (!room) return;

  const confirmed = confirm(`Hapus data Kamar ${room.number}?`);
  if (!confirmed) return;

  rooms = rooms.filter((item) => item.id !== id);
  saveRooms();
  renderRooms();
  updateStats();
  showToast("Data kamar berhasil dihapus.");
}

function resetForm() {
  roomForm.reset();
  document.getElementById("roomId").value = "";
  renderFacilityOptions();
  setTodayAsDefaultDate();
}

function setTodayAsDefaultDate() {
  const today = new Date().toISOString().slice(0, 10);
  document.getElementById("lastCleaned").value = today;
}

function findRoom(id) {
  return rooms.find((room) => room.id === id);
}

function statusPill(status) {
  const className = {
    Available: "status-available",
    Occupied: "status-occupied",
    "Under Maintenance": "status-maintenance"
  }[status];

  return `<span class="status-pill ${className}">${status}</span>`;
}

function roomPhotoUrl(type) {
  return {
    Suite: "assets/img/suite-room.jpg",
    Deluxe: "assets/img/deluxe-room.jpg",
    Standard: "assets/img/standard-room.jpg"
  }[type] || "assets/img/standard-room.jpg";
}

function roomPhoto(room) {
  return `url("${roomPhotoUrl(room.type)}")`;
}

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(value);
}

function formatDate(value) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  }).format(new Date(value));
}

function escapeHTML(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => toast.classList.remove("show"), 2400);
}
