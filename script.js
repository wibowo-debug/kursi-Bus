// ==========================================
// 🔧 ISI KONFIGURASI FIREBASE KAMU DI BAWAH INI!
// ==========================================
const firebaseConfig = { 
  apiKey: "AIzaSyAmB0fu2iszathVCmelVm00BHgJH1dfnKE", 
  authDomain: "bus-doni.firebaseapp.com", 
  projectId: "bus-doni", 
  storageBucket: "bus-doni.firebasestorage.app", 
  messagingSenderId: "458526899011", 
  appId: "1:458526899011:web:996d169edf922bc35d4df6", 
  measurementId: "G-F5ST04BQHT" 
};
const ADMIN_PASSWORD = "admin123"; // ⚠️ Ganti password ini!

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// Konfigurasi Kursi
const ROWS = 13;
let currentBus = "bus1";
let selectedSeats = new Set();
let seatData = {};
let unsubscribe = null;

// === Tampilkan/Sembunyikan Halaman ===
function showPage(pageId) {
    document.querySelectorAll('.card').forEach(card => card.style.display = 'none');
    document.getElementById(pageId).style.display = 'block';
}

function showAdminLogin() {
    showPage('adminLoginPage');
    document.getElementById('adminPassword').value = '';
}

function hideAdmin() {
    showPage('bookingPage');
}

function checkAdminPassword() {
    const input = document.getElementById('adminPassword').value;
    if (input === ADMIN_PASSWORD) {
        showPage('adminDashboardPage');
        loadAllBookings();
    } else {
        alert('❌ Password salah!');
    }
}

function logoutAdmin() {
    showPage('bookingPage');
}

// === Muat Semua Pemesanan untuk Admin ===
async function loadAllBookings() {
    const container = document.getElementById('adminBookingsList');
    container.innerHTML = '<div style="color:#666;font-size:13px;">Memuat data...</div>';

    const busIds = ["bus1", "bus2", "bus3", "bus4"];
    const busNames = { bus1: "Bus 1", bus2: "Bus 2", bus3: "Bus 3", bus4: "Bus 4" };
    
    let html = "";
    for (const busId of busIds) {
        try {
            const doc = await db.collection("buses").doc(busId).get();
            const data = doc.exists ? doc.data() : {};
            
            let busHtml = `<div class="bus-section"><div class="bus-title">🚌 ${busNames[busId]}</div>`;
            let hasData = false;
            
            Object.keys(data).sort((a,b) => {
                const numA = parseInt(a.replace(/\D/g,''));
                const numB = parseInt(b.replace(/\D/g,''));
                return numA - numB;
            }).forEach(seatId => {
                const name = data[seatId];
                if (name) {
                    hasData = true;
                    busHtml += `
                        <div class="seat-item">
                            <span><strong>${seatId}</strong> — ${name}</span>
                            <button class="clear-btn" onclick="clearSeat('${busId}','${seatId}')">Batalkan</button>
                        </div>
                    `;
                }
            });
            
            if (!hasData) busHtml += `<p class="empty-text">Belum ada pemesanan</p>`;
            busHtml += `</div>`;
            html += busHtml;
        } catch (e) {
            html += `<div class="bus-section"><div class="bus-title">🚌 ${busNames[busId]}</div><p style="color:red">Gagal memuat</p></div>`;
        }
    }
    container.innerHTML = html;
}

// === Hapus Kursi ===
async function clearSeat(busId, seatId) {
    if (!confirm(`Yakin batalkan kursi ${seatId}?`)) return;
    try {
        await db.collection("buses").doc(busId).update({
            [seatId]: firebase.firestore.FieldValue.delete()
        });
        alert(`✅ Kursi ${seatId} dibatalkan!`);
        loadAllBookings();
    } catch (e) {
        alert('❌ Gagal membatalkan!');
    }
}

// === Render Denah Kursi — Persis Seperti Gambar ===
function renderSeats() {
    const grid = document.getElementById("seatGrid");
    grid.innerHTML = "";

    for (let row = 1; row <= ROWS; row++) {
        // Kelompok kiri: A, B
        const leftGroup = document.createElement("div");
        leftGroup.className = "seat-group";
        ["A", "B"].forEach(lbl => {
            const id = `${row}${lbl}`;
            leftGroup.appendChild(createSeatElement(id));
        });

        // Nomor baris di tengah
        const mid = document.createElement("div");
        mid.className = "row-number";
        mid.textContent = row;

        // Kelompok kanan: C, D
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
            document.getElementById("loading").textContent = "Gagal memuat data!";
        }
    );
}

async function confirmBooking() {
    const nameInput = document.getElementById("nameInput");
    const name = nameInput.value.trim();

    if (!name) { alert("⚠️ Isi nama pemesan!"); return; }
    if (selectedSeats.size === 0) { alert("⚠️ Pilih kursi dulu!"); return; }

    for (const id of selectedSeats) {
        if (seatData[id]) {
            alert(`❌ Kursi ${id} baru saja dipesan orang lain!`);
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
        alert("❌ Gagal menyimpan!");
    }
}
// === Inisialisasi Saat Halaman Siap ===
document.addEventListener("DOMContentLoaded", function() {
    // Muat data bus yang pertama
    listenToBus(currentBus);
    
    // Ganti bus saat pilihan berubah
    document.getElementById("busSelect").addEventListener("change", function() {
        currentBus = this.value;
        selectedSeats.clear();
        listenToBus(currentBus);
    });
    
    // Perbarui tombol saat nama diisi
    document.getElementById("nameInput").addEventListener("input", updateButtonState);
});

