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


firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

const ROWS = 13;
let currentBus = "";
let selectedSeats = new Set();
let seatData = {};
let unsubscribe = null;
let busList = [];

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
        listenToBus(currentBus);
    }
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

// === 🆕 Admin: Tambah Bus Baru ===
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
        mid.style.color = "#999";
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
        el.innerHTML = `<span class="no">${id}</span><span class="name" title="Admin: Klik untuk batalkan">${bookedName}</span>`;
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

// === 🔓 Admin: Batalkan Pemesanan ===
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

function toggleSeat(id) {
    if (selectedSeats.has(id)) selectedSeats.delete(id);
    else selectedSeats.add(id);
    renderSeats();
}

function updateButtonState() {
    const btn = document.getElementById("confirmBtn");
    const name = document.getElementById("nameInput").value.trim();
    btn.classList.toggle("active", selectedSeats.size > 0 && name);
}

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

// === ✅ Konfirmasi Pemesanan dengan Aturan Baru ===
async function confirmBooking() {
    const nameInput = document.getElementById("nameInput");
    const name = nameInput.value.trim();

    if (!name) { alert("⚠️ Silakan isi nama pemesan!"); return; }
    if (selectedSeats.size === 0) { alert("⚠️ Silakan pilih kursi terlebih dahulu!"); return; }

    // 🔍 Cek apakah nama ini SUDAH pernah memesan kursi di bus ini
    let alreadyBookedSeats = [];
    for (const [seatId, bookedName] of Object.entries(seatData)) {
        if (bookedName === name) {
            alreadyBookedSeats.push(seatId);
        }
    }

    if (alreadyBookedSeats.length > 0) {
        alert(`❌ Nama "${name}" SUDAH memesan ${alreadyBookedSeats.length} kursi!\n\nKamu TIDAK BOLEH menambah kursi sendiri.\nSilakan hubungi admin!`);
        selectedSeats.clear();
        renderSeats();
        return;
    }

    // Cek ulang apakah ada kursi yang baru saja dipesan orang lain
    for (const id of selectedSeats) {
        if (seatData[id]) {
            alert(`❌ Kursi ${id} baru saja dipesan orang lain!\nSilakan pilih kursi lain.`);
            selectedSeats.clear();
            renderSeats();
            return;
        }
    }

    try {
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
document.getElementById("busSelect").addEventListener("change", async e => {
    currentBus = e.target.value;
    document.getElementById("busName").textContent = currentBus;
    selectedSeats.clear();
    listenToBus(currentBus);
});

document.getElementById("nameInput").addEventListener("input", updateButtonState);

// === Inisialisasi ===
loadBusList();
