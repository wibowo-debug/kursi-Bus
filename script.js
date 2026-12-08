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

// Konfigurasi Kursi
const ROWS = 13;
let currentBus = "bus1";
let selectedSeats = new Set();
let seatData = {};
let unsubscribe = null;

// === Render Denah Kursi ===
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

// === Buat Elemen Kursi ===
function createSeatElement(id) {
    const el = document.createElement("div");
    el.dataset.id = id;
    const bookedName = seatData[id];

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

// === Pilih/Batal Kursi ===
function toggleSeat(id) {
    if (selectedSeats.has(id)) selectedSeats.delete(id);
    else selectedSeats.add(id);
    renderSeats();
}

// === Update Tombol Konfirmasi ===
function updateButtonState() {
    const btn = document.getElementById("confirmBtn");
    const name = document.getElementById("nameInput").value.trim();
    btn.classList.toggle("active", selectedSeats.size > 0 && name);
}

// === Dengarkan Perubahan Data dari Firebase (Realtime) ===
function listenToBus(busId) {
    if (unsubscribe) unsubscribe();
    document.getElementById("loading").style.display = "block";
    
    unsubscribe = db.collection("buses").doc(busId).onSnapshot(
        (doc) => {
            document.getElementById("loading").style.display = "none";
            seatData = doc.exists ? doc.data() : {};
            renderSeats();
        },
        (error) => {
            console.error("Error:", error);
            document.getElementById("loading").textContent = "Gagal memuat data!";
        }
    );
}

// === Konfirmasi Pemesanan ===
async function confirmBooking() {
    const nameInput = document.getElementById("nameInput");
    const name = nameInput.value.trim();

    if (!name) { alert("⚠️ Silakan isi nama pemesan!"); return; }
    if (selectedSeats.size === 0) { alert("⚠️ Silakan pilih kursi terlebih dahulu!"); return; }

    // Cek ulang: apakah ada kursi yang baru saja dipesan orang lain
    for (const id of selectedSeats) {
        if (seatData[id]) {
            alert(`❌ Kursi ${id} baru saja dipesan orang lain!\nSilakan pilih kursi lain.`);
            selectedSeats.clear();
            renderSeats();
            return;
        }
    }

    try {
        // Simpan ke Firestore
        const updates = {};
        selectedSeats.forEach(id => updates[id] = name);
        await db.collection("buses").doc(currentBus).set(updates, { merge: true });

        alert(`✅ Berhasil!\n${selectedSeats.size} kursi atas nama "${name}"`);
        selectedSeats.clear();
        nameInput.value = "";
        renderSeats();
    } catch (error) {
        console.error("Error:", error);
        alert("❌ Gagal menyimpan! Coba lagi.");
    }
}

// === Ganti Bus ===
document.getElementById("busSelect").addEventListener("change", e => {
    currentBus = e.target.value;
    const busNames = { bus1: "Bus 1", bus2: "Bus 2", bus3: "Bus 3", bus4: "Bus 4" };
    document.getElementById("busName").textContent = busNames[currentBus];
    selectedSeats.clear();
    listenToBus(currentBus);
});

// === Aktifkan tombol saat nama diketik ===
document.getElementById("nameInput").addEventListener("input", updateButtonState);

// === Inisialisasi ===
listenToBus(currentBus);
