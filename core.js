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
    produk: customer.product,
    sales: profile.salesName,
    toko: profile.storeName,
    catatan: customer.notes,
  };
  return String(body ?? "").replace(
    /\{(nama|produk|sales|toko|catatan)\}/g,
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

export function makeInitialState() {
  const templates = [
    {
      id: "cek-kondisi",
      title: "Cek Kondisi (H+3)",
      body: "Halo Kak {nama}, saya {sales} dari {toko}. Bagaimana pengalaman pertama memakai {produk}? Kalau ada yang ingin ditanyakan, saya siap bantu ya, Kak.",
    },
    {
      id: "review",
      title: "Feedback & Review (H+14)",
      body: "Halo Kak {nama}, saya {sales} dari {toko}. Setelah dua minggu memakai {produk}, bagaimana kesannya? Kalau berkenan, Kakak juga bisa berbagi ulasan di Google Maps {toko}. Terima kasih, Kak!",
    },
    {
      id: "maintenance",
      title: "Maintenance (H+90)",
      body: "Halo Kak {nama}, saya {sales} dari {toko}. Apakah {produk} masih nyaman dipakai? Kalau Kakak perlu bantuan cleaning atau ingin konsultasi upgrade RAM dan SSD, silakan kabari saya ya.",
    },
  ];
  return {
    profile: {
      salesName: "Qodir",
      storeName: "AGRES.ID Semarang",
      dailyTarget: 10,
      cutoffHour: 15,
      cutoffMinute: 0,
    },
    customers: [],
    templates,
    selectedTemplate: templates[0].id,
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
    if (contactedOn(customer, day)) done.push(customer);
    else if (
      customer.status !== "completed" &&
      customer.nextFollowUpDate &&
      customer.nextFollowUpDate <= day
    )
      queue.push(customer);
  }
  queue.sort((a, b) => a.nextFollowUpDate.localeCompare(b.nextFollowUpDate));
  const { cutoffHour, cutoffMinute } = state.profile;
  const [hour, minute] = clock(date).split(":").map(Number);
  return {
    done,
    queue,
    cutoff:
      hour * 60 + minute >= Number(cutoffHour) * 60 + Number(cutoffMinute),
    day,
  };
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
    customer.status === "completed" ||
    contactedOn(customer, day)
  )
    return false;
  if (days !== null && (!Number.isSafeInteger(days) || days < 1)) return false;
  const template = state.templates.find((t) => t.id === templateId);
  if (!template) return false;
  const timestamp = new Date(date).toISOString();
  if (days !== null) customer.nextFollowUpDate = addDays(day, days);
  customer.status = days === null ? "completed" : "contacted_today";
  customer.lastContactedAt = timestamp;
  (customer.history ??= []).push({
    date: timestamp,
    templateUsed: template.title,
  });
  return true;
}
