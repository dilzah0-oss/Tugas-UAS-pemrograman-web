const STORAGE_KEY = "bukukas_transactions";

let transaksiList = loadTransaksi();
let filterJenis = "semua";
let filterKategori = "semua";
let editId = null;
let deleteId = null;

const el = {
  todayDate: document.getElementById("todayDate"),
  saldoValue: document.getElementById("saldoValue"),
  totalMasuk: document.getElementById("totalMasuk"),
  totalKeluar: document.getElementById("totalKeluar"),
  ledgerBody: document.getElementById("ledgerBody"),
  emptyState: document.getElementById("emptyState"),
  filterKategori: document.getElementById("filterKategori"),
  kategoriList: document.getElementById("kategoriList"),

  btnTambah: document.getElementById("btnTambah"),
  modalOverlay: document.getElementById("modalOverlay"),
  modalTitle: document.getElementById("modalTitle"),
  formTransaksi: document.getElementById("formTransaksi"),
  btnCloseModal: document.getElementById("btnCloseModal"),
  btnBatal: document.getElementById("btnBatal"),

  transaksiId: document.getElementById("transaksiId"),
  kategori: document.getElementById("kategori"),
  jumlah: document.getElementById("jumlah"),
  keterangan: document.getElementById("keterangan"),
  tanggal: document.getElementById("tanggal"),

  confirmOverlay: document.getElementById("confirmOverlay"),
  btnBatalHapus: document.getElementById("btnBatalHapus"),
  btnKonfirmHapus: document.getElementById("btnKonfirmHapus"),

  toast: document.getElementById("toast"),
};

init();

function init() {
  el.todayDate.textContent = formatTanggalPanjang(new Date());
  el.tanggal.value = toDateInputValue(new Date());

  document.querySelectorAll("#filterJenis .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#filterJenis .chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      filterJenis = chip.dataset.filter;
      renderLedger();
    });
  });

  el.filterKategori.addEventListener("change", () => {
    filterKategori = el.filterKategori.value;
    renderLedger();
  });

  el.btnTambah.addEventListener("click", () => openModal());
  el.btnCloseModal.addEventListener("click", closeModal);
  el.btnBatal.addEventListener("click", closeModal);
  el.modalOverlay.addEventListener("click", (e) => {
    if (e.target === el.modalOverlay) closeModal();
  });

  el.formTransaksi.addEventListener("submit", handleSubmit);

  el.btnBatalHapus.addEventListener("click", closeConfirm);
  el.confirmOverlay.addEventListener("click", (e) => {
    if (e.target === el.confirmOverlay) closeConfirm();
  });
  el.btnKonfirmHapus.addEventListener("click", () => {
    if (deleteId !== null) hapusTransaksi(deleteId);
    closeConfirm();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModal();
      closeConfirm();
    }
  });

  renderKategoriOptions();
  renderLedger();
  renderSummary();
}

function handleSubmit(e) {
  e.preventDefault();

  const jenis = el.formTransaksi.querySelector('input[name="jenis"]:checked').value;
  const kategori = el.kategori.value.trim();
  const jumlah = Number(el.jumlah.value);
  const keterangan = el.keterangan.value.trim();
  const tanggal = el.tanggal.value;

  if (!kategori || !keterangan || !tanggal || !jumlah || jumlah <= 0) {
    showToast("Lengkapi semua data dengan benar ya.");
    return;
  }

  if (editId !== null) {
    updateTransaksi(editId, { jenis, kategori, jumlah, keterangan, tanggal });
    showToast("Transaksi berhasil diperbarui.");
  } else {
    tambahTransaksi({ jenis, kategori, jumlah, keterangan, tanggal });
    showToast("Transaksi berhasil ditambahkan.");
  }

  closeModal();
}

function tambahTransaksi(data) {
  const newItem = { id: Date.now(), ...data };
  transaksiList.push(newItem);
  saveTransaksi();
  renderKategoriOptions();
  renderLedger();
  renderSummary();
}

function updateTransaksi(id, data) {
  transaksiList = transaksiList.map((t) => (t.id === id ? { ...t, ...data } : t));
  saveTransaksi();
  renderKategoriOptions();
  renderLedger();
  renderSummary();
}

function hapusTransaksi(id) {
  transaksiList = transaksiList.filter((t) => t.id !== id);
  saveTransaksi();
  renderKategoriOptions();
  renderLedger();
  renderSummary();
  showToast("Transaksi dihapus.");
}

function renderLedger() {
  const filtered = transaksiList
    .filter((t) => filterJenis === "semua" || t.jenis === filterJenis)
    .filter((t) => filterKategori === "semua" || t.kategori === filterKategori)
    .sort((a, b) => (a.tanggal < b.tanggal ? 1 : -1));

  el.ledgerBody.innerHTML = "";

  if (filtered.length === 0) {
    el.emptyState.hidden = false;
    return;
  }
  el.emptyState.hidden = true;

  filtered.forEach((t) => {
    const row = document.createElement("div");
    row.className = `ledger-row ${t.jenis}`;
    row.innerHTML = `
      <span class="col-tanggal">${formatTanggalSingkat(t.tanggal)}</span>
      <span class="col-ket">
        <span class="kategori">${escapeHtml(t.kategori)}<span class="tag ${t.jenis}">${t.jenis === "pemasukan" ? "Masuk" : "Keluar"}</span></span>
        <span class="keterangan">${escapeHtml(t.keterangan)}</span>
      </span>
      <span class="col-jumlah">${t.jenis === "pengeluaran" ? "-" : "+"} ${formatRupiah(t.jumlah)}</span>
      <span class="col-aksi">
        <button class="icon-btn" data-action="edit" data-id="${t.id}" aria-label="Edit transaksi">${iconEdit()}</button>
        <button class="icon-btn" data-action="delete" data-id="${t.id}" aria-label="Hapus transaksi">${iconTrash()}</button>
      </span>
    `;
    el.ledgerBody.appendChild(row);
  });

  el.ledgerBody.querySelectorAll('[data-action="edit"]').forEach((btn) => {
    btn.addEventListener("click", () => openModal(Number(btn.dataset.id)));
  });
  el.ledgerBody.querySelectorAll('[data-action="delete"]').forEach((btn) => {
    btn.addEventListener("click", () => openConfirm(Number(btn.dataset.id)));
  });
}

function renderSummary() {
  const totalMasuk = transaksiList.filter((t) => t.jenis === "pemasukan").reduce((sum, t) => sum + t.jumlah, 0);
  const totalKeluar = transaksiList.filter((t) => t.jenis === "pengeluaran").reduce((sum, t) => sum + t.jumlah, 0);
  const saldo = totalMasuk - totalKeluar;

  el.totalMasuk.textContent = formatRupiah(totalMasuk);
  el.totalKeluar.textContent = formatRupiah(totalKeluar);
  el.saldoValue.textContent = formatRupiah(saldo);
}

function renderKategoriOptions() {
  const kategoriUnik = [...new Set(transaksiList.map((t) => t.kategori))].sort();

  el.filterKategori.innerHTML = '<option value="semua">Semua kategori</option>';
  kategoriUnik.forEach((k) => {
    const opt = document.createElement("option");
    opt.value = k;
    opt.textContent = k;
    el.filterKategori.appendChild(opt);
  });

  el.kategoriList.innerHTML = "";
  kategoriUnik.forEach((k) => {
    const opt = document.createElement("option");
    opt.value = k;
    el.kategoriList.appendChild(opt);
  });
}

function openModal(id = null) {
  editId = id;
  if (id === null) {
    el.modalTitle.textContent = "Tambah Transaksi";
    el.formTransaksi.reset();
    el.tanggal.value = toDateInputValue(new Date());
  } else {
    const t = transaksiList.find((x) => x.id === id);
    if (!t) return;
    el.modalTitle.textContent = "Edit Transaksi";
    el.formTransaksi.querySelector(`input[name="jenis"][value="${t.jenis}"]`).checked = true;
    el.kategori.value = t.kategori;
    el.jumlah.value = t.jumlah;
    el.keterangan.value = t.keterangan;
    el.tanggal.value = t.tanggal;
  }
  el.modalOverlay.hidden = false;
  el.kategori.focus();
}

function closeModal() {
  el.modalOverlay.hidden = true;
  editId = null;
}

function openConfirm(id) {
  deleteId = id;
  el.confirmOverlay.hidden = false;
}
function closeConfirm() {
  el.confirmOverlay.hidden = true;
  deleteId = null;
}

function loadTransaksi() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Gagal membaca data:", e);
    return [];
  }
}

function saveTransaksi() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transaksiList));
}

function formatRupiah(angka) {
  return "Rp " + Math.abs(angka).toLocaleString("id-ID");
}

function toDateInputValue(date) {
  const d = new Date(date);
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60 * 1000);
  return local.toISOString().split("T")[0];
}

function formatTanggalPanjang(date) {
  return date.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function formatTanggalSingkat(isoDate) {
  const d = new Date(isoDate + "T00:00:00");
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

let toastTimer = null;
function showToast(message) {
  el.toast.textContent = message;
  el.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.toast.hidden = true), 2500);
}

function iconEdit() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>`;
}
function iconTrash() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>`;
}