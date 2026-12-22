import assert from 'node:assert';import {createRequire} from 'module';
const L=createRequire(import.meta.url)('../logic.js');
const st=amt=>({tx:[],recurring:[{status:'active',day:20,amt:11000,name:'x',match_key:'x'}],checks:[],settings:{balance:{amt,date:'2027-01-01'},transfer_est:12000,transfer_day:11,floor:1500}});
let g=L.goal(st(500),'2027-01-02');assert.equal(g.bal,1500);assert.equal(g.gap,0);
g=L.goal(st(0),'2027-01-02');assert.equal(g.gap,500);assert.equal(g.quiet,false);
g=L.goal(st(500),'2027-07-02');assert.equal(g.bal,-10500);assert.equal(g.quiet,true);assert.equal(L.forecast(st(500),'2027-07-02').below,true);
console.log('ok');
