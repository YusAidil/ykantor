'use strict';
// YKANTOR V2.8 — pertahankan validasi, mode dan kontrak per profil milik V1.
const base = require('./creative-core-v1');
const direction = {
 video: 'Edit Video | Petakan ucapan ke bukti di rekaman. Untuk tutorial, prioritaskan bagian layar yang dibahas, perbesar hanya area yang diketahui dan kembalikan konteks setelah aksi. Untuk wajah gunakan jeda ekspresi dan ruang kosong yang terverifikasi. Jika hanya ada transkrip, pilih framing konservatif. Jika mode sumber, hindari dekorasi tambahan. Jangan mengasumsikan dukungan WebGL di EditSaya.',
 motion: 'Motion Graphics | Pilih diagram untuk hubungan, simulasi untuk algoritma, atau tipografi untuk perubahan makna. Buat objek masuk, berubah, lalu menetap. Saat kode dibahas, sinkronkan baris aktif, nilai input, perubahan state dan hasil. Jangan mengarang angka. Untuk penampang atau rotasi, gunakan ruang 3D hanya bila kontrak, dependensi dan template episode mendukungnya.',
 animation: 'Animation Studio | Tentukan keinginan tokoh, hambatan, pilihan dan akibat. Tunjukkan perubahan lewat pose dan aksi properti. Rancang blocking dari siluet, titik kontak dan arah pandang. Gunakan pose diam untuk momen sadar. Pertahankan sumbu kamera, kontinuitas cahaya dan proporsi. Hindari gerakan berulang tanpa tujuan.'
};
const medium3d = '3D | Gunakan ruang nyata dengan ThreeCanvas dari @remotion/three, ukuran dari useVideoConfig, geometries dan material Three.js. Satu canvas. Atur perspektif dan jarak sesuai rasio. Pisahkan sendi pada group lokal, gunakan lintasan parabola untuk lompatan dan kunci telapak saat menapak. Beri key light, rim dan bayangan kontak sederhana. Hindari model eksternal, postprocessing berat dan shadow map besar. Gunakan frame/fps, tanpa useFrame berbasis delta, timer atau simulasi yang bergantung urutan. Uji frame acak, clipping, tekstur dan WebGL di render nyata. Jika 3D wajib dan runtime gagal, laporkan kendalanya sebelum mengganti medium.';
function creativeDirection(input) {
 const prior=base.creativeDirection(input);
 const {p,options={}}=input;
 const prof=p.type==='animation'?'animation':p.type==='episode'?'motion':'video';
 const pref=options.creative||p.data?.creative||p.creative||{};
 const medium=prof==='animation'?(pref.medium??'auto'):'auto';
 if(!['auto','2d','2.5d','3d'].includes(medium)) throw Error('Medium animasi tidak dikenal');
 const guide={
 auto:'Otomatis. Ikuti permintaan eksplisit dan tema aktif. Jika bebas, pilih 2D untuk bentuk grafis, 2.5D untuk kedalaman ilustrasi atau 3D untuk volume, rotasi dan interaksi ruang.',
 '2d':'2D. Gunakan ilustrasi datar dan sendi lokal tanpa WebGL.',
 '2.5d':'2.5D. Pisahkan bidang depan, tengah, belakang dengan parallax terukur tanpa WebGL.',
 '3d':'3D wajib. Buat bentuk bervolume, bukan gambar datar yang digeser.'
 };
 const lines=[
 prior.text.replace('Creative Core V1','Creative Core V2').replace(/# (Editing|Motion|Animation) Core V1/g,'# $1 Core V2'),
 '## Keputusan per adegan',
 'Analisis naskah dan audiens. Pilih ide visual yang menjelaskan perubahan terpenting. Jika memilih tema, pertahankan pola gerak dan desain aslinya. Jika medium wajib bertentangan dengan aturan tema, jelaskan konflik dan minta pilihan.',
 direction[prof],
 prof==='animation'?'Medium • '+guide[medium]:'',
 prof==='animation'&&['auto','3d'].includes(medium)?medium3d:'',
 'Susun rencana internal tiap beat berisi waktu, fokus awal, perubahan terlihat, alasan kamera, aset dan bunyi. Pertahankan satu motif yang berkembang sepanjang cerita. Buat kontras ritme antara persiapan, aksi dan hasil. Jika tidak ada perubahan informasi, tahan kamera.',
 'Cek hak pakai dan ID aset, utamakan aset terpasang. Jika aset kosong, buat bentuk melalui kode sesuai kontrak. Pasangkan SFX dengan frame kontak, sisakan ruang untuk narasi. Jangan mengarang audio. Uji pembuka, kontak, pergantian, akhir, baca teks dan kontinuitas suara. Keluarkan artefak sesuai kontrak dan laporkan tes yang benar-benar dijalankan.'
 ];
 return {...prior,text:lines.filter(Boolean).join('\n')};
}
module.exports={creativeDirection};