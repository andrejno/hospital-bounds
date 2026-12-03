(function () {
  'use strict';
  const D = window.RESEARCH_DATA;
  const B = window.HospitalBounds;
  if (!D || !B) return;
  const $ = (id) => document.getElementById(id);
  const pct = (value, digits = 2) => (value * 100).toFixed(digits);
  const num = (value) => Number(value).toLocaleString('en-US');
  const f = (value) => Number(value).toFixed(2);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const line = (x1,y1,x2,y2,attrs='') => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" ${attrs}/>`;
  const text = (x,y,label,attrs='') => `<text x="${f(x)}" y="${f(y)}" ${attrs}>${esc(label)}</text>`;
  const dot = (x,y,r,attrs='') => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" ${attrs}/>`;
  const path = (points) => points.map((p,i)=>(i?'L':'M')+f(p[0])+','+f(p[1])).join(' ');
  const stepPath = (grid,values,x,y,min,max) => {
    let d = '', last = null;
    for (let i=0;i<grid.length;i++) {
      if(grid[i]<min || grid[i]>max) continue;
      const xx=f(x(grid[i])), yy=f(y(values[i]));
      if(last===null) d=`M${xx},${yy}`;
      else if(values[i]!==last) d+=`H${xx}V${yy}`;
      last=values[i];
    }
    return d+'H'+f(x(max));
  };

  function heroChart() {
    const w=$('hero-chart').clientWidth||520,h=245,l=37,r=14,t=18,b=42, pw=w-l-r,ph=h-t-b;
    $('hero-chart').setAttribute('viewBox',`0 0 ${w} ${h}`);
    const x=(k)=>l+Math.log(k/2)/Math.log(25)*pw;
    const y=(v)=>t+ph*(1-v/.16);
    const vals=Array.from({length:49},(_,i)=>[i+2,B.upperRisk(300,i+2,.05)]);
    let svg='<title>Same 300 event-free patients, more hospitals</title>';
    [0,.05,.1,.15].forEach(v=>{svg+=line(l,y(v),w-r,y(v),'class="grid-line"');svg+=text(l-10,y(v)+4,pct(v,0)+'%', 'text-anchor="end" style="font-size:12px"');});
    [2,5,10,20,50].forEach(k=>{svg+=text(x(k),h-19,k,'text-anchor="middle" style="font-size:12px"');});
    svg+=text(w-r,h-1,'Hospitals (log scale)','text-anchor="end" style="font-size:11px"');
    const pts=vals.map(([k,v])=>[x(k),y(v)]);
    svg+=`<defs><linearGradient id="hero-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#245bd7" stop-opacity=".14"/><stop offset="100%" stop-color="#245bd7" stop-opacity=".01"/></linearGradient></defs>`;
    svg+=`<path d="${path(pts)} L${f(x(50))},${f(y(0))} L${f(x(2))},${f(y(0))}Z" fill="url(#hero-fill)"/>`;
    svg+=`<path d="${path(pts)}" class="curve blue-stroke"/>`;
    [2,5].forEach(k=>{let yy=y(B.upperRisk(300,k,.05));svg+=line(x(k),yy,x(k),y(0),'stroke="#bdcce6" stroke-dasharray="3 4"');svg+=dot(x(k),yy,5,'fill="#245bd7" stroke="#fff" stroke-width="2"');});
    svg+=text(x(5)+12,y(B.upperRisk(300,5,.05))-13,'3.97%','class="plot-label" style="fill:#245bd7;font-size:13px"');
    $('hero-chart').innerHTML=svg;
  }

  function plannerChart(N,K,rho,alpha) {
    const w=$('planner-chart').clientWidth||720,h=w<500?285:320,l=w<500?44:54,r=20,t=29,b=44,pw=w-l-r,ph=h-t-b;
    $('planner-chart').setAttribute('viewBox',`0 0 ${w} ${h}`);
    const vals=Array.from({length:49},(_,i)=>[i+2,B.upperRisk(N,i+2,rho,alpha)]);
    const peak=Math.max(.06,vals[0][1]);
    const tickStep=peak<=.2?.05:.2;
    const tickCount=Math.ceil(peak/tickStep);
    const maxY=tickCount*tickStep;
    const x=k=>l+Math.log(k/2)/Math.log(25)*pw;
    const y=v=>t+ph*(1-v/maxY);
    let svg=`<title>Upper event risk for ${N} patients at ${100*(1-alpha)} percent confidence</title>`;
    svg+=text(l,t-13,'Upper risk limit','class="axis-title"');
    for(let i=0;i<=tickCount;i++){const v=tickStep*i;svg+=line(l,y(v),w-r,y(v),'class="grid-line"');svg+=text(l-12,y(v)+5,pct(v,0)+'%','text-anchor="end"');}
    (w<400?[2,5,10,20,50]:[2,3,5,10,20,50]).forEach(k=>{svg+=text(x(k),h-19,k,'text-anchor="middle"');});
    svg+=text(w-r,h-1,'Hospitals (log scale)','class="axis-title" text-anchor="end"');
    svg+=line(l,y(.05),w-r,y(.05),'stroke="#b89253" stroke-width="1.5" stroke-dasharray="6 5"');
    const floors=vals.map(([k])=>[x(k),y(B.saturationRisk(k,rho,alpha))]);
    svg+=`<path d="${path(floors)}" fill="none" stroke="#8f9fb6" stroke-width="2" stroke-dasharray="5 5"/>`;
    svg+=`<path d="${path(vals.map(([k,v])=>[x(k),y(v)]))}" class="curve blue-stroke"/>`;
    const ux=x(K),uy=y(B.upperRisk(N,K,rho,alpha));
    svg+=line(ux,t,ux,y(0),'stroke="#bfcee5" stroke-dasharray="3 5"');
    svg+=dot(ux,uy,9,'fill="#245bd7" opacity=".12"');
    svg+=dot(ux,uy,5,'fill="#245bd7" stroke="#fff" stroke-width="2"');
    const label=pct(B.upperRisk(N,K,rho,alpha))+'%';
    const tx=ux> w-100?ux-12:ux+12;
    const ty=uy<t+28?uy+27:uy-15;
    svg+=`<rect x="${f(tx-(ux>w-100?64:4))}" y="${f(ty-16)}" width="72" height="25" rx="4" fill="#fff" opacity=".94"/>`;
    svg+=text(tx,ty,label,`class="plot-label" text-anchor="${ux>w-100?'end':'start'}" style="fill:#245bd7"`);
    $('planner-chart').innerHTML=svg;
    $('planner-chart').setAttribute('aria-label',`${100*(1-alpha)} percent upper risk bound for ${N} event-free patients. At ${K} hospitals the bound is ${label}. The graph shows the risk bound and the large-patient saturation limit from two to fifty hospitals.`);
  }

  function updatePlanner() {
    const N=Number($('patient-budget').value),K=Number($('hospital-count').value),rho=Number($('heterogeneity').value),alpha=Number($('confidence').value);
    const upper=B.upperRisk(N,K,rho,alpha),sat=B.saturationRisk(K,rho,alpha),minimum=B.minimumHospitals(N,rho,.05,alpha);
    const allocation=B.allocation(N,K),minN=allocation[allocation.length-1],maxN=allocation[0];
    $('hospital-count-value').textContent=K;
    $('hospital-count').setAttribute('aria-valuetext',`${K} hospitals, upper risk limit ${pct(upper)} percent`);
    $('risk-label').textContent=`${Math.round(100*(1-alpha))}% upper risk limit`;
    $('risk-output').innerHTML=pct(upper)+'<span>%</span>';
    $('allocation-note').textContent=minN===maxN?`${num(minN)} patients per hospital`:`${minN}–${maxN} patients per hospital, balanced`;
    const reached=upper<=.05+1e-12;
    $('target-state').textContent=reached?'5% target reached':'Above the 5% target';
    $('target-state').classList.toggle('above',!reached);
    $('planner-takeaway').textContent=minimum===null?`A larger patient budget is needed to reach the 5% risk target at this confidence level.`:`With ${num(N)} event-free patients, ${minimum===1?'one hospital is':num(minimum)+' hospitals are'} sufficient to reach the 5% risk target under this variation cap.`;
    $('saturation-output').textContent=`At ${K} hospitals, the limit as patient recruitment increases is ${pct(sat)}%.`;
    document.querySelectorAll('[data-preset]').forEach(button=>{const on=Number(button.dataset.preset)===K;button.classList.toggle('active',on);button.setAttribute('aria-pressed',String(on));});
    plannerChart(N,K,rho,alpha);
  }

  function updateSimulation(K=20) {
    const row=D.simulations.central.find(r=>r.N===300&&r.K===K);
    if(!row)return;
    const methods=[['quadratic','Hierarchical quadratic','primary'],['direct','Direct two-moment','direct'],['exponential','Hierarchical exponential','exponential']];
    $('simulation-bars').innerHTML=methods.map(([key,label,klass])=>`<div class="sim-bar-row"><div class="sim-bar-label">${label}<span>${pct(row[key+'_coverage'])}%</span></div><div class="sim-bar-line"><div class="sim-track" aria-hidden="true"><div class="sim-bar ${klass}" style="width:${Math.min(100,row[key+'_width']/.6*100)}%"></div></div><span class="sim-width">${pct(row[key+'_width'])}</span></div></div>`).join('');
    const gain=(1-row.quadratic_width/row.direct_width)*100;
    $('width-gain').innerHTML=gain.toFixed(2)+'<span>%</span>';
    $('width-description').textContent=`narrower mean bands than direct two-moment inference at ${K} hospitals.`;
    document.querySelectorAll('#simulation-buttons button').forEach(button=>{const on=Number(button.dataset.k)===K;button.classList.toggle('active',on);button.setAttribute('aria-pressed',String(on));});
    $('simulation-bars').setAttribute('aria-label',`At ${K} hospitals and 300 patients, mean widths in percentage points are ${pct(row.quadratic_width)} for hierarchical quadratic, ${pct(row.direct_width)} for direct two-moment and ${pct(row.exponential_width)} for hierarchical exponential.`);
  }

  let measure='loss',thresholdIndex=1;
  function clinicalChart() {
    const m=D.clinical.measures[measure], selected=m.thresholds[thresholdIndex];
    const w=$('clinical-chart').clientWidth||750,h=w<500?315:420,l=w<500?44:57,r=w<500?14:25,t=34,b=48,pw=w-l-r,ph=h-t-b;
    $('clinical-chart').setAttribute('viewBox',`0 0 ${w} ${h}`);
    const min=measure==='loss'?0:80,max=measure==='loss'?1:240;
    const x=v=>l+(v-min)/(max-min)*pw,y=v=>t+(1-v)*ph;
    const ticks=measure==='loss'?[0,.2,.4,.6,.8,1]:(w<500?[80,120,160,200,240]:[80,100,120,140,160,180,200,220,240]);
    let svg=`<title>${esc(m.label)}: equal-hospital distribution and calibrated intervals</title><defs><clipPath id="clinical-clip"><rect x="${l}" y="${t}" width="${pw}" height="${ph}"/></clipPath></defs>`;
    svg+=text(l,t-16,'Cumulative probability','class="axis-title"');
    [0,.2,.4,.6,.8,1].forEach(v=>{svg+=line(l,y(v),w-r,y(v),'class="grid-line"');svg+=text(l-12,y(v)+5,pct(v,0)+'%','text-anchor="end"');});
    ticks.forEach(v=>{svg+=text(x(v),h-24,measure==='loss'?v.toFixed(1):String(v),'text-anchor="middle"');});
    svg+=text((w+l-r)/2,h-1,measure==='loss'?'Individual Brier loss':'Systolic blood pressure (mmHg)','class="axis-title" text-anchor="middle"');
    svg+='<g clip-path="url(#clinical-clip)">';
    if($('show-hospitals').checked && m.hospitalCurves) m.hospitalCurves.forEach(values=>{svg+=`<path d="${stepPath(m.grid,values,x,y,min,max)}" class="hospital-line"/>`;});
    svg+=`<path d="${stepPath(m.grid,m.equalHospitalCDF,x,y,min,max)}" class="curve blue-stroke" style="stroke-width:3.5"/>`;
    svg+=line(x(selected.value),t,x(selected.value),y(0),'class="selected-guide"');
    m.thresholds.forEach((v,i)=>{
      const xx=x(v.value),yy=y(v.sampleCDF),isSelected=i===thresholdIndex;
      svg+=`<g class="tick-button" data-threshold-index="${i}" tabindex="0" role="button" aria-label="Explore threshold ${v.value}${measure==='sbp'?' millimetres of mercury':''}">`;
      svg+=`<rect x="${f(xx-12)}" y="${f(y(v.upper)-5)}" width="24" height="${f(y(v.lower)-y(v.upper)+10)}" fill="transparent"/>`;
      if(isSelected) svg+=line(xx,y(v.lower),xx,y(v.upper),'stroke="#087f85" stroke-width="15" opacity=".10"');
      svg+=line(xx,y(v.lower),xx,y(v.upper),`class="interval${isSelected?' selected':''}"`);
      svg+=line(xx-5,y(v.lower),xx+5,y(v.lower),'class="interval"');
      svg+=line(xx-5,y(v.upper),xx+5,y(v.upper),'class="interval"');
      svg+=dot(xx,yy,isSelected?6:4.2,'class="sample-dot"');
      svg+=`<title>Threshold ${v.value}: sample ${pct(v.sampleCDF)}%, interval ${pct(v.lower)}–${pct(v.upper)}%</title></g>`;
    });
    svg+='</g>';
    $('clinical-chart').innerHTML=svg;
    $('clinical-chart').setAttribute('aria-label',`${m.label} distribution. At threshold ${selected.value}, the evaluation sample proportion is ${pct(selected.sampleCDF)} percent, with 95 percent simultaneous interval ${pct(selected.lower)} to ${pct(selected.upper)} percent. The full-panel equal-hospital reference is ${pct(selected.equalHospitalCDF)} percent.`);
    document.querySelector('.individual-key').hidden=!$('show-hospitals').checked;
  }

  function updateClinical() {
    const m=D.clinical.measures[measure],v=m.thresholds[thresholdIndex];
    $('threshold-buttons').innerHTML=m.thresholds.map((v,i)=>`<button type="button" class="threshold-button${i===thresholdIndex?' active':''}" data-threshold="${i}" aria-pressed="${i===thresholdIndex}">${measure==='loss'?v.value.toFixed(2):v.value}</button>`).join('');
    $('threshold-description').textContent=measure==='loss'?`Proportion with Brier loss ≤ ${v.value.toFixed(2)}`:`Proportion with systolic pressure ≤ ${v.value} mmHg`;
    $('sample-cdf').innerHTML=pct(v.sampleCDF)+'<span>%</span>';
    $('clinical-interval').innerHTML=pct(v.lower)+'–'+pct(v.upper)+'<span>%</span>';
    $('clinical-reference').innerHTML=pct(v.equalHospitalCDF)+'<span>%</span>';
    $('clinical-context').textContent=measure==='loss'?'Brier loss is the squared difference between the observed outcome and predicted probability.':'Systolic blood pressure is measured in mmHg. Each hospital contributes equally to the target distribution.';
    document.querySelectorAll('[data-measure]').forEach(button=>{const on=button.dataset.measure===measure;button.classList.toggle('active',on);button.setAttribute('aria-pressed',String(on));});
    clinicalChart();
  }

  function replayChart() {
    const w=$('replay-chart').clientWidth||650,h=w<500?310:350,l=w<500?40:58,r=25,t=38,b=48,pw=w-l-r,ph=h-t-b;
    $('replay-chart').setAttribute('viewBox',`0 0 ${w} ${h}`);
    const x=k=>l+Math.log(k/2)/Math.log(25)*pw,y=v=>t+(1-v/.15)*ph;
    let svg='<title>Empirical replay with 20 patient draws per hospital</title>';
    svg+=text(l,t-19,w<500?'Mean maximum error (pp)':'Mean maximum CDF error (percentage points)','class="axis-title"');
    [0,.05,.1,.15].forEach(v=>{svg+=line(l,y(v),w-r,y(v),'class="grid-line"');svg+=text(l-13,y(v)+5,pct(v,0),'text-anchor="end"');});
    [2,3,5,10,20,50].forEach(k=>{svg+=text(x(k),h-24,k,'text-anchor="middle"');});
    svg+=text((w+l-r)/2,h-1,'Hospitals (log scale)','class="axis-title" text-anchor="middle"');
    ['sbp','loss'].forEach(m=>{const rows=D.replay[m],color=m==='loss'?'#245bd7':'#087f85';svg+=`<path d="${path(rows.map(row=>[x(row.K),y(row.meanMaximumError)]))}" fill="none" stroke="${color}" stroke-width="2.5"${m==='sbp'?' stroke-dasharray="5 4"':''}/>`;rows.forEach(row=>{svg+=dot(x(row.K),y(row.meanMaximumError),4,`fill="${color}" stroke="#fff" stroke-width="1.5"`);});});
    svg+=text(x(2)+12,y(D.replay.loss[0].meanMaximumError)-13,'12.77','class="replay-label"');
    svg+=text(x(50)-6,y(D.replay.loss.at(-1).meanMaximumError)-17,'2.53','class="replay-label" text-anchor="end"');
    $('replay-chart').innerHTML=svg;
  }

  ['patient-budget','heterogeneity','confidence'].forEach(id=>$(id).addEventListener('change',updatePlanner));
  $('hospital-count').addEventListener('input',updatePlanner);
  document.querySelectorAll('[data-preset]').forEach(button=>button.addEventListener('click',()=>{$('hospital-count').value=button.dataset.preset;updatePlanner();}));
  $('reset-planner').addEventListener('click',()=>{$('patient-budget').value='300';$('hospital-count').value='5';$('heterogeneity').value='0.05';$('confidence').value='0.05';updatePlanner();});
  $('simulation-buttons').addEventListener('click',event=>{const b=event.target.closest('button[data-k]');if(b)updateSimulation(Number(b.dataset.k));});
  document.querySelectorAll('[data-measure]').forEach(button=>button.addEventListener('click',()=>{measure=button.dataset.measure;thresholdIndex=1;updateClinical();}));
  $('threshold-buttons').addEventListener('click',event=>{const b=event.target.closest('button[data-threshold]');if(b){thresholdIndex=Number(b.dataset.threshold);updateClinical();$('threshold-buttons').querySelector(`[data-threshold="${thresholdIndex}"]`).focus({preventScroll:true});}});
  $('show-hospitals').addEventListener('change',clinicalChart);
  $('clinical-chart').addEventListener('click',event=>{const b=event.target.closest('[data-threshold-index]');if(b){thresholdIndex=Number(b.dataset.thresholdIndex);updateClinical();}});
  $('clinical-chart').addEventListener('keydown',event=>{if(event.key!=='Enter'&&event.key!==' ')return;const b=event.target.closest('[data-threshold-index]');if(b){event.preventDefault();thresholdIndex=Number(b.dataset.thresholdIndex);updateClinical();$('clinical-chart').querySelector(`[data-threshold-index="${thresholdIndex}"]`).focus({preventScroll:true});}});
  $('explore-tail').addEventListener('click',()=>{measure='loss';thresholdIndex=4;updateClinical();$('clinical-chart').scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});});

  const dialog=$('figure-dialog');
  let figureTrigger=null;
  document.querySelectorAll('[data-figure]').forEach(button=>button.addEventListener('click',()=>{
    figureTrigger=button;
    const img=button.querySelector('img');
    $('dialog-image').src=img.src;
    $('dialog-image').alt=img.alt;
    $('dialog-title').textContent=button.querySelector('.figure-title').textContent;
    $('dialog-caption').textContent=button.querySelector('.figure-caption').textContent;
    $('download-figure').href=img.src;
    $('download-figure').setAttribute('download',button.dataset.figure+'.png');
    dialog.showModal();document.body.style.overflow='hidden';
  }));
  $('close-dialog').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}});
  dialog.addEventListener('close',()=>{document.body.style.overflow='';if(figureTrigger)figureTrigger.focus({preventScroll:true});});

  let resizeTimer;
  window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{heroChart();updatePlanner();clinicalChart();replayChart();},100);});
  heroChart();updatePlanner();updateSimulation();updateClinical();replayChart();
}());
