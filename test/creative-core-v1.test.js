'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {buildAiPrompt}=require('../kantor/ai-prompt');
const {creativeDirection:creativeDirectionV1}=require('../kantor/creative-core-v1');
const theme={nama:'TemaUji',supportedModes:['video','motion','animation']};
function make(type,mode,extra={}){
 return buildAiPrompt({p:{type,name:'Tes',data:{}},info:{fps:30},theme,docs:['tema/template/tes.tsx'],options:{creative:{mode,brief:'cat air'}},...extra});
}
for(const [type,profile] of [['video','Editing'],['episode','Motion'],['animation','Animation']]){
 for(const mode of ['auto','theme','custom'])test(type+' '+mode,()=>{
  const a=make(type,mode);
  assert.equal(a,make(type,mode));
  assert.ok(a.includes('# '+profile+' Core V2'));
  assert.equal(a.match(/# (Editing|Motion|Animation) Core V2/g).length,1);
  assert.equal(a.includes('TemaUji'),mode==='theme');
  assert.equal(a.includes('tema/template/tes.tsx'),mode==='theme');
  assert.equal(a.includes('cat air'),mode==='custom');
 });
 test(type+' default',()=>{
  assert.ok(make(type,undefined,{options:{}}).includes('Pilih Tema'));
  assert.ok(make(type,undefined,{theme:null,options:{}}).includes(type==='video'?'Pertahankan rekaman':'Otomatis (AI)'));
 });
}
test('Creative Core V1 remains directly available',()=>{
 const result=creativeDirectionV1({p:{type:'animation'},options:{creative:{mode:'auto'}}});
 assert.match(result.text,/Creative Core V1/);
 assert.match(result.text,/# Animation Core V1/);
});
test('invalid',()=>{
 assert.throws(()=>make('episode','theme',{theme:null}),/Pilih tema/);
 assert.throws(()=>make('animation','theme',{theme:{supportedModes:['motion']}}),/kompatibel/);
 assert.throws(()=>make('animation','custom',{options:{creative:{mode:'custom'}}}),/arahan/);
});
test('redaction',()=>assert.ok(!make('animation','custom',{options:{creative:{mode:'custom',brief:'api_key="abcdefgh1234"'}}}).includes('abcdefgh1234')));
