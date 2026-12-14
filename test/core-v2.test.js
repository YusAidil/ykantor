'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const core=require('../kantor/creative-core-v2').creativeDirection;
for(const [type,label] of [['animation','Animation Studio'],['episode','Motion Graphics'],['kode','Edit Video']]){
 test(type+' routing',()=>{const c=core({p:{type},options:{creative:{mode:'auto'}},theme:{name:'OLD'}});assert.equal(c.useTheme,false);assert.ok(c.text.includes(label+' |'));assert.ok(c.text.includes('Creative Core V2'));assert.ok(!c.text.includes('OLD'));assert.equal(c.text.includes('ThreeCanvas'),type==='animation')});
}
for(const medium of ['2d','2.5d','3d','auto']){
 test('medium '+medium,()=>{let c=core({p:{type:'animation',data:{creative:{medium,mode:'custom',brief:'kolase'}}}});assert.ok(c.text.includes('kolase'));assert.equal(c.text.includes('ThreeCanvas'),['auto','3d'].includes(medium));if(medium==='3d')assert.ok(c.text.includes('3D wajib'))});
}
test('invalid',()=>{for(const creative of [{medium:'x'},{mode:'custom'},{mode:'theme'},{mode:'source'}]) assert.throws(()=>core({p:{type:'animation'},options:{creative}}))});
test('theme',()=>assert.equal(core({p:{type:'animation'},theme:{supportedModes:['animation']}}).useTheme,true));