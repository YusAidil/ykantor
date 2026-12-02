// Mengubah status satu agent di status.json (dibaca oleh dashboard kantor).
// Contoh: node set-status.js animator kerja "render 40%"
const fs = require("fs");
const path = require("path");

const AGEN = ["riset", "naskah", "animator", "admin", "pandu"];
const STATUS = ["nunggu", "antre", "siap", "kerja", "selesai", "error"];

const [agen, status, ...sisa] = process.argv.slice(2);
if (!AGEN.includes(agen) || !STATUS.includes(status)) {
  console.error("Pemakaian: node set-status.js <agen> <status> [pesan]");
  console.error("Agen  : " + AGEN.join(", "));
  console.error("Status: " + STATUS.join(", "));
  process.exit(1);
}

const file = path.join(__dirname, "status.json");
let data = {};
try {
  data = JSON.parse(fs.readFileSync(file, "utf8"));
} catch {}
data.agents = data.agents || {};
data.agents[agen] = { status, pesan: sisa.join(" ") };
data.diperbarui = new Date().toISOString();
fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
console.log(`${agen}: ${status}${sisa.length ? " - " + sisa.join(" ") : ""}`);
