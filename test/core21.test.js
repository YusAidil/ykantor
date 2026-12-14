const test=require('node:test'),assert=require('node:assert/strict');
const {creativeDirection}=require('../kantor/creative-core-v21');
for(const type of ['edit','animation','episode'])test('Audio '+type,()=>{
 const c=creativeDirection({p:{type},options:{creative:{mode:'auto',medium:'3d'}}});
 assert.match(c.text,/Creative Core V2\.1/);assert.match(c.text,/Audio yang dapat diputar/);
 assert.equal(c.text.includes('AUDIO-KIT.md'),type==='animation');
 if(type==='animation')assert.match(c.text,/3D wajib/);
 if(type==='edit')assert.match(c.text,/mixerTracks/);
 assert.equal(c.useTheme,false);
});
test('tema',()=>assert.equal(creativeDirection({p:{type:'edit'},theme:{name:'Tema'}}).useTheme,true));