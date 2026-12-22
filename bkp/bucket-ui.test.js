'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),E=require('./bucket-engine'),R=require('./calculator-report');
// Anchor the current-age estimate to the October fixtures.
E.defaults.startMonth='2026-10';
class Node{
 constructor(id){this.id=id;this.value='';this.innerHTML='';this.textContent='';this.listeners={};this.attrs={};this.dataset={};}
 get value(){return this._value;}set value(n){this._value=String(n);}
 setAttribute(k,v){this.attrs[k]=v;}addEventListener(k,fn){this.listeners[k]=fn;}replaceChildren(){this.innerHTML='';}reset(){for(const id of ['eventName','eventAmount'])get(id).value='';get('eventYear').value='5';get('eventMonth').value='1';get('eventBasis').value='today';}
}
const nodes=new Map([...fs.readFileSync('bucket-plan.html','utf8').matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Node(m[1])]));
const get=id=>{assert.ok(nodes.has(id),'Missing '+id);return nodes.get(id);},saved=new Map([['intimetec-custom-plan-v1','keep-custom'],['intimetec-freedom-v1','keep-freedom'],['corpus-survival-v1','keep-survival'],['InTimeTec-investment-planner-v2','keep-growth']]);let chart,download;
let pendingTick=null;
const context=vm.createContext({setTimeout(fn,delay){pendingTick={fn,delay};return 1;},clearTimeout(){pendingTick=null;},BucketPlanner:E,CalculatorReport:{...R,download(html,kind,currency){download={html,kind,currency};}},ChartHover:{attach(host,data){chart=data;}},localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)},document:{getElementById:get,querySelectorAll:()=>[]}});
get('extraWithdrawalPanel').hidden=true;
const source=fs.readFileSync('bucket-plan.js','utf8');vm.runInContext(source,context);
const submit=()=>get('bucketForm').listeners.submit({preventDefault(){}}),set=(key,value)=>get('b-'+key).value=String(value),read=()=>JSON.parse(saved.get('intimetec-bucket-preview-v1'));
assert.equal(get('bucketError').textContent,'');assert.ok(get('bucketCards').innerHTML.includes('Living costs'));assert.ok(get('bucketCards').innerHTML.includes('Emergency reserve'));assert.ok(get('bucketCards').innerHTML.includes('Long-term growth'));assert.equal(chart.points.length,421);assert.equal(chart.currency,'INR');
const counts=id=>(get(id).innerHTML.match(/<tr>/g)||[]).length;
assert.equal(counts('bucketTableRows'),35);get('bucketMonthly').onclick();assert.equal(counts('bucketTableRows'),420);assert.equal(get('bucketMonthly').attrs['aria-pressed'],'true');
get('eventName').value='<img src=x onerror=alert(1)>';get('eventAmount').value='500000';get('eventYear').value='5';get('eventMonth').value='1';get('eventBasis').value='today';get('emergencyForm').listeners.submit({preventDefault(){}});
assert.equal(get('eventError').textContent,'');assert.equal(read().events.length,1);assert.ok(get('bucketEvents').innerHTML.includes('&lt;img'));assert.ok(!get('bucketEvents').innerHTML.includes('<img'));assert.ok(get('transferRows').innerHTML.includes('Emergency expense'));
set('currency','USD');get('b-currency').onchange();assert.equal(chart.currency,'USD');assert.equal(read().events.length,1);assert.equal(read().settings.corpus,E.defaults.corpus);
get('bucketReport').onclick();assert.equal(download.kind,'buckets');assert.equal(download.currency,'USD');assert.ok(download.html.includes('Complete monthly schedule'));assert.ok(download.html.includes('Saved emergency expenses'));assert.ok(!download.html.includes('<img src=x'));
const snapshot=JSON.parse(download.html.match(/<script id="money-planner-calculation-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);assert.equal(snapshot.calculator,'buckets');assert.equal(snapshot.events.length,1);assert.deepEqual(snapshot.results,E.project(read().settings,read().events));
set('endAge',62);set('shockPercent',0);submit();assert.equal(get('bucketError').textContent,'');assert.ok(get('bucketEvents').innerHTML.includes('Outside this plan'));assert.equal(read().events.length,1);
set('monthly','');submit();assert.equal(get('bucketReport').disabled,true);assert.equal(get('bucketCards').innerHTML,'');assert.equal(get('bucketTableRows').innerHTML,'');assert.ok(get('bucketError').textContent.includes('monthly spending'));
get('bucketReset').onclick();assert.deepEqual(read().settings,E.defaults);assert.equal(read().events.length,0);assert.equal(get('bucketError').textContent,'');assert.equal(get('bucketReport').disabled,false);
set('corpus',100000);submit();assert.ok(get('allocationSummary').innerHTML.includes('more to fully fund'));assert.ok(get('bucketOutcome').innerHTML.includes('First unpaid withdrawal'));assert.ok(get('bucketOutcome').className.includes('shortfall'));
get('bucketReset').onclick();set('shockPercent',30);set('shockYear',1);submit();assert.ok(get('bucketOutcome').innerHTML.includes('30% one-off equity fall'));assert.ok(E.project(read().settings).rows[0].shock<0);
for(const [key,value] of [['intimetec-custom-plan-v1','keep-custom'],['intimetec-freedom-v1','keep-freedom'],['corpus-survival-v1','keep-survival'],['InTimeTec-investment-planner-v2','keep-growth']])assert.equal(saved.get(key),value);
saved.set('intimetec-bucket-preview-v1','{invalid');vm.runInContext(source,context);assert.deepEqual(read().settings,E.defaults);
assert.ok(fs.readFileSync('index.html','utf8').includes('class="choice bucket-choice" href="bucket-plan.html"'));assert.ok(fs.readFileSync('bucket-plan.html','utf8').includes('class="back-to-planners" href="index.html"'));
// Inspect ₹70k withdrawals and a new, inflated five-year reserve after a complete year.
get('bucketReset').onclick();set('startMonth','2026-10');set('monthly',70000);set('spendingReturn',0);set('emergencyReturn',0);set('equityReturn',0);submit();
const initial=E.project(read().settings),amounts=()=>[...get('bucketCards').innerHTML.matchAll(/class="bucket-value">([^<]+)/g)].map(m=>m[1]),money0=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
const selectedDate=()=>{
 const [mon,year]=get('bucketTimelineLabel').textContent.split(' ');
 return year+'-'+String('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').indexOf(mon)+1).padStart(2,'0');
};
function goTo(date){
 const offset=E.monthIndex(date)-E.monthIndex(read().settings.startMonth);
 while(selectedDate().slice(0,4)<date.slice(0,4)){assert.equal(get('bucketNextYear').disabled,false);get('bucketNextYear').onclick();}
 while(selectedDate().slice(0,4)>date.slice(0,4)){assert.equal(get('bucketPrevYear').disabled,false);get('bucketPrevYear').onclick();}
 get('bucketMonths').listeners.click({target:{closest:()=>({dataset:{planMonth:String(offset)}})}});
}
assert.equal(amounts()[0],money0(initial.rows[0].spending));
assert.ok(get('bucketMonthSummary').innerHTML.includes(money0(initial.rows[0].total)));
assert.ok(get('bucketMonthLedger').innerHTML.includes('−'));
goTo('2027-10');assert.match(get('bucketTimelineLabel').attrs.title,/1 year 1 month of 35 years/);assert.equal(amounts()[0],money0(initial.rows[12].spending));
assert.equal(amounts()[0],money0(E.spendingTarget(initial.openingSettings,12)-initial.openingSettings.monthly*1.05));assert.ok(get('rollingWindow').textContent.includes('Nov 2027'));assert.equal(counts('fiveYearRows'),6);
get('bucketReport').onclick();const explored=JSON.parse(download.html.match(/<script id="money-planner-calculation-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);assert.equal(explored.inspection.date,'2027-10');assert.equal(explored.inspection.phase,'withdrawal');assert.equal(explored.inspection.nextSpendingIndex,13);assert.ok(download.html.includes('Rolling five-year spending window'));
goTo('2026-10');get('bucketNextRefill').onclick();assert.equal(selectedDate(),'2027-10');assert.ok(get('bucketMonthLedger').innerHTML.includes('Scheduled refill'));
get('bucketNext').onclick();assert.equal(selectedDate(),'2027-11');

get('bucketReset').onclick();assert.equal(selectedDate(),E.defaults.startMonth);
// The ledger shows annual returns only at the plan anniversary.
set('startMonth','2026-10');submit();
assert.ok(!get('bucketMonthLedger').innerHTML.includes('returns applied'));
goTo('2026-12');assert.ok(!get('bucketMonthLedger').innerHTML.includes('returns applied'));
goTo('2027-09');assert.ok(get('bucketMonthLedger').innerHTML.includes('Year end · returns applied'));

get('bucketReport').onclick();assert.ok(download.html.includes('average of the 12 monthly balances'));assert.ok(!download.html.includes('Annual returns compound monthly'));
goTo('2027-10');assert.ok(!get('bucketMonthLedger').innerHTML.includes('returns applied'));
// Per-bucket histories reconcile each monthly and yearly opening / cash flow / closing.
set('shockPercent',30);set('shockYear',2);submit();
get('eventName').value='History medical expense';get('eventAmount').value='25000';get('eventYear').value='2';get('eventMonth').value='6';get('eventBasis').value='future';get('emergencyForm').listeners.submit({preventDefault(){}});
const clickData=(id,dataset)=>get(id).listeners.click({target:{closest:()=>({dataset})}});
clickData('bucketCards',{historyOpen:'spending'});assert.equal(get('bucketHistory').hidden,false);
assert.equal((get('bucketHistoryRows').innerHTML.match(/<tr\b/g)||[]).length,420);assert.ok(get('bucketHistoryTitle').textContent.includes('Living costs'));
assert.ok(get('bucketCards').innerHTML.includes('aria-label="View Bucket 01 transaction history"'));
assert.ok(get('bucketHistoryRows').innerHTML.includes('Year-end return · Sep 2027'));
assert.ok(get('bucketHistoryRows').innerHTML.includes('Scheduled refill · Oct 2027'));
const cells=()=>[...get('bucketHistoryRows').innerHTML.matchAll(/<tr[^>]*>[\s\S]*?<\/th>([\s\S]*?)<\/tr>/g)].map(row=>[...row[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(cell=>Number(cell[1].replace(/<[^>]*>/g,'').replace(/−/g,'-').replace(/—/g,'0').replace(/[^\d.\-]/g,''))));
for(const key of ['spending','emergency','equity']){
 clickData('bucketHistoryTabs',{historyBucket:key});
 for(const yearly of [false,true]){
  get(yearly?'bucketHistoryYearly':'bucketHistoryMonthly').onclick();assert.equal((get('bucketHistoryRows').innerHTML.match(/<tr\b/g)||[]).length,yearly?35:420);
  const projected=E.project(read().settings,read().events),displayed=cells();
  displayed.forEach((values,i)=>{assert.equal(values.length,7);const [opening,incoming,outgoing,withdrawals,market,returns,closing]=values;assert.ok(Math.abs(opening+incoming+outgoing+withdrawals+market+returns-closing)<.04);assert.ok(Math.abs(closing-(yearly?projected.years:projected.rows)[i][key])<.01);});
 }
 if(key==='equity')assert.ok(get('bucketHistoryRows').innerHTML.includes('Market fall'));
 if(key==='emergency')assert.ok(get('bucketHistoryRows').innerHTML.includes('Emergency expense'));
}
clickData('bucketHistoryRows',{historyMonth:'11'});assert.equal(selectedDate(),'2027-09');assert.ok(get('bucketHistoryDetails').innerHTML.includes('Year end · returns applied'));

assert.ok(get('bucketHistoryStatus').textContent.includes('Sep 2027'));
get('bucketHistoryClose').onclick();assert.equal(get('bucketHistory').hidden,true);
clickData('bucketCards',{historyOpen:'emergency'});set('monthly','');submit();assert.equal(get('bucketHistory').hidden,true);
get('bucketReset').onclick();assert.equal(get('bucketHistory').hidden,false);
// Longer intervals persist and the history marks the actual refill month.
clickData('bucketHistoryTabs',{historyBucket:'spending'});
for(const years of [2,3,4,5]){
 set('startMonth','2026-10');set('refillMonths',years*12);submit();
 assert.equal(get('bucketError').textContent,'');assert.equal(read().settings.refillMonths,years*12);
 assert.ok(get('refillRule').textContent.includes('every '+years+' years'));
 goTo('2026-10');get('bucketNextRefill').onclick();
 assert.equal(selectedDate(),(2026+years)+'-10');assert.ok(get('bucketMonthLedger').innerHTML.includes('Scheduled refill'));
 assert.ok(get('bucketHistoryRows').innerHTML.includes('Scheduled refill · Oct '+(2026+years)));
}
get('bucketReport').onclick();assert.ok(download.html.includes('5 years'));
// Refill animation uses the exact scheduled-review phase, not later emergency transfers.
get('bucketReset').onclick();set('startMonth','2026-10');set('refillMonths',24);submit();
const refillPlan=E.project(read().settings),refillRow=refillPlan.rows[24],reviewIndex=refillRow.phases.findIndex(p=>p.key==='review'),pre=refillRow.phases[reviewIndex-1],post=refillRow.phases[reviewIndex];
assert.ok(get('refillDate').textContent.includes('Oct 2028'));
for(const value of [pre.equity,post.equity,post.spending-pre.spending,post.spending,post.emergency])assert.ok(get('refillDiagram').innerHTML.includes(money0(value)));
assert.ok(get('refillDiagram').innerHTML.includes('refill-stream spending active'));
assert.equal(get('refillDiagram').dataset.live,'false');
goTo('2028-09');
get('bucketPlay').onclick();
assert.equal(get('refillMotion').attrs['aria-pressed'],'true');
assert.equal(pendingTick.delay,2400); // Monthly withdrawal, then annual returns.
pendingTick.fn();
assert.equal(selectedDate(),'2028-10');
assert.equal(get('refillDiagram').dataset.live,'true');
assert.equal(pendingTick.delay,2400);
assert.ok(get('bucketMonthLedger').innerHTML.includes('Scheduled refill'));
get('refillMotion').onclick();
assert.equal(pendingTick,null);
assert.equal(get('bucketPlay').attrs['aria-pressed'],'false');
assert.equal(get('refillDiagram').dataset.paused,'true');
get('refillMotion').onclick();
assert.equal(get('refillDiagram').dataset.paused,'false');
pendingTick.fn();
assert.equal(selectedDate(),'2028-11');
assert.equal(get('refillDiagram').dataset.live,'false');
get('bucketPlay').onclick();
assert.equal(pendingTick,null);
get('refillInspect').onclick();assert.equal(selectedDate(),'2030-10');
goTo('2061-09');assert.equal(get('refillInspect').disabled,true);assert.equal(get('refillDiagram').innerHTML,'');assert.ok(get('refillDate').textContent.includes('No more'));
get('bucketReset').onclick();set('corpus',0);submit();assert.ok(get('refillDiagram').innerHTML.includes('No funds available'));assert.ok(get('refillVisualStatus').textContent.includes('targets still short'));
set('monthly',0);set('emergency',0);submit();assert.ok(get('refillDiagram').innerHTML.includes('No transfer needed'));assert.ok(get('refillVisualStatus').textContent.includes('no money moved'));
set('monthly','');submit();assert.equal(get('refillDiagram').innerHTML,'');assert.equal(get('refillInspect').disabled,true);
// Direct Bucket 2 entry preserves regular SWP, exposes refill choice and opens its ledger.
get('bucketReset').onclick();set('startMonth','2026-10');set('refillMonths',24);submit();
assert.equal((get('bucketCards').innerHTML.match(/data-extra-withdrawal=/g)||[]).length,1);
clickData('bucketCards',{extraWithdrawal:'true'});assert.equal(get('extraWithdrawalPanel').hidden,false);assert.equal(get('extraDate').value,'2026-10');assert.equal(get('extraRefill').value,'scheduled');
const saveExtra=()=>get('extraWithdrawalForm').listeners.submit({preventDefault(){}});
get('extraReason').value='Home repair <script>';get('extraAmount').value=25000;get('extraDate').value='2027-03';saveExtra();
assert.equal(get('extraWithdrawalError').textContent,'');assert.equal(read().events.length,1);assert.equal(read().events[0].month,6);assert.equal(read().events[0].refill,'scheduled');assert.equal(read().events[0].inflate,false);assert.equal(read().settings.monthly,E.defaults.monthly);
assert.equal(selectedDate(),'2027-03');assert.ok(get('bucketHistoryTitle').textContent.includes('Emergency reserve'));assert.ok(get('bucketMonthLedger').innerHTML.includes('extra withdrawal paid'));assert.ok(get('bucketEvents').innerHTML.includes('&lt;script&gt;'));assert.ok(get('bucketEvents').innerHTML.includes('Refill at next review'));
assert.ok(!E.project(read().settings,read().events).rows[5].phases.some(p=>p.key==='emergencyRefill'));
get('bucketReport').onclick();assert.ok(download.html.includes('At next scheduled review'));assert.ok(download.html.includes('Home repair &lt;script&gt;'));
get('extraReason').value='Second expense';get('extraAmount').value=10000;get('extraDate').value='2027-04';get('extraRefill').value='immediate';saveExtra();assert.equal(read().events[1].refill,'immediate');assert.equal(read().events.length,2);
get('extraDate').value='1900-01';saveExtra();assert.ok(get('extraWithdrawalError').textContent.includes('within your plan'));assert.equal(read().events.length,2);
clickData('bucketEvents',{removeEvent:'0'});assert.equal(read().events.length,1);assert.equal(read().events[0].name,'Second expense');
get('extraWithdrawalClose').onclick();assert.equal(get('extraWithdrawalPanel').hidden,true);
get('bucketReset').onclick();assert.equal(get('extraWithdrawalPanel').hidden,true);assert.equal(get('extraWithdrawalSaved').textContent,'');
set('startMonth','2035-01');
set('monthly',30000);
for(const [amount,formatted] of [[10100000,'₹1,01,00,000'],[8000000,'₹80,00,000']]){
 set('corpus',amount);
 get('bucketForm').listeners.input();
 assert.equal(get('bucketError').textContent,'');
 assert.ok(get('allocationSummary').innerHTML.includes('<strong class="plan-figure">'+formatted+'</strong>'));
 assert.equal(chart.points[0].rows[3][1],amount);
 assert.equal(read().settings.corpus,amount);
}
set('startMonth',E.monthKey(E.defaults.priceMonth,60));
set('corpus',20000000);
set('inflation',5);
get('bucketForm').listeners.input();
assert.ok(get('allocationSummary').innerHTML.includes('₹1,56,70,523'));
assert.equal(chart.points[0].rows[3][1],20000000);
set('inflation',0);
get('bucketForm').listeners.input();
assert.ok(get('allocationSummary').innerHTML.includes('₹2,00,00,000'));
set('startMonth',E.defaults.priceMonth);
get('bucketForm').listeners.input();
assert.ok(get('allocationSummary').innerHTML.includes('Today’s value'));
set('startMonth','2030-10');submit();
assert.equal((get('bucketMonths').innerHTML.match(/<button/g)||[]).length,3);
assert.equal(get('bucketPrevYear').disabled,true);
clickData('bucketMonths',{planMonth:'2'});
assert.equal(selectedDate(),'2030-12');
get('bucketNext').onclick();
assert.equal(selectedDate(),'2031-01');

assert.equal((get('bucketMonths').innerHTML.match(/<button/g)||[]).length,12);
get('bucketPrevYear').onclick();
assert.equal(selectedDate(),'2030-10');
get('bucketNextYear').onclick();
assert.equal(selectedDate(),'2031-01');
get('bucketReset').onclick();
set('age',35);set('endAge',90);set('monthly',1000);set('inflation',0);
set('spendingReturn',0);set('emergency',50000);set('corpus',15000);submit();
assert.match(get('allocationSummary').innerHTML,/First shortfall.*Age 36 \+ 3 months/);
assert.match(get('allocationSummary').innerHTML,/1 year 3 months \/ 55 years/);
assert.match(get('allocationSummary').innerHTML,/coverage-pie/);
set('startMonth','2027-12');submit();
assert.equal(get('bucketStartAge').textContent,'≈ 36 yr 2 mo');
assert.equal(get('bucketDuration').textContent,'≈ 53 yr 10 mo');
assert.equal(E.project(read().settings).months,646);
set('startMonth',E.defaults.startMonth);
set('corpus',10000000);get('bucketForm').listeners.input();
assert.match(get('allocationSummary').innerHTML,/Covered to.*✓ Age 90/);
assert.match(get('allocationSummary').innerHTML,/55 years \/ 55 years/);
get('bucketSlider').value=2;get('bucketSlider').oninput();
assert.equal(selectedDate(),E.monthKey(read().settings.startMonth,2));
assert.ok(get('bucketCards').innerHTML.includes('withdrawn'));
console.log('Bucket preview UI passed: isolated storage/reset, reactive allocation, chart amounts, monthly/yearly schedules, emergency escaping/preservation, currency units, reports, invalid/stale results and market-fall scenario.');
