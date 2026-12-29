import assert from 'node:assert';import {createRequire} from 'module';
const L=createRequire(import.meta.url)('../logic.js');
const T=['tx','rules'],at='2026-12-30T08:00:00Z',cur={tx:[{id:'a'},{id:'new'}],rules:[]};
const p=L.restorePlan({at,settings:{floor:1},tx:[{id:'a'},{id:'gone'}],rules:[{id:'r'}]},cur,T);
assert.deepEqual(p,{drop:{tx:['new'],rules:[]},rows:3,dropped:1});
// קובץ לא שלם אסור שימחק כלום
for(const bad of [null,[],{},{at,settings:{},tx:[]},{at,tx:[],rules:[]},{settings:{},tx:[],rules:[]},{at,settings:{},tx:[{}],rules:[]}])assert.equal(L.restorePlan(bad,cur,T),null);
console.log('restore ok');
