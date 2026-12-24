(function(){
 'use strict';
 const E=BucketPlanner,$=id=>document.getElementById(id),KEY='intimetec-bucket-preview-v1';
 const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fieldLabels={corpus:'total retirement savings',monthly:'monthly spending',inflation:'inflation',emergency:'emergency reserve',age:'current age',endAge:'plan end age',spendingReturn:'Bucket 1 return',emergencyReturn:'Bucket 2 return',equityReturn:'Bucket 3 return',shockPercent:'market fall',shockYear:'market-fall year'};
 let priceMonth=E.defaults.startMonth,events=[],current=null,view='yearly',selectedMonth=0,historyBucket=null,historyView='monthly',refillPreview=null;
 let alignFlights,positionMarker;
 let monthDelay=1200,remainingDelay=0,deadline=0;
 let playback=null;
 const moneyFormats=new Map();
 function money(n,currency,digits=0){
  const compact=!digits&&typeof compactINR==='function'&&compactINR(n,currency);
  if(compact)return compact;
  const key=currency+digits;
  if(!moneyFormats.has(key))moneyFormats.set(key,new Intl.NumberFormat(currency==='INR'?'en-IN':'en-US',{style:'currency',currency,minimumFractionDigits:digits,maximumFractionDigits:digits}));
  return moneyFormats.get(key).format(n);
 }
 function duration(months){
  const years=Math.floor(months/12),rest=months%12;
  return [years?years+(years===1?' year':' years'):'',rest||!years?rest+(rest===1?' month':' months'):''].filter(Boolean).join(' ');
 }
 const planPeriod=month=>'Year '+(Math.floor((month-1)/12)+1)+', month '+((month-1)%12+1);
 const ageAt=(a,month)=>{
  const offset=month+(a.startAgeMonths||0);
  return 'Age '+(a.age+Math.floor(offset/12))+(offset%12?' + '+duration(offset%12):'');
 };
 const monthFormatter=new Intl.DateTimeFormat('en',{month:'short',year:'numeric',timeZone:'UTC'});
 const monthLabel=value=>monthFormatter.format(new Date(value+'-01T00:00:00Z'));
 const canAnimate=()=>typeof window!=='undefined'&&window.matchMedia&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 // Preserve the original timeline when a saved projection is reopened.
 let ageOffset=0,restoredAge=null;
 function restore(a){
  priceMonth=a.priceMonth??E.defaults.startMonth;
  for(const key of Object.keys(E.defaults))if(key!=='priceMonth')$('b-'+key).value=a[key];
  const todayAge=a.age*12+(a.startAgeMonths||0)+E.monthIndex(E.defaults.startMonth)-E.monthIndex(a.startMonth);
  restoredAge=Math.floor(todayAge/12);
  ageOffset=todayAge-restoredAge*12;
  $('b-age').value=restoredAge;
 }
 const compactTime=n=>duration(n).replace(/years?/,'yr').replace(/months?/,'mo');
 const amounts=['corpus','monthly','emergency'];
 function groupAmount(field){
  if(field.value.includes(',')&&!/^\d{1,3}(?:,\d{2,3})*,\d{3}(?:\.\d+)?$/.test(field.value))return;
  const raw=field.value.replaceAll(',','');
  if(!/^\d+(\.\d+)?$/.test(raw))return;
  const [whole,fraction]=raw.split('.');
  if(Number(whole)>1e12)return;
  field.value=Number(whole).toLocaleString($('b-currency').value==='INR'?'en-IN':'en-US')+(fraction?'.'+fraction:'');
 }
 for(const key of amounts){
  const field=$('b-'+key);
  field.addEventListener('focus',()=>{field.value=field.value.replaceAll(',','');field.select();});
  field.addEventListener('blur',()=>groupAmount(field));
 }
 function timing(){
  const age=Number($('b-age').value),end=Number($('b-endAge').value),start=$('b-startMonth').value;
  const offset=age===restoredAge?ageOffset:0;
  const total=age*12+offset+E.monthIndex(start)-E.monthIndex(E.defaults.startMonth);
  const valid=Number.isInteger(age)&&age>=18&&age<=119&&start&&Number.isFinite(total)&&total>=216&&total<1440;
  $('bucketStartAge').textContent=valid?'≈ '+compactTime(total):'—';
  $('bucketDuration').textContent=valid&&Number.isInteger(end)&&end<=120&&end*12>total?'≈ '+compactTime(end*12-total):'—';
  const note='Estimated using '+monthLabel(E.monthKey(E.defaults.startMonth,-offset))+' as the last birthday month.';
  $('bucketStartAge').setAttribute('title',note);
  $('bucketDuration').setAttribute('title',note);
  return total;
 }
 function read(){
  const a={priceMonth,currency:$('b-currency').value,startMonth:$('b-startMonth').value,refillMonths:Number($('b-refillMonths').value)};
  for(const [key,[min,max]] of Object.entries(E.ranges)){
   const field=$('b-'+key),raw=field.value.trim();
   const value=amounts.includes(key)?(/^(?:\d+|\d{1,3}(?:,\d{2,3})*,\d{3})(?:\.\d+)?$/.test(raw)?Number(raw.replaceAll(',','')):NaN):raw===''?NaN:Number(raw);
   const bad=!Number.isFinite(value)||value<min||value>max||(['age','endAge','shockYear'].includes(key)&&!Number.isInteger(value));
   field.setAttribute('aria-invalid',String(bad));if(bad)throw new Error('Enter '+fieldLabels[key]+' between '+min.toLocaleString()+' and '+max.toLocaleString()+'.');a[key]=value;
  }
  const total=timing();
  if(!Number.isFinite(total)||total<216||total>=1440)throw new Error('Choose a first withdrawal between ages 18 and 119.');
  a.age=Math.floor(total/12);
  a.startAgeMonths=total%12;
  return E.validate(a);
 }
 function renderEvents(a){
  const horizon=E.planMonths(a);
  $('bucketEvents').innerHTML=events.length?events.map((e,i)=>'<div class="bucket-event" data-expense-month="'+e.month+'"><div><strong>'+escape(e.name)+'</strong><p class="helper">Year '+(Math.floor((e.month-1)/12)+1)+', month '+((e.month-1)%12+1)+' · '+escape(money(e.amount,a.currency))+(e.inflate?' at today’s prices':' at future prices')+' · '+(e.refill==='scheduled'?'Refill at next review':'Refill immediately')+(e.month>horizon?' · Outside this plan; excluded':'')+'</p></div><button type="button" data-remove-event="'+i+'" aria-label="Remove '+escape(e.name)+'">Remove</button></div>').join(''):'<p class="empty-events">No one-off expenses added. Your emergency reserve stays available for unexpected needs.</p>';
 }
 // The ledger is the source of truth. A single phase can refill both destinations.
 const bucketKeys=['spending','emergency','equity'];
 const phaseMs=1200;
 function movementSteps(row){
  const steps=[];
  for(let i=1;i<row.phases.length;i++){
   const before=row.phases[i-1],after=row.phases[i],routes=[];
   const transfer=isTransfer(after,before);
   for(const key of bucketKeys){
    const amount=after[key]-before[key];
    if(Math.abs(amount)<=.005)continue;
    if(transfer){
     if(amount>0)routes.push({type:'refill',from:'equity',to:key});
    }else if(amount>0){
     routes.push({type:'return',to:key});
    }else{
     const loss=after.key==='market'||after.key==='closing';
     routes.push({type:loss?'loss':'withdrawal',from:key});
    }
   }
   if(routes.length)steps.push({before,after,routes});
  }
  return steps;
 }
 function wingedNote(currency){
  const symbol=new Intl.NumberFormat('en',{style:'currency',currency,currencyDisplay:'narrowSymbol'}).formatToParts(0).find(part=>part.type==='currency').value;
  const wing='<path d="M12 6Q25 5 33 -4Q29 -3 26 -4Q39 -9 42 -23Q28 -17 19 -14Q12 -10 12 6Z" fill="white" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M18 0L31 -10" stroke="currentColor" stroke-width="1.5"/>';
  return '<svg viewBox="-46 -34 92 68" focusable="false"><g class="money-wings">'+wing+'<g transform="scale(-1 1)">'+wing+'</g></g>'+
   '<rect x="-19" y="-10" width="38" height="22" rx="3" fill="#e0f5df" stroke="currentColor" stroke-width="1.6"/><rect x="-15" y="-7" width="30" height="16" rx="2" fill="none" stroke="currentColor"/><circle r="8" cy="1" fill="currentColor"/>'+
   '<text y="5" text-anchor="middle" font-size="'+(symbol.length>1?7:13)+'" font-weight="700" fill="white">'+escape(symbol)+'</text></svg>';
 }
 function flightFrames(route,points,n,stacked,width,sizePx){
  const origin=points[route.from||route.to],dest=points[route.to||route.from];
  const frames=[];
  for(let i=0;i<=24;i++){
   const t=i/24,arc=Math.sin(Math.PI*t),progress=t*t*(3-2*t);
   let x=origin.x,y=origin.y;
   if(route.type==='refill'){
    x+=(dest.x-origin.x)*progress;
    y+=(dest.y-origin.y)*progress;
    if(stacked)x-=Math.min(105,width*.22)*arc;
    else y-=Math.min(52+n*6,Math.min(origin.y,dest.y)-sizePx*.34)*arc;
   }else{
    const distance=route.to?1-progress:progress;
    // Withdrawals leave to the side. Investment losses lift away from the rim.
    const spending=route.type==='withdrawal';
    const direction=origin.x>origin.width*.65?-1:1;
    const side=spending?direction:(n===0?-1:1);
    x+=side*Math.min(136,Math.max(48,origin.width*.42))*distance;
    const lift=Math.min(spending?76:98,origin.y-sizePx*.34);
    y-=lift*distance+arc*Math.min(16,lift*.22);
   }
   const size=.72+.28*Math.min(1,arc*3);
   const edge=sizePx*.52;
   x=Math.max(edge,Math.min(width-edge,x));
   y=Math.max(sizePx*.34,y);
   frames.push({transform:'translate('+x+'px,'+y+'px) translate(-50%,-50%) rotate('+((progress-.5)*24)+'deg) scale('+size+')',opacity:Math.min(1,arc*3.5)});
  }
  return frames;
 }
 function animateMoney(steps,goals,currency){
  if(!steps.length||!canAnimate())return;
  const host=$('bucketCards');
  if(!host.animate)return;
  const flights=[];
  for(const key of bucketKeys){
   const card=host.querySelector('.bucket-card.'+key);
   const level=value=>goals[key]>0&&value>0?146-106*Math.min(1,value/goals[key]):156;
   const final=level(steps.at(-1).after[key]),frames=[];
   steps.forEach(({before,after},index)=>{
    const incoming=after[key]>before[key];
    const start=incoming ? .48 : .08,end=incoming ? .95 : .52;
    frames.push({offset:(index+start)/steps.length,transform:'translateY('+(level(before[key])-final)+'px)'});
    frames.push({offset:(index+end)/steps.length,transform:'translateY('+(level(after[key])-final)+'px)'});
   });
   frames.unshift({...frames[0],offset:0});
   frames.push({...frames.at(-1),offset:1});
   card.querySelector('.money-liquid').animate(frames,{duration:phaseMs*steps.length});
  }
  const layer=document.createElement('div');
  layer.className='money-flight-layer';
  layer.setAttribute('aria-hidden','true');
  host.appendChild(layer);
  const graphic=wingedNote(currency);
  steps.forEach(({routes},index)=>routes.forEach(route=>{
   const count=route.type==='withdrawal'?1:2;
   for(let n=0;n<count;n++){
    const note=document.createElement('span');
    note.className='flying-note '+route.type;
    note.dataset.from=route.from||'';
    note.dataset.to=route.to||'';
    note.innerHTML=graphic;
    layer.appendChild(note);
    const timing={delay:index*phaseMs+n*180,duration:count===1?1020:960};
    const flight=note.animate([],timing);
    flights.push({flight,note,route,n});
    note.querySelector('.money-wings').animate([{transform:'scaleY(1)'},{transform:'scaleY(.2)'},{transform:'scaleY(1)'}],{delay:timing.delay,duration:timing.duration/4,iterations:4});
    flight.onfinish=()=>note.remove();
   }
  }));
  alignFlights=()=>{
   const box=host.getBoundingClientRect(),points={};
   for(const key of bucketKeys){
    const card=host.querySelector('.bucket-card.'+key);
    const rim=card.querySelector('ellipse').getBoundingClientRect();
    points[key]={x:rim.left+rim.width/2-box.left,y:rim.top+rim.height/2-box.top,width:card.clientWidth};
   }
   const stacked=Math.abs(points.spending.x-points.equity.x)<40;
   for(const {flight,note,route,n} of flights){
    if(note.isConnected)flight.effect.setKeyframes(flightFrames(route,points,n,stacked,box.width,note.offsetWidth));
   }
  };
  alignFlights();
 }
 function bucketIllustration(kind,share,description){
  const id='bucket-'+kind,level=share>0?146-106*Math.min(100,share)/100:156;
  const icons={spending:'<rect x="100" y="80" width="40" height="32" rx="5"/><path d="M100 91h40 M110 75v10 M130 75v10 M110 100h3 M121 100h3"/>',emergency:'<path d="M120 75l22 9v15c0 15-22 25-22 25s-22-10-22-25V84z"/><path d="M120 88v22 M109 99h22"/>',equity:'<path d="M99 116h43 M101 108l12-13 11 6 18-24 M130 77h12v12"/>'};
  return '<figure class="bucket-illustration"><svg viewBox="0 0 240 180" aria-hidden="true" focusable="false"><defs><clipPath id="'+id+'-clip"><path d="M52 34Q120 47 188 34L175 145Q120 165 65 145Z"/></clipPath></defs><path d="M52 34Q120 47 188 34L175 145Q120 165 65 145Z" fill="currentColor" fill-opacity=".035" stroke="currentColor" stroke-width="1.5" stroke-opacity=".35"/><g clip-path="url(#'+id+'-clip)"><g class="money-liquid"><rect x="48" y="'+level.toFixed(2)+'" width="144" height="156" fill="currentColor" fill-opacity=".16"/><path d="M48 '+level.toFixed(2)+'Q84 '+(level-4).toFixed(2)+' 120 '+level.toFixed(2)+'T192 '+level.toFixed(2)+'" stroke="currentColor" stroke-opacity=".4" fill="none"/></g></g><ellipse cx="120" cy="34" rx="68" ry="10" fill="white" stroke="currentColor" stroke-width="1.5" stroke-opacity=".4"/><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[kind]+'</g><path d="M201 44h8m-8 32h8m-8 32h8m-8 32h8" stroke="currentColor" stroke-opacity=".25" stroke-width="1.5"/></svg><figcaption><strong>'+share.toFixed(1)+'%</strong><span>'+escape(description)+'</span></figcaption></figure>';
 }
 function coverageChart(funded,total,endAge){
  const angle=2*Math.PI*funded/total;
  const boundary=(50+50*Math.sin(angle))+' '+(50-50*Math.cos(angle));
  const parts=[
   ['Funded before shortfall',funded,'50 0',boundary],
   ['Time left from shortfall',total-funded,boundary,'50 0']
  ];
  const slices=parts.map(([,count,from,to],i)=>{
   if(!count)return '';
   const attrs='data-slice="'+i+'" fill="'+(i?'#c64040':'#12734c')+'"';
   if(count===total)return '<circle '+attrs+' cx="50" cy="50" r="50"/>';
   return '<path '+attrs+' d="M50 50 L'+from+' A50 50 0 '+(count>total/2?1:0)+' 1 '+to+' Z"/>';
  }).join('');
  const keys=parts.map(([label,count],i)=>{
   const detail=duration(count)+' · '+(count*100/total).toFixed(1)+'%';
   return '<button type="button" data-slice="'+i+'" aria-label="'+label+', '+detail+'" data-detail="'+detail+'"><span>'+label+'</span><b>'+duration(count)+'</b></button>';
  }).join('');
  return '<div class="coverage-pie"><span class="pie-disc"><svg aria-hidden="true" viewBox="0 0 100 100">'+slices+'</svg><span class="pie-tip" role="tooltip" hidden></span></span><strong>Target age '+endAge+'</strong>'+keys+'</div>';
 }
 function bindCoverage(){
  const chart=$('allocationSummary').querySelector?.('.coverage-pie');
  if(!chart)return;
  const tip=chart.querySelector('.pie-tip'),keys=chart.querySelectorAll('button');
  function hide(){tip.hidden=true;delete chart.dataset.active;}
  function show(e){
   const part=e.target.closest('[data-slice]');
   if(!part){hide();return;}
   const index=part.dataset.slice,key=keys[index];
   chart.dataset.active=index;
   tip.textContent=key.querySelector('span').textContent+'\n'+key.dataset.detail;
   tip.hidden=false;
  }
  chart.onpointerover=show;
  chart.onpointerleave=e=>{if(e.pointerType!=='touch')hide();};
  chart.addEventListener('focusin',show);
  chart.addEventListener('focusout',hide);
  chart.onclick=show;
  chart.onkeydown=e=>{if(e.key==='Escape')hide();};
 }
 document.addEventListener?.('pointerdown',e=>{
  const active=$('allocationSummary').querySelector?.('.coverage-pie[data-active]');
  if(active&&!active.contains(e.target)){
   active.querySelector('.pie-tip').hidden=true;
   delete active.dataset.active;
  }
 });
 function renderAllocation(a,o){
  const m=n=>money(n,a.currency),pct=n=>a.corpus>0?n/a.corpus*100:0;
  const first=o.firstShortfall===null?null:o.rows[o.firstShortfall-1];
  const elapsed=first?first.month-1:o.months;
  const age=ageAt(a,elapsed);
  const metric=(label,value)=>'<div><span>'+escape(label)+'</span><strong class="plan-figure">'+escape(value)+'</strong></div>';
  const metrics=[
   metric('Savings · '+monthLabel(a.startMonth),m(a.corpus)),
   metric('Today’s value · '+a.inflation+'% inflation',m(o.openingInTodayMoney)),
   metric('Monthly · '+monthLabel(a.priceMonth),m(o.settings.monthly)),
   metric('Monthly · '+monthLabel(a.startMonth),m(a.monthly)),
   first?metric('First shortfall',age):metric('Covered to','✓ Age '+a.endAge),
   first?metric('Unpaid · '+monthLabel(first.date),m(first.unfunded)):metric('Balance at '+a.endAge,m(o.ending))
  ];
  const legend=[['Living',o.initial.spending],['Emergency',o.initial.emergency],['Long term',o.initial.equity]]
   .map(([label,value])=>'<span>'+label+' <b>'+pct(value).toFixed(1)+'%</b></span>').join('');
  $('allocationSummary').innerHTML='<div class="plan-dashboard'+(first?' shortfall':'')+'">'+
   '<div class="plan-metrics">'+metrics.join('')+'</div>'+
   '<div class="plan-allocation"><div class="allocation-bar" aria-hidden="true"><span style="background:var(--spending);width:'+pct(o.initial.spending)+'%"></span><span style="background:var(--emergency);width:'+pct(o.initial.emergency)+'%"></span><span style="background:var(--equity);width:'+pct(o.initial.equity)+'%"></span></div><div class="allocation-breakdown">'+legend+'</div>'+
   '<strong>'+duration(elapsed)+' / '+duration(o.months)+'</strong></div>'+
   (first?coverageChart(elapsed,o.months,a.endAge):'')+
   '</div>'+(o.setupGap>0.005?'<p class="allocation-warning">You need '+escape(m(o.setupGap))+' more to fully fund this starting setup. Available savings are allocated to living costs first, then emergencies.</p>':'');
  if(first)bindCoverage();
  $('refillRule').textContent='Review '+(a.refillMonths===1?'monthly':a.refillMonths===12?'every year':'every '+a.refillMonths/12+' years');
  const totals=[['Living withdrawals funded',o.totalLiving],['Emergency expenses funded',o.totalEmergency],['Unfunded withdrawals',o.totalUnfunded]];
  // When a shortfall occurs the dashboard shows the first missed payment instead of the ending balance.
  if(first)totals.push(['Ending savings',o.ending]);
  const notes=[];
  if(first)notes.push('First unpaid withdrawal in '+monthLabel(first.date)+'. B2 is reserved for emergencies.');
  if(a.shockPercent>0)notes.push(a.shockPercent+'% one-off equity fall in year '+a.shockYear+'.');
  $('bucketOutcome').className='ledger-totals'+(first?' shortfall':'');
  $('bucketOutcome').innerHTML=totals.map(([label,value])=>'<div><span>'+label+'</span><strong>'+escape(m(value))+'</strong></div>').join('')+
   (notes.length?'<small>'+escape(notes.join(' '))+'</small>':'');
 }
 const views=['Buckets','Refills','Expenses','Chart','Ledger'];
 function followLedger(){
  const body=$('bucketTableRows');
  const row=body.rows?.[view==='monthly'?selectedMonth:Math.floor(selectedMonth/12)];
  if(!row)return;
  body.querySelector('[aria-current]')?.removeAttribute('aria-current');
  row.setAttribute('aria-current','true');
  if($('panelLedger').hidden)return;
  const box=body.closest('.table-wrap');
  const rect=row.getBoundingClientRect(),frame=box.getBoundingClientRect();
  const head=body.parentElement.tHead.offsetHeight;
  if(rect.top<frame.top+head||rect.bottom>frame.bottom)
   box.scrollTop+=rect.top-frame.top-(box.clientHeight+head-rect.height)/2;
 }
 function showView(name){
  const cards=$('bucketCards'),compact=name!=='Buckets';
  const changed=cards.dataset.compact!==String(compact);
  cards.dataset.compact=String(compact);
  for(const key of views){
   const active=key===name,button=$('tab'+key);
   button.setAttribute('aria-selected',String(active));
   button.tabIndex=active?0:-1;
   $('panel'+key).hidden=!active;
  }
  if(changed)alignFlights?.();
  if(name==='Ledger')followLedger();
 }
 views.forEach((name,i)=>{
  const button=$('tab'+name);
  button.onclick=()=>showView(name);
  button.addEventListener('keydown',e=>{
   const next={ArrowLeft:(i+views.length-1)%views.length,ArrowRight:(i+1)%views.length,Home:0,End:views.length-1}[e.key];
   if(next===undefined)return;
   e.preventDefault();
   showView(views[next]);
   $('tab'+views[next]).focus();
  });
 });
 function syncMonth(row,a){
  const month=monthLabel(row.date),amount=n=>money(n,a.currency);
  $('expenseMonth').textContent=month+' · Expenses paid '+amount(row.emergencyPaid)+' · B2 remaining '+amount(row.emergency);
  $('chartMonth').textContent=month+' · Closing balance '+amount(row.total);
  for(const el of document.querySelectorAll('[data-expense-month]'))
   el.classList.toggle('current-expense',Number(el.dataset.expenseMonth)===row.month);
  positionMarker?.(row);
  followLedger();
 }
 function renderTable(){
  if(!current)return;const {a,o}=current,monthly=view==='monthly',rows=monthly?o.rows:o.years,m=n=>money(n,a.currency);
  $('bucketYearly').setAttribute('aria-pressed',String(!monthly));$('bucketMonthly').setAttribute('aria-pressed',String(monthly));
  const basis=monthLabel(o.settings.priceMonth),showGap=o.totalUnfunded>.005;
  $('bucketLedgerNote').textContent='Projected amounts use future prices. The last column shows '+basis+' purchasing power at '+a.inflation+'% annual inflation.';
  const headers=['Period','Opening savings','Living costs paid','Extra expenses paid','Refills from B3','Return / loss','Buckets after withdrawals and refills',...(showGap?['Unpaid costs']:[]),'Closing savings','In today’s prices'];
  $('bucketTableHead').innerHTML='<tr>'+headers.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr>';
  const amount=n=>escape(m(n)),detail=(label,n)=>'<small>'+label+' <b>'+amount(n)+'</b></small>';
  $('bucketTableRows').innerHTML=rows.map(r=>{
   const first=monthly?r.month-1:(r.year-1)*12,date=monthLabel(E.monthKey(a.startMonth,first));
   const period=monthly?date:date+' – '+monthLabel(E.monthKey(a.startMonth,Math.min(first+11,o.months-1)));
   const costs=events.filter(e=>e.month>first&&e.month<=Math.min(o.months,first+(monthly?1:12))).map(e=>escape(e.name)).join(', ');
   return '<tr><th scope="row"><button class="inspect-period" type="button" data-inspect-month="'+first+'">'+period+'<small>'+(monthly?planPeriod(r.month):'Year '+r.year)+' · '+ageAt(a,first)+'</small></button></th><td>'+amount(r.opening)+'</td><td>'+amount(r.living)+'</td><td>'+amount(r.emergencyPaid)+(costs?'<small>'+costs+'</small>':'')+'</td><td>'+detail('To B1',r.toSpending)+detail('To B2',r.toEmergency)+'</td><td>'+amount(r.growth)+'</td><td>'+detail('B1 · Living',r.spending)+detail('B2 · Emergency',r.emergency)+detail('B3 · Long term',r.equity)+'</td>'+(showGap?'<td class="negative">'+amount(r.unfunded)+'</td>':'')+'<td class="ledger-closing">'+amount(r.total)+'</td><td class="ledger-real">'+amount(r.realTotal)+'</td></tr>';
  }).join('');
  $('transferRows').innerHTML=o.transfers.length?o.transfers.map(r=>'<tr><th scope="row">'+monthLabel(E.monthKey(a.startMonth,r.month-1))+' <small>'+planPeriod(r.month)+'</small></th><td>'+escape(r.reason)+'</td><td>'+amount(r.toSpending)+'</td><td>'+amount(r.toEmergency)+'</td></tr>').join(''):'<tr><td colspan="4">No transfers from Bucket 3 in this projection.</td></tr>';
  followLedger();
 }
 function inspection(){
  const {a,o}=current,row=o.rows[selectedMonth],phase=row.phases.at(-1),index=phase.nextSpendIndex;
  return {a,o,row,phase,index,target:E.spendingTarget(a,index),reserve:a.emergency*Math.pow(1+a.inflation/100,Math.floor(index/12)),window:E.spendingWindow(a,index)};
 }
 function renderRefill(){
  const {a,o}=current,selected=o.rows[selectedMonth],host=$('refillDiagram');
  const moving=selected.toSpending+selected.toEmergency>.005;
  const row=moving?selected:o.rows.find((r,i)=>i>=selectedMonth&&r.review);
  host.dataset.live=String(moving);
  host.dataset.paused='false';
  $('refillMotion').disabled=false;
  $('refillVisualTitle').textContent=moving?'Refill in '+monthLabel(selected.date):'Scheduled refill preview';
  $('refillMonth').textContent=monthLabel(selected.date);
  if(!row){refillPreview=null;host.replaceChildren();$('refillDate').textContent='No more scheduled reviews';$('refillVisualStatus').textContent='No further scheduled refill within this plan.';$('refillInspect').disabled=true;return;}
  // Preview only the scheduled review. In the selected month include any immediate transfers too.
  const review=row.phases.findIndex(p=>p.key==='review');
  const transfers=moving?row.phases.flatMap((p,i)=>i&&isTransfer(p,row.phases[i-1])?[i]:[]):[];
  const fallback=review>0?review:transfers[0];
  const before={},after={};
  for(const key of ['spending','emergency','equity']){
   const changes=transfers.filter(i=>row.phases[i][key]!==row.phases[i-1][key]);
   const start=changes[0]??fallback,end=changes.at(-1)??fallback;
   before[key]=row.phases[start-1][key];
   after[key]=row.phases[end][key];
  }
  const in1=moving?row.toSpending:after.spending-before.spending,in2=moving?row.toEmergency:after.emergency-before.emergency,total=in1+in2,m=n=>escape(money(n,a.currency)),level=(value,target)=>Math.max(0,Math.min(1,target>0?value/target:0)),gap=Math.max(0,row.targetSpending-after.spending)+Math.max(0,row.targetEmergency-after.emergency);
  refillPreview={month:row.month-1};$('refillInspect').disabled=false;
  $('refillDate').textContent=(moving?'Transfer · ':row===selected?'This review · ':'Next review · ')+monthLabel(row.date);
  const tank=(kind,value,goal)=>'<span class="refill-tank '+kind+'" aria-hidden="true"><span style="--fill:'+level(value,goal)+';--filled:'+level(kind==='spending'?after.spending:after.emergency,goal)+'"></span><i></i></span>';
  const destination=(kind,num,title,goal,transfer)=>'<div class="refill-destination '+kind+'"><div class="refill-destination-heading"><span class="refill-number">'+num+'</span><div><strong>'+title+'</strong><small>'+(kind==='spending'?'Next 5 years':'Emergency reserve')+'</small><span class="refill-mobile-amount">'+(transfer>.005?'+ '+m(transfer)+' refill':goal-before[kind]>.005?'No funds available':'No top-up needed')+'</span></div>'+tank(kind,before[kind],goal)+'</div><div class="refill-balance"><span><small>Before</small>'+m(before[kind])+'</span><span aria-hidden="true">→</span><strong><small>After refill</small>'+m(after[kind])+'</strong></div><div class="refill-target"><span>Target '+m(goal)+'</span><span>'+(goal-after[kind]>.005?'Still short '+m(goal-after[kind]):'✓ Target covered')+'</span></div></div>';
  host.innerHTML='<div class="refill-flow'+(total<.005?' no-transfer':'')+'"><div class="refill-source"><span class="refill-number">03</span><strong>Long-term growth</strong><div class="refill-source-icon" aria-hidden="true"><svg viewBox="0 0 48 32" fill="none"><path d="M4 27l13-12 10 6L43 4M31 4h12v12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div><small>Available before refill</small><b>'+m(before.equity)+'</b><div class="refill-source-total">'+(total>.005?'− '+m(total)+' transferred':gap>.005?'No funds available':'No transfer needed')+'</div><small>Remaining '+m(after.equity)+'</small></div><div class="refill-routes" aria-hidden="true"><svg viewBox="0 0 100 200" preserveAspectRatio="none"><path class="refill-track" d="M0 100H38V45H100M38 100V155H100"/><path class="refill-stream spending'+(in1>.005?' active':'')+'" d="M0 100H38V45H100"/><path class="refill-stream emergency'+(in2>.005?' active':'')+'" d="M0 100H38V155H100"/></svg><span class="refill-transfer spending">'+(in1>.005?'+ '+m(in1):row.targetSpending-before.spending>.005?'No funds available':'Already covered')+'</span><span class="refill-transfer emergency">'+(in2>.005?'+ '+m(in2):row.targetEmergency-before.emergency>.005?'No funds available':'Already covered')+'</span></div><div class="refill-destinations">'+destination('spending','01','Living costs',row.targetSpending,in1)+destination('emergency','02','Emergency',row.targetEmergency,in2)+'</div></div>';
  $('refillVisualStatus').textContent=transfers.length>1?'Month totals include multiple transfers. See the ledger for individual movements.':gap>.005?'Available money used · targets still short by '+money(gap,a.currency):total>.005?'✓ Targets covered · money moved, not new income':'✓ Both targets already covered · no money moved';
 }
 function historyMonth(row,key){
  const opening=row.phases[0][key],closing=row[key],incoming=key==='spending'?row.toSpending:key==='emergency'?row.toEmergency:0,outgoing=key==='equity'?row.toSpending+row.toEmergency:0,withdrawals=key==='spending'?row.living:key==='emergency'?row.emergencyPaid:0,market=key==='equity'?row.shock:0;
  const credit=row.phases.findIndex(p=>p.key==='closing'),returns=credit>0?row.phases[credit][key]-row.phases[credit-1][key]:0;
  return {opening,closing,incoming,outgoing,withdrawals,market,returns};
 }
 function renderHistory(){
  const panel=$('bucketHistory');panel.hidden=!current||!historyBucket;if(panel.hidden)return;
  const {a,o}=current,key=historyBucket,names={spending:'01 · Living costs',emergency:'02 · Emergency reserve',equity:'03 · Long-term growth'},monthly=historyView==='monthly',m=n=>escape(money(n,a.currency,2)),signed=n=>Math.abs(n)<.005?'—':(n>0?'+':'−')+m(Math.abs(n));
  $('bucketHistoryTitle').textContent='Bucket '+names[key];
  $('bucketHistoryMonthly').setAttribute('aria-pressed',String(monthly));$('bucketHistoryYearly').setAttribute('aria-pressed',String(!monthly));
  $('bucketHistoryTabs').innerHTML=Object.entries(names).map(([kind,name])=>'<button type="button" data-history-bucket="'+kind+'" aria-pressed="'+(kind===key)+'">'+escape(name)+'</button>').join('');
  const groups=monthly?o.rows.map(row=>[row]):o.years.map(year=>o.rows.slice((year.year-1)*12,year.year*12));
  $('bucketHistoryRows').innerHTML=groups.map(rows=>{
   const first=rows[0],last=rows.at(-1),values=rows.map(row=>historyMonth(row,key)),totals={opening:values[0].opening,closing:values.at(-1).closing};
   for(const field of ['incoming','outgoing','withdrawals','market','returns'])totals[field]=values.reduce((sum,value)=>sum+value[field],0);
   const selected=selectedMonth>=first.month-1&&selectedMonth<last.month;
   const events=[];for(const row of rows){const v=historyMonth(row,key),date=monthLabel(row.date);if(row.month%12===0)events.push('Year-end return · '+date);if(v.incoming+v.outgoing>.005)events.push((row.review?'Scheduled refill':'Immediate refill')+' · '+date);else if(row.review)events.push('Review · no transfer · '+date);if(key==='emergency'&&row.dueEmergency>0)events.push('Emergency expense · '+date);if(v.market)events.push('Market fall · '+date);}
   if(key==='emergency')for(const expense of o.events.filter(e=>e.month>=first.month&&e.month<=last.month))events.push(expense.name+' · '+(expense.refill==='scheduled'?'Refill at next review':'Refill immediately'));
   const unpaid=rows.reduce((sum,row)=>sum+(key==='spending'?row.dueLiving-row.living:key==='emergency'?row.dueEmergency-row.emergencyPaid:0),0);
   if(unpaid>.005)events.push('Unpaid withdrawals: '+money(unpaid,a.currency,2));
   const label=monthly?monthLabel(first.date):'Year '+first.year,range=monthly?planPeriod(first.month):monthLabel(first.date)+' – '+monthLabel(last.date);
   return '<tr'+(selected?' class="history-selected" aria-current="true"':'')+'><th scope="row"><button class="inspect-period" type="button" data-history-month="'+(first.month-1)+'">'+escape(label)+'<small>'+escape(range)+'</small></button>'+events.map(event=>'<span class="history-event">'+escape(event)+'</span>').join('')+'</th><td>'+m(totals.opening)+'</td><td>'+signed(totals.incoming)+'</td><td>'+signed(-totals.outgoing)+'</td><td>'+signed(-totals.withdrawals)+'</td><td>'+signed(totals.market)+'</td><td class="history-return">'+signed(totals.returns)+'</td><td><strong>'+m(totals.closing)+'</strong></td></tr>';
  }).join('');
  const row=o.rows[selectedMonth];
  $('bucketHistoryStatus').textContent=monthLabel(row.date)+' · The highlighted row includes the selected month. Figures cover the whole period.';
  $('bucketHistoryDetailTitle').textContent=monthLabel(row.date)+' · monthly movements';
  $('bucketHistoryDetails').innerHTML=row.phases.map((phase,i)=>'<tr><th scope="row">'+escape(phase.label)+'</th><td>'+(i?signed(phase[key]-row.phases[i-1][key]):'—')+'</td><td>'+m(phase[key])+'</td></tr>').join('')+'<tr class="ledger-closing"><th scope="row">Closing balance</th><td>—</td><td>'+m(row[key])+'</td></tr>';
 }
 function renderCalendar(a,o,row){
  const year=row.date.slice(0,4);
  const january=E.monthIndex(year+'-01')-E.monthIndex(a.startMonth);
  const first=Math.max(0,january),last=Math.min(o.months-1,january+11);
  $('bucketYear').textContent=year;
  $('bucketPrevYear').disabled=first===0;
  $('bucketNextYear').disabled=last===o.months-1;
  $('bucketPrevYear').onclick=()=>selectMonth(Math.max(0,january-12));
  $('bucketNextYear').onclick=()=>selectMonth(last+1);
  const slider=$('bucketSlider');
  slider.min=first;slider.max=last;slider.value=selectedMonth;
  slider.disabled=first===last;
  slider.style?.setProperty?.('--progress',(first===last?50:(selectedMonth-first)*100/(last-first))+'%');
  slider.setAttribute('aria-valuetext',monthLabel(row.date));
  $('bucketPlay').disabled=false;
  const months=$('bucketMonths');
  const range=year+'-'+first+'-'+last+'-'+a.startMonth;
  if(months.dataset.range!==range || !months.innerHTML){
   months.dataset.range=range;
   months.innerHTML=o.rows.slice(first,last+1).map(r=>{
    const label=monthLabel(r.date);
    return '<button type="button" data-plan-month="'+(r.month-1)+'" aria-label="'+label+'" aria-pressed="'+(r===row)+'">'+label.split(' ')[0]+'</button>';
   }).join('');
  }else{
   for(const button of months.children||[])button.setAttribute('aria-pressed',String(Number(button.dataset.planMonth)===selectedMonth));
  }
 }
 function renderExplorer(animate=false){
  remainingDelay=0;
  if(!current)return;

  const {a,o}=current;selectedMonth=Math.max(0,Math.min(o.months-1,selectedMonth));const row=o.rows[selectedMonth];
  const {phase,index,target,reserve,window}=inspection(),m=n=>money(n,a.currency),exact=n=>money(n,a.currency,2),percent=(balance,goal)=>goal>0?balance/goal*100:0;

  syncMonth(row,a);
  renderCalendar(a,o,row);
  $('bucketTimelineLabel').textContent=monthLabel(row.date);
  $('bucketTimelineLabel').setAttribute('title',duration(row.month)+' of '+duration(o.months)+' · '+ageAt(a,selectedMonth));

  const summary=[['Opening balance',row.opening],['Withdrawn',row.living+row.emergencyPaid]];
  if(row.growth)summary.push(['Return / loss',row.growth]);
  if(row.unfunded>.005)summary.push(['Unpaid',row.unfunded]);
  summary.push(['Remaining at month end',row.total]);
  $('bucketMonthSummary').innerHTML=summary.map(([label,value])=>'<div><span>'+label+'</span><strong>'+escape(m(value))+'</strong></div>').join('');
  $('bucketPrevious').disabled=selectedMonth===0;$('bucketNext').disabled=selectedMonth===o.months-1;
  $('bucketNextRefill').disabled=!findNextRefill();
  function flow(kind){
   const paid=kind==='spending'?row.living:kind==='emergency'?row.emergencyPaid:0;
   const refill=kind==='spending'?row.toSpending:kind==='emergency'?row.toEmergency:-(row.toSpending+row.toEmergency);
   const movements=[];
   if(kind==='equity'&&row.shock<-.005)movements.push('−'+m(-row.shock)+' market loss');
   if(row.phases.at(-1).key==='closing'){
    const gain=phase[kind]-row.phases.at(-2)[kind];
    if(Math.abs(gain)>.005)movements.push((gain>0?'+':'−')+m(Math.abs(gain))+' return');
   }
   if(paid>.005)movements.push('−'+m(paid)+' withdrawn');
   if(Math.abs(refill)>.005)movements.push((refill>0?'+':'−')+m(Math.abs(refill))+' refill');
   return '<span class="bucket-flow">'+escape(movements.join(' · '))+'</span>';
  }
  const cards=[['spending','01','Living costs','Next 5 years · '+monthLabel(E.monthKey(a.startMonth,index)),phase.spending,'Hybrid funds','5-year target: '+m(target)+' · '+a.spendingReturn+'% assumed return',target,'of next 5-year target'],['emergency','02','Emergency reserve','Medical needs & unexpected costs',phase.emergency,'Bonds / hybrid funds','Inflation-adjusted target: '+m(reserve)+' · '+a.emergencyReturn+'% assumed return',reserve,'of emergency target'],['equity','03','Long-term growth','Refills the other buckets',phase.equity,'Equity funds',a.equityReturn+'% assumed return · balances change when refilling',o.initial.equity,'of starting long-term amount']];
  alignFlights=null;
  $('bucketCards').dataset.paused='false';
  const topUp='<div class="bucket-topup"><span>Top-up needed</span><strong>'+escape(exact(Math.max(0,target-phase.spending)))+'</strong></div>';
  $('bucketCards').innerHTML=cards.map(([kind,bucket,title,role,amount,type,caption,goal,description])=>'<article class="bucket-card '+kind+'"><div class="bucket-index"><span>BUCKET '+bucket+'</span><button class="bucket-view" type="button" data-history-open="'+kind+'" aria-controls="bucketHistory" aria-expanded="'+(historyBucket===kind)+'" aria-label="View Bucket '+bucket+' transaction history"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg><span>Activity</span></button></div><h3>'+title+'</h3><p class="bucket-role">'+escape(role)+'</p><p class="bucket-value">'+escape(m(amount))+'</p>'+flow(kind)+bucketIllustration(kind,percent(amount,goal),description)+'<p class="bucket-caption">'+escape(caption)+'</p>'+(kind==='spending'?topUp:'')+'<span class="fund-type">'+type+'</span>'+(kind==='emergency'?'<button class="extra-withdrawal-button" type="button" data-extra-withdrawal="true" aria-controls="extraWithdrawalPanel" aria-expanded="'+!$('extraWithdrawalPanel').hidden+'">＋ Extra withdrawal</button>':'')+'</article>').join('');
  $('rollingWindow').textContent='Next 5 years: '+monthLabel(E.monthKey(a.startMonth,index))+' to '+monthLabel(E.monthKey(a.startMonth,index+59))+'. Next monthly budget: '+exact(E.spendingAt(a,index))+'. At plan start the five-year target was '+exact(o.target1)+'. This target moves forward after a withdrawal; it is not refilled automatically every month.';
  $('fiveYearRows').innerHTML=window.map(r=>'<tr><th scope="row">'+escape(monthLabel(E.monthKey(a.startMonth,r.from))+' – '+monthLabel(E.monthKey(a.startMonth,r.to)))+'</th><td>'+duration(r.months)+'</td><td>'+escape(exact(r.monthly))+'</td><td>'+escape(exact(r.total))+'</td></tr>').join('');
  $('fiveYearTotal').innerHTML='<tr><th scope="row">Full rolling reserve</th><td>5 years</td><td>Inflation adjusted</td><td>'+escape(exact(target))+'</td></tr>';
  const signed=n=>Math.abs(n)<.005?'—':(n>0?'+':'−')+exact(Math.abs(n));
  $('bucketMonthLedger').innerHTML=row.phases.map((p,i)=>{const prev=row.phases[i-1],balance=i===0,cells=['spending','emergency','equity','total'].map(k=>balance?exact(p[k]):signed(p[k]-prev[k]));return '<tr><th scope="row">'+escape(p.label)+(p.missing>.005?' · unpaid '+escape(exact(p.missing)):'')+'</th>'+cells.map(value=>'<td>'+escape(value)+'</td>').join('')+'</tr>';}).join('')+'<tr class="ledger-closing"><th scope="row">Closing balances</th>'+['spending','emergency','equity','total'].map(k=>'<td>'+escape(exact(row[k]))+'</td>').join('')+'</tr>';
  renderHistory();renderRefill();
  const steps=movementSteps(row);
  monthDelay=phaseMs*Math.max(1,steps.length);
  if(animate){
   animateMoney(steps,{spending:target,emergency:reserve,equity:o.initial.equity},a.currency);
   const transferIndex=steps.findIndex(step=>step.routes.some(route=>route.type==='refill'));
   $('refillDiagram').style?.setProperty?.('--refill-delay',Math.max(0,transferIndex)*phaseMs+'ms');
  }else $('refillDiagram').style?.removeProperty?.('--refill-delay');
 }
 function isTransfer(phase,prev){
  return ['review','spendingTopup','emergencyTopup','emergencyRefill'].includes(phase.key)&&phase.equity<prev.equity;
 }
 function findNextRefill(){
  if(!current)return null;
  const index=current.o.rows.findIndex((row,i)=>i>selectedMonth&&row.toSpending+row.toEmergency>.005);
  return index<0?null:{month:index};
 }
 function setPlaybackControls(playing){
  $('bucketPlay').title=playing?'Pause':'Play';
  $('bucketPlay').setAttribute('aria-label',playing?'Pause':'Play');
  $('refillMotion').textContent=playing?'Ⅱ Pause':'▶ Play';
  $('refillMotion').setAttribute('aria-label',playing?'Pause timeline':'Play timeline');
  for(const id of ['bucketPlay','refillMotion'])$(id).setAttribute('aria-pressed',String(playing));
 }
 function freezeMotion(paused){
  $('refillDiagram').dataset.paused=String(paused);
  $('bucketCards').dataset.paused=String(paused);
  const cards=$('bucketCards');
  for(const animation of cards.getAnimations?.({subtree:true})||[]){
   if(paused&&animation.playState==='running')animation.pause();
   if(!paused&&animation.playState==='paused')animation.play();
  }
 }
 function pausePlayback(){
  if(playback!==null){
   remainingDelay=Math.max(1,deadline-Date.now());
   clearTimeout(playback);
   playback=null;
   freezeMotion(true);
  }
  setPlaybackControls(false);
 }
 function togglePlayback(){
  if(!current||playback!==null){pausePlayback();return;}
  if(!remainingDelay){
   if(selectedMonth===current.o.months-1)selectedMonth=0;
   renderExplorer(true);
  }
  freezeMotion(false);
  setPlaybackControls(true);
  function schedule(){
   const delay=remainingDelay||monthDelay;
   remainingDelay=0;
   deadline=Date.now()+delay;
   playback=setTimeout(tick,delay);
  }
  function tick(){
   if(!current||selectedMonth>=current.o.months-1){pausePlayback();remainingDelay=0;return;}
   selectedMonth++;
   renderExplorer(true);
   schedule();
  }
  schedule();
 }
 function selectMonth(index){pausePlayback();if(!current)return;selectedMonth=index;renderExplorer(true);}
 function renderChart(a,o){
  const w=1100,h=310,l=95,r=25,t=25,b=40,max=Math.max(1,...o.path.map(p=>p.total))*1.07,x=n=>l+(w-l-r)*n/o.months,y=n=>h-b-(h-t-b)*n/max;
  let svg='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Stacked balances of all three retirement buckets"><title>Three bucket balances through age '+a.endAge+'</title>';
  for(let i=0;i<=4;i++){const n=max*i/4;svg+='<line x1="'+l+'" x2="'+(w-r)+'" y1="'+y(n)+'" y2="'+y(n)+'" stroke="#24485c"/><text x="'+(l-12)+'" y="'+(y(n)+4)+'" fill="#b0c3cf" font-size="12" text-anchor="end">'+new Intl.NumberFormat(a.currency==='INR'?'en-IN':'en',{notation:'compact',maximumFractionDigits:1}).format(n)+'</text>';}
  for(let i=0;i<=5;i++){const n=o.months*i/5;svg+='<text x="'+x(n)+'" y="'+(h-10)+'" fill="#b0c3cf" font-size="12" text-anchor="middle">Age '+(a.age+((a.startAgeMonths||0)+n)/12).toFixed(0)+'</text>';}
  const edges=[p=>0,p=>p.spending,p=>p.spending+p.emergency,p=>p.total],colors=['#55ddc3','#ffc68c','#b6a1ff'];
  for(let layer=0;layer<3;layer++){const upper=o.path.map((p,i)=>(i?'L':'M')+x(p.month).toFixed(2)+' '+y(edges[layer+1](p)).toFixed(2)).join(' '),lower=o.path.slice().reverse().map(p=>'L'+x(p.month).toFixed(2)+' '+y(edges[layer](p)).toFixed(2)).join(' ');svg+='<path d="'+upper+' '+lower+' Z" fill="'+colors[layer]+'" fill-opacity=".18"/><path d="'+upper+'" fill="none" stroke="'+colors[layer]+'" stroke-width="2"/>';}
  svg+='<g class="month-marker" pointer-events="none"><line y1="'+t+'" y2="'+(h-b)+'" stroke="currentColor" stroke-dasharray="5 4"/><circle r="6" fill="currentColor" stroke="white" stroke-width="2"/></g></svg>';
  $('bucketChart').innerHTML=svg;
  const marker=$('bucketChart').querySelector?.('.month-marker');
  positionMarker=row=>{
   marker?.setAttribute('transform','translate('+x(row.month)+' 0)');
   marker?.querySelector('circle').setAttribute('cy',y(row.total));
  };
  positionMarker(o.rows[selectedMonth]);
  if(typeof ChartHover!=='undefined')ChartHover.attach($('bucketChart'),{currency:a.currency,top:t,bottom:h-b,points:o.path.map(p=>({x:x(p.month),ys:[y(p.spending),y(p.spending+p.emergency),y(p.total)],title:ageAt(a,p.month)+' · '+(p.month?'End of '+duration(p.month):'Starting allocation'),rows:[['Bucket 1 · Living costs',p.spending],['Bucket 2 · Emergency',p.emergency],['Bucket 3 · Long term',p.equity],['Total savings',p.total]]}))});
 }
 function update(){
  timing();
  pausePlayback();
  for(const key of amounts){
   const field=$('b-'+key);
   if(field!==document.activeElement)groupAmount(field);
  }
  for(const n of document.querySelectorAll('.b-code'))n.textContent=$('b-currency').value;

  try{
   const inputs=read(),o=E.project(inputs,events),a=o.openingSettings;current={a,o};events=o.events;
   renderEvents(a);renderAllocation(a,o);renderExplorer();renderChart(a,o);renderTable();$('bucketError').textContent='';$('bucketReport').disabled=false;
   try{localStorage.setItem(KEY,JSON.stringify({version:1,settings:inputs,events}));$('bucketSave').textContent='Saved privately · Separate from all other planners';}catch{$('bucketSave').textContent='Browser saving unavailable. Download a report to keep this plan.';}
  }catch(e){
   alignFlights=positionMarker=null;$('expenseMonth').textContent=$('chartMonth').textContent='';
   current=null;refillPreview=null;$('refillMonth').textContent='';$('refillVisualTitle').textContent='Scheduled refill preview';$('refillDiagram').replaceChildren();$('refillDate').textContent='';$('refillVisualStatus').textContent='';$('refillInspect').disabled=true;$('refillMotion').disabled=true;renderHistory();$('bucketError').textContent=e.message;$('bucketReport').disabled=true;$('bucketSave').textContent='Correct the inputs to update your plan.';
   for(const id of ['bucketMonths','bucketYear','bucketTimelineLabel','allocationSummary','bucketCards','bucketOutcome','bucketChart','bucketTableHead','bucketTableRows','bucketLedgerNote','transferRows','fiveYearRows','fiveYearTotal','bucketMonthLedger','bucketMonthSummary'])$(id).replaceChildren();$('refillRule').textContent='Complete valid inputs to see refill rules.';$('rollingWindow').textContent='';for(const id of ['bucketPlay','bucketSlider','bucketPrevYear','bucketNextYear','bucketPrevious','bucketNext','bucketNextRefill'])$(id).disabled=true;
  }
 }
 async function downloadReport(){
  if(!current)return;try{
   const {a,o}=current,m=n=>money(n,a.currency,2),inputValues={'Plan currency':a.currency,'Input price month':monthLabel(o.settings.priceMonth),'Monthly spending in base-month prices':m(o.settings.monthly),'Withdrawal start month':monthLabel(a.startMonth),'Inspected calendar month':monthLabel(o.rows[selectedMonth].date),'Starting retirement savings':m(a.corpus),['Starting savings in '+monthLabel(E.defaults.priceMonth)+' prices']:m(o.openingInTodayMoney),'Starting monthly spending':m(a.monthly),'Current age':Number($('b-age').value),'Estimated age at first withdrawal':ageAt(a,0),'Plan duration':duration(o.months),'Plan until age':a.endAge,'Annual inflation':a.inflation+'%','Emergency reserve':m(a.emergency),'Bucket 1 annual return':a.spendingReturn+'%','Bucket 2 annual return':a.emergencyReturn+'%','Bucket 3 annual return':a.equityReturn+'%','Scheduled refill interval':duration(a.refillMonths),'One-off equity fall':a.shockPercent+'%','Equity fall in plan year':a.shockYear};
   const sections=[{title:'Starting bucket allocation',headers:['Bucket','Starting amount','Purpose'],rows:[['1 · Hybrid funds',m(o.initial.spending),'Next 5 years of inflation-adjusted spending'],['2 · Bonds / hybrid funds',m(o.initial.emergency),'Emergency reserve'],['3 · Equity',m(o.initial.equity),'Long-term growth and refills']]},{title:'First five years of spending',headers:['Plan year','Monthly spending','Annual cost'],rows:o.firstFiveYears.map(r=>[r.year,m(r.monthly),m(r.annual)])},{title:'Saved emergency expenses',headers:['Name','Plan period','Entered amount','Price basis','Refill reserve','Status'],rows:events.map(e=>[e.name,planPeriod(e.month),m(e.amount),e.inflate?'Today’s prices':'Future prices',e.refill==='scheduled'?'At next scheduled review':'Immediately',e.month>o.months?'Outside horizon':'Included'])}];
   const inspected=inspection(),selectedRow=inspected.row;
   sections.unshift({title:'Month-end balances',headers:['Setting','Value'],rows:[['Calendar month',monthLabel(selectedRow.date)],['Living bucket balance',m(inspected.phase.spending)],['Emergency bucket balance',m(inspected.phase.emergency)],['Long-term bucket balance',m(inspected.phase.equity)],['Next 5-year spending target',m(inspected.target)],['Top-up needed',m(Math.max(0,inspected.target-inspected.phase.spending))],['Reserve window',monthLabel(E.monthKey(a.startMonth,inspected.index))+' to '+monthLabel(E.monthKey(a.startMonth,inspected.index+59))]]},{title:'Rolling five-year spending window',headers:['From','Through','Duration','Monthly spending','Period cost'],rows:inspected.window.map(r=>[monthLabel(E.monthKey(a.startMonth,r.from)),monthLabel(E.monthKey(a.startMonth,r.to)),duration(r.months),m(r.monthly),m(r.total)])},{title:'Steps in the inspected month',headers:['Step','Living balance','Emergency balance','Long-term balance','Combined balance','Unfunded at step'],rows:selectedRow.phases.map(p=>[p.label,m(p.spending),m(p.emergency),m(p.equity),m(p.total),m(p.missing)])});
   const headers=['Period','Calendar month','Age','Living costs paid','Emergency costs paid','Return / loss','3 → Living','3 → Emergency','Living bucket','Emergency bucket','Long-term bucket','Total remaining','Unfunded'];
   for(const [title,rows,monthly] of [['Year-by-year plan',o.years,false],['Complete monthly schedule',o.rows,true]])sections.push({title,headers:[...headers,"Closing balance in "+monthLabel(a.priceMonth)+" prices"],rows:rows.map(r=>[monthly?planPeriod(r.month):'Year '+r.year,monthLabel(monthly?r.date:E.monthKey(a.startMonth,(r.year-1)*12)),ageAt(a,monthly?r.month-1:(r.year-1)*12),...['living','emergencyPaid','growth','toSpending','toEmergency','spending','emergency','equity','total','unfunded','realTotal'].map(k=>m(r[k]))])});
   sections.push({title:'Transfers from Bucket 3',headers:['Plan period','Reason','To living costs','To emergency'],rows:o.transfers.map(r=>[planPeriod(r.month),r.reason,m(r.toSpending),m(r.toEmergency)])});
   const html=CalculatorReport.build({kind:'buckets',title:'Three-bucket retirement report',currency:a.currency,inputs:inputValues,snapshot:{inputs:o.settings,events,inspection:{month:selectedMonth,date:selectedRow.date,phase:inspected.phase.key,nextSpendingIndex:inspected.index},results:o},metrics:[['Starting savings',m(a.corpus)],['Starting setup shortfall',m(o.setupGap)],['First unfunded withdrawal',o.firstShortfall===null?'None through age '+a.endAge:ageAt(a,o.firstShortfall-1)],['Ending savings',m(o.ending)],['Living withdrawals funded',m(o.totalLiving)],['Emergency costs funded',m(o.totalEmergency)],['Investment growth / loss',m(o.totalGrowth)],['Unfunded withdrawals',m(o.totalUnfunded)]],points:o.path.map(p=>[p.age,p.total]),xLabel:'Age',sections,notes:['Standalone preview. No income or new investment contributions are added. Bucket 1 holds five years of undiscounted, inflation-adjusted spending; Bucket 2 is an emergency reserve; Bucket 3 holds the remainder. Fund categories are model labels, not recommendations.', 'Monthly order: equity shock, scheduled review/refills, emergency and living withdrawals, optional replenishment of a used emergency reserve, then return accrual. Each expense can refill immediately or wait for the next scheduled review. Deferred withdrawals remain deducted until a review; immediate withdrawals in the meantime do not restore those deferred amounts. Returns are credited only at the end of every plan year from the withdrawal start month. Transfers are limited to Bucket 3 and cannot create money. Bucket 2 does not pay regular living costs.', 'Scheduled refills top up the next 5 years of spending and the inflation-adjusted emergency target. If a withdrawal cannot be covered, an immediate refill is attempted. Planned emergency expenses at today’s prices inflate to their event month. Outside-horizon expenses are preserved but excluded.', 'The selected month and closing balances are preserved in this report. The five-year reserve means the next 5 years of living withdrawals after that month, including future inflation increases; its window can extend beyond the projection horizon.', 'Spending and the emergency reserve target step up with inflation annually. Returns are credited at the end of every plan year, measured from your withdrawal start month. Each bucket uses its average of the 12 monthly balances after withdrawals and transfers. Uncredited returns cannot be spent and do not compound within the year. Negative returns are limited to the available bucket balance at year end. The market-fall scenario applies once before transfers in its selected year. Returns can be negative. A positive ending balance only funds the selected horizon.']});
   await CalculatorReport.download(html,'buckets',a.currency);$('bucketSave').textContent='Report downloaded. Open it offline or use Print → Save as PDF.';
  }catch(e){$('bucketError').textContent='Report could not be created. '+e.message;}
 }
 try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved&&saved.version===1){const a=E.validate(saved.settings);events=E.validateEvents(saved.events,E.planMonths(a));restore(a);}else restore(E.defaults);}catch{events=[];restore(E.defaults);}
 $('bucketForm').addEventListener('input',update);$('bucketForm').addEventListener('change',e=>{if(e.target.type==='month'||e.target.tagName==='SELECT')update();});$('bucketForm').addEventListener('submit',e=>{e.preventDefault();update();});$('b-currency').onchange=update;
 $('bucketReset').onclick=()=>{events=[];selectedMonth=0;restore(E.defaults);$('emergencyForm').reset();$('eventRefill').value='immediate';$('extraWithdrawalPanel').hidden=true;$('extraReason').value='';$('extraAmount').value='';$('extraDate').value='';$('extraRefill').value='scheduled';$('extraWithdrawalError').textContent='';$('extraWithdrawalSaved').textContent='';$('eventError').textContent='';update();};
 $('bucketPlay').onclick=togglePlayback;
 $('bucketSlider').oninput=()=>selectMonth(Number($('bucketSlider').value));
 $('bucketSlider').addEventListener('pointerdown',pausePlayback);
 document.addEventListener?.('visibilitychange',()=>{if(document.hidden)pausePlayback();});
 if(typeof window!=='undefined'){window.addEventListener('pagehide',pausePlayback);window.addEventListener('resize',()=>alignFlights?.());}
 $('bucketPrevious').onclick=()=>selectMonth(selectedMonth-1);$('bucketNext').onclick=()=>selectMonth(selectedMonth+1);
 $('bucketMonths').addEventListener('click',e=>{
  const button=e.target.closest('[data-plan-month]');
  if(button)selectMonth(Number(button.dataset.planMonth));
 });
 $('b-age').addEventListener('input',()=>{ageOffset=0;restoredAge=null;});
 $('b-startMonth').addEventListener('input',()=>{selectedMonth=0;});
 $('refillMotion').onclick=togglePlayback;
 $('refillInspect').onclick=()=>{if(current&&refillPreview){selectMonth(refillPreview.month);$('bucketNavigator').scrollIntoView?.({block:'start',behavior:canAnimate()?'smooth':'auto'});}};
 $('bucketNextRefill').onclick=()=>{const next=findNextRefill();if(next){selectMonth(next.month);}};

 $('bucketCards').addEventListener('click',e=>{
  pausePlayback();
  const extra=e.target.closest('[data-extra-withdrawal]');
  if(extra?.dataset.extraWithdrawal&&current){$('extraWithdrawalPanel').hidden=false;$('extraDate').min=current.a.startMonth;$('extraDate').max=E.monthKey(current.a.startMonth,current.o.months-1);$('extraDate').value=current.o.rows[selectedMonth].date;$('extraRefill').value='scheduled';$('extraWithdrawalError').textContent='';$('extraWithdrawalSaved').textContent='';renderExplorer();$('extraWithdrawalPanel').scrollIntoView?.({block:'nearest',behavior:canAnimate()?'smooth':'auto'});$('extraReason').focus?.();return;}
  const button=e.target.closest('[data-history-open]');if(button&&current){historyBucket=button.dataset.historyOpen;renderExplorer();$('bucketHistory').scrollIntoView?.({block:'nearest',behavior:canAnimate()?'smooth':'auto'});}
 });
 $('extraWithdrawalClose').onclick=()=>{$('extraWithdrawalPanel').hidden=true;if(current)renderExplorer();};
 $('extraWithdrawalForm').addEventListener('submit',e=>{
  e.preventDefault();try{
   const a=read(),date=$('extraDate').value,offset=E.monthIndex(date)-E.monthIndex(a.startMonth),horizon=E.planMonths(a);
   if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(date)||!Number.isInteger(offset)||offset<0||offset>=horizon)throw new Error('Choose a withdrawal month within your plan.');
   const entry={id:'extra_'+Date.now()+'_'+events.length,name:$('extraReason').value.trim(),amount:Number($('extraAmount').value),month:offset+1,inflate:false,refill:$('extraRefill').value};
   events=E.validateEvents([...events,entry],horizon);selectedMonth=offset;historyBucket='emergency';historyView='monthly';update();
   if(!current)return;

   $('extraWithdrawalError').textContent='';$('extraWithdrawalSaved').textContent='Added '+money(entry.amount,a.currency)+' · '+monthLabel(date)+'. Recorded in Bucket 2 history. You can remove it from the one-off expenses list.';$('extraReason').value='';$('extraAmount').value='';
  }catch(error){$('extraWithdrawalError').textContent=error.message;$('extraWithdrawalSaved').textContent='';}
 });
 $('bucketHistoryClose').onclick=()=>{historyBucket=null;renderExplorer();};
 $('bucketHistoryTabs').addEventListener('click',e=>{const button=e.target.closest('[data-history-bucket]');if(button&&current){historyBucket=button.dataset.historyBucket;renderExplorer();}});
 $('bucketHistoryMonthly').onclick=()=>{historyView='monthly';renderHistory();};
 $('bucketHistoryYearly').onclick=()=>{historyView='yearly';renderHistory();};
 $('bucketHistoryRows').addEventListener('click',e=>{const button=e.target.closest('[data-history-month]');if(button&&current)selectMonth(Number(button.dataset.historyMonth));});

 $('bucketTableRows').addEventListener('click',e=>{const button=e.target.closest('[data-inspect-month]');if(button){selectMonth(Number(button.dataset.inspectMonth));$('bucketNavigator').scrollIntoView({block:'start',behavior:canAnimate()?'smooth':'auto'});}});
 $('bucketYearly').onclick=()=>{view='yearly';renderTable();};$('bucketMonthly').onclick=()=>{view='monthly';renderTable();};$('bucketReport').onclick=downloadReport;
 $('emergencyForm').addEventListener('submit',e=>{
  e.preventDefault();try{
   const a=read(),year=Number($('eventYear').value),month=Number($('eventMonth').value),amount=Number($('eventAmount').value),name=$('eventName').value.trim();
   if(!Number.isInteger(year)||year<1||(year-1)*12+month>E.planMonths(a)||!Number.isInteger(month)||month<1||month>12)throw new Error('Choose a whole plan year within your horizon and month 1–12.');
   const entry={id:'event_'+Date.now()+'_'+events.length,name,amount,month:(year-1)*12+month,inflate:$('eventBasis').value==='today',refill:$('eventRefill').value||'immediate'};
   const candidate=E.validateEvents([...events,entry],E.planMonths(a));events=candidate;$('eventName').value='';$('eventAmount').value='';$('eventError').textContent='';update();
  }catch(error){$('eventError').textContent=error.message;}
 });
 $('bucketEvents').addEventListener('click',e=>{const button=e.target.closest('[data-remove-event]');if(button){const index=Number(button.dataset.removeEvent);if(Number.isInteger(index)&&index>=0&&index<events.length){events.splice(index,1);update();}}});
 CalculatorReport.bindImport({button:$('bucketImport'),input:$('bucketImportFile'),status:$('bucketImportStatus'),kind:'buckets',restore(saved){
  const a=E.validate(saved.inputs),clean=E.validateEvents(saved.events,E.planMonths(a)),projection=E.project(a,clean);
  events=clean;restore(a);historyBucket=null;$('extraWithdrawalPanel').hidden=true;
  selectedMonth=Number.isInteger(saved.inspection?.month)&&saved.inspection.month>=0&&saved.inspection.month<projection.months?saved.inspection.month:0;
  update();
 }});
 update();
})();
