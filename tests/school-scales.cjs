"use strict";
const assert=require("node:assert/strict");
global.window={PSY_CATALOG:[],PSY_FULL_METHODS:{},PSY_SIX_ART:{}};
require("../school-scales.js");
const {score}=window.PSY_SCHOOL_SCALES;
const list=Object.values(window.PSY_FULL_METHODS);assert.equal(list.length,11);
const full=(d,k)=>Array(d.n).fill(k);
const raw=(d,a)=>score(d,a).scales.map(s=>s.raw);
for(const d of list){
 assert.equal(new Set(d.scales.filter(s=>!s.total).flatMap(s=>s.items.map(Math.abs))).size,d.n);
 for(const s of d.scales)assert.ok(s.items.every(i=>i&&Math.abs(i)<=d.n));
 assert.equal(score(d,[]),null);
 for(const x of [undefined,null,"",false,NaN," ",-1,11,0.5]){
   const arr=full(d,d.pair?"А":d.first);arr[d.n-2]=x;
   assert.equal(score(d,arr),null);
 }
}
const [sch,life,climate,optim,pers,self,stress,cyrm,uvps,respons,berg]=list;
assert.deepEqual(raw(sch,[4,4,1,1,4,4,1,1,1,1,4,4]),[8,8,8,8,8,8,48]);
assert.deepEqual(raw(sch,[1,1,4,4,1,1,4,4,4,4,1,1]),[2,2,2,2,2,2,12]);
for(const [n,b] of [[12,"Низкий"],[31,"Низкий"],[32,"Средний"],[43,"Средний"],[44,"Высокий"],[48,"Высокий"]]){
 let a=[1,1,4,4,1,1,4,4,4,4,1,1];
 for(let i=12;i<n;i++)a[(i-12)%12]+=[1,1,-1,-1,1,1,-1,-1,-1,-1,1,1][(i-12)%12];
 assert.equal(score(sch,a).scales[6].band,b);
}
assert.deepEqual(raw(life,full(life,1)),[6,14,6,6,6]);
assert.deepEqual(raw(life,full(life,5)),[30,22,30,30,30]);
assert.deepEqual(raw(climate,full(climate,0)),[3,12,3,0,0,6]);
assert.deepEqual(raw(climate,full(climate,3)),[27,15,18,18,9,6]);
assert.deepEqual(raw(optim,Array.from("АББАББББАБББАБА")),[7,8,15]);
assert.deepEqual(raw(optim,Array.from("БААБААААБАААБАБ")),[0,0,0]);
assert.deepEqual(raw(pers,[1,2,3,1,2,3,1,2,3,1,2,3]),[4,8,12]);
assert.deepEqual(raw(self,[0,4,0,4,4,0,0,0,4]),[12,12,12,36]);
assert.deepEqual(raw(self,[4,0,4,0,0,4,4,4,0]),[0,0,0,0]);
const ev=full(stress,0);ev[1]=7;ev[48]=10;ev[56]=2;ev[57]=3;
assert.deepEqual(raw(stress,ev),[1,7,0,0,0,0,0,0,0,0,0,0,0,0,2,12,1,3]);
assert.deepEqual(raw(cyrm,full(cyrm,5)),[55,35,50,140]);
assert.deepEqual(raw(uvps,full(uvps,4)),[20,20,20,60,5]);
assert.deepEqual(raw(uvps,full(uvps,1)),[5,5,5,15,20]);
assert.equal(score(uvps,full(uvps,1)).caption.includes("14"),true);
assert.equal(score(respons,full(respons,5)).invalid,true);
assert.deepEqual(raw(respons,full(respons,1)),[6,4,3,3,4,20,4,3]);
const v=full(respons,5);v[1]=4;
assert.deepEqual(raw(respons,v),[30,20,15,15,20,100,20,14]);
assert.deepEqual(raw(berg,[1,2,3,4,5,5]),[20]);
console.log("All 11 keys passed.");
