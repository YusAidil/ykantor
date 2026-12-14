# Suara mandiri untuk Animation Studio
Jika musik atau SFX perlu dibuat dan belum ada trek terkait, gabungkan kode di bawah ke file TSX tunggal. Gabungkan impor, tambahkan mixer dan audio opsional ke tipe project. Letakkan <YKSound project={project}/> di tingkat utama AnimationScene di luar Sequence. Tidak perlu mengunggah file audio. Ganti bank dan cues contoh sepenuhnya sesuai adegan, hitung waktu dalam detik absolut. Parameter ykTone adalah Hz awal, Hz akhir, durasi 0.01–5 detik, dan proporsi noise 0–1. Gunakan not berulang untuk frasa musik dan bunyi pendek untuk kontak. Jaga headroom. Jangan membuat ulang bank setiap frame, jangan gunakan narasi sintetis sebagai pengganti ucapan. Jika hening diminta, lewati bagian terkait. Jika ada trek kategori yang sama, helper menyerahkan kategori itu ke runner. Musik dan SFX tertanam ini mengikuti mixer, tidak muncul sebagai aset unggahan. Verifikasi durasi dan level hasil render bila memungkinkan.

```tsx
import React from 'react';
import {Audio,Sequence,useVideoConfig} from 'remotion';
type YKBus={volume?:number;muted?:boolean;fadeIn?:number;fadeOut?:number};
type YKKind='music'|'sfx';
type YKMix=Partial<Record<YKKind|'master',YKBus>>;
const yk64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function ykTone(hz:number,endHz:number,seconds:number,noise=0){
 const rate=22050,n=Math.floor(Math.max(.01,Math.min(5,seconds))*rate);
 const b=new Uint8Array(44+n*2),v=new DataView(b.buffer);
 const put=(i:number,s:string)=>{for(let j=0;j<s.length;j++)b[i+j]=s.charCodeAt(j)};
 put(0,'RIFF');v.setUint32(4,36+2*n,true);put(8,'WAVEfmt ');v.setUint32(16,16,true);
 v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,2*rate,true);
 v.setUint16(32,2,true);v.setUint16(34,16,true);put(36,'data');v.setUint32(40,2*n,true);
 let seed=97,s='data:audio/wav;base64,';
 for(let i=0;i<n;i++){
  const t=i/rate,u=i/n,phase=2*Math.PI*t*(hz+(endHz-hz)*u/2);
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const z=(1-noise)*Math.sin(phase)+noise*(seed/2147483648-1);
  v.setInt16(44+2*i,Math.round(23000*z*Math.min(1,t/.003)*(1-u)**2),true);
 }
 for(let i=0;i<b.length;i+=3){
  const k=(b[i]<<16)|(b[i+1]<<8)|b[i+2];
  s+=yk64[k>>>18]+yk64[(k>>>12)&63]+(i+1<b.length?yk64[(k>>>6)&63]:'=')+(i+2<b.length?yk64[k&63]:'=');
 }
 return s;
}
// Buat bank suara sekali di luar komponen.
const bank={tap:ykTone(500,170,.09,.42),ding:ykTone(1050,1050,.48),do:ykTone(523,523,.32),mi:ykTone(659,659,.32),sol:ykTone(784,784,.45)};
const cues:[number,YKKind,keyof typeof bank,number][]=[
 [0,'music','do',.16],[.25,'music','mi',.16],[.5,'music','sol',.16],[1,'sfx','tap',.45],[1.3,'sfx','ding',.29]
];
function YKSound({project}:{project:{mixer?:YKMix;audio?:Array<{kind:string}>}}){
 const {fps,durationInFrames:N}=useVideoConfig();
 function gain(bus:YKBus|undefined,f:number){
  const a=bus?.fadeIn??0,b=bus?.fadeOut??0;
  return bus?.muted?0:Math.max(0,bus?.volume??1)*Math.min(1,a>0?f/(fps*a):1,b>0?(N-f)/(fps*b):1);
 }
 return <>{cues.map(([time,k,id,level],i)=>{
  const from=Math.round(time*fps);
  if(from<0||from>=N||project.audio?.some(a=>a.kind===k))return null;
  return <Sequence key={i} from={from} layout="none"><Audio src={bank[id]} volume={f=>Math.min(1,level*gain(project.mixer?.[k],f+from)*gain(project.mixer?.master,f+from))}/></Sequence>
 })}</>
}
```
