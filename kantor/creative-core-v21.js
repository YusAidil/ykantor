'use strict';
const v2=require('./creative-core-v2');
function creativeDirection(input){
 const c=v2.creativeDirection(input);
 const a=input.p.type==='animation', m=input.p.type==='episode';
 const audio=[
 '## Audio yang dapat diputar',
 'Ikuti permintaan hening, tanpa musik, tanpa efek dan mute. Tanpa dialog berarti tidak ada percakapan, musik dan efek tetap boleh. Jangan mengarang rekaman atau narasi. Bila diminta suara, buat trek nyata di kode bila belum disediakan. Label Sfx, teks BZZT, komentar dan daftar cue saja tidak menghasilkan suara.',
 'Cek trek yang sudah diputar runtime, template dan aset. Jangan menggandakan. Untuk suara yang kurang, gunakan sintesis WAV deterministik atau data audio asli yang dibuat secara lokal lalu disematkan. Gunakan Audio dari remotion, volume sesuai mixer, Sequence bila perlu. Jangan gunakan jaringan, AudioContext, timer, placeholder Base64, atau impor tambahan. Pertahankan ekspor dan bentuk file menurut kontrak.',
 a?'Jika brief tidak mengatur audio, pilih SFX seperlunya untuk aksi penting dan musik jika sesuai. Baca AUDIO-KIT.md jika tersedia. Salin helper yang diperlukan ke AnimationProject.tsx, buat cue spesifik adegan. project.audio sudah dimainkan runner. Patuhi project.mixer.music, sfx dan master termasuk mute, volume dan fade. Ukur ukuran UTF-8 akhir di bawah 1 MiB.':'',
 m?'Gunakan waktu komposisi episode untuk cue. Sisakan ruang bagi voice-over, jangan ulang narasi yang sudah dimuat.':'',
 !a&&!m?'Di EditSaya.tsx periksa dulu bank SFX tema, PLAN, mixerTracks, helper gain, dan suara sumber. Gunakan jalur audio yang sudah disediakan template. Pertahankan preset dan ducking. Jangan menambah bunyi dekoratif dalam mode sumber tanpa diminta.':'',
 'Tinjau akhir tiap cue, sinkron dengan aksi dan hindari clipping. Bila memungkinkan render audio, ukur level, tes mute. Nyatakan mana yang dimainkan dan mana yang belum diuji. Jika audio wajib belum bisa dibuat, sebutkan kekurangannya.'
 ].filter(Boolean).join('\n');
 return {...c,text:c.text.replace(/^## Creative Core V2(?= )/m,'## Creative Core V2.1')+'\n'+audio};
}
module.exports={creativeDirection};