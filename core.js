// Business logic only: dates and queues do not depend on device timezone or storage.
const WIB_OFFSET = 7 * 60 * 60 * 1000;
const wibISO = (date) =>
  new Date(new Date(date).getTime() + WIB_OFFSET).toISOString();

export function today(date = new Date()) {
  return wibISO(date).slice(0, 10);
}

export function clock(date = new Date()) {
  return wibISO(date).slice(11, 16);
}

function calendarDate(ymd) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
  const date = new Date(ymd + "T00:00:00Z");
  return Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === ymd
    ? date
    : null;
}

export function addDays(ymd, n) {
  const date = calendarDate(ymd);
  if (!date || !Number.isSafeInteger(n))
    throw new RangeError("Tanggal atau jumlah hari tidak valid.");
  date.setUTCDate(date.getUTCDate() + n);
  const result = date.toISOString().split("T")[0];
  if (result.length !== 10) throw new RangeError("Tanggal di luar jangkauan.");
  return result;
}

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
export function formatDate(ymd) {
  const date = calendarDate(ymd);
  return date ? dateFormat.format(date) : "—";
}

export function renderTemplate(body, customer, profile) {
  const values = {
    nama: customer.name,
    perusahaan: customer.company || "Pribadi",
    produk: customer.product,
    sales: profile.salesName,
    toko: profile.storeName,
    catatan: customer.notes,
  };
  return String(body ?? "").replace(
    /\{(nama|perusahaan|produk|sales|toko|catatan)\}/g,
    (_, key) => values[key] ?? "",
  );
}

export function uid() {
  // randomUUID is restricted to secure contexts; getRandomValues also works over HTTP.
  return (
    globalThis.crypto.randomUUID?.() ??
    Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("")
  );
}

const htmlEntities = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
export function esc(str) {
  return String(str ?? "").replace(/[&<>"']/g, (ch) => htmlEntities[ch]);
}

// Proposal outreach is pre-sale; never use its presets on purchase follow-ups.
export const projectTemplateIds = new Set(['b2b-prospect', 'b2b-followup-proposal']);
export function customerTemplates(state, customer) {
  return state.templates.filter(t => !projectTemplateIds.has(t.id) && t.segment === customer.segment);
}

export function makeInitialState() {
  const templates = [
    {
      id: "b2b-prospect",
      segment: "b2b",
      stage: 1,
      title: "B2B: Perkenalan & Proposal (Email/WA)",
      body: "Yth. Bapak/Ibu Tim Procurement / Purchasing {perusahaan}\n\nDengan hormat,\n\nPerkenalkan, saya {sales} dari {toko}, penyedia perangkat teknologi informasi untuk kebutuhan perusahaan, mulai dari Laptop, Desktop PC, Monitor, Printer, hingga Accessories dan Peripheral dari berbagai merek ternama.\n\nMelalui pesan ini, kami ingin memperkenalkan Agres ID sebagai salah satu alternatif vendor untuk mendukung kebutuhan pengadaan perangkat IT di perusahaan Bapak/Ibu.\n\nKami siap membantu pengadaan perangkat IT, rekomendasi spesifikasi sesuai kebutuhan operasional, serta penawaran produk berdasarkan anggaran perusahaan.\n\nApabila perusahaan Bapak/Ibu memiliki kebutuhan pengadaan perangkat IT, baik dalam waktu dekat maupun secara berkala, kami siap membantu memberikan rekomendasi dan penawaran terbaik.\n\nTerima kasih atas perhatian Bapak/Ibu.\n\nHormat kami,\n{sales}\nSales Marketing\n{toko}",
    },
    {
      id: "b2b-followup-proposal",
      segment: "b2b",
      stage: 2,
      title: "B2B: Follow Up Proposal (H+2/H+3)",
      body: "Selamat pagi Bapak/Ibu, mohon izin menghubungi kembali untuk menindaklanjuti proposal penawaran yang sebelumnya telah kami kirimkan.\n\nPerkenalkan, saya {sales} dari {toko}. Apabila Bapak/Ibu berkenan, kami ingin mengajukan waktu sekitar 15–20 menit untuk bersilaturahmi sekaligus memperkenalkan lebih lanjut mengenai katalog produk dan solusi pengadaan IT dari Agres.\n\nKami dengan senang hati dapat menyesuaikan waktu dan jadwal Bapak/Ibu untuk berkunjung langsung ke kantor.\n\nKira-kira, apakah dalam minggu ini Bapak/Ibu memiliki waktu luang untuk berdiskusi?\n\nTerima kasih atas waktu dan perhatiannya. 🙏🏻",
    },
    {
      id: "b2c-cek-kondisi",
      segment: "b2c",
      stage: 3,
      title: "B2C: Cek Kondisi (H+3)",
      body: "Halo Kak {nama}, saya {sales} dari {toko}. Bagaimana pengalaman pertama memakai {produk}? Kalau ada yang ingin ditanyakan, saya siap bantu ya, Kak.",
    },
    {
      id: "b2c-feedback",
      segment: "b2c",
      stage: 14,
      title: "B2C: Feedback & Review (H+14)",
      body: "Halo Kak {nama}, saya {sales} dari {toko}. Setelah dua minggu memakai {produk}, bagaimana kesannya? Kalau berkenan, Kakak juga bisa berbagi ulasan di Google Maps {toko}. Terima kasih!",
    },
    {
      id: "b2c-promo",
      segment: "b2c",
      stage: 30,
      title: "B2C: Promo & Update (H+30)",
      body: "Halo Kak {nama}, saya {sales} dari {toko}. Semoga {produk}-nya masih memuaskan. Kebetulan lagi ada promo menarik nih di toko, barangkali ada rencana tambah unit atau upgrade? Kabari ya Kak.",
    },
    {
      id: "b2c-maintenance",
      segment: "b2c",
      stage: 180,
      title: "B2C: Maintenance (H+180)",
      body: "Halo Kak {nama}, saya {sales} dari {toko}. Sudah 6 bulan nih sejak pembelian {produk}. Apakah perlu dibantu cleaning atau pengecekan rutin? Silakan mampir ke toko ya Kak.",
    },
    {
      id: "b2b-cek-kondisi",
      segment: "b2b",
      stage: 3,
      title: "B2B: Cek Unit (H+3)",
      body: "Halo Pak/Bu {nama} dari {perusahaan}, saya {sales} dari {toko}. Menindaklanjuti pengadaan {produk}, apakah unit sudah beroperasi dengan baik? Jika ada kendala administrasi atau teknis, segera kabari saya.",
    },
    {
      id: "b2b-followup",
      segment: "b2b",
      stage: 30,
      title: "B2B: Rutin (H+30)",
      body: "Halo Pak/Bu {nama} ({perusahaan}), saya {sales} dari {toko}. Hanya ingin memastikan unit {produk} tetap lancar digunakan. Kami siap mendukung jika ada kebutuhan unit baru atau maintenance berkala.",
    },
    {
      id: "b2b-project",
      segment: "b2b",
      stage: 90,
      title: "B2B: Project Update (H+90)",
      body: "Halo Pak/Bu {nama}, apa kabar {perusahaan}? Untuk unit {produk} yang kemarin, apakah ada rencana penambahan untuk project baru? Kami ada penawaran khusus untuk partner B2B bulan ini.",
    },
  ];
  return {
    profile: {
      salesName: "Qodir",
      storeName: "AGRES.ID Semarang",
      dailyTarget: 10,
      suggestedHour: 10,
      suggestedMinute: 0,
    },
    customers: [],
    projects: [],
    templates,
    selectedTemplate: 'b2c-cek-kondisi',
    lastBackupAt: null,
  };
}

function contactedOn(customer, day) {
  const matches = (iso) =>
    Boolean(iso) && Number.isFinite(Date.parse(iso)) && today(iso) === day;
  return (
    matches(customer.lastContactedAt) ||
    Boolean(customer.history?.some((entry) => matches(entry.date)))
  );
}

export function getDaily(state, date = new Date()) {
  const day = today(date);
  const done = [],
    queue = [];
  for (const customer of state.customers) {
    if (contactedOn(customer, day)) {
      done.push(customer);
    } else if (
      customer.status === "active" &&
      customer.nextFollowUpDate &&
      customer.nextFollowUpDate <= day
    ) {
      queue.push(customer);
    }
  }
  queue.sort((a, b) => a.nextFollowUpDate.localeCompare(b.nextFollowUpDate));
  return { done, queue, day };
}

// True only for a new confirmation. A repeated tap must not log or reschedule twice.
export function confirmContact(
  state,
  customerId,
  templateId,
  days,
  date = new Date(),
) {
  const customer = state.customers.find((c) => c.id === customerId);
  const day = today(date);
  if (
    !customer ||
    customer.status === "done" ||
    customer.status === "issue_hold" ||
    contactedOn(customer, day)
  )
    return false;
  if (days !== null && (!Number.isSafeInteger(days) || days < 1)) return false;
  const template = state.templates.find((t) => t.id === templateId);
  if (!template) return false;
  const timestamp = new Date(date).toISOString();
  if (days !== null) customer.nextFollowUpDate = addDays(day, days);
  customer.lastContactedAt = timestamp;
  if (days === null) customer.status = "done";
  (customer.history ??= []).push({
    date: timestamp,
    templateUsed: template.title,
  });
  return true;
}