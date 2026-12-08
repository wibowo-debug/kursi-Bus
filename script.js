// Data kursi untuk setiap bus (50 kursi)
let allBuses = {
    bus1: Array(50).fill(null),
    bus2: Array(50).fill(null),
    bus3: Array(50).fill(null),
    bus4: Array(50).fill(null)
};

let selectedSeats = [];
let currentBus = "bus1";

// Muat data dari localStorage saat halaman dibuka
function loadData() {
    const saved = localStorage.getItem("busBookings");
    if (saved) {
        allBuses = JSON.parse(saved);
    }
}

// Simpan data ke localStorage
function saveData() {
    localStorage.setItem("busBookings", JSON.stringify(allBuses));
}

// Ganti bus yang dipilih
document.getElementById("busNumber").addEventListener("change", function() {
    currentBus = this.value;
    selectedSeats = [];
    renderSeats();
});

// Render denah kursi
function renderSeats() {
    const seatMap = document.getElementById("seatMap");
    seatMap.innerHTML = "";

    for (let i = 0; i < 50; i++) {
        const seat = document.createElement("div");
        seat.className = "seat";
        
        if (allBuses[currentBus][i]) {
            seat.classList.add("booked");
            seat.innerHTML = `<strong>${i + 1}</strong><br>${allBuses[currentBus][i]}`;
        } else {
            seat.innerHTML = `<strong>${i + 1}</strong>`;
            seat.onclick = function() {
                toggleSeat(i);
            };
        }

        // Jika kursi dipilih
        if (selectedSeats.includes(i)) {
            seat.classList.add("selected");
        }

        seatMap.appendChild(seat);
    }
}

// Pilih / batal pilih kursi
function toggleSeat(seatIndex) {
    const pos = selectedSeats.indexOf(seatIndex);
    if (pos === -1) {
        selectedSeats.push(seatIndex);
    } else {
        selectedSeats.splice(pos, 1);
    }
    renderSeats();
}

// Proses pemesanan
function bookSeats() {
    const nameInput = document.getElementById("name");
    const name = nameInput.value.trim();

    if (!name) {
        alert("Silakan isi nama pemesan!");
        return;
    }

    if (selectedSeats.length === 0) {
        alert("Silakan pilih minimal 1 kursi!");
        return;
    }

    // Cek apakah ada kursi yang sudah terpesan (double check)
    for (let seatIndex of selectedSeats) {
        if (allBuses[currentBus][seatIndex]) {
            alert(`Kursi nomor ${seatIndex + 1} sudah dipesan orang lain!`);
            selectedSeats = [];
            renderSeats();
            return;
        }
    }

    // Pesan semua kursi sekaligus
    for (let seatIndex of selectedSeats) {
        allBuses[currentBus][seatIndex] = name;
    }

    saveData();
    selectedSeats = [];
    nameInput.value = "";
    renderSeats();
    alert(`✅ Berhasil memesan ${selectedSeats.length === 0 ? "semua" : ""} kursi untuk ${name}!`);
}

// Inisialisasi
loadData();
renderSeats();
