"use strict";
// Run with node tests/school-print-scoring.cjs. No sessions or saved rows.
const assert=require("node:assert/strict");
global.window={PSY_FULL_METHODS:{}};
global.document={createElement:()=>({}),head:{append(){}},addEventListener(){}};
for(const module of ["phillips","wcq-norms-2026","cdi-norms-2026","semester-2026","williams-capb"])require("../method-"+module+".js");
const {PSY_PHILLIPS:ph,PSY_SEMESTER_2026:sem,PSY_CAPB:cap,PSY_CDI_NORMS_2026:cdi}=window;
const vector=(n,f)=>Array.from({length:n},(_,i)=>f(i+1));
const filled=(n,v)=>vector(n,()=>v);
function missing(score,complete,extra=[]){
 for(let i=0;i<complete.length;i++){
  for(const x of [undefined,null,""," ",false,NaN,...extra]){
   const copy=complete.slice();copy[i]=x;
   assert.equal(score(copy),null,"Invalid answer accepted at "+(i+1));
  }
 }
}
function byItem(score,base,flip,groups){
 for(let i=1;i<=base.length;i++){
  const answers=base.slice();answers[i-1]=flip(answers[i-1]);
  const result=score(answers);
  assert.deepEqual(result.scales.map(s=>s.raw),groups.map(g=>Number(g.includes(i))),"Check item "+i);
 }
}
// Phillips, 58 positions. Checked against the school questionnaire (pp. 4-6)
// and the factor lists in the Kostina edition. Each position is tested alone.
const matches=vector(58,q=>[11,20,22,24,25,30,35,36,38,39,41,43,44].includes(q)?"yes":"no");
const reverse=x=>x==="yes"?"no":"yes";
const scorePh=a=>ph.score(null,a);
assert.notEqual(ph.topics[10],ph.topics[15]);
assert.equal(scorePh(matches).raw,0);
assert.equal(scorePh(matches.map(reverse)).raw,58);
for(const n of [29,30,43,44]){
 const z=scorePh(matches.map((v,i)=>i<n?reverse(v):v));
 assert.equal(z.percent>50,n>=30);
 assert.equal(z.percent>75,n>=44);
}
byItem(scorePh,matches,reverse,[
 [2,4,7,12,16,21,23,26,28,46,47,48,49,50,51,52,53,54,55,56,57,58],
 [5,10,15,20,24,30,33,36,39,42,44],[1,3,6,11,17,19,25,29,32,35,38,41,43],
 [27,31,34,37,40,45],[2,7,12,16,21,26],[3,8,13,17,22],[9,14,18,23,28],[2,6,11,32,35,41,44,47]
]);
missing(scorePh,matches,["0",0]);
// WCQ-50. Raw sums only. No age or sex is assigned to fill missing details.
const wcq=(a,row={})=>sem.score({id:"lazarus-wcq50"},a,row);
byItem(wcq,filled(50,0),()=>1,[
 [2,3,13,21,26,37],[8,9,11,16,32,35],[6,10,27,34,44,49,50],[4,14,17,24,33,36],
 [5,19,22,42],[7,12,25,31,38,41,46,47],[1,20,30,39,40,43],[15,18,23,28,29,45,48]
]);
assert.deepEqual(wcq(filled(50,3)).scales.map(s=>s.raw),[18,18,21,18,12,24,18,21]);
for(const row of [{ageYears:16},{sex:"m"},{ageYears:61,sex:"f"},{ageYears:11,sex:"f"}])
 assert.ok(wcq(filled(50,0),row).scales.every(s=>s.tScore===null));
for(const ageYears of [12,13])assert.ok(wcq(filled(50,1),{ageYears,sex:"m"}).scales.every(s=>s.referenceOnly));
missing(wcq,filled(50,0),[-1,4,1.5]);
// A different order of the four scales must never change their ranges.
for(const eysenckVersion of ["block","interleaved"]){
 const score=a=>sem.score({id:"eysenck-40"},a,{eysenckVersion});
 const groups=[[],[],[],[]];
 for(let i=0;i<40;i++)groups[eysenckVersion==="block"?Math.floor(i/10):i%4].push(i+1);
 byItem(score,filled(40,0),()=>1,groups);
 assert.deepEqual(score(filled(40,2)).scales.map(s=>s.raw),[20,20,20,20]);
 missing(score,filled(40,0),[-1,3]);
}
// CDI takes coded values, not the ordinal of the selected statement.
const scoreCDI=a=>sem.score({id:"cdi-27"},a,{});
for(const x of [0,1,2]){
 const answers=filled(27,x);
 assert.equal(scoreCDI(answers).raw,27*x);
 assert.equal(cdi.scaleScores(answers).reduce((sum,s)=>sum+s.raw,0),27*x);
}
assert.equal(cdi.statements.length,27);
for(const row of cdi.statements)assert.deepEqual(row.map(x=>x[1]).sort(),[0,1,2]);
missing(scoreCDI,filled(27,0),[-1,3]);
missing(cdi.scaleScores,filled(27,0),[-1,3]);
// CAP II. Tunik, 2003, p. 25 (key), pp. 50-51 (points). Codes are
// column positions. A non-keyed response and an omission are distinct.
for(const mode of ["words","one","zero"]){
 for(const i of [1,2,3,4])assert.equal(cap.decode(cap.encode(i,mode),mode),i);
}
const capKey=vector(50,i=>[4,5,8,9,14,17,20,22,24,28,29,32,34,39,41,48].includes(i)?3:1);
assert.deepEqual(cap.score(capKey).scales.map(s=>s.raw),[26,24,26,24]);
assert.equal(cap.score(capKey).raw,100);
assert.equal(cap.score(capKey.map(v=>4-v)).raw,50);
assert.equal(cap.score(filled(50,2)).raw,50);
assert.equal(cap.score(filled(50,4)).raw,-50);
missing(cap.score,capKey,[0,5]);
console.log("Passed: Phillips, WCQ, both Eysenck orders, CDI raw scores and CAP II.");
