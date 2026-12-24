(function(){
 'use strict';
 const E=CustomPlan,$=id=>document.getElementById(id),KEY='intimetec-custom-plan-v1';
 const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let plan=E.createPlan(),result,assetEdit=null,loanEdit=null,flowEdit=null,transactionEdit=null,pending=null,year=0,selected=plan.startMonth,storage=true,importVersion=0;
 const uid=prefix=>prefix+'_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,9);
 const money=value=>(typeof compactINR==='function'&&compactINR(value,plan.currency))||new Intl.NumberFormat(plan.currency==='INR'?'en-IN':'en-US',{style:'currency',currency:plan.currency,maximumFractionDigits:0}).format(value);
 const label=month=>new Intl.DateTimeFormat('en',{month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T00:00:00Z'));
 const changeFor=(candidate,month)=>{let entry=candidate.overrides.find(o=>o.month===month);if(!entry){entry={month,sip:null,note:'',flows:[]};candidate.overrides.push(entry);}return entry;};
 const clone=()=>JSON.parse(E.exportPlan(plan));
 function error(message){$('error').textContent=message;$('error').hidden=!message;}
 function save(){try{localStorage.setItem(KEY,E.exportPlan(plan));storage=true;hasSavedPlan=true;}catch{storage=false;}$('saveState').textContent=storage?'Saved in this browser':'Browser saving unavailable — save a plan file';}
 function apply(candidate,message='Plan updated.',keepSettings=false){
  try{const clean=E.validate(candidate),projection=E.project(clean);plan=clean;result=projection;save();error('');render(!keepSettings);$('status').textContent=message;return true;}catch(e){error('Change not applied. '+e.message);return false;}
 }
 function options(select,items,value){select.replaceChildren();for(const item of items)select.add(new Option(item.name,item.id));if(items.some(i=>i.id===value))select.value=value;}
 function resetAsset(){assetEdit=null;$('assetForm').reset();$('assetSubmit').textContent='Add asset';$('assetCancel').hidden=true;}
 function resetLoan(){loanEdit=null;$('loanForm').reset();$('loanMode').value='original';$('loanYears').value='0';$('loanExtraMonths').value='0';const now=new Date();$('loanCurrentDate').value=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');$('loanSubmit').textContent='Add loan';$('loanCancel').hidden=true;setLoanMode();}
 function resetFlow(){flowEdit=null;$('flowForm').reset();$('flowSubmit').textContent='Add cash flow';$('flowCancel').hidden=true;renderFlowTargets();}
 function resetTransaction(clearAccount=false){
  transactionEdit=null;$('transactionAmount').value='';$('transactionNote').value='';$('transactionSubmit').textContent='Add transaction';$('transactionCancel').hidden=true;$('transactionError').textContent='';
  if(clearAccount){$('transactionAsset').value='';$('transactionDate').value=plan.startMonth+'-01';$('transactionNewCategory').value='Other';$('transactionNewReturn').value='0';$('transactionMonthFilter').value='';$('transactionAssetFilter').value='all';}
  syncTransactionAccount();
 }
 function transactionRows(){const month=$('transactionMonthFilter').value,asset=$('transactionAssetFilter').value;return plan.transactions.filter(t=>(!month||t.date.slice(0,7)===month)&&(!asset||asset==='all'||t.assetId===asset)).slice().sort((a,b)=>b.date.localeCompare(a.date));}
 function transactionAccountMatches(){const name=$('transactionAsset').value.trim().toLowerCase();return plan.assets.filter(a=>a.name.toLowerCase()===name||(a.name+' · '+a.type).toLowerCase()===name);}
 function syncTransactionAccount(){
  const matches=transactionAccountMatches(),isNew=$('transactionAsset').value.trim()!==''&&matches.length===0;
  $('transactionNewFields').hidden=!isNew;$('transactionNewCategory').required=isNew;$('transactionNewReturn').required=isNew;
  $('transactionAccountHint').textContent=matches.length===1?'Using existing account: '+matches[0].name+' · '+matches[0].type+'.':matches.length>1?'Several accounts match. Use distinct account names in Assets & investment accounts.':isNew?'New account on save.':'Type a new name to add an account.';
 }
 function renderTransactions(){
  const transactionMoney=value=>new Intl.NumberFormat(plan.currency==='INR'?'en-IN':'en-US',{style:'currency',currency:plan.currency,minimumFractionDigits:2,maximumFractionDigits:2}).format(value);
  const filter=$('transactionAssetFilter').value;
  if($('transactionNewReturn').value==='')$('transactionNewReturn').value='0';
  if($('transactionNewCategory').value==='')$('transactionNewCategory').value='Other';
  syncTransactionAccount();
  options($('transactionAssetFilter'),[{id:'all',name:'All accounts'},...plan.assets],filter||'all');
  if(!$('transactionDate').value)$('transactionDate').value=plan.startMonth+'-01';
  const rows=transactionRows(),start=E.monthNumber(plan.startMonth),inside=t=>{const m=E.monthNumber(t.date.slice(0,7));return m>=start&&m<start+plan.months;},categories=new Map();
  for(const t of rows){const category=plan.assets.find(a=>a.id===t.assetId).type;categories.set(category,(categories.get(category)||0)+t.amount);}
  $('transactionTotals').textContent=rows.length+' transaction'+(rows.length===1?'':'s')+' · Recorded '+transactionMoney(rows.reduce((sum,t)=>sum+t.amount,0))+' · Included in this plan '+transactionMoney(rows.filter(inside).reduce((sum,t)=>sum+t.amount,0));
  $('transactionCategories').innerHTML=[...categories].map(([category,amount])=>'<span>'+escape(category)+' <strong>'+escape(transactionMoney(amount))+'</strong></span>').join('');
  $('transactionRows').innerHTML=rows.map(t=>{const asset=plan.assets.find(a=>a.id===t.assetId);return '<tr><th scope="row">'+escape(t.date)+'</th><td>'+escape(asset.name)+'</td><td>'+escape(asset.type)+'</td><td>'+escape(transactionMoney(t.amount))+'</td><td class="transaction-note">'+escape(t.note)+'</td><td>'+ (inside(t)?'Included in projection':'Outside plan dates · excluded')+'</td><td>'+buttons('transaction',t.id)+'</td></tr>';}).join('')||'<tr><td colspan="7">No transactions in this view. Add an entry for each investment you made.</td></tr>';
  
 }
 function renderSettings(){
  for(const [id,key] of Object.entries({planName:'name',currency:'currency',startMonth:'startMonth',targetToday:'targetToday',defaultSip:'monthlySip',stepup:'annualStepup',inflation:'inflation'}))$(id).value=plan[key];
  $('endMonth').value=E.monthKey(E.monthNumber(plan.startMonth)+plan.months-1);
  updateEndMonth();
  options($('sipTarget'),plan.assets,plan.sipAssetId);
  baselineStatus(true);
 }
 function baselineStatus(valid){
  if(!valid){
   $('projectionPreview').dataset.status='unset';
   $('previewCorpus').textContent='—';
   $('previewCorpus').title='';
   $('previewGap').textContent='';
   $('status').textContent='';
  }
  $('settingsUpdateStatus').textContent=valid?'':'Check your starting inputs. Results still reflect the last saved plan.';
  for(const id of ['exportReport','exportCsv'])$(id).disabled=!valid;
 }
 function readSettings(){
  for(const [id,name] of [['targetToday','Goal amount at today’s prices'],['defaultSip','Monthly investment (SIP)'],['stepup','Yearly SIP increase'],['inflation','Annual inflation']])if($(id).value.trim()==='')throw new Error('Enter '+name+'.');
  const p=clone();Object.assign(p,{name:$('planName').value,currency:$('currency').value,startMonth:$('startMonth').value,months:selectedDuration(),targetToday:Number($('targetToday').value),monthlySip:Number($('defaultSip').value),annualStepup:Number($('stepup').value),inflation:Number($('inflation').value),sipAssetId:$('sipTarget').value});return E.validate(p);
 }
 function pendingSettings(){
  const fields=['planName','startMonth','endMonth','targetToday','defaultSip','stepup','inflation'];
  const missing=fields.filter(id=>String($(id).value).trim()==='');
  if(!missing.length)return false;
  baselineStatus(false);
  const invalid=fields.map(id=>$(id)).find(field=>field.validity?.badInput || (field.value!=='' && field.validity?.valid===false));
  if(invalid){error(invalid.validationMessage);return true;}
  error('');
  $('settingsUpdateStatus').textContent=hasSavedPlan?'Complete the required fields to update your last saved plan.':'';
  return true;
 }
 function updateSettings(submitting=false){
  updateEndMonth();
  if(!submitting && pendingSettings())return;
  try{
   const p=readSettings();
   baselineStatus(apply(p,'',true));
  }catch(e){baselineStatus(false);error('Change not applied. '+e.message);}
 }
 function selectedDuration(){
  const months=E.monthNumber($('endMonth').value)-E.monthNumber($('startMonth').value)+1;
  if(months<1)throw new Error('End month must be on or after the starting month.');
  if(months>720)throw new Error('Choose an end month within 60 years (720 months) of the starting month.');
  return months;
 }
 function updateEndMonth(){
  const target=$('targetToday'),rate=$('inflation');
  const valid=field=>field.value.trim()!==''&&field.validity?.valid!==false;
  const amount=Number(target.value),inflation=Number(rate.value);
  const hasGoal=valid(target)&&amount>0&&amount<=1e15;
  const hasRate=valid(rate)&&inflation>=0&&inflation<=30;
  $('goalPresent').textContent=hasGoal?money(amount):valid(target)&&amount===0?'Not set':'—';
  $('goalRate').textContent=hasRate?inflation+'% annual inflation':'';
  $('targetFutureHint').textContent='—';
  $('goalDue').textContent='Future goal amount';
  $('goalDates').textContent='';
  $('goalBase').textContent='';
  try{
   const start=E.monthNumber($('startMonth').value);
   $('endMonth').min=$('startMonth').value;
   $('endMonth').max=E.monthKey(start+719);
   const months=selectedDuration(),years=Math.floor(months/12),rest=months%12;
   const duration=[years&&years+' year'+(years===1?'':'s'),rest&&rest+' month'+(rest===1?'':'s')].filter(Boolean).join(' ');
   const from=label($('startMonth').value),to=label($('endMonth').value);
   $('durationHint').textContent=duration;
   $('goalDates').textContent=from+' – '+to;
   $('goalBase').textContent=from+' prices';
   $('goalDue').textContent='Goal by '+to;
   if(hasGoal&&hasRate)$('targetFutureHint').textContent=money(amount*(1+inflation/100)**(months/12));
  }catch{$('durationHint').textContent='—';}
 }
 $('startMonth').oninput=updateEndMonth;
 $('endMonth').oninput=updateEndMonth;
 let todayPrices=false;
 const priceAt=(value,month)=>todayPrices?value/(1+plan.inflation/100)**(month/12):value;
 const periodTotal=(rows,key,start=0)=>rows.reduce((total,row,i)=>total+priceAt(row[key],start+i+1),0);
 const priceMode=$('goalPriceMode');
 priceMode.onchange=event=>{
  todayPrices=event.target.value==='today';
  renderSummary();
  renderChart();
 };
 function goalOutcome(diff){
  if(diff===0)return 'Goal met';
  const difference=Math.abs(diff)<0.5?'< '+money(1):money(Math.abs(diff));
  return difference+(diff>0?' above goal':' short of goal');
 }
 function renderSummary(){
  const s=E.portfolioSummary(plan,result);
  const end=label(E.monthKey(E.monthNumber(plan.startMonth)+plan.months-1));
  const target=todayPrices?s.targetToday:s.targetFuture;
  const corpus=todayPrices?s.realNetWorth:result.netWorth;
  const invested=todayPrices?s.realInvested:s.invested;
  const gain=todayPrices?s.realGain:s.gain;
  const rate=todayPrices?s.realAbsoluteReturn:s.absoluteReturn;
  const pct=n=>n===null?'Not available':new Intl.NumberFormat('en',{style:'percent',maximumFractionDigits:2}).format(n);
  const finish=value=>money(priceAt(value,plan.months));
  const diff=corpus-target;
  const status=target<=0?'unset':result.netWorth<s.targetFuture?'short':'met';
  // Step 1 always compares plan-end amounts, independent of the Results price toggle.
  $('projectionPreview').dataset.status=status;
  $('previewCorpus').textContent=money(result.netWorth);
  $('previewCorpus').title=new Intl.NumberFormat(plan.currency==='INR'?'en-IN':'en-US',{style:'currency',currency:plan.currency}).format(result.netWorth);
  $('previewGap').textContent=target>0?goalOutcome(result.netWorth-s.targetFuture):'After outstanding loans';
  const funded=target>0?Math.min(100,Math.max(0,100*corpus/target)):0;
  const percent=status==='met'?'100%':funded>=99.95?'>99.9%':funded>0&&funded<0.05?'<0.1%':Number(funded.toFixed(1))+'%';
  const pie=target>0?`<svg class="goal-pie" viewBox="0 0 100 100" role="img" aria-label="${escape(percent)} of goal funded">
    <circle cx="50" cy="50" r="49" fill="var(--studio-rule)"/>
    <circle cx="50" cy="50" r="24.5" fill="none" stroke="currentColor" stroke-width="49" pathLength="100" stroke-dasharray="${funded} 100" transform="rotate(-90 50 50)"/>
  </svg>`:'';
  const outcome=target<=0?'Set a goal amount in step 1 to compare your projection.':goalOutcome(diff);
  const metric=(key,name,value,note)=>`<div data-metric="${key}"><dt>${name}</dt><dd>${escape(value)}</dd><small>${escape(note)}</small></div>`;
  const gap=periodTotal(result.rows,'shortfall');
  $('summary').innerHTML=`
    <div class="goal-progress-summary" data-status="${status}">
      <div class="goal-comparison">
        <div><span>Goal amount</span>
          <strong data-value="goal">${target>0?escape(money(target)):'Not set'}</strong>
          <small>${escape(end)} · ${plan.inflation}% inflation</small></div>
        <div><span>Projected corpus</span>
          <strong data-value="corpus">${escape(money(corpus))}</strong>
          <small>After outstanding loans</small></div>
      </div>
      <div class="goal-verdict">
        ${pie}
        <div>${target>0?`<span>Goal funded</span><b>${escape(percent)}</b>`:''}
          <strong>${escape(outcome)}</strong>
        </div>
      </div>
    </div>
    <dl class="goal-metrics">
      ${metric('invested','Total invested',money(invested),'Starting assets + deposits')}
      ${metric('gain',gain<0?'Investment loss':'Investment gain',money(gain),rate===null?'Includes withdrawals':pct(rate)+' total return')}
      ${metric('xirr','Annual investment return (XIRR)',pct(s.xirr.rate),'Before inflation')}
      ${metric('loans','Loan balance at plan end',finish(s.remainingLoans),'Starting debt '+money(s.startingLoans))}
    </dl>
    ${gap>.005?`<p class="goal-warning">Uncovered payments: ${escape(money(gap))}. Review your loan payments and expenses.</p>`:''}
    <div class="goal-chart-key"><span>Corpus after loans</span>${target>0?'<span>Goal amount</span>':''}
      <small>${todayPrices?'Inflation-adjusted to '+escape(label(plan.startMonth))+' prices':'Projected amounts'} · ${escape(plan.currency)}</small></div>`;
  const line=(name,value)=>`<div><dt>${escape(name)}</dt><dd>${escape(value)}</dd></div>`;
  const recorded=new Map();
  for(const t of plan.transactions){
   const offset=E.monthNumber(t.date.slice(0,7))-E.monthNumber(plan.startMonth);
   if(offset<0||offset>=plan.months)continue;
   const category=plan.assets.find(a=>a.id===t.assetId).type;
   recorded.set(category,(recorded.get(category)||0)+priceAt(t.amount,offset+1));
  }
  $('goalBreakdown').innerHTML=`<dl>
    ${s.categories.map(c=>line('Starting balance · '+c.category,money(c.amount))).join('')}
    ${line('Regular SIP',money(periodTotal(result.rows,'sip')))}
    ${line('Extra investments',money(periodTotal(result.rows,'extra')))}
    ${Array.from(recorded,([name,value])=>line('Recorded · '+name,money(value))).join('')}
    ${line('Loan payments including interest',money(periodTotal(result.rows,'emiPaid')+periodTotal(result.rows,'prepaid')))}
    ${line('Assets at plan end',finish(result.balance))}
    ${plan.assets.some(a=>!a.canWithdraw)?line('Available for withdrawal',finish(result.available)):''}
  </dl>`;
 }
 function buttons(kind,id){return '<div class="actions"><button type="button" data-action="edit-'+kind+'" data-id="'+escape(id)+'">Edit</button><button type="button" data-action="remove-'+kind+'" data-id="'+escape(id)+'">Remove</button></div>';}
 function loanCard(l){
  const projected=result.loans.find(x=>x.id===l.id);
  const salary=l.source==='income';
  const payoff=projected.payoffMonth;
  const status=payoff===null?'Due at plan end · '+money(projected.balance):
   payoff===0?'Paid off at start':'Paid off · '+label(E.monthKey(E.monthNumber(plan.startMonth)+payoff-1));
  const icon=path=>`<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg>`;
  const wallet=icon('M20 8V6H5a2 2 0 0 1 0-4h13v4M3 4v14a2 2 0 0 0 2 2h15v-5M21 10h-5a2 2 0 0 0 0 4h5z');
  const investments=icon('M3 3v18h18M6 15l5-5 3 3 7-8M15 5h6v6');
  const calendar=icon('M3 5h18v16H3zM7 3v4M17 3v4M3 10h18M8 15h3');
  const emi=projected.emi;
  const stat=(symbol,name,amount)=>`<div><dt>${symbol}${name}</dt><dd>${escape(money(amount))}</dd></div>`;
  return `<div class="entry goal-loan">
    <div class="goal-loan-body">
      <div class="goal-loan-title"><strong>${escape(l.name)}</strong><span>${escape(status)}</span></div>
      <dl aria-label="Planned monthly EMI">
        ${stat(calendar,'Monthly EMI',emi)}
        ${stat(wallet,'From salary',salary?emi:0)}
        ${stat(investments,'From investments',salary?0:emi)}
      </dl>
      <details><summary>Loan details</summary>
        <p class="helper">${escape(money(l.balance)+' at start · '+l.annualRate+'% annual interest · '+l.remainingMonths+' months left')}</p>
        ${l.balanceMode==='original'?`<p class="helper">${escape('Original '+money(l.originalAmount)+' · '+l.totalMonths+' months · '+l.startDate+' to '+l.currentDate+' · '+l.paidMonths+' EMIs paid')}</p>`:''}
        <p class="helper">Balance at plan end: ${escape(money(projected.balance))}</p>
      </details>
    </div>${buttons('loan',l.id)}</div>`;
 }
 function sipCard(asset,projected,sip,editing){
  const title=`<strong>${escape(asset.name)}</strong>`;
  if(editing)return `<div class="entry sip-entry"><form id="sipEditor">
    ${title}
    <div class="sip-fields">
      <label>Monthly SIP<input name="monthlySip" type="number" min="0" max="1000000000" step="any" required value="${plan.monthlySip}"></label>
      <label>Annual return (%)<input name="annualReturn" type="number" min="-50" max="60" step="any" required value="${asset.annualReturn}"></label>
      <div class="actions"><button type="submit">Save</button><button type="button" data-action="cancel-sip">Cancel</button></div>
    </div>
  </form></div>`;
  return `<div class="entry sip-entry">
    <div>${title}
      <p class="helper">Monthly SIP: ${escape(money(plan.monthlySip))} · ${asset.annualReturn}% annual return</p>
      <p class="helper">${sip.count} ${sip.count===1?'payment':'payments'} · ${escape(money(projected.contributions))} invested · ${escape(money(projected.value))} projected</p>
    </div>
    <button type="button" data-action="edit-sip">Edit</button>
  </div>`;
 }
 $('assetList').addEventListener('submit',event=>{
  if(event.target.id!=='sipEditor')return;
  event.preventDefault();
  const fields=event.target.elements,p=clone();
  p.monthlySip=Number(fields.monthlySip.value);
  p.assets.find(a=>a.id===p.sipAssetId).annualReturn=Number(fields.annualReturn.value);
  apply(p,'SIP updated.');
 });
 function renderAssets(editSip=false){
  $('assetList').innerHTML=plan.assets.map(a=>{
   const projected=result.assets.find(x=>x.id===a.id),sip=CustomReport.assetSipDetails(plan,result,a.id,money);
   const defaultFund=a.id==='core'&&a.name==='Monthly SIP fund'&&a.type==='Mutual fund'&&a.value===0&&a.canWithdraw;
   if(defaultFund){
    const active=a.id===plan.sipAssetId;
    const hasActivity=projected.contributions>0||plan.transactions.some(t=>t.assetId===a.id)||
     plan.overrides.some(o=>o.flows.some(f=>f.assetId===a.id));
    if(!hasActivity&&(!active||!plan.monthlySip))return '';
    if(active)return sipCard(a,projected,sip,editSip);
   }
   return '<div class="entry"><div><strong>'+escape(a.name)+'</strong><p class="helper">'+escape(a.type+' · Starting value '+money(a.value)+' · Assumed annual return '+a.annualReturn+'%'+(a.canWithdraw?'':' · Protected from withdrawals')+(a.id===plan.sipAssetId?' · Receives your monthly SIP':''))+'</p><p class="helper">'+escape(sip.count?'Monthly SIP: '+sip.amount+' · '+sip.count+(sip.count===1?' payment':' payments')+' · Total invested through SIP: '+money(sip.total):'No SIP payments projected for this account.')+'</p>'+(sip.other>.005?'<p class="helper">Extra and recorded deposits: '+escape(money(sip.other))+'</p>':'')+'<p class="helper">Projected value at plan end: '+escape(money(projected.value))+'</p></div>'+buttons('asset',a.id)+'</div>';}).join('');
  $('loanList').innerHTML=plan.loans.map(loanCard).join('')||'<p class="empty">No loans added.</p>';
 }
 function renderSchedule(){
  const count=Math.ceil(plan.months/12);year=Math.max(0,Math.min(year,count-1));
  options($('yearView'),Array.from({length:count},(_,i)=>({id:String(i),name:'Year '+(i+1)+' · '+label(E.monthKey(E.monthNumber(plan.startMonth)+i*12))})),String(year));
  const rows=result.rows.slice(year*12,(year+1)*12);
  $('monthlyRows').innerHTML=rows.map(r=>{const custom=plan.overrides.find(o=>o.month===r.month),defaultSip=plan.monthlySip*(1+plan.annualStepup/100)**Math.floor((r.index-1)/12);return '<tr class="'+(r.custom||r.usesRecorded?'custom':'')+'"><th scope="row">'+escape(label(r.month))+'<small class="investment-source">'+(r.usesRecorded?'Recorded':'Forecast')+'</small></th><td><input type="number" min="0" step="any" '+(r.usesRecorded?'readonly data-recorded-month="'+r.month+'"':'max="1000000000" data-sip-month="'+r.month+'"')+' aria-label="'+(r.usesRecorded?'Recorded investment total':'Planned SIP')+' for '+escape(label(r.month))+'" value="'+(r.usesRecorded?r.recorded:(custom?.sip??''))+'" placeholder="'+(r.usesRecorded?'':Math.round(defaultSip))+'"><small>'+(r.usesRecorded?'Edit deposits in Investments':'Applied: '+escape(money(r.sip)))+'</small></td>'+[r.extra,r.recorded,r.emiPaid,r.prepaid,r.expensePaid,r.shortfall,r.balance,r.debt,r.netWorth].map(n=>'<td class="'+(n<0?'negative':'')+'">'+escape(money(n))+'</td>').join('')+'<td><div class="monthly-row-actions"><button type="button" data-record-month="'+r.month+'">'+(r.usesRecorded?'View deposits':'Record investments')+'</button><button type="button" data-edit-month="'+r.month+'">'+(custom?.flows.length?'Edit '+custom.flows.length+' cash flows':'Add cash flow')+'</button></div></td></tr>';}).join('');
  $('outsideNote').textContent=result.outsideMonths?result.outsideMonths+' months have saved entries outside your plan dates. They stay in your file but do not affect results.':'';
 }
 function renderFlowTargets(){
  const type=$('flowType').value,old=$('flowTarget').value;
  $('flowTargetLabel').hidden=type==='expense';$('flowSourceLabel').hidden=type!=='prepayment';$('flowInflationLabel').hidden=type!=='expense';
  // Preserve the label's select rather than replacing label text.
  $('flowTargetLabel').firstChild.textContent=type==='prepayment'?'Loan to repay':'Investment account';
  const help=$('flowHelp');
  if(help)help.textContent=type==='prepayment'? (plan.loans.length?'':'Add a loan in Step 3 first.') : type==='expense'?'Paid from investments.':'';
  options($('flowTarget'),type==='prepayment'?plan.loans:plan.assets,old);
  $('flowSubmit').disabled=(type==='prepayment'&&!plan.loans.length)||(type==='investment'&&plan.transactions.some(t=>t.date.slice(0,7)===selected));
 }
 function renderMonth(){
  $('editMonth').value=selected;const offset=E.monthNumber(selected)-E.monthNumber(plan.startMonth),entry=plan.overrides.find(o=>o.month===selected),row=result.rows.find(r=>r.month===selected);
  $('monthContext').textContent=label(selected)+(row?(row.usesRecorded?' · Recorded deposits '+money(row.recorded):' · Planned SIP '+money(row.sip)):' · Outside your plan dates. Saved entries will count only if you extend the plan to include this month.');
  if(offset<0||offset>=plan.months)$('monthContext').className='helper';
  $('flowList').innerHTML=(entry?.flows||[]).map((f,index)=>{const target=f.type==='investment'?plan.assets.find(a=>a.id===f.assetId)?.name:f.type==='prepayment'?plan.loans.find(l=>l.id===f.loanId)?.name:'One-time expense';return '<div class="entry"><div><strong>'+escape((f.type==='investment'?'Extra investment':f.type==='prepayment'?'Extra loan payment':'Expense')+' · '+money(f.amount))+'</strong><p class="helper">'+escape(target+(f.type==='prepayment'?' · from '+f.source:'')+(f.type==='expense'&&f.inflate?' · today’s cost, adjusted for inflation':'')+(f.note?' · '+f.note:''))+'</p></div>'+buttons('flow',String(index))+'</div>';}).join('')||'<p class="empty">No one-time payments or investments for this month.</p>';
  if(plan.transactions.some(t=>t.date.slice(0,7)===selected))$('monthContext').textContent+=' Recorded deposits replace the SIP and extra investments for this month. Add or edit deposits under Activity → Investments.';
  renderFlowTargets();
 }
 function renderChart(){
  const compact=typeof window!=='undefined'&&window.innerWidth<720;
  const w=compact?390:1000,h=compact?230:220,l=compact?65:85,r=34,t=16,b=36;
  const points=result.path.map(p=>({...p,netWorth:priceAt(p.netWorth,p.index)}));
  const goal=todayPrices?plan.targetToday:plan.targetToday*(1+plan.inflation/100)**(plan.months/12);
  const min=Math.min(0,...points.map(p=>p.netWorth)),max=Math.max(1,goal,...points.map(p=>p.netWorth)),range=max-min;
  const x=i=>l+(w-l-r)*i/plan.months,y=v=>h-b-(h-t-b)*(v-min)/range;
  const date=i=>i?label(E.monthKey(E.monthNumber(plan.startMonth)+i-1)):'Start';
  const tick=new Intl.NumberFormat(plan.currency==='INR'?'en-IN':'en',{notation:'compact',maximumFractionDigits:1});
  let svg=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Projected corpus after loans by month">`;
  for(let i=0;i<=4;i++){
   const value=min+range*i/4,yy=y(value);
   svg+=`<line x1="${l}" y1="${yy}" x2="${w-r}" y2="${yy}"/><text x="${l-8}" y="${yy+5}" text-anchor="end">${tick.format(value)}</text>`;
  }
  const count=Math.min(plan.months,compact?2:5);
  for(let i=0;i<=count;i++){
   const index=Math.round(plan.months*i/count);
   svg+=`<text x="${x(index)}" y="${h-8}" text-anchor="middle">${escape(date(index))}</text>`;
  }
  if(goal>0)svg+=`<path class="goal-target-line" d="M${l} ${y(goal)}H${w-r}"/>`;
  const path=points.map((p,i)=>(i?'L':'M')+x(p.index).toFixed(2)+' '+y(p.netWorth).toFixed(2)).join(' ');
  svg+=`<defs><linearGradient id="goalShading" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="currentColor" stop-opacity=".19"/>
    <stop offset="1" stop-color="currentColor" stop-opacity=".015"/>
  </linearGradient></defs>`;
  $('chart').innerHTML=svg+`<path d="${path} L${w-r} ${y(0)} H${l} Z" fill="url(#goalShading)"/>
    <path class="goal-curve" d="${path}" fill="none"/>
    <circle cx="${w-r}" cy="${y(points[points.length-1].netWorth)}" r="5.5"/></svg>`;
  if(typeof ChartHover!=='undefined')ChartHover.attach($('chart'),{currency:plan.currency,top:t,bottom:h-b,
   points:points.map(p=>({x:x(p.index),ys:[y(p.netWorth)],title:date(p.index),rows:[
    ['Corpus after loans',p.netWorth],['Total assets',priceAt(p.balance,p.index)],
    ['Remaining loans',priceAt(p.debt,p.index)],
    ...(p.available<p.balance?[['Available for withdrawal',priceAt(p.available,p.index)]]:[])
   ]}))});
  $('yearRows').innerHTML=result.years.map((r,i)=>{
   const start=i*12,rows=result.rows.slice(start,start+12),sum=key=>periodTotal(rows,key,start),end=start+rows.length;
   const amounts=[sum('contributions'),sum('emiPaid')+sum('prepaid'),sum('expensePaid'),priceAt(r.balance,end),priceAt(r.debt,end),priceAt(r.netWorth,end)];
   return '<tr><th scope="row">Year '+r.year+'</th>'+amounts.map(n=>'<td>'+escape(money(n))+'</td>').join('')+'</tr>';
  }).join('');
 }
 function render(settings=true){if(settings)renderSettings();else updateEndMonth();renderSummary();renderAssets();renderSchedule();renderMonth();renderChart();renderTransactions();}
 function download(text,type,name){const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function stage(candidate){pending=E.validate(candidate);$('importDescription').textContent=pending.name+' · '+pending.currency+' · starts '+pending.startMonth+' · '+pending.months+' months · '+pending.assets.length+' assets · '+pending.loans.length+' loans · '+pending.overrides.length+' monthly changes · '+pending.transactions.length+' recorded investment transactions.';$('importPreview').hidden=false;$('importPreview').scrollIntoView({block:'center'});error('');}
 $('settingsForm').onsubmit=event=>{event.preventDefault();updateSettings(true);};
 for(const type of ['input','change'])$('settingsForm').addEventListener(type,event=>{if(event?.target?.id==='currency')return;updateSettings();});
 $('currency').onchange=()=>{
  const draft=Object.fromEntries(['planName','startMonth','endMonth','targetToday','defaultSip','stepup','inflation','sipTarget'].map(id=>[id,$(id).value]));
  const p=clone();p.currency=$('currency').value;
  if(apply(p,'Plan currency changed to '+p.currency+'. Amounts retain their entered values; no exchange-rate conversion was applied.')){
   for(const [id,value] of Object.entries(draft))$(id).value=value;
   updateEndMonth();
   if(!pendingSettings())try{readSettings();}catch{baselineStatus(false);}
  }else $('currency').value=plan.currency;
 };
 $('assetForm').onsubmit=event=>{event.preventDefault();const p=clone(),entry={id:assetEdit||uid('asset'),name:$('assetName').value.trim(),type:$('assetType').value,value:Number($('assetValue').value),annualReturn:Number($('assetReturn').value),canWithdraw:p.assets.find(a=>a.id===assetEdit)?.canWithdraw??true},index=p.assets.findIndex(a=>a.id===entry.id);if(index<0)p.assets.push(entry);else p.assets[index]=entry;if(apply(p,'Asset saved.'))resetAsset();};
 $('assetCancel').onclick=resetAsset;
 function loanDetails(preview=false){
  const original=$('loanMode').value==='original';
  const required=original?['loanOriginal','loanRate','loanYears','loanExtraMonths','loanStartDate','loanCurrentDate']:['loanBalance','loanRate','loanMonths'];
  if(required.some(id=>$(id).value.trim()==='')){
   if(preview)return null;
   throw new Error('Complete the required loan fields.');
  }
  if(original){
   const years=Number($('loanYears').value),extra=Number($('loanExtraMonths').value);
   if(!Number.isInteger(years)||years<0||!Number.isInteger(extra)||extra<0||extra>11)throw new Error('Enter the loan term in whole years plus 0 to 11 months.');
   return E.calculateLoanDetails(Number($('loanOriginal').value),Number($('loanRate').value),years*12+extra,$('loanStartDate').value,$('loanCurrentDate').value);
  }
  const balance=Number($('loanBalance').value),remainingMonths=Number($('loanMonths').value),rate=Number($('loanRate').value);
  if(!Number.isFinite(balance)||balance<0||balance>1e12||!Number.isInteger(remainingMonths)||remainingMonths<0||remainingMonths>1200||!Number.isFinite(rate)||rate<0||rate>60)throw new Error('Check your remaining balance, annual interest rate and number of monthly payments left.');
  return {balance,remainingMonths,emi:balance===0?0:GrowthEngine.calculateEmi(balance,rate,remainingMonths)};
 }
 function updateLoanEmi(){
  const original=$('loanMode').value==='original';
  try{
   const details=loanDetails(true);
   if(!details){
    if(original)for(const id of ['loanBalance','loanMonths','loanPaidMonths'])$(id).value='';
    $('loanEmi').value='';$('loanRemainingTotal').value='';$('loanCalculation').textContent='';
    return;
   }
   if(original){$('loanBalance').value=details.balance.toFixed(2);$('loanMonths').value=details.remainingMonths;$('loanPaidMonths').value=details.paidMonths;}
   $('loanEmi').value=details.emi.toFixed(2);
   $('loanRemainingTotal').value=(details.emi*details.remainingMonths).toFixed(2);
   const salary=$('loanSource').value==='income';
   const deduction=salary?money(0):'Up to '+money(details.emi);
   $('loanCalculation').textContent=salary||details.emi>0?deduction+' from investments per EMI':'';
  }catch(e){
   if(original)for(const id of ['loanBalance','loanMonths','loanPaidMonths'])$(id).value='';
   $('loanEmi').value='';$('loanRemainingTotal').value='';$('loanCalculation').textContent=e.message;
  }
  
 }
 function setLoanMode(){
  const original=$('loanMode').value==='original';
  for(const [id,labelId] of [['loanOriginal','loanOriginalLabel'],['loanYears','loanYearsLabel'],['loanExtraMonths','loanExtraMonthsLabel'],['loanStartDate','loanStartLabel'],['loanCurrentDate','loanCurrentLabel']]){$(id).disabled=!original;$(id).required=original;$(labelId).hidden=!original;}
  $('loanPaidLabel').hidden=!original;$('loanBalance').readOnly=original;$('loanMonths').readOnly=original;
  updateLoanEmi();
 }
 $('loanMode').onchange=setLoanMode;
 $('loanForm').addEventListener('input',updateLoanEmi);
 $('loanForm').onsubmit=event=>{event.preventDefault();try{const details=loanDetails(),p=clone(),entry={id:loanEdit||uid('loan'),name:$('loanName').value.trim(),balance:details.balance,annualRate:Number($('loanRate').value),remainingMonths:details.remainingMonths,source:$('loanSource').value};if($('loanMode').value==='original')Object.assign(entry,{balanceMode:'original',originalAmount:Number($('loanOriginal').value),totalMonths:details.totalMonths,startDate:$('loanStartDate').value,currentDate:$('loanCurrentDate').value});const index=p.loans.findIndex(l=>l.id===entry.id);if(index<0)p.loans.push(entry);else p.loans[index]=entry;if(apply(p,'Loan saved.'))resetLoan();}catch(e){error('Loan not saved. '+e.message);}};
 $('loanCancel').onclick=resetLoan;
 $('yearView').onchange=()=>{year=Number($('yearView').value);renderSchedule();};
 $('monthlyRows').addEventListener('change',event=>{const month=event.target.dataset.sipMonth;if(!month)return;const p=clone(),o=changeFor(p,month);o.sip=event.target.value.trim()===''?null:Number(event.target.value);p.overrides=p.overrides.filter(o=>o.sip!==null||o.flows.length||o.note);apply(p,'SIP for '+label(month)+' updated.');});
 $('transactionForm').onsubmit=event=>{
  event.preventDefault();try{
   const p=clone(),name=$('transactionAsset').value.trim(),matches=transactionAccountMatches();
   if(!name)throw new Error('Enter where you invested.');
   if(matches.length>1)throw new Error('Several accounts have that name. Use distinct names in Assets & investment accounts.');
   let account=matches[0];
   if(!account){if($('transactionNewReturn').value.trim()==='')throw new Error('Enter an expected return for the new investment account.');account={id:uid('asset'),name,type:$('transactionNewCategory').value.trim(),value:0,annualReturn:Number($('transactionNewReturn').value),canWithdraw:true};p.assets.push(account);}
   const entry={id:transactionEdit||uid('transaction'),date:$('transactionDate').value,assetId:account.id,amount:Number($('transactionAmount').value),note:$('transactionNote').value},index=p.transactions.findIndex(t=>t.id===entry.id);if(index<0)p.transactions.push(entry);else p.transactions[index]=entry;
   if(apply(p,'Transaction saved. Recorded investments replace that month’s forecast.'))resetTransaction();else $('transactionError').textContent=$('error').textContent;
  }catch(e){$('transactionError').textContent=e.message;}
 };
 $('transactionAsset').oninput=syncTransactionAccount;$('transactionAsset').onchange=syncTransactionAccount;
 $('transactionCancel').onclick=()=>resetTransaction();
 $('transactionMonthFilter').onchange=renderTransactions;$('transactionAssetFilter').onchange=renderTransactions;
 $('transactionClearFilters').onclick=()=>{$('transactionMonthFilter').value='';$('transactionAssetFilter').value='all';renderTransactions();};
 $('transactionCsv').onclick=()=>{const cell=value=>{if(typeof value==='number')return String(value);let text=String(value);if(/^[\s]*[=+\-@]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';};const start=E.monthNumber(plan.startMonth),rows=[['Date','Account','Category','Amount ('+plan.currency+')','Note','Included in plan'],...transactionRows().map(t=>{const asset=plan.assets.find(a=>a.id===t.assetId),month=E.monthNumber(t.date.slice(0,7));return [t.date,asset.name,asset.type,t.amount,t.note,month>=start&&month<start+plan.months?'Yes':'No'];})];download('\ufeff'+rows.map(row=>row.map(cell).join(',')).join('\r\n'),'text/csv;charset=utf-8','Investment_transactions_'+plan.currency+'.csv');};
 $('monthlyRows').addEventListener('click',event=>{const record=event.target.closest('[data-record-month]');if(record?.dataset.recordMonth){resetTransaction();$('transactionDate').value=record.dataset.recordMonth+'-01';$('transactionMonthFilter').value=record.dataset.recordMonth;$('transactionAssetFilter').value='all';renderTransactions();$('transactionHistory').scrollIntoView({block:'start'});$('transactionDate').focus({preventScroll:true});return;}const button=event.target.closest('[data-edit-month]');if(!button)return;selected=button.dataset.editMonth;resetFlow();renderMonth();$('monthTitle').scrollIntoView({block:'start'});$('editMonth').focus({preventScroll:true});});
 $('editMonth').onchange=()=>{try{E.monthNumber($('editMonth').value);selected=$('editMonth').value;resetFlow();renderMonth();error('');}catch(e){error(e.message);}};
 $('flowType').onchange=renderFlowTargets;$('flowCancel').onclick=resetFlow;
 $('flowForm').onsubmit=event=>{event.preventDefault();try{E.monthNumber(selected);const p=clone(),o=changeFor(p,selected),type=$('flowType').value,flow={type,amount:Number($('flowAmount').value),note:$('flowNote').value};if(type==='investment')flow.assetId=$('flowTarget').value;else if(type==='prepayment'){flow.loanId=$('flowTarget').value;flow.source=$('flowSource').value;}else flow.inflate=$('flowInflation').value==='today';if(flowEdit===null)o.flows.push(flow);else o.flows[flowEdit]=flow;if(apply(p,'Cash flow saved for '+label(selected)+'.'))resetFlow();}catch(e){error(e.message);}};
 document.addEventListener('click',event=>{const button=event.target.closest('[data-action]');if(!button)return;const [action,kind]=button.dataset.action.split('-'),id=button.dataset.id;
  if(kind==='sip'){
   renderAssets(action==='edit');
   if(action==='edit')$('sipEditor').elements.monthlySip.focus();
   else $('assetList').querySelector('[data-action="edit-sip"]')?.focus();
   return;
  }
  if(kind==='transaction'){const entry=plan.transactions.find(t=>t.id===id);if(!entry)return;if(action==='remove'){const p=clone();p.transactions=p.transactions.filter(t=>t.id!==id);if(apply(p,'Transaction removed. Months without records use their saved forecast again.'))resetTransaction();}else{transactionEdit=id;$('transactionDate').value=entry.date;$('transactionAsset').value=plan.assets.find(a=>a.id===entry.assetId).name+' · '+plan.assets.find(a=>a.id===entry.assetId).type;syncTransactionAccount();$('transactionAmount').value=entry.amount;$('transactionNote').value=entry.note;$('transactionSubmit').textContent='Save transaction';$('transactionCancel').hidden=false;$('transactionError').textContent='';$('transactionHistory').scrollIntoView({block:'start'});$('transactionAmount').focus();}return;}
  if(kind==='flow'){const entry=plan.overrides.find(o=>o.month===selected),index=Number(id),flow=entry?.flows[index];if(!flow)return;if(action==='remove'){const p=clone();changeFor(p,selected).flows.splice(index,1);p.overrides=p.overrides.filter(o=>o.sip!==null||o.flows.length||o.note);if(apply(p,'Cash flow removed.'))resetFlow();}else{flowEdit=index;$('flowType').value=flow.type;renderFlowTargets();$('flowAmount').value=flow.amount;$('flowNote').value=flow.note;$('flowTarget').value=flow.assetId||flow.loanId||'';$('flowSource').value=flow.source||'income';$('flowInflation').value=flow.inflate?'today':'future';$('flowSubmit').textContent='Save cash flow';$('flowCancel').hidden=false;$('flowAmount').focus();}return;}
  const key=kind==='asset'?'assets':'loans',entry=plan[key].find(x=>x.id===id);if(!entry)return;
  if(action==='remove'){const p=clone();p[key]=p[key].filter(x=>x.id!==id);if(!apply(p,'Entry removed.'))error('Cannot remove this '+kind+' while it is used by the default SIP or a monthly cash flow. Reassign or remove monthly cash flows and investment transactions that use it first.');else{if(kind==='asset')resetAsset();else resetLoan();}return;}
  if(kind==='asset'){assetEdit=id;$('assetName').value=entry.name;$('assetType').value=entry.type;if(!$('assetType').value)$('assetType').value='Other';$('assetValue').value=entry.value;$('assetReturn').value=entry.annualReturn;$('assetSubmit').textContent='Save asset';$('assetCancel').hidden=false;$('assetName').focus();}
  else{loanEdit=id;$('loanName').value=entry.name;$('loanMode').value=entry.balanceMode==='original'?'original':'current';$('loanBalance').value=entry.balance;$('loanRate').value=entry.annualRate;$('loanMonths').value=entry.remainingMonths;$('loanSource').value=entry.source;if(entry.balanceMode==='original'){$('loanOriginal').value=entry.originalAmount;$('loanYears').value=Math.floor(entry.totalMonths/12);$('loanExtraMonths').value=entry.totalMonths%12;$('loanStartDate').value=entry.startDate;$('loanCurrentDate').value=entry.currentDate;}$('loanSubmit').textContent='Save loan';$('loanCancel').hidden=false;setLoanMode();$('loanName').focus();}
 });
 $('exportReport').onclick=async()=>{try{download(await ReportFiles.seal(CustomReport.build(plan)),'text/html;charset=utf-8','Custom_plan_report_'+plan.startMonth+'.html');$('status').textContent='Report downloaded. Open it in a browser to read or print. Import this original HTML report to continue editing. Only applied/saved changes are included.';error('');}catch(e){error('Report could not be created. '+e.message);}};
 $('resetPlan').onclick=()=>{
  if(apply(E.createPlan(),'Reset complete: monthly SIP 20,000; no loans, extra investments or recorded transactions.')){
   importVersion++;pending=null;year=0;selected=plan.startMonth;$('importFile').value='';$('importPreview').hidden=true;
   resetAsset();resetLoan();resetFlow();resetTransaction(true);render();$('planName').focus({preventScroll:true});
  }
 };
 $('exportCsv').onclick=()=>{const fields=['month','usesRecorded','sip','extra','recorded','contributions','growth','emiPaid','prepaid','loanInterest','expenseDue','expensePaid','incomePayments','portfolioPayments','shortfall','unusedPrepayment','balance','debt','netWorth','available'];const rows=[fields,...result.rows.map(r=>fields.map(k=>typeof r[k]==='number'?Number(r[k].toFixed(2)):r[k]))];download('\ufeff'+rows.map(row=>row.join(',')).join('\r\n'),'text/csv;charset=utf-8','Custom_schedule_'+plan.currency+'.csv');};
 $('importButton').onclick=()=>$('importFile').click();
 $('importFile').onchange=async()=>{const file=$('importFile').files[0];if(!file)return;const version=++importVersion;pending=null;$('importPreview').hidden=true;try{const text=await ReportFiles.read(file);if(version!==importVersion)return;stage(CustomReport.read(text));}catch(e){if(version===importVersion)error('Import not applied. '+e.message);}finally{if(version===importVersion)$('importFile').value='';}};
 $('cancelImport').onclick=()=>{importVersion++;pending=null;$('importFile').value='';$('importPreview').hidden=true;};
 $('confirmImport').onclick=()=>{if(!pending)return;const candidate=pending;if(apply(candidate,'Plan restored. You can edit any starting value or monthly entry.')){pending=null;year=0;selected=plan.startMonth;resetAsset();resetLoan();resetFlow();resetTransaction(true);$('importPreview').hidden=true;render();}};
 $('copyGrowth').onclick=()=>{try{
  const saved=JSON.parse(localStorage.getItem('InTimeTec-investment-planner-v2')||'null');if(!saved?.inputs)throw new Error('No saved Growth setup was found in this browser. Open Growth and save a calculation first.');
  const currency=saved.currency||'INR',position=GrowthEngine.validatePosition(JSON.parse(localStorage.getItem('growth-position-v1-'+currency)||'{}')),candidate=E.createPlan();candidate.name='My Growth setup — goal plan';candidate.currency=currency;candidate.months=Number(saved.inputs.years)*12;candidate.monthlySip=Number(saved.inputs.monthly);candidate.annualStepup=Number(saved.inputs.stepup);candidate.inflation=Number(saved.inputs.inflation);candidate.assets[0].annualReturn=((1+Number(saved.inputs.rate)/1200)**12-1)*100;
  candidate.assets.push(...position.assets.map((a,i)=>({id:'growth_asset_'+i,name:a.name,type:a.type||'Other',value:a.amount,annualReturn:a.rate,canWithdraw:a.liquid})));
  candidate.loans=position.loans.map((l,i)=>{if(l.remainingMonths===undefined)throw new Error('Edit saved manual-EMI loans in Growth and enter their remaining tenure before copying.');return {id:'growth_loan_'+i,name:l.name,balance:l.balance,annualRate:l.rate,remainingMonths:l.remainingMonths,source:l.source==='income'?'income':'investments'};});
  const month=(year,within)=>E.monthKey(E.monthNumber(candidate.startMonth)+(Number(year)-1)*12+Number(within)-1);
  for(const extra of saved.extras||[])changeFor(candidate,month(extra.year,extra.month)).flows.push({type:'investment',assetId:'core',amount:Number(extra.amount),note:extra.note||''});
  const expenses=JSON.parse(localStorage.getItem('life-events-v1-growth-'+currency)||'[]');for(const e of expenses.filter(e=>e.enabled))changeFor(candidate,month(e.year,e.month)).flows.push({type:'expense',amount:e.amount,inflate:e.inflate,note:e.name});
  stage(candidate);
 }catch(e){error('Growth setup not copied. '+e.message);}};
 let restoredPlan=false,hasSavedPlan=false;
 try{const saved=localStorage.getItem(KEY);if(saved){plan=E.parse(saved);restoredPlan=true;hasSavedPlan=true;}}catch(e){storage=false;error('Your saved goal plan could not be restored. You can import a plan file. '+e.message);}
 if(typeof scope!=='undefined'&&!restoredPlan){plan.targetToday=0;plan.monthlySip=0;}
 selected=plan.startMonth;result=E.project(plan);render();resetLoan();
 if(typeof scope!=='undefined'){
  const example=E.createPlan();
  scope.setupExample({targetToday:example.targetToday,defaultSip:example.monthlySip},restoredPlan,updateSettings);
  if(!restoredPlan){baselineStatus(false);$('settingsUpdateStatus').textContent='';updateEndMonth();}
 }
 $('saveState').textContent=storage?(restoredPlan?'Saved in this browser':'Not saved yet'):'Save a plan file to keep your changes';
})();
