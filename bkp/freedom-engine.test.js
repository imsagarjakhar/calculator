'use strict';
const assert=require('node:assert/strict'),E=require('./freedom-engine'),Life=require('./life-events');
const near=(a,b)=>assert.ok(Math.abs(a-b)<=Math.max(1e-6,Math.abs(b)*1e-9),`${a} != ${b}`);
const annual=(q)=>(q**12-1)*100;
const basic=extra=>({...E.defaults,age:30,endAge:40,salary:2000,expenses:1000,monthlyInvestment:1000,investmentGrowth:0,corpus:0,retirementExpense:1000,expectedReturn:annual(1.01),inflation:0,buffer:0,...extra});
const event=(extra={})=>({name:'College',amount:6000,year:1,month:6,enabled:true,inflate:false,...extra});
let a=basic(),o=E.project(a);const hit=Math.ceil(Math.log(2)/Math.log(1.01));assert.equal(o.freedomMonth,hit);near(o.requiredToday,100000);assert.ok(o.incomeAtFreedom>=o.monthlyNeedAtFreedom-1e-6);near(o.shortfall,0);assert.equal(o.rows[hit].investment,0);assert.ok(o.rows[hit].living>0);
o=E.project(basic({corpus:100000,monthlyInvestment:0}));assert.equal(o.freedomMonth,0);near(o.balance,100000);near(o.incomeNow,1000);
// The income pot maintains its purchasing power under the assumed constant return.
o=E.project(basic({corpus:201000,monthlyInvestment:0,inflation:annual(1.005)}));assert.equal(o.freedomMonth,0);near(o.requiredToday,201000);near(o.balance,201000*1.005**120);near(o.incomeAtFreedom,1005);
const reserve=6000/1.01**6;o=E.project(basic({corpus:100000+reserve,monthlyInvestment:0}),[event()]);assert.equal(o.freedomMonth,0);near(o.rows[5].balance,100000);near(o.balance,100000);near(o.incomeAtFreedom,1000);
o=E.project(basic(),[event()]);assert.ok(o.freedomMonth>hit);near(o.shortfall,0);
o=E.project(basic({retirementExpense:0,monthlyInvestment:100}),[event()]);assert.equal(o.freedomMonth,null);assert.ok(o.shortfall>0,'Unpaid expenses cannot disappear after their scheduled month');
o=E.project(basic({retirementExpense:0,monthlyInvestment:0}));assert.equal(o.freedomMonth,0);
for(const rate of [-5,0,5]){o=E.project(basic({expectedReturn:rate,inflation:5,corpus:1e10}));assert.equal(o.freedomMonth,null);assert.equal(o.incomePossible,false);assert.equal(o.requiredToday,Infinity);near(o.incomeNow,0);}
o=E.project(basic({monthlyInvestment:0}));assert.equal(o.freedomMonth,null);near(o.working[60].balance,0);
const highSalary=E.project(basic({salary:200000}));assert.equal(highSalary.freedomMonth,hit);near(highSalary.working[60].balance,E.project(basic()).working[60].balance);
o=E.project(basic({monthlyInvestment:1500}));assert.equal(o.budgetGap,500);near(o.rows[0].investment,1500,'Entered SIP is projected; salary is only an explicit current-budget check');
o=E.project(basic({retirementExpense:1e9,monthlyInvestment:100,investmentGrowth:20}));near(o.rows[11].investment,100);near(o.rows[12].investment,120);
o=E.project(basic({buffer:50}));assert.ok(o.freedomMonth>hit);
o=E.project(basic({minCorpus:200000}));assert.ok(o.freedomMonth>hit);near(o.atFreedom.required,200000);
o=E.project(basic(),[event({enabled:false}),event({year:15})]);assert.ok(o.freedomMonth>hit);assert.equal(o.laterEvents,1);
near(o.requiredToday,100000+6000/1.01**174);
const lateCosts=[event({year:20,month:1,amount:1000000,inflate:true}),event({year:22,month:1,amount:6000000,inflate:true})];
for(const incomeMode of ['spending','corpus']){
 const plan=basic({incomeMode,corpus:0,monthlyInvestment:150000,expectedReturn:10,inflation:5,retirementExpense:10000});
 const early=E.project(plan,lateCosts),extended=E.project({...plan,endAge:60},lateCosts);
 near(early.eventReserveToday,1000000*(1.05/1.10)**(229/12)+6000000*(1.05/1.10)**(253/12));
 assert.equal(early.includedEvents,2);assert.equal(early.laterEvents,2);
 assert.ok(early.freedomMonth>E.project(plan).freedomMonth);
 assert.equal(early.freedomMonth,extended.freedomMonth);
 near(early.requiredToday,extended.requiredToday);
 near(early.balance,extended.rows[119].balance);
 assert.equal(early.rows.filter(r=>r.event).length,0);
 assert.equal(extended.rows.filter(r=>r.event).length,2);
}
const boundary=E.project(basic(),[event({year:10,month:12}),event({year:11,month:1})]);
near(boundary.rows.at(-1).event,6000);near(boundary.laterReserve,6000/1.01);

// Independent accumulation and discounted cash-flow sums with an explicit terminal income pot.
let seed=10;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/2**32;};
for(let i=0;i<50;i++){
 a=basic({corpus:random()*100000,monthlyInvestment:500+random()*2500,retirementExpense:100+random()*2000,expectedReturn:6+random()*9,inflation:random()*5,investmentGrowth:random()*8,buffer:random()*25,minCorpus:random()*30000});
 const events=[event({amount:1000,inflate:true}),event({year:4,month:3,amount:7000})],n=120,q=(1+a.expectedReturn/100)**(1/12),inf=(1+a.inflation/100)**(1/12);
 const due=m=>events.filter(e=>Life.monthIndex(e)===m).reduce((sum,e)=>sum+e.amount*(e.inflate?inf**m:1),0);
 const need=m=>{
  let pv=0;for(let k=m+1;k<=n;k++)pv+=(a.retirementExpense*inf**k+due(k))/q**(k-m);
  pv+=(a.retirementExpense*inf**(n+1)/(q-inf))/q**(n-m);
  return Math.max(pv*(1+a.buffer/100),a.minCorpus*inf**m);
 };
 let balance=a.corpus,missed=0,first=balance>=need(0)?0:null,atTarget;
 o=E.project(a,events);near(o.requiredToday,need(0));
 for(let m=1;m<=n;m++){
  const sip=a.monthlyInvestment*(1+a.investmentGrowth/100)**Math.floor((m-1)/12),funds=balance*q+sip;
  missed+=Math.max(0,due(m)-funds);balance=Math.max(0,funds-due(m));near(o.working[m].balance,balance);
  if(first===null&&m<n&&missed<1e-7&&balance>=need(m))first=m;
  if(m===60)atTarget=balance;
 }
 assert.equal(o.freedomMonth,first);near(o.working[60].balance,atTarget);near(o.working[60].required,need(60));
 if(first!==null){near(o.shortfall,0);assert.ok(o.incomeAtFreedom>=o.monthlyNeedAtFreedom-1e-5);}
 let previous=a.corpus;
 for(const row of o.rows){near(row.growth,previous*(q-1));near(row.balance,Math.max(0,previous+row.growth+row.investment-row.living-row.event));if(row.retired)assert.equal(row.investment,0);else near(row.living,0);previous=row.balance;}
 for(const changed of [{...a,expectedReturn:a.expectedReturn-2},{...a,inflation:a.inflation+1}]){const stress=E.project(changed,events);if(first===null)assert.equal(stress.freedomMonth,null);else assert.ok(stress.freedomMonth===null||stress.freedomMonth>=first);}
}
const legacy=basic();delete legacy.monthlyInvestment;delete legacy.investmentGrowth;delete legacy.expectedReturn;legacy.salaryGrowth=5;legacy.beforeReturn=12;legacy.afterReturn=8;
const migrated=E.migrate(legacy);assert.equal(migrated.monthlyInvestment,1000);assert.equal(migrated.investmentGrowth,5);assert.equal(migrated.expectedReturn,8);assert.deepEqual(E.migrate(basic({monthlyInvestment:0})),basic({monthlyInvestment:0}));
for(const bad of [{age:0},{endAge:30},{expectedReturn:Infinity},{inflation:-1},{currency:'<img>'},{age:30.5},{monthlyInvestment:-1},{investmentGrowth:31}])assert.throws(()=>E.project(basic(bad)));
assert.throws(()=>E.project(basic(),[event({amount:-1})]));const original=basic();E.project(original);assert.deepEqual(original,basic());
console.log('Financial freedom passed: ongoing monthly income, inflation-linked principal, event reserves, first crossing, SIP-only accumulation, budget separation, 50 independent cash-flow/PV scenarios, sensitivity, saved plans and impossible-income cases.');

// Corpus-based withdrawal mode: calculated age, monthly percentage and cash-flow conservation.
let corpusPlan=basic({incomeMode:'corpus',age:30,endAge:40,corpus:1200000,monthlyInvestment:0,expectedReturn:0,inflation:0,withdrawalRate:3});
let corpusResult=E.project(corpusPlan);near(corpusResult.withdrawalIncome,3000);near(corpusResult.balance,840000);assert.equal(corpusResult.freedomMonth,0);
for(const pct of [2,3,4.25,6]){const result=E.project({...corpusPlan,withdrawalRate:pct});near(result.withdrawalIncome,1200000*pct/1200);let previous=corpusPlan.corpus;for(const row of result.rows){near(row.balance,Math.max(0,previous+row.growth+row.investment-row.living-row.event));previous=row.balance;}}
const delayed=E.project({...corpusPlan,retirementExpense:3150,monthlyInvestment:1000});near(delayed.atFreedom.balance,1260000);near(delayed.withdrawalIncome,3150);assert.equal(delayed.rows[59].investment,1000);assert.equal(delayed.rows[60].investment,0);
const stressed=E.project({...corpusPlan,withdrawalRate:6,inflation:20});assert.ok(stressed.firstShortfallMonth!==null);assert.ok(stressed.shortfall>0);
for(const withdrawalRate of [1,6.1,NaN,Infinity])assert.throws(()=>E.project({...corpusPlan,withdrawalRate}));
const oldPlan=basic();delete oldPlan.withdrawalRate;delete oldPlan.incomeMode;const restored=E.migrate(oldPlan);assert.equal(restored.incomeMode,'spending');assert.equal(restored.withdrawalRate,3);
console.log('Corpus-based income passed: 2–6% limits, default 3%, calculated age, inflation, depletion, conservation and legacy migration.');

assert.equal(delayed.freedomMonth,60);
assert.equal(E.project({...corpusPlan,targetAge:38}).freedomMonth,0);
assert.equal(E.project({...corpusPlan,retirementExpense:3150}).freedomMonth,null);
assert.equal(E.project({...corpusPlan,retirementExpense:3150,monthlyInvestment:2000}).freedomMonth,30);
assert.equal(E.project({...corpusPlan,retirementExpense:3150,monthlyInvestment:1000,corpus:1259000}).freedomMonth,1);
assert.equal(E.project({...corpusPlan,retirementExpense:3000,inflation:6}).freedomMonth,null);
assert.equal(E.project({...corpusPlan,retirementExpense:3000,buffer:10}).freedomMonth,null);

// Finite expense coverage and independent earlier retirement alternatives.
const finite=basic({incomeMode:'expenses',corpus:600000,monthlyInvestment:10000,retirementExpense:10000,expectedReturn:0});
const projection=E.project(finite);
assert.equal(projection.freedomMonth,30);
near(projection.balance,0);
assert.deepEqual(E.earlierOptions(projection,15),{month:15,extraSip:20000,lumpSum:300000});
assert.equal(E.earlierOptions(projection,0).extraSip,null);
assert.equal(E.project({...finite,corpus:1200000}).freedomMonth,0);
for(const rate of [-2,0,5,9]){
 const settings={...finite,corpus:0,expectedReturn:rate,inflation:5,investmentGrowth:6,buffer:10};
 const costs=[event({month:1,amount:500000}),event({year:4,inflate:true}),event({year:20,amount:50000})];
 const p=E.project(settings,costs),options=E.earlierOptions(p,20);
 const lump=E.project({...settings,corpus:options.lumpSum},costs);
 assert.ok(lump.freedomMonth!==null&&lump.freedomMonth<=20);
 let value=0;
 for(let i=0;i<20;i++){
  value=value*(1+rate/100)**(1/12)+settings.monthlyInvestment*1.06**Math.floor(i/12)+options.extraSip-p.rows[i].event;
  assert.ok(value>=-1e-6);
 }
 assert.ok(value>=p.working[20].required-1e-6);
}

// Independently discount each payment and run the retirement cash flows forward.
{
 const settings=basic({incomeMode:'expenses',endAge:100,retirementExpense:30000,corpus:5800000,
  monthlyInvestment:0,expectedReturn:12,inflation:5});
 // Synthetic expense matching the displayed total, due at month 49.
 const costs=[event({year:5,month:1,amount:927091})];
 const plan=E.project(settings,costs);
 let living=0;
 for(let month=1;month<=840;month++)living+=30000*(1.05/1.12)**(month/12);
 const reserve=927091/1.12**(49/12);
 near(plan.livingReserveToday,living);
 near(plan.eventReserveToday,reserve);
 near(plan.requiredToday,living+reserve);
 assert.equal(Math.round(plan.requiredToday),6086006);
 assert.equal(plan.freedomMonth,10);
 assert.equal(Math.round(plan.atFreedom.balance),6374454);
 assert.equal(Math.round(plan.monthlyNeedAtFreedom),31372);
 function remaining(start,workMonths){
  let balance=start;
  for(let m=1;m<=840;m++){
   balance*=1.12**(1/12);
   if(m===49)balance-=927091;
   if(m>workMonths)balance-=30000*1.05**(m/12);
   if(balance<0)return balance;
  }
  return balance;
 }
 assert.ok(remaining(5800000,9)<0);
 assert.ok(remaining(5800000,10)>0);
 assert.ok(remaining(Math.floor(plan.requiredToday),0)<0);
 assert.ok(remaining(Math.ceil(plan.requiredToday),0)>0);
 const padded=E.project({...settings,buffer:10,minCorpus:7000000},costs);
 near(padded.requiredToday,7000000);
 near(E.project({...settings,buffer:10},costs).requiredToday,(living+reserve)*1.1);
}

// No growth and 6% annual withdrawals fund exactly 200 monthly payments.
{
 const settings=basic({incomeMode:'corpus',corpus:1200000,expectedReturn:0,inflation:0,
   withdrawalRate:6,retirementExpense:10000,endAge:100,monthlyInvestment:100000});
 const p=E.project(settings);
 assert.ok(p.freedomMonth>0);
 assert.equal(E.withdrawalDuration(p),200);
 assert.equal(E.withdrawalDuration(E.project({...settings,monthlyInvestment:0})),200);
 assert.equal(E.withdrawalDuration(E.project({...settings,corpus:0})),0);
 assert.equal(E.withdrawalDuration(E.project({...settings,endAge:40})),120);
 const earlyCost=E.project(settings,[event({amount:600000,year:2})]);
 assert.equal(earlyCost.incomeNow,3000);
 assert.equal(E.withdrawalDuration(earlyCost),200);
}
