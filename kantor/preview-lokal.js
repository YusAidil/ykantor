// Dimuat lewat NODE_OPTIONS saat preview dijalankan oleh dashboard.
// Remotion Studio selalu listen di semua antarmuka jaringan (:: / 0.0.0.0);
// ini memaksanya hanya di 127.0.0.1 agar preview tidak terbuka untuk perangkat lain di Wi-Fi.
const net = require("net");
const listenAsli = net.Server.prototype.listen;
net.Server.prototype.listen = function (...args) {
  const opsi = args[0];
  if (opsi && typeof opsi === "object" && (opsi.host === "::" || opsi.host === "0.0.0.0")) {
    args[0] = { ...opsi, host: "127.0.0.1" };
  }
  return listenAsli.apply(this, args);
};
