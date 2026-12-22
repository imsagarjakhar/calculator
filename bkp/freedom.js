(function(){

 'use strict';

 const E=FinancialFreedom,$=id=>document.getElementById(id),KEY='intimetec-freedom-v1';

 const labels={age:'current age',salary:'take-home salary',expenses:'working expenses',monthlyInvestment:'monthly investment',investmentGrowth:'annual investment increase',corpus:'available investments',retirementExpense:'retirement spending',endAge:'planning end age',expectedReturn:'expected annual return',inflation:'inflation',buffer:'buffer',minCorpus:'minimum corpus',withdrawalRate:'annual withdrawal rate'};

 const fresh={...E.defaults,incomeMode:'expenses',endAge:100};

 let current=null,editor=null,migrationMessage='',investmentView='yearly';

 const money=(n,currency)=>new Intl.NumberFormat(currency==='INR'?'en-IN':'en-US',{style:'currency',currency,maximumFractionDigits:0}).format(n);

 const ageLabel=(a,m)=>'Age '+(a.age+Math.floor(m/12))+(m%12?' + '+m%12+' mo':'');

 const timeLabel=m=>m===0?'Already funded in this model':Math.floor(m/12)+' years'+(m%12?' and '+m%12+' months':'')+' more work';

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
 function restore(a){for(const key of Object.keys(E.defaults))$('f-'+key).value=a[key];$('returnSlider').value=a.expectedReturn;}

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

  for(let i=0;i<=4;i++){const value=max*i/4;svg+='<line x1="'+l+'" y1="'+y(value)+'" x2="'+(w-r)+'" y2="'+y(value)+'" stroke="#24485c"/><text x="'+(l-10)+'" y="'+(y(value)+4)+'" text-anchor="end" fill="#b0c3cf" font-size="12">'+new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(value)+'</text>';}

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
  $('earlierAmounts').innerHTML=(n?'<div><span>Extra fixed monthly SIP</span><strong>'+m(extraSip)+'</strong><small>For '+duration(n)+'</small></div><b>or</b>':'')+
   '<div><span>Extra lump sum today</span><strong>'+m(lumpSum)+'</strong><small>One-time investment</small></div>';
 }
 $('earlierMonth').addEventListener('input',compareEarlier);
 function renderExpenses(o,a){
  const m=value=>money(value,a.currency),n=o.freedomMonth,now=n===0;
  const headline=now?'Already financially independent':n===null?'Not reached by age '+a.endAge:ageLabel(a,n);
  const caption=now?'Your current investments cover projected spending without another SIP.':n===null?'Your plan falls short. Compare the additional investments below.':
   (a.monthlyInvestment?'Keep working and investing for another ':'Time until you can stop working · ')+duration(n)+'.';
  const stat=(label,value)=>'<div><span>'+label+'</span><strong>'+m(value)+'</strong></div>';
  $('freedomOutput').innerHTML='<div class="freedom-value">'+headline+'</div><p>'+caption+'</p>'+
   '<div class="fire-metrics">'+stat('Investments today',a.corpus)+stat('Needed to retire today',o.requiredToday)+
   (n?stat('Investments at retirement',o.atFreedom.balance)+stat('First month’s expenses',o.monthlyNeedAtFreedom):'')+
   '</div><p class="helper">Projected through age '+a.endAge+' at '+a.expectedReturn+'% annual return and '+a.inflation+'% inflation. Actual results can vary.</p>';
  $('earlierCard').hidden=now;
  if(now)return;
  const slider=$('earlierMonth'),limit=(n??o.months)-1;
  slider.max=limit;
  slider.value=Math.max(0,Math.min(limit,n===null?60:n>72?n-60:Math.floor(n/2)));
  slider.hidden=!limit;
  $('earlierTitle').textContent=n===null?'Choose a retirement date':limit?'Retire sooner':'Retire today';
  compareEarlier();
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

  if(a.incomeMode==='spending')$('freedomOutput').innerHTML='<p class="helper"><strong>Goal: ongoing income while preserving purchasing power.</strong> This target can be higher than funding expenses only until a selected age in Survival.</p><div class="freedom-value">'+(reached?ageLabel(a,o.freedomMonth):'Not reached by age '+a.endAge)+'</div><p>'+ (reached?timeLabel(o.freedomMonth)+'. At that age, the corpus could support the monthly amount below after allowing for inflation and included future expenses.':'Your corpus does not meet the ongoing monthly-income target before the search end age under these assumptions.')+'</p>'+

   '<div class="summary">'+metric(reached?'Corpus at freedom':'Your current corpus',reached?o.atFreedom.balance:a.corpus,'Existing investments plus planned SIPs, after future costs')+metric(reached?'Corpus needed at that age':'Corpus needed to stop now',reached?o.atFreedom.required:o.requiredToday,'Includes an inflation allowance and future-expense reserve')+metric('Total invested '+investmentPeriod,totalInvested,'Starting savings '+m(a.corpus)+' + new monthly investments '+m(totalInvested-a.corpus)+'. Before future-expense withdrawals.')+metric('Investment growth / loss '+investmentPeriod,totalGrowth,'Projected return earned on starting savings and monthly investments. Excludes your contributions; future expenses reduce the remaining corpus.')+metric(reached?'Monthly amount needed after freedom':'Monthly amount you want today',reached?o.monthlyNeedAtFreedom:a.retirementExpense,reached?'First month after freedom, adjusted for inflation':'Your chosen spending in today’s money')+metric(reached?'Monthly amount the corpus could support':'Monthly support from your current corpus',reached?o.incomeAtFreedom:o.incomeNow,'After inflation, included future expenses and optional buffer')+'</div>'+

   (!o.incomePossible?'<p class="freedom-warning">Expected return must be higher than inflation to support ongoing positive monthly spending while preserving purchasing power in this model. Change the return or inflation to explore another scenario. A finite retirement drawdown is a different calculation.</p>':'')+

   (o.shortfall>1e-7?'<p class="freedom-warning">Unfunded future expenses total '+m(o.shortfall)+'. These unpaid costs disqualify later freedom dates; review the SIP, corpus or expense plan.</p>':'')+

   '<p class="helper">Monthly SIP '+m(a.monthlyInvestment)+' · Yearly step-up '+a.investmentGrowth+'% · Inflation '+a.inflation+'% · Expected annual return '+a.expectedReturn+'% · Extra savings cushion '+a.buffer+'%.</p><p class="helper">Future expenses included: <strong>'+o.includedEvents+'</strong> · Total future cost '+m(o.totalFutureExpenses)+'. Freedom and Survival keep separate expense lists. This is modelled portfolio support, not guaranteed monthly interest.</p>';


  const lower={...a,expectedReturn:Math.max(-50,a.expectedReturn-2)},higher={...a,inflation:Math.min(30,a.inflation+1)};

  const scenarios=[['Your assumptions',o],['Lower returns',E.project(lower,events)],['Higher inflation',E.project(higher,events)]];

  $('freedomScenarios').innerHTML=scenarios.map(([title,result])=>'<div><span>'+title+'</span><strong>'+(result.freedomMonth===null?'Not reached':ageLabel(a,result.freedomMonth))+'</strong><span>'+(title==='Lower returns'?lower.expectedReturn+'% return':title==='Higher inflation'?higher.inflation+'% inflation':a.expectedReturn+'% return')+'</span></div>').join('');

  const fromCorpus=a.incomeMode==='corpus';
  const start=reached?ageLabel(a,o.freedomMonth):'Not reached by age '+a.endAge;
  const balance=reached?o.atFreedom.balance:a.corpus;
  const monthly=reached?o.monthlyNeedAtFreedom:a.retirementExpense;
  const support=reached?o.incomeAtFreedom:o.incomeNow;
  const annualPercent=balance>0?monthly*1200/balance:null;
  $('spendingRatePreview').innerHTML='<span>'+(reached?start:'Today')+'</span><strong>'+m(monthly)+' / month</strong><p>'+
   (annualPercent===null?'No investments available.':annualPercent.toFixed(2)+'% of your projected corpus per year')+'</p>';
  $('withdrawalPreview').innerHTML='<span>'+(reached?'Monthly withdrawal after '+start:'Monthly withdrawal available now')+'</span><strong>'+m(support)+'</strong><small>'+
   (reached?'Monthly expenses '+m(monthly)+' · '+m(o.withdrawalIncomeToday)+' withdrawal in today’s money.':'Monthly expenses today '+m(monthly))+'</small>';
  if(fromCorpus){
   $('freedomOutput').innerHTML='<p class="helper">First age when a '+a.withdrawalRate+'% annual withdrawal covers monthly expenses</p>'+
    '<div class="freedom-value">'+start+'</div><p>'+
    (reached?'SIP contributions stop at this point. Withdrawals start the following month and rise with inflation.':'The projected investments fall short of the spending target or a planned expense goes unpaid. Contributions continue through age '+a.endAge+'.')+'</p>'+
    '<div class="summary">'+metric(reached?'Investments at freedom':'Current investments',balance,'After costs paid to date')+
    metric(reached?'Required investments':'Required to stop now',reached?o.atFreedom.required:o.requiredToday,'Includes planned expenses and your savings cushion')+
    metric(reached?'First monthly withdrawal':'Monthly withdrawal available now',support,a.withdrawalRate+'% per year after reserves')+
    metric(reached?'First month’s expenses':'Monthly expenses today',monthly,reached?'Adjusted for inflation':'At today’s prices')+
    metric('Total invested '+investmentPeriod,totalInvested,'Initial investments and SIP contributions')+
    metric('Balance at age '+a.endAge,o.balance,reached?'After withdrawals and planned costs':'With continued contributions')+'</div>'+
    (o.firstShortfallMonth!==null?'<p class="freedom-warning">Projected shortfall at '+ageLabel(a,o.firstShortfallMonth)+'. Total unpaid costs '+m(o.shortfall)+'.</p>':
     '<p class="helper">This projection uses constant returns. Actual returns and future costs can vary.</p>');
  }
  if(a.incomeMode==='expenses')renderExpenses(o,a);
  if(o.includedEvents){
   $('freedomOutput').innerHTML+='<p class="helper">Life events included · '+o.includedEvents+' · Reserve needed today <strong>'+m(o.eventReserveToday)+'</strong>'+
    (o.laterEvents?' · Required reserve at age '+a.endAge+' for later expenses <strong>'+m(o.laterReserve)+'</strong>'+(o.balance+.005<o.laterReserve?' · Projected balance is below this reserve.':''):'')+'</p>';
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
  const fromCorpus=$('f-incomeMode').value==='corpus',finite=$('f-incomeMode').value==='expenses';
  if(finite)$('f-endAge').value=Math.max(100,Number($('f-age').value)+1);
  $('freedomGoalExpenses').setAttribute('aria-pressed',String(finite));
  $('earlierMonth').hidden=false;
  const method=$('freedomGoalExpenses').closest?.('details')?.querySelector('summary');
  if(method)method.textContent='Calculation method · '+(finite?'Cover expenses':fromCorpus?'Withdrawal rate':'Preserve purchasing power');

  $('withdrawalGoal').hidden=!fromCorpus;$('spendingGoal').hidden=fromCorpus||finite;
  $('freedomGoalCorpus').setAttribute('aria-pressed',String(fromCorpus));$('freedomGoalSpending').setAttribute('aria-pressed',String(!fromCorpus&&!finite));

  $('withdrawalRateValue').textContent=$('f-withdrawalRate').value+'%';

  try{

   const a=read(),events=LifeEvents.load('freedom',a.currency),o=E.project(a,events);current={a,o,events};

   const count=$('expenseCount');
   if(count)count.textContent=o.includedEvents?' ('+o.includedEvents+')':'';
   if(editor){
    editor.refresh({currency:a.currency,months:o.months,inflation:a.inflation,age:a.age});
    const estimate=result=>result.freedomMonth===null?'Not reached by age '+a.endAge:ageLabel(a,result.freedomMonth);
    editor.impact(o.includedEvents?
     'Without life events · '+estimate(E.project(a))+'  |  With life events · '+estimate(o)+
     '  |  Reserve needed today · '+money(o.eventReserveToday,a.currency):
     'No active expenses. Your estimate uses your regular spending only.');
   }

   render(o,a,events);$('freedomError').textContent='';$('freedomCsv').disabled=false;$('freedomReport').disabled=false;$('freedomReportStatus').textContent='';

   try{localStorage.setItem(KEY,JSON.stringify(typeof scope==='undefined'?a:{...a,expenseCheckVersion:1}));$('freedomSave').textContent='Saved privately in this browser.'+migrationMessage;}catch{$('freedomSave').textContent='Browser saving is unavailable. Keep a downloaded schedule.';}

  }catch(e){

   current=null;$('earlierCard').hidden=true;if($('expenseCount'))$('expenseCount').textContent='';$('freedomError').textContent=e.message;$('freedomCsv').disabled=true;$('freedomReport').disabled=true;$('freedomReportStatus').textContent='';$('spendingRatePreview').textContent='Complete valid inputs to compare income with your corpus.';$('withdrawalPreview').textContent='Complete valid inputs to calculate corpus-based income.';$('freedomOutput').textContent='Complete valid inputs to see your freedom estimate.';

   for(const id of ['freedomScenarios','freedomChart','investmentScheduleHead','investmentScheduleRows'])$(id).replaceChildren();$('surplusHint').textContent='';$('investmentScheduleNote').textContent='Complete valid inputs to see the investment schedule.';$('investmentScheduleTotal').textContent='';

   if(editor)editor.impact('Correct your inputs to update the freedom estimate.');

  }

 }

 let restoredPlan=false;
 try{const saved=localStorage.getItem(KEY);if(saved){const raw=JSON.parse(saved);if(raw.expectedReturn===undefined||raw.monthlyInvestment===undefined||raw.investmentGrowth===undefined)migrationMessage=' Your saved plan now uses one expected return and an ongoing-income target. Please review the assumptions; the estimate may differ from the older drawdown calculation.';const savedPlan=E.migrate(raw);if(typeof scope!=='undefined'&&!raw.expenseCheckVersion){savedPlan.incomeMode='expenses';migrationMessage=' We now check your expenses through age 100. Review your monthly spending.';}restore(savedPlan);restoredPlan=true;}else restore(fresh);}catch{restore(fresh);migrationMessage='';}

 $('freedomForm').addEventListener('submit',event=>{event.preventDefault();update();});$('freedomForm').addEventListener('input',event=>{

  if(event?.target?.id==='returnSlider')$('f-expectedReturn').value=$('returnSlider').value;

  if(event?.target?.id==='f-age'){

   const age=Number($('f-age').value);if(Number.isInteger(age)&&age>=18&&age<=100){if(Number($('f-endAge').value)<=age)$('f-endAge').value=age+1;}

  }

  update();

 });$('f-currency').onchange=update;$('f-incomeMode').onchange=update;
 for(const [id,mode] of [['freedomGoalExpenses','expenses'],['freedomGoalCorpus','corpus'],['freedomGoalSpending','spending']])$(id).onclick=()=>{$('f-incomeMode').value=mode;update();};

 for(const id of ['freedomReset','freedomResetTop'])if($(id))$(id).onclick=()=>{migrationMessage='';restore(fresh);update();};

 for(const [id,view] of [['investmentMonthly','monthly'],['investmentYearly','yearly']])$(id).onclick=()=>{switchSchedule(view);};

 $('freedomReport').onclick=()=>{if(!current)return;try{CalculatorReport.download(CalculatorReport.freedom(current),'freedom',current.a.currency);$('freedomReportStatus').textContent='Report downloaded. Open the HTML file offline or print it as PDF.';}catch(e){$('freedomError').textContent='Report could not be created. '+e.message;}};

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
  scope.setupExample({'f-monthlyInvestment':fresh.monthlyInvestment,'f-corpus':fresh.corpus,'f-salary':fresh.salary,'f-expenses':fresh.expenses,'f-retirementExpense':fresh.retirementExpense,'f-age':fresh.age},restoredPlan,update);
 }
 update();

})();
