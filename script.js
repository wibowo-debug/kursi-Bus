// ==========================================
// 🔧 ISI KONFIGURASI FIREBASE KAMU DI BAWAH INI!
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyDMqK40Ua35xh6Aim5e9Jr92n8FU4JrM2I",
  authDomain: "wibowo-ns.firebaseapp.com",
  projectId: "wibowo-ns",
  storageBucket: "wibowo-ns.firebasestorage.app",
  messagingSenderId: "205467624789",
  appId: "1:205467624789:web:e16c9a2963f2017d4ebbdc",
  measurementId: "G-K26BR0MV5X"
};


// Inisialisasi Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

const ROWS = 13;
let currentBus = "";
let selectedSeats = new Set();
let seatData = {};
let unsubscribe = null;
let busList = [];
let daftarPemesan = {};

// === Muat Daftar Bus ===
async function loadBusList() {
    const snapshot = await db.collection("busList").get();
    busList = [];
    snapshot.forEach(doc => {
        busList.push(doc.data().id);
    });
    renderBusSelect();
    if (busList.length > 0) {
        currentBus = busList[0];
        document.getElementById("busName").textContent = currentBus;
        listenToBus(currentBus);
    }
}

// === Muat Data Master Pemesan ===
async function loadDaftarPemesan() {
    const snapshot = await db.collection("daftarPemesan").get();
    daftarPemesan = {};
    snapshot.forEach(doc => {
        const data = doc.data();
        daftarPemesan[data.nama.toLowerCase()] = data.maxKursi;
    });
}

// === Render Dropdown Bus ===
function renderBusSelect() {
    const select = document.getElementById("busSelect");
    select.innerHTML = "";
    busList.forEach(busId => {
        const opt = document.createElement("option");
        opt.value = busId;
        opt.textContent = busId;
        select.appendChild(opt);
    });
}

// === Ganti Bus ===
function changeBus() {
    const select = document.getElementById("busSelect");
    currentBus = select.value;
    document.getElementById("busName").textContent = currentBus;
    selectedSeats.clear();
    listenToBus(currentBus);
}

// === Admin: Tambah Bus Baru ===
async function addNewBus() {
    const input = document.getElementById("newBusName");
    const newBusId = input.value.trim();
    if (!newBusId) {
        alert("⚠️ Masukkan nama bus!");
        return;
    }
    if (busList.includes(newBusId)) {
        alert("❌ Bus ini sudah ada!");
        return;
    }
    await db.collection("busList").doc(newBusId).set({ id: newBusId });
    input.value = "";
    await loadBusList();
    alert(`✅ Bus "${newBusId}" berhasil ditambahkan!`);
}

// === Render Denah Kursi ===
function renderSeats() {
    const grid = document.getElementById("seatGrid");
    grid.innerHTML = "";

    for (let row = 1; row <= ROWS; row++) {
        const leftGroup = document.createElement("div");
        leftGroup.className = "seat-group";
        ["A", "B"].forEach(lbl => {
            const id = `${row}${lbl}`;
            leftGroup.appendChild(createSeatElement(id));
        });

        const mid = document.createElement("div");
        mid.style.textAlign = "center";
        mid.style.fontSize = "11px";
        mid.style.color = "#9ca3af";
        mid.style.padding = "0 4px";
        mid.textContent = row;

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

// === Buat Elemen Kursi ===
function createSeatElement(id) {
    const el = document.createElement("div");
    el.dataset.id = id;
    const bookedName = seatData[id];

    if (bookedName) {
        el.className = "seat booked";
        el.title = "Klik untuk batalkan pesanan (Admin)";
        el.innerHTML = `<span class="no">${id}</span><span class="name">${bookedName}</span>`;
        el.onclick = () => cancelSeat(id, bookedName);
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

// === Admin: Batalkan Pemesanan ===
async function cancelSeat(id, name) {
    if (!confirm(`❌ [ADMIN] Batalkan pesanan kursi ${id} atas nama "${name}"?`)) return;

    try {
        const docRef = db.collection("buses").doc(currentBus);
        await docRef.update({
            [id]: firebase.firestore.FieldValue.delete()
        });
        alert(`✅ Kursi ${id} sudah dibatalkan!`);
    } catch (error) {
        console.error("Error:", error);
        alert("❌ Gagal membatalkan! Coba lagi.");
    }
}

// === Pilih/Batal Pilih Kursi ===
function toggleSeat(id) {
    if (selectedSeats.has(id)) {
        selectedSeats.delete(id);
    } else {
        selectedSeats.add(id);
    }
    renderSeats();
}

// === Update Status Tombol ===
function updateButtonState() {
    const btn = document.getElementById("confirmBtn");
    const name = document.getElementById("nameInput").value.trim();
    btn.classList.toggle("active", selectedSeats.size > 0 && name);
}

// === Dengarkan Perubahan Data Bus ===
function listenToBus(busId) {
    if (unsubscribe) unsubscribe();
    document.getElementById("loading").style.display = "block";
    seatData = {};
    renderSeats();
    
    unsubscribe = db.collection("buses").doc(busId).onSnapshot(
        (doc) => {
            document.getElementById("loading").style.display = "none";
            seatData = doc.exists ? doc.data() : {};
            renderSeats();
        },
        (error) => {
            console.error("Error:", error);
            document.getElementById("loading").textContent = "❌ Gagal memuat data!";
        }
    );
}

// === Konfirmasi Pemesanan ===
async function confirmBooking() {
    const nameInput = document.getElementById("nameInput");
    const name = nameInput.value.trim();
    const nameLower = name.toLowerCase();

    if (!name) {
        alert("⚠️ Silakan isi nama pemesan!");
        return;
    }
    if (selectedSeats.size === 0) {
        alert("⚠️ Silakan pilih kursi terlebih dahulu!");
        return;
    }

    // Cek apakah nama terdaftar
    if (!daftarPemesan[nameLower]) {
        alert(`❌ Nama "${name}" TIDAK terdaftar dalam daftar pemesan!\nSilakan hubungi admin.`);
        selectedSeats.clear();
        renderSeats();
        return;
    }

    // Hitung kursi yang sudah dipesan
    let alreadyBooked = 0;
    for (const bookedName of Object.values(seatData)) {
        if (bookedName.toLowerCase() === nameLower) {
            alreadyBooked++;
        }
    }

    const maxAllowed = daftarPemesan[nameLower];
    const totalSekarang = alreadyBooked + selectedSeats.size;

    // Cek batas maksimal
    if (totalSekarang > maxAllowed) {
        alert(`❌ Batas kursi untuk "${name}": ${maxAllowed}\nSudah dipesan: ${alreadyBooked}\nIngin tambah: ${selectedSeats.size}\nTotal: ${totalSekarang}\n\nTidak boleh melebihi batas! Hubungi admin.`);
        selectedSeats.clear();
        renderSeats();
        return;
    }

    // Cek konflik kursi
    for (const id of selectedSeats) {
        if (seatData[id]) {
            alert(`❌ Kursi ${id} baru saja dipesan orang lain!`);
            selectedSeats.clear();
            renderSeats();
            return;
        }
    }

    // Simpan ke Firebase
    try {
        const updates = {};
        selectedSeats.forEach(id => updates[id] = name);
        await db.collection("buses").doc(currentBus).set(updates, { merge: true });

        alert(`✅ Berhasil!\n${selectedSeats.size} kursi dipesan atas nama "${name}"\nTotal: ${totalSekarang}/${maxAllowed}`);
        selectedSeats.clear();
        nameInput.value = "";
        renderSeats();
    } catch (error) {
        console.error("Error:", error);
        alert("❌ Gagal menyimpan! Coba lagi.");
    }
}

// === Event Listener ===
document.getElementById("nameInput").addEventListener("input", updateButtonState);

// === Inisialisasi Saat Halaman Dimuat ===
window.onload = async function() {
    await loadDaftarPemesan();
    await loadBusList();
};
