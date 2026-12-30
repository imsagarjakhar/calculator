(function(){

 'use strict';

 const E=FinancialFreedom,$=id=>document.getElementById(id),KEY='intimetec-freedom-v1';

 const labels={age:'current age',salary:'take-home salary',expenses:'working expenses',monthlyInvestment:'monthly investment',investmentGrowth:'annual investment increase',corpus:'available investments',retirementExpense:'retirement spending',endAge:'planning end age',expectedReturn:'expected annual return',inflation:'inflation',buffer:'buffer',minCorpus:'minimum corpus',withdrawalRate:'annual withdrawal rate'};

 const fresh={...E.defaults,incomeMode:'expenses',endAge:100};

 let current=null,editor=null,migrationMessage='',investmentView='yearly';

 const money=(n,currency)=>(typeof compactINR==='function'&&compactINR(n,currency))||new Intl.NumberFormat(currency==='INR'?'en-IN':'en-US',{style:'currency',currency,maximumFractionDigits:0}).format(n);

 const ageLabel=(a,m)=>'Age '+(a.age+Math.floor(m/12))+(m%12?' + '+m%12+' mo':'');


 const amounts=['monthlyInvestment','corpus','retirementExpense','minCorpus','salary','expenses'];
 function amountValue(value){
  return /^(?:\d+|\d{1,3}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(value)?value.replaceAll(',',''):value.includes(',')?'NaN':value;
 }
 function groupAmount(field){
  const raw=amountValue(field.value.trim());
  if(!/^\d+(?:\.\d+)?$/.test(raw))return;
  const [whole,fraction]=raw.split('.');
  if(Number(whole)>1e15)return;
  field.value=Number(whole).toLocaleString($('f-currency').value==='INR'?'en-IN':'en-US')+(fraction?'.'+fraction:'');
 }
 for(const key of amounts){
  const field=$('f-'+key);
  field.addEventListener('focus',()=>{if(amountValue(field.value)!=='NaN')field.value=amountValue(field.value);field.select();});
  field.addEventListener('blur',()=>groupAmount(field));
 }
 let comparisonMonth=null,chosenByUser=false;
 function resetComparison(){comparisonMonth=null;chosenByUser=false;}
 function restore(a){resetComparison();for(const key of Object.keys(E.defaults))$('f-'+key).value=a[key];$('returnSlider').value=a.expectedReturn;}

 function read(){

  const a={currency:$('f-currency').value,incomeMode:$('f-incomeMode').value};

  for(const [key,[min,max]] of Object.entries(E.ranges)){

   const input=$('f-'+key),n=input.value.trim()===''?(['salary','expenses','monthlyInvestment'].includes(key)?0:NaN):Number(amounts.includes(key)?amountValue(input.value.trim()):input.value),bad=!Number.isFinite(n)||n<min||n>max||(['age','endAge'].includes(key)&&!Number.isInteger(n));

   input.setAttribute('aria-invalid',String(bad));if(bad)throw new Error('Enter '+labels[key]+' between '+min.toLocaleString()+' and '+max.toLocaleString()+(['age','endAge'].includes(key)?' in whole years.':'.'));a[key]=n;

  }

  return E.validate(a);

 }

 function renderChart(o,a){

  const w=1000,h=320,l=100,r=20,t=24,b=42,requiredPoints=(o.freedomMonth===null?o.path.slice(0,-1):o.path.slice(0,o.freedomMonth+1)).filter(p=>Number.isFinite(p.required)),max=Math.max(1,...o.path.map(p=>p.balance),...requiredPoints.map(p=>p.required))*1.08;

  const x=index=>l+(w-l-r)*index/o.months,y=value=>h-b-(h-t-b)*value/max;

  let svg='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Projected investments and required freedom capital by age"><title>Financial freedom projection through age '+a.endAge+'</title>';

  for(let i=0;i<=4;i++){const value=max*i/4;svg+='<line x1="'+l+'" y1="'+y(value)+'" x2="'+(w-r)+'" y2="'+y(value)+'" stroke="#24485c"/><text x="'+(l-10)+'" y="'+(y(value)+4)+'" text-anchor="end" fill="#b0c3cf" font-size="12">'+new Intl.NumberFormat(a.currency==='INR'?'en-IN':'en',{notation:'compact',maximumFractionDigits:1}).format(value)+'</text>';}

  for(let i=0;i<=5;i++){const index=Math.round(o.months*i/5);svg+='<text x="'+x(index)+'" y="'+(h-12)+'" text-anchor="middle" fill="#b0c3cf" font-size="12">Age '+(a.age+index/12).toFixed(0)+'</text>';}

  const line=(points,key)=>points.map((p,i)=>(i?'L':'M')+x(p.index).toFixed(2)+' '+y(p[key]).toFixed(2)).join(' ');

  svg+='<path d="'+line(o.path,'balance')+'" fill="none" stroke="#2bdbb0" stroke-width="3"/><path d="'+line(requiredPoints,'required')+'" fill="none" stroke="#ffce96" stroke-width="2" stroke-dasharray="6 4"/>';

  if(o.freedomMonth!==null)svg+='<circle cx="'+x(o.freedomMonth)+'" cy="'+y(o.atFreedom.balance)+'" r="5" fill="#2bdbb0"/>';

  svg+='</svg><div class="freedom-chart-legend"><span>Investments · SIP stops at freedom</span><span>Capital needed for monthly income · until freedom</span></div><p class="helper">Hover, tap, or use arrow keys on the chart for full amounts. New investments stop at freedom; the chart runs through age '+a.endAge+'. The target line stops at freedom. A smooth projection does not model market volatility.</p>';

  $('freedomChart').innerHTML=svg;

  if(typeof ChartHover!=='undefined')ChartHover.attach($('freedomChart'),{currency:a.currency,top:t,bottom:h-b,points:o.path.map(p=>({x:x(p.index),ys:[y(p.balance)],title:ageLabel(a,p.index)+(o.freedomMonth!==null&&p.index>o.freedomMonth?' · After work':''),rows:[['Projected investments',p.balance],...(p.index<o.months&&Number.isFinite(p.required)&&(o.freedomMonth===null||p.index<=o.freedomMonth)?[['Capital needed to stop work',p.required]]:[])]}))});

 }

 let scheduleYear=1;
 function renderInvestmentSchedule(o,a){
  const monthly=investmentView==='monthly',yearCount=o.years.length;
  scheduleYear=Math.max(1,Math.min(yearCount,scheduleYear));
  const start=(scheduleYear-1)*12;
  const formatter=new Intl.NumberFormat(a.currency==='INR'?'en-IN':'en-US',{style:'currency',currency:a.currency,minimumFractionDigits:2,maximumFractionDigits:2});
  const format=n=>formatter.format(n);
  $('investmentMonthly').setAttribute('aria-pressed',String(monthly));
  $('investmentYearly').setAttribute('aria-pressed',String(!monthly));
  $('scheduleYearControls').hidden=!monthly;
  if(monthly){
   $('scheduleYear').innerHTML=o.years.map(r=>'<option value="'+r.year+'">Year '+r.year+' · Age '+r.age+'</option>').join('');
   $('scheduleYear').value=scheduleYear;
   $('previousPlanYear').disabled=scheduleYear===1;
   $('nextPlanYear').disabled=scheduleYear===yearCount;
  }
  const unpaid=o.shortfall>.005;
  const headers=[monthly?'Month':'Plan year',monthly?'Stage':'Monthly SIP',monthly?'Invested':'Invested this year','Total SIP to date','Living costs','Life events','Growth / loss',...(unpaid?['Unpaid costs']:[]),'Closing balance'];
  $('investmentScheduleHead').innerHTML='<tr>'+headers.map(title=>'<th scope="col">'+title+'</th>').join('')+'</tr>';
  const data=monthly?o.rows.slice(start,start+12):o.years;
  let total=monthly?o.rows.slice(0,start).reduce((sum,r)=>sum+r.investment,0):0;
  $('investmentScheduleRows').innerHTML=data.map(r=>{
   total+=r.investment;
   const label=monthly?'Month '+(r.index-start)+'<small>'+ageLabel(a,r.index)+'</small>':
    '<button type="button" data-plan-year="'+r.year+'" aria-label="View months for year '+r.year+'">Year '+r.year+' ›</button><small>Age '+r.age+'</small>';
   const sip=o.rows[monthly?r.index-1:(r.year-1)*12].investment;
   const stage=monthly?(r.retired?'Retired':'Working'):format(sip)+'<small>'+(r.retiredMonths===12?'Retired':(12-r.retiredMonths)+' working'+(r.retiredMonths?' · '+r.retiredMonths+' retired':'')+' mo')+'</small>';
   const amounts=[r.investment,total,r.living,r.event,r.growth,...(unpaid?[r.shortfall]:[]),r.balance];
   return '<tr><th scope="row">'+label+'</th><td>'+stage+'</td>'+amounts.map(value=>'<td>'+format(value)+'</td>').join('')+'</tr>';
  }).join('');
  $('investmentScheduleNote').textContent=monthly?'Year '+scheduleYear+' · Ages shown at month end.':'Select a year to see its months. Ages shown at year start.';
  $('investmentScheduleTotal').textContent='Total new investments · '+format(o.rows.reduce((sum,r)=>sum+r.investment,0))+' · Excludes starting savings and returns.';
 }
 function switchSchedule(view,year=scheduleYear){
  if(!current)return;
  investmentView=view;scheduleYear=year;
  renderInvestmentSchedule(current.o,current.a);
  const box=$('investmentScheduleTable').parentElement;
  if(box){
   box.scrollLeft=0;
   box.scrollTop=0;
   if(view==='yearly'){
    const row=$('investmentScheduleRows').rows[scheduleYear-1];
    box.scrollTop=Math.max(0,row.getBoundingClientRect().top-box.getBoundingClientRect().top-$('investmentScheduleHead').offsetHeight);
   }
  }
 }
 $('investmentScheduleRows').addEventListener('click',e=>{
  const button=e.target.closest('[data-plan-year]');
  if(button){switchSchedule('monthly',Number(button.dataset.planYear));$('scheduleYear').focus({preventScroll:true});}
 });
 $('scheduleYear').onchange=()=>switchSchedule('monthly',Number($('scheduleYear').value));
 $('previousPlanYear').onclick=()=>switchSchedule('monthly',scheduleYear-1);
 $('nextPlanYear').onclick=()=>switchSchedule('monthly',scheduleYear+1);
 function duration(months){
  const years=Math.floor(months/12),rest=months%12;
  return [years?years+(years===1?' year':' years'):'',rest?rest+(rest===1?' month':' months'):''].filter(Boolean).join(' ');
 }
 function compareEarlier(){
  if(!current||current.a.incomeMode!=='expenses')return;
  const {o,a}=current,slider=$('earlierMonth'),n=Number(slider.value);
  const {extraSip,lumpSum}=E.earlierOptions(o,n),m=value=>money(value,a.currency);
  const label=n===0?'Today':ageLabel(a,n);
  $('earlierAge').textContent=label;
  slider.setAttribute('aria-valuetext',label);
  if(lumpSum===0){
   const timing=n===o.freedomMonth?'This is your earliest projected retirement age.':
    'Your plan already reaches its target '+duration(n-o.freedomMonth)+' earlier, at '+ageLabel(a,o.freedomMonth)+'.';
   $('earlierAmounts').innerHTML='<div><span>Extra investment needed for '+label+'</span><strong>'+m(0)+'</strong><small>'+timing+'</small></div>';
   return;
  }
  $('earlierAmounts').innerHTML=(n?'<div><span>Extra fixed monthly SIP</span><strong>'+m(extraSip)+'</strong><small>For '+duration(n)+'</small></div><b>or</b>':'')+
   '<div><span>Extra lump sum today</span><strong>'+m(lumpSum)+'</strong><small>One-time investment</small></div>';
 }
 $('earlierMonth').addEventListener('input',()=>{
  chosenByUser=true;
  comparisonMonth=Number($('earlierMonth').value);
  compareEarlier();
 });
 function targetRing(o){
  const total=o.requiredToday, ratio=total?Math.min(1,o.settings.corpus/total):1;
  const percent=!Number.isFinite(total)?'—':ratio<1&&ratio>=0.9995?'>99.9%':Number((ratio*100).toFixed(1))+'%';
  return '<div class="fund-ring"><svg viewBox="0 0 100 100" aria-hidden="true">'+
   '<circle cx="50" cy="50" r="43"/><circle cx="50" cy="50" r="43" pathLength="100" stroke-dasharray="'+ratio*100+' 100" transform="rotate(-90 50 50)"/></svg>'+
   '<b>'+percent+'<small>funded</small></b></div>';
 }
 function gapLabel(o){
  if(!Number.isFinite(o.requiredToday))return 'No finite target';
  if(o.freedomMonth===0)return 'Target met';
  return money(Math.ceil(Math.max(0,o.requiredToday-o.settings.corpus-1e-7)),o.settings.currency)+' more';
 }
 function estimateLabel(o){
  return o.freedomMonth===null?'Not reached by age '+o.settings.endAge:ageLabel(o.settings,o.freedomMonth);
 }
 function progressCard(o,m){
  const a=o.settings,n=o.freedomMonth;
  const title=n===0&&a.incomeMode==='expenses'?'Already financially independent':estimateLabel(o);
  const wait=n===null?'Review your assumptions':n===0?'Starting today':'In '+duration(n);
  const stat=(label,value)=>'<div><span>'+label+'</span><strong>'+m(value)+'</strong></div>';
  return '<div class="fund-banner"><div><span>Projected retirement age</span><div class="freedom-value">'+title+'</div><small>'+wait+'</small></div>'+
   '<div class="fund-target">'+targetRing(o)+'<div><span>To retire today</span><b>'+gapLabel(o)+'</b></div></div></div>'+
   '<div class="fire-metrics fund-stats">'+stat('Savings today',a.corpus)+stat('Needed today',o.requiredToday)+
   (n!==null?stat('At retirement',o.atFreedom.balance)+stat('First month’s expenses',o.monthlyNeedAtFreedom):
    stat('Balance at age '+a.endAge,o.balance)+stat('Monthly expenses today',a.retirementExpense))+'</div>';
 }
 // The switch only selects a projection for this dialog. Saved events stay untouched.
 function showBreakdown(){
  if(!current)return;
  const {a,o}=current,without=o.includedEvents?E.project(a):o;
  const toggle=$('includeFuture'),dialog=$('retirementCost');
  toggle.checked=o.includedEvents>0;
  toggle.disabled=!o.includedEvents;
  $('impactHint').textContent=o.includedEvents?o.includedEvents+' active · Preview only':'No active expenses';
  const m=value=>Number.isFinite(value)?money(value,a.currency):'No finite target';
  const line=(label,value)=>'<dt>'+label+'</dt><dd>'+m(value)+'</dd>';
  function refresh(){
   const plan=toggle.checked?o:without;
   const living=plan.livingReserveToday,events=plan.eventReserveToday;
   const cushion=a.buffer?(living+events)*a.buffer/100:0;
   const floorIncrease=Math.max(0,a.minCorpus-(living+events+cushion));
   const costLabel=a.incomeMode==='expenses'?'Living costs through age '+a.endAge:
    a.incomeMode==='corpus'?'Income at '+a.withdrawalRate+'% withdrawal':'Inflation-linked income';
   $('breakdownAssumptions').textContent=assumptionsLabel(a);
   $('popupTarget').innerHTML=targetRing(plan)+'<div><span>To retire today</span><b>'+gapLabel(plan)+'</b></div>';
   $('retirementCostRows').innerHTML=line(costLabel,living)+line('Future expense reserve',events)+
    (cushion?line('Extra cushion ('+a.buffer+'%)',cushion):'')+
    (floorIncrease?line('Increase to meet minimum',floorIncrease):'')+
    line('Needed today',plan.requiredToday)+line('Savings today',a.corpus);
   const base=without.freedomMonth,next=o.freedomMonth;
   const change=base===null||next===null?'':next===base?'Same age':duration(Math.abs(next-base))+(toggle.checked?' later':' earlier');
   $('impactAge').innerHTML='<span>Projected retirement</span><b>'+estimateLabel(plan)+'</b>'+
    (o.includedEvents?'<small>'+(toggle.checked?'Without expenses · '+estimateLabel(without):'With expenses · '+estimateLabel(o))+(change?' · '+change:'')+'</small>':'');
  }
  toggle.onchange=refresh;
  refresh();
  $('tab-breakdown').click();
  dialog.showModal();
 }
 if(typeof scope!=='undefined'){
  $('explainFreedom').onclick=showBreakdown;
  // Keep the guide accessible in the static page before the calculator loads.
  $('estimateGuide').append($('estimateMethod'));
 }
 function assumptionsLabel(a){
  return 'Through age '+a.endAge+' · '+a.expectedReturn+'% return · '+a.inflation+'% inflation';
 }
 function renderExpenses(o,a){
  const n=o.freedomMonth,now=n===0;
  $('freedomOutput').innerHTML=progressCard(o,value=>money(value,a.currency))+
   (typeof scope==='undefined'?'<p class="helper">'+assumptionsLabel(a)+'</p>':'');
  $('earlierCard').hidden=now;
  if(now)return;
  // Keep the comparison date available even when the plan now funds it.
  const slider=$('earlierMonth'),lastEarlier=(n??o.months)-1;
  const suggested=n===null?60:n>72?n-60:Math.floor(n/2);
  const target=Math.min(comparisonMonth??Math.min(lastEarlier,suggested),o.months-1);
  const limit=Math.max(lastEarlier,target);
  slider.max=limit;
  slider.value=target;
  slider.hidden=!limit;
  $('earlierTitle').textContent=n===null?'Choose a retirement date':limit?'Compare retirement dates':'Retire today';
  compareEarlier();
 }
 // One sentence for people who only want the answer; every figure comes from o.
 function renderPlain(o,a){
  const plain=typeof scope!=='undefined'&&$('freedomPlain');
  if(!plain)return;
  const m=value=>money(value,a.currency),n=o.freedomMonth;
  const lasts=$('freedomNextLasts'),grow=$('freedomNextGrow');
  if(lasts)lasts.hidden=!(a.retirementExpense>0&&n!==null);
  if(grow)grow.hidden=!(a.retirementExpense>0&&n===null);
  if(!(a.retirementExpense>0)){plain.textContent='Enter your monthly retirement spending to see a result.';return;}
  const need=a.incomeMode==='corpus'?'for a '+a.withdrawalRate+'% yearly withdrawal to cover '+m(a.retirementExpense)+' a month':
   a.incomeMode==='spending'?'to pay '+m(a.retirementExpense)+' a month and keep pace with inflation':
   'to cover '+m(a.retirementExpense)+' a month until age '+a.endAge;
  const assumed='At '+a.expectedReturn+'% return and '+a.inflation+'% inflation, your savings ';
  plain.textContent=assumed+(n===null?'do not become enough '+need+' (today’s prices) by age '+a.endAge+'.':
   (n===0?'today are already enough ':'become enough at '+ageLabel(a,n).replace('Age','age')+', in '+duration(n)+', ')+need+' (today’s prices).')+
   (n!==null&&o.firstShortfallMonth!==null?' Some later costs are still unpaid in this plan.':'');
 }
 function render(o,a,events){

  const m=n=>Number.isFinite(n)?money(n,a.currency):'No finite target',metric=(name,value,note)=>'<div class="metric"><span>'+name+'</span><strong>'+m(value)+'</strong><small>'+note+'</small></div>';


  $('returnSlider').value=a.expectedReturn;

  renderInvestmentSchedule(o,a);

  $('surplusHint').textContent='Today’s salary '+m(a.salary)+' − spending '+m(a.expenses)+' = '+m(o.startingSurplus)+' available. Planned investment: '+m(a.monthlyInvestment)+'. '+(o.budgetGap>0?'This exceeds today’s budget by '+m(o.budgetGap)+'. The estimate assumes you can fund it; revise the SIP or budget.':'Any remaining salary stays outside this retirement plan.')+' This is a check of today’s budget; future salary is not projected.';

  if($('f-salary').value.trim()===''||$('f-expenses').value.trim()==='')$('surplusHint').textContent='Enter salary and working expenses here if you want to check today’s SIP budget. These optional entries do not change the projection.';

  const reached=o.freedomMonth!==null;

  const investmentRows=o.rows.filter(row=>!row.retired),totalInvested=a.corpus+investmentRows.reduce((sum,row)=>sum+row.investment,0),totalGrowth=investmentRows.reduce((sum,row)=>sum+row.growth,0);

  const investmentPeriod=reached?'by freedom':'by age '+a.endAge;

  const lower={...a,expectedReturn:Math.max(-50,a.expectedReturn-2)},higher={...a,inflation:Math.min(30,a.inflation+1)};

  const scenarios=[['Your assumptions',o],['Lower returns',E.project(lower,events)],['Higher inflation',E.project(higher,events)]];

  $('freedomScenarios').innerHTML=scenarios.map(([title,result])=>'<div><span>'+title+'</span><strong>'+(result.freedomMonth===null?'Not reached':ageLabel(a,result.freedomMonth))+'</strong><span>'+(title==='Lower returns'?lower.expectedReturn+'% return':title==='Higher inflation'?higher.inflation+'% inflation':a.expectedReturn+'% return')+'</span></div>').join('');

  const fromCorpus=a.incomeMode==='corpus';
  const start=reached?ageLabel(a,o.freedomMonth):'Not reached by age '+a.endAge;
  const balance=reached?o.atFreedom.balance:a.corpus;
  const monthly=reached?o.monthlyNeedAtFreedom:a.retirementExpense;
  const support=reached?o.incomeAtFreedom:o.incomeNow;
  if(a.incomeMode==='spending'){
   const when=reached?'at retirement':'today';
   const value=(title,amount)=>'<div><span>'+title+'</span><strong>'+m(amount)+'</strong></div>';
   $('freedomOutput').innerHTML=
    progressCard(o,m)+
    (!o.incomePossible?'<p class="freedom-warning">To preserve purchasing power, returns must exceed inflation.</p>':'')+
    (o.shortfall>1e-7?'<p class="freedom-warning">Unfunded future expenses · '+m(o.shortfall)+'</p>':'')+
    '<details class="rate-details"><summary>Investment breakdown</summary><p class="helper">Monthly income while preserving purchasing power.</p><div class="power-grid">'+
      value('Investments '+when,balance)+
      value('Savings needed '+when,reached?o.atFreedom.required:o.requiredToday)+
      value(reached?'First month’s expenses':'Monthly expenses today',monthly)+
      value('Monthly income supported',support)+
    '</div>'+
    '<div class="fire-metrics">'+
      value('Total invested '+investmentPeriod,totalInvested)+value('Investment growth / loss '+investmentPeriod,totalGrowth)+
    '</div><p class="helper">Starting savings '+m(a.corpus)+' · SIP contributions '+m(totalInvested-a.corpus)+' · Extra savings cushion '+a.buffer+'%</p>'+
    '<p class="helper">Future expenses included: <strong>'+o.includedEvents+'</strong> · Total future cost '+m(o.totalFutureExpenses)+'</p></details>';
  }
  const annualPercent=balance>0?monthly*1200/balance:null;
  $('spendingRatePreview').innerHTML='<span>Cover spending and keep pace with inflation.</span><p>'+
   (annualPercent===null?'No investments available.':annualPercent.toFixed(2)+'% of your '+(reached?'projected':'current')+' corpus per year')+'</p>';
  let todayShortfall=null;
  if(fromCorpus){
   const payment=o.incomeNow,need=o.firstMonthExpense,gap=payment-need;
   const covered=gap>=-1e-7;
   const difference=Math.abs(gap)<1e-7?'Exact match':
    (Math.abs(gap)<1?'Less than '+m(1):m(Math.abs(gap)))+(covered?' extra':' short');
   const rate=a.withdrawalRate+'%';
   const reserved=a.corpus-o.availableToday;
   const basis=reserved>0?m(a.corpus)+' savings − '+m(reserved)+' set aside = '+m(o.availableToday)+' available. ':'';

   const pair=(label,value)=>'<div><span>'+label+'</span><strong>'+value+'</strong></div>';
   const funded=E.withdrawalDuration(o);
   const lasts=funded===o.months;
   if(payment>0&&!lasts)todayShortfall=funded+1;
   const endLabel=payment<=0?'No withdrawal available':lasts?'Through age '+a.endAge:
    funded===0?'Under 1 month':duration(funded);
   const endNote=payment<=0?'Check savings and reserves':lasts?duration(funded)+' · starting at '+m(payment)+'/month':
    'First shortfall · '+ageLabel(a,funded+1);
   const later=o.firstShortfallMonth;
   const warning=later!==null?'<div class="rate-risk"><strong>Projected shortfall at '+ageLabel(a,later)+'</strong>'+
    '<span>Total unpaid costs through age '+a.endAge+' · '+m(o.shortfall)+'</span></div>':'';
   $('withdrawalPreview').innerHTML='<span>Monthly withdrawal today</span><strong>'+m(payment)+'</strong>';
   const coverage=covered?100:100*payment/need;
   const percent=covered?'100%':coverage>99.9?'>99.9%':coverage>0&&coverage<0.1?'<0.1%':Number(coverage.toFixed(1))+'%';
   const ring='<div class="rate-ring" aria-hidden="true"><svg viewBox="0 0 80 80">'+
    '<circle cx="40" cy="40" r="35" stroke="'+(covered?'#c5e4d0':'#da6255')+'"/>'+
    '<circle cx="40" cy="40" r="35" stroke="#137653" pathLength="100" stroke-dasharray="'+coverage+' 100" transform="rotate(-90 40 40)"/></svg>'+
    '<b>'+percent+'<small>covered</small></b></div>';
   $('freedomOutput').innerHTML=
    progressCard(o,m)+
    '<section class="rate-check '+(covered?'is-covered':'is-short')+'" aria-label="First month coverage '+percent+'">'+
     ring+'<div class="rate-body"><div class="rate-heading"><b>If you retire today</b><span>'+(covered?'First month covered':'First month shortfall')+'</span></div>'+
     '<div class="rate-values">'+pair('Withdrawal at '+rate,m(payment))+pair('First month’s expenses',m(need))+pair('Difference',difference)+'</div></div>'+
    '</section>'+
    '<div class="rate-dates">'+
     '<div class="rate-duration"><span>How long it lasts · retire today</span><strong>'+endLabel+'</strong><small>'+endNote+'</small></div>'+
     '<div class="rate-age"><span>Current plan · balance at '+a.endAge+'</span><strong>'+m(o.balance)+'</strong><small>'+(reached?'Retiring at '+start.toLowerCase():'Continued contributions')+'</small></div>'+
    '</div>'+
    (a.minCorpus>0?'<p class="helper">Your minimum savings target of '+m(a.minCorpus)+' today also applies.</p>':'')+
    warning+
    '<details class="rate-details"><summary>Calculation &amp; projection</summary>'+
    '<p class="helper">Retiring today assumes no further SIPs. The '+m(payment)+' withdrawal rises with inflation. Planned expenses are included, but any monthly budget gap is left unpaid.</p>'+
    '<p class="helper">'+basis+m(o.availableToday)+' × '+rate+' ÷ 12 = '+m(payment)+' per month.</p>'+
    '<p class="helper">Monthly budget today · '+m(a.retirementExpense)+' · First month adjusted for '+a.inflation+'% annual inflation.</p>'+
    '<h3>'+(reached?'Projection at '+start.toLowerCase():'Projection details')+'</h3>'+
    (reached?'<p class="helper">SIPs stop at this age. The plan withdraws the full amount from the next month and increases it with inflation.</p>':
     '<p class="helper">The plan falls short of the target or misses a planned expense. Contributions continue through age '+a.endAge+'.</p>')+
    '<div class="summary">'+metric(reached?'Investments at freedom':'Current investments',balance,'After costs paid to date')+
    metric(reached?'Required investments':'Required to stop now',reached?o.atFreedom.required:o.requiredToday,'Includes planned expenses and your savings cushion')+
    (reached?metric('First monthly withdrawal',support,rate+' per year after reserves')+
    metric('First month’s expenses',monthly,'Adjusted for inflation'):'')+
    metric('Total invested '+investmentPeriod,totalInvested,'Initial investments and SIP contributions')+'</div>'+
    '<p class="helper">This projection assumes constant returns. Actual returns and future costs can vary.</p></details>';
  }
  if(a.incomeMode==='expenses')renderExpenses(o,a);
  renderPlain(o,a);
  if(typeof scope!=='undefined'){
   const output=$('freedomOutput'),figures=$('projectionFigures'),life=$('planLongevity');
   figures.replaceChildren();
   const details=output.querySelector('.rate-details');
   if(details){
    details.querySelector('summary').remove();
    figures.append(...details.childNodes);
    details.remove();
   }else{
    figures.innerHTML='<h3>Cover expenses</h3><p class="helper">Your SIP stops at retirement. Savings then cover inflation-adjusted spending through age '+a.endAge+' and planned expenses.</p>';
   }
   $('detailScenarios').innerHTML=$('freedomScenarios').innerHTML;
   const dates=output.querySelector('.rate-dates');
   life.replaceChildren();
   if(dates)life.append(dates);
   else life.innerHTML='<div class="rate-dates"><div class="rate-duration"><span>Projected retirement</span><strong>'+start+'</strong></div><div class="rate-age"><span>Balance at age '+a.endAge+'</span><strong>'+m(o.balance)+'</strong></div></div>';
   const first=o.firstShortfallMonth;
   output.querySelector('.rate-risk')?.remove();
   if(first!==null){
    life.insertAdjacentHTML('beforeend','<div class="plan-risk"><strong>Current plan · First shortfall at '+ageLabel(a,first)+'</strong><span>Total unpaid costs through age '+a.endAge+' · '+m(o.shortfall)+'</span></div>');
   }else{
    life.insertAdjacentHTML('beforeend','<p class="helper">'+(reached?'Current plan · No projected shortfall through age '+a.endAge+'.':'Retirement target not reached. Contributions continue through age '+a.endAge+'.')+'</p>');
   }
   if(first!==null||todayShortfall!==null){
    const label=first!==null?'Current plan':'If you retire today';
    output.insertAdjacentHTML('beforeend','<div class="rate-risk"><strong>'+label+' · First shortfall at '+ageLabel(a,first??todayShortfall)+'</strong></div>');
   }
   if(fromCorpus)life.insertAdjacentHTML('beforeend','<p class="helper">Retiring today uses the selected withdrawal rate with no new SIPs. Any gap in your monthly budget stays unpaid.</p>');
   $('explainFreedom').disabled=false;
   const label=$('earlierTabLabel'),onlyScenarios=$('earlierCard').hidden;
   const title=onlyScenarios?'Scenarios':'Retire sooner';
   if(label.textContent!==title){
    label.textContent=title;
    $('freedomScenarios').closest('details').open=onlyScenarios;
   }
  }
  // The standalone calculator has no Breakdown dialog.
  if(o.includedEvents&&typeof scope==='undefined'){
   const estimate=result=>result.freedomMonth===null?'Not reached by age '+a.endAge:ageLabel(a,result.freedomMonth);
   $('freedomOutput').innerHTML+='<p class="helper">Without future expenses · <strong>'+estimate(E.project(a))+'</strong> → With expenses · <strong>'+estimate(o)+'</strong></p>';
  }
  if(o.laterEvents){
   $('freedomOutput').innerHTML+='<p class="helper">Required reserve at age '+a.endAge+' for later expenses <strong>'+m(o.laterReserve)+'</strong>'+(o.balance+.005<o.laterReserve?' · Projected balance is below this reserve.':'')+'</p>';
  }
  renderChart(o,a);


 }

 function update(){
  for(const key of amounts){
   const field=$('f-'+key);
   if(field!==document.activeElement)groupAmount(field);
  }
  for(const node of document.querySelectorAll('.f-code'))node.textContent=$('f-currency').value;

  $('earlierCard').hidden=true;
  if(typeof scope!=='undefined')$('explainFreedom').disabled=true;
  const fromCorpus=$('f-incomeMode').value==='corpus',finite=$('f-incomeMode').value==='expenses';
  if(finite)$('f-endAge').value=Math.max(100,Number($('f-age').value)+1);
  $('freedomGoalExpenses').setAttribute('aria-pressed',String(finite));
  $('earlierMonth').hidden=false;
  const method=$('freedomGoalExpenses').closest?.('details')?.querySelector('summary');
  if(method)method.innerHTML='Calculation method<span> · '+(finite?'Cover expenses':fromCorpus?'Withdrawal rate':'Preserve value')+'</span>';

  $('withdrawalGoal').hidden=!fromCorpus;$('spendingGoal').hidden=fromCorpus||finite;
  $('freedomGoalCorpus').setAttribute('aria-pressed',String(fromCorpus));$('freedomGoalSpending').setAttribute('aria-pressed',String(!fromCorpus&&!finite));

  $('withdrawalRateValue').textContent=$('f-withdrawalRate').value+'%';

  try{

   const a=read(),events=LifeEvents.load('freedom',a.currency),o=E.project(a,events);current={a,o,events};

   const count=typeof scope!=='undefined' && $('expenseCount');
   if(count)count.textContent=o.includedEvents?' ('+o.includedEvents+')':'';
   if(editor){
    editor.refresh({currency:a.currency,months:o.months,inflation:a.inflation,age:a.age});
    editor.impact(o.includedEvents?
     'Total at future prices · '+money(o.totalFutureExpenses,a.currency)+'  |  Reserve needed today · '+money(o.eventReserveToday,a.currency):
     'No active expenses. Your estimate uses your regular spending only.');
   }

   render(o,a,events);$('freedomError').textContent='';$('freedomCsv').disabled=false;$('freedomReport').disabled=false;$('freedomReportStatus').textContent='';

   try{localStorage.setItem(KEY,JSON.stringify(typeof scope==='undefined'?a:{...a,expenseCheckVersion:1}));$('freedomSave').textContent='Saved privately in this browser.'+migrationMessage;}catch{$('freedomSave').textContent='Browser saving is unavailable. Keep a downloaded schedule.';}

  }catch(e){

   current=null;if(typeof scope!=='undefined')$('expenseCount').textContent='';$('freedomError').textContent=e.message;$('freedomCsv').disabled=true;$('freedomReport').disabled=true;$('freedomReportStatus').textContent='';$('spendingRatePreview').textContent='Complete valid inputs to compare income with your corpus.';$('withdrawalPreview').textContent='Complete valid inputs to calculate corpus-based income.';$('freedomOutput').textContent='Complete valid inputs to see your freedom estimate.';if(typeof scope!=='undefined')$('freedomPlain').textContent='';

   for(const id of ['freedomScenarios','freedomChart','investmentScheduleHead','investmentScheduleRows'])$(id).replaceChildren();$('surplusHint').textContent='';$('investmentScheduleNote').textContent='Complete valid inputs to see the investment schedule.';$('investmentScheduleTotal').textContent='';

   if(editor)editor.impact('Correct your inputs to update the freedom estimate.');

  }

 }

 let restoredPlan=false;
 try{const saved=localStorage.getItem(KEY);if(saved){const raw=JSON.parse(saved);if(raw.expectedReturn===undefined||raw.monthlyInvestment===undefined||raw.investmentGrowth===undefined)migrationMessage=' Your saved plan now uses one expected return and an ongoing-income target. Please review the assumptions; the estimate may differ from the older drawdown calculation.';const savedPlan=E.migrate(raw);if(typeof scope!=='undefined'&&!raw.expenseCheckVersion){savedPlan.incomeMode='expenses';migrationMessage=' We now check your expenses through age 100. Review your monthly spending.';}restore(savedPlan);restoredPlan=true;}else restore(fresh);}catch{restore(fresh);migrationMessage='';}

 $('freedomForm').addEventListener('submit',event=>{event.preventDefault();update();});$('freedomForm').addEventListener('input',event=>{

  const fieldId=event?.target?.id;
  if(fieldId==='f-age')resetComparison();
  else if(!chosenByUser){
   // Capture the displayed suggestion before the first keystroke, including a clear.
   if(fieldId!=='f-corpus')comparisonMonth=null;
   else if(!$('earlierCard').hidden)comparisonMonth??=Number($('earlierMonth').value);
  }
  if(event?.target?.id==='returnSlider')$('f-expectedReturn').value=$('returnSlider').value;

  if(event?.target?.id==='f-age'){

   const age=Number($('f-age').value);if(Number.isInteger(age)&&age>=18&&age<=100){if(Number($('f-endAge').value)<=age)$('f-endAge').value=age+1;}

  }

  update();

 });$('f-currency').onchange=update;$('f-incomeMode').onchange=update;
 for(const [id,mode] of [['freedomGoalExpenses','expenses'],['freedomGoalCorpus','corpus'],['freedomGoalSpending','spending']])$(id).onclick=()=>{$('f-incomeMode').value=mode;update();};

 for(const id of ['freedomReset','freedomResetTop'])if($(id))$(id).onclick=()=>{migrationMessage='';restore(fresh);update();};

 for(const [id,view] of [['investmentMonthly','monthly'],['investmentYearly','yearly']])$(id).onclick=()=>{switchSchedule(view);};

 $('freedomReport').onclick=async()=>{if(!current)return;try{await CalculatorReport.download(CalculatorReport.freedom(current),'freedom',current.a.currency);$('freedomReportStatus').textContent='Report downloaded. Open the HTML file offline or print it as PDF.';}catch(e){$('freedomError').textContent='Report could not be created. '+e.message;}};

 $('freedomCsv').onclick=()=>{

  if(!current)return;const {a,o}=current,headers=['Month','Age at month end','Stage','Investment ('+a.currency+')','Living withdrawals','Future expenses','Return or loss','Unfunded costs','Closing corpus'];

  const rows=[headers,...o.rows.map(row=>[row.index,Number(row.age.toFixed(4)),row.retired?'After work':'Working',...['investment','living','event','growth','shortfall','balance'].map(key=>Number(row[key].toFixed(2)))])];

  const csv='\ufeff'+rows.map(row=>row.join(',')).join('\r\n'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download='Financial_freedom_'+a.currency+'.csv';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);

 };

 editor=LifeEvents.mount($('freedomEvents'),'freedom',{currency:$('f-currency').value,months:(Number($('f-endAge').value)-Number($('f-age').value))*12,inflation:Number($('f-inflation').value),age:Number($('f-age').value)},update);

 if(typeof CalculatorReport!=='undefined')CalculatorReport.bindImport({button:$('freedomImport'),input:$('freedomImportFile'),status:$('freedomImportStatus'),kind:'freedom',restore(saved){

  const a=E.validate(saved.inputs),events=LifeEvents.validate(saved.events);E.project(a,events);

  LifeEvents.save('freedom',a.currency,events);migrationMessage='';restore(a);

  editor?.reset?.({currency:a.currency,months:(a.endAge-a.age)*12,inflation:a.inflation,age:a.age});update();

 }});

 if(typeof scope!=='undefined'){
  scope.setupExample({'f-monthlyInvestment':fresh.monthlyInvestment,'f-corpus':fresh.corpus,'f-salary':fresh.salary,'f-expenses':fresh.expenses,'f-retirementExpense':fresh.retirementExpense,'f-age':fresh.age},restoredPlan,()=>{resetComparison();update();});
 }
 update();

})();
