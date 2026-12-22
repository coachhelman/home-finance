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
// מחזור, יתרה אחורה וסכום לפי קטגוריה
assert.equal(L.cycleStart('2026-12-22',11),'2026-12-11');assert.equal(L.cycleStart('2027-01-10',11),'2026-12-11');assert.equal(L.cycleStart('2027-01-11',11),'2027-01-11');
const b=st(1000,'2027-01-05',{o:{tx:[{kind:'expense',via:'bank',date:'2027-01-03',amt:200},{kind:'income',via:'bank',date:'2027-01-06',amt:50},{kind:'expense',via:'card',cat:'a',date:'2027-01-04',amt:30}]}});
assert.equal(L.balanceOn(b,'2027-01-05'),1000);assert.equal(L.balanceOn(b,'2027-01-02'),1200);assert.equal(L.balanceOn(b,'2027-01-06'),1050);
assert.deepEqual(L.catSpend(b.tx,'2027-01-04','2027-01-04'),{a:30});
const cy=L.cycles([{kind:'income',via:'bank',date:'2027-01-11',amt:100},{kind:'expense',via:'card',date:'2027-01-10',amt:40}],'2027-01-12',11,3);
assert.deepEqual(cy.map(c=>[c.m,c.inc,c.out,c.bank,c.card]),[['2027-01',100,0,true,false],['2026-12',0,40,false,true],['2026-11',0,0,false,false]]);assert.equal(cy[1].to,'2027-01-10');
const pc=L.pendingCard([{kind:'expense',via:'card',card:'1111',date:'2027-01-03',amt:10},{kind:'expense',via:'card',card:'2222',date:'2027-01-03',amt:5},{kind:'expense',via:'card',date:'2027-01-04',amt:1}]);
assert.deepEqual(pc.by,{'1111':10,'2222':5,'':1});assert.equal(pc.sum,16);
console.log('ok');
