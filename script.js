// Data: 13 baris × 4 kursi = 52 kursi (sesuai tampilan kamu)
const ROWS = 13;
const allBuses = {
    bus1: {},
    bus2: {},
    bus3: {},
    bus4: {}
};

let currentBus = "bus1";
let selectedSeats = new Set();

// Simpan & Muat Data
function saveData() {
    localStorage.setItem("busBookingData", JSON.stringify(allBuses));
}

function loadData() {
    const saved = localStorage.getItem("busBookingData");
    if (saved) Object.assign(allBuses, JSON.parse(saved));
}

// Format nama kursi: 1A, 1B, 1C, 1D
function getSeatId(row, side) {
    const labels = side === 'left' ? ['A', 'B'] : ['C', 'D'];
    return `${row}${labels[0]}`, `${row}${labels[1]}`;
}

// Render Denah
function renderSeats() {
    const grid = document.getElementById("seatGrid");
    grid.innerHTML = "";

    for (let row = 1; row <= ROWS; row++) {
        // Kiri: A, B
        const leftGroup = document.createElement("div");
        leftGroup.className = "seat-group";

        ["A", "B"].forEach(lbl => {
            const id = `${row}${lbl}`;
            leftGroup.appendChild(createSeatElement(id));
        });

        // Tengah: nomor baris
        const mid = document.createElement("div");
        mid.style.textAlign = "center";
        mid.style.fontSize = "11px";
        mid.style.color = "#999";
        mid.textContent = row;

        // Kanan: C, D
        const rightGroup = document.createElement("div");
        rightGroup.className = "seat-group";

        ["C", "D"].forEach(lbl => {
            const id = `${row}${lbl}`;
            rightGroup.appendChild(createSeatElement(id));
        });

        grid.appendChild(leftGroup);
        grid.appendChild(mid);
        grid.appendChild(rightGroup);
    }

    updateButtonState();
}

// Buat Elemen Kursi
function createSeatElement(id) {
    const el = document.createElement("div");
    el.dataset.id = id;

    const bookedName = allBuses[currentBus][id];

    if (bookedName) {
        el.className = "seat booked";
        el.innerHTML = `<span class="no">${id}</span><span class="name">${bookedName}</span>`;
    } else if (selectedSeats.has(id)) {
        el.className = "seat selected";
        el.innerHTML = `<span class="no">${id}</span>`;
        el.onclick = () => toggleSeat(id);
    } else {
        el.className = "seat available";
        el.innerHTML = `<span class="no">${id}</span>`;
        el.onclick = () => toggleSeat(id);
    }
    return el;
}

// Pilih / Batal Kursi
function toggleSeat(id) {
    if (selectedSeats.has(id)) selectedSeats.delete(id);
    else selectedSeats.add(id);
    renderSeats();
}

// Update Tombol Aktif/Tidak
function updateButtonState() {
    const btn = document.getElementById("confirmBtn");
    const name = document.getElementById("nameInput").value.trim();
    if (selectedSeats.size > 0 && name) {
        btn.classList.add("active");
    } else {
        btn.classList.remove("active");
    }
}

// Konfirmasi Pemesanan
function confirmBooking() {
    const nameInput = document.getElementById("nameInput");
    const name = nameInput.value.trim();

    if (!name) {
        alert("⚠️ Silakan isi nama pemesan!");
        return;
    }
    if (selectedSeats.size === 0) {
        alert("⚠️ Silakan pilih kursi terlebih dahulu!");
        return;
    }

    // Cek ulang apakah ada yang tiba-tiba terpesan
    for (const id of selectedSeats) {
        if (allBuses[currentBus][id]) {
            alert(`❌ Kursi ${id} sudah dipesan orang lain!`);
            selectedSeats.clear();
            renderSeats();
            return;
        }
    }

    // Simpan semua
    selectedSeats.forEach(id => {
        allBuses[currentBus][id] = name;
    });
    saveData();

    alert(`✅ Berhasil!\n${selectedSeats.size} kursi atas nama ${name}`);
    selectedSeats.clear();
    nameInput.value = "";
    renderSeats();
}

// Ganti Bus
document.getElementById("busSelect").addEventListener("change", e => {
    currentBus = e.target.value;
    const busNames = { bus1: "Bus 1", bus2: "Bus 2", bus3: "Bus 3", bus4: "Bus 4" };
    document.getElementById("busName").textContent = busNames[currentBus];
    selectedSeats.clear();
    renderSeats();
});

// Aktifkan tombol saat nama diketik
document.getElementById("nameInput").addEventListener("input", updateButtonState);

// Inisialisasi
loadData();
renderSeats();
