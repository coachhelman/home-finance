import assert from 'node:assert';import {createRequire} from 'module';
const L=createRequire(import.meta.url)('../logic.js');
const S=x=>({transfer_est:12000,transfer_day:11,floor:1500,...x});
const st=(amt,date,x={})=>({tx:[],recurring:[],checks:[],claims:[],events:[],settings:S({balance:{amt,date},...x.s}),...x.o});
// מדידה ביום שלפני ההעברה
let g=L.goal(st(1500,'2027-01-01'),'2027-01-02');assert.equal(g.on,'2027-01-10');assert.equal(g.bal,1500);assert.equal(g.gap,0);assert.equal(g.got,0);
assert.equal(L.goal(st(1000,'2027-01-01'),'2027-01-02').gap,500);
assert.equal(L.goal(st(0,'2027-01-01'),'2027-01-11').on,'2027-02-10');
assert.equal(L.goal(st(0,'2027-07-01'),'2027-07-02').quiet,true);
g=L.goal(st(0,'2027-01-01',{o:{tx:[{kind:'income',via:'bank',date:'2027-01-09',amt:12000,descr:'x'}]}}),'2027-01-12');assert.equal(g.got,12000);
// תזכורת מסמכים
const up=(day,s)=>L.alerts(st(5000,'2027-01-01',{s}),'2027-01-'+day).find(a=>a.id==='upload');
assert.equal(up('02'),undefined);assert.equal(up('03').push,true);assert.equal(up('04').push,false);assert.ok(up('25'));
assert.match(up('03',{cards:['1234','5678'],uploads:{'2027-01':['bank','1234']}}).body,/^חסר: כרטיס 5678$/);
assert.equal(up('03',{cards:['1234'],uploads:{'2027-01':['bank','1234']}}),undefined);
assert.match(up('03',{card_count:3,cards:['1234'],uploads:{'2027-01':['bank','1234']}}).body,/^חסר: עוד 2 כרטיסי אשראי$/);
// החזרים
const cl=(day,c)=>L.alerts(st(5000,'2027-01-01',{o:{claims:[{id:1,descr:'a',opened:'2027-01-01',...c}]}}),'2027-01-'+day).find(a=>a.id==='cl_1');
assert.equal(cl('14',{state:'todo'}),undefined);assert.equal(cl('15',{state:'todo'}).push,true);assert.equal(cl('22',{state:'todo'}).push,true);
assert.equal(cl('20',{state:'sent',sent_on:'2027-01-10'}),undefined);assert.ok(cl('24',{state:'sent',sent_on:'2027-01-10'}));
assert.equal(cl('30',{state:'received'}),undefined);
console.log('ok');
