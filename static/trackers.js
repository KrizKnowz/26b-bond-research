import {barChart,lineChart,COLORS} from './charts.js';
import {modelShort} from './labels.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(value,d=0)=>value==null||!Number.isFinite(Number(value))?'—':Number(value).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const names={p0:'Smoothed price (P0)',...modelShort};
const chartLegend=items=>`<div class="legend">${items.map(([label,color])=>`<span class="legend-item"><span class="legend-dot" style="background:${color}"></span>${esc(label)}</span>`).join('')}</div>`;
const card=(label,value,caption)=>`<article class="metric-card"><div class="metric-label">${esc(label)}</div><div class="metric-value">${esc(value)}</div><div class="metric-caption">${esc(caption)}</div></article>`;
const table=(headers,rows)=>`<div class="table-scroll"><table class="data-table"><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

export function trackerBondNote(catalog,cusip){
  const study=catalog.tracker_research;
  if(!study)return '';
  const row=study.supplied_bonds.find(r=>r.cusip===cusip);
  const labels=[];
  if(row?.supplied_daily_tracker)labels.push('Daily Tracker');
  if(row?.supplied_team_tracker)labels.push('Team Tracker');
  return `<div class="callout neutral bottom-gap"><strong>ETF tracking · supplied lists:</strong> ${esc(labels.join(' · ')||'Outside the supplied Tracker lists; eligibility is not established.')}
    ${row?.supplied_daily_tracker?` · Formation correlation ${num(row.daily_rho,3)} · Beta ${num(row.daily_beta,3)}`:''}
    <br>January–April formation; valid for comparisons from May 2026. <a href="#trackers">View ETF tracking research →</a></div>`;
}

export function renderTrackers(content,catalog){
  const s=catalog.tracker_research;
  if(!s){content.innerHTML='<div class="page-heading"><div><h1>ETF tracking</h1><p>No completed supplied-list Tracker study is attached to this snapshot.</p></div></div>';renderAdaptive(content,catalog);return;}
  const sample=s.sample,p=s.provenance;
  const scores=s.metrics.filter(r=>r.classification==='supplied_daily_group'&&r.group==='Tracker');
  const gain=s.gains.find(r=>r.classification==='supplied_daily_group'&&r.group==='Tracker');
  const file=id=>(catalog.downloads||[]).find(d=>d.id===id);
  const link=(id,label)=>{const f=file(id);return f?`<a class="button" href="${esc(f.url||'/download/'+f.id)}" download>${esc(label)}</a>`:'';};
  content.innerHTML=`<div class="page-heading"><div><div class="eyebrow">ETF signal · supporting research</div><h1>Sector, rating and ETF tracking</h1><p class="page-description">Compare model errors for Tracker and Non-tracker bonds within the same sector and rating, with sample sizes and the saved benchmarks side by side.</p></div><div class="heading-actions">${link('trackers_report_html','Download report')}${link('trackers_supplied_bond_labels_csv','Download bond lists')}</div></div>
  <div class="callout neutral bottom-gap"><strong>Post-formation evaluation.</strong> ${esc(sample.start)} – ${esc(sample.end)} · ${num(sample.n)} identical trades · ${esc(sample.session)}. Labels use January–April information and apply from May. This research cohort is fixed independently of the overview filters.</div>
  <div class="metric-grid">${card('Supplied daily Trackers',num(p.daily_trackers),'20+ paired returns · beta t ≥ 3 · correlation ≥ 0.539047')}${card('Supplied team Trackers',num(p.team_trackers),'External October 30 classification')}${card('On both lists',num(p.overlap),num(p.union)+' distinct supplied bonds')}${card('ETF improvement · daily Trackers',num(gain.gain_bps,3)+' bp','P0 MAE minus P1 MAE · 95% interval ['+num(gain.ci_low,3)+', '+num(gain.ci_high,3)+']')}</div>
  <div class="grid-two"><section class="panel"><div class="panel-heading"><div><h2>Matched forecast errors</h2><p class="panel-subtitle">${num(gain.n)} trades in ${num(gain.bonds)} supplied daily Tracker bonds</p></div></div><div class="panel-body">${chartLegend(['p0','b3','p1','integrated'].map(m=>[names[m],COLORS[m]||'#94a8bc']))}<div class="chart-box" id="tracker-errors"></div><p class="chart-note">P0 isolates the smoothing anchor. The ETF contribution is the paired change from P0 to P1 on the same trades.</p></div></section><section class="panel"><div class="panel-heading"><h2>All three models, same Tracker trades</h2></div>${table(['Model','MAE · bp','RMSE · bp'],scores.filter(r=>r.model!=='p0').map(r=>[esc(names[r.model]),num(r.mae_bps,3),num(r.rmse_bps,3)]))}<div class="panel-body"><p>${s.reproduction_applicable===false?'This extended common-model sample differs from the supplied historical cohort. Historical aggregate reproduction is not applicable.':s.supplied_results_reproduced?'The supplied All/Tracker sample counts and P0/P1 errors reproduce to numerical precision.':'Some supplied results differ; inspect the verification download.'}</p><p>Tracker labels describe the sample. They do not change any of the saved forecasts.</p></div></section></div>
  <section class="panel"><div class="panel-heading"><div><h2>Supplied group evidence</h2><p class="panel-subtitle">Recomputed results are distinguished from aggregates supplied without the complete formation table.</p></div></div>${table(['Group','Trades','P0 MAE','P1 MAE','ETF gain · bp','Evidence'],s.reported_groups.map(r=>[esc(r.Group),num(r.Trades),num(r['P0 MAE'],3),num(r['P1 MAE'],3),num(r.Gain,3),esc(r.Status)]))}<div class="panel-body"><p>Absence from a supplied Tracker list does not establish Non-tracker status. The underlying code and full 1,415-bond daily formation table were not included.</p></div></section>
  <section class="panel"><div class="panel-heading"><div><h2>Local monthly refresh</h2><p class="panel-subtitle">A separate reproducible classification using the project's audited daily co-movement panel</p></div>${link('trackers_local_monthly_labels_csv','Download monthly labels')}</div><div class="panel-body">${chartLegend([['Refreshed Trackers','#0075bf'],['Original Trackers retained','#ad8100'],['Frozen list','#003b71']])}<div class="chart-box" id="tracker-refresh"></div><p class="chart-note">Local correlation cutoff ${num(s.rules.rho_high,6)} · ${num(s.config.refresh_sessions)} prior completed market dates · ${num(s.config.minimum_returns)}+ paired returns · beta t ≥ ${num(s.config.minimum_beta_t)}. These labels are distinct from Pinle's supplied daily labels.</p><p>May uses the initial formation list. Later months refresh using only information available before that month. Group changes can change average error through composition; they do not demonstrate a better fitted model.</p></div></section>
  <section class="panel"><div class="panel-heading"><div><h2>Supplied bond lists</h2><p class="panel-subtitle">January–April formation statistics; click a CUSIP to inspect the saved price predictions.</p></div></div><div class="panel-body"><label class="filter-label">Search CUSIP, issuer or sector<input id="tracker-search" type="search" placeholder="Search supplied bonds" aria-label="Search Tracker bonds"></label><p id="tracker-count" class="muted"></p></div><div id="tracker-bonds"></div></section>
  <section class="panel"><div class="panel-heading"><h2>How to use this evidence</h2></div><div class="panel-body"><p>ETF tracking strength can help identify where the ETF update is informative and where prediction uncertainty is greater. The adaptive valuation experiments below use prior tracking strength to shrink the ETF response, align earlier bond observations with market moves, compare regression losses, and calibrate prediction intervals on later matched trades.</p><p>Sector and membership snapshots are retrospective. The supplied quote-rule and October analyses remain contextual research; no trading executions are inferred. Locally generated forecast dates are shown in the sample summary.</p>${link('trackers_metrics_csv','Download model results')}${link('trackers_staleness_metrics_csv','Download staleness comparison')}${link('trackers_reproduction_checks_csv','Download verification')}</div></section>`;
  barChart(document.getElementById('tracker-errors'),{rows:[{label:'Mean absolute price error',...Object.fromEntries(scores.map(r=>[r.model,r.mae_bps]))}],keys:['p0','b3','p1','integrated'].map(m=>({key:m,label:names[m],color:COLORS[m]||'#94a8bc'})),title:'Matched price errors in supplied daily Trackers',yLabel:'Mean absolute error (bp)'});
  lineChart(document.getElementById('tracker-refresh'),{series:[['refreshed_trackers','Refreshed Trackers','#0075bf'],['retained','Original Trackers retained','#ad8100'],['frozen_trackers','Frozen list','#003b71']].map(([key,label,color])=>({key,label,color,data:s.refresh.map(r=>({x:r.evaluation_month,y:r[key]}))})),height:280,yLabel:'Bonds',title:'Local Tracker labels available before each month',unit:'bonds',precision:0});
  const renderList=()=>{const query=document.getElementById('tracker-search').value.toLowerCase().trim();const rows=s.supplied_bonds.filter(r=>[r.cusip,r.issuer,r.sector].some(v=>String(v||'').toLowerCase().includes(query)));document.getElementById('tracker-count').textContent=num(rows.length)+' matching bonds · showing '+num(Math.min(rows.length,100))+' · download for the full list';document.getElementById('tracker-bonds').innerHTML=table(['CUSIP','Issuer','Sector','Daily list','Team list','Daily correlation','Daily beta','Paired returns'],rows.slice(0,100).map(r=>[`<a href="#bond?cusip=${encodeURIComponent(r.cusip)}">${esc(r.cusip)}</a>`,esc(r.issuer),esc(r.sector),r.supplied_daily_tracker?'Tracker':'Outside list',r.supplied_team_tracker?'Tracker':'Outside list',num(r.daily_rho,3),num(r.daily_beta,3),num(r.daily_n)]));};
  document.getElementById('tracker-search').addEventListener('input',renderList);renderList();
  const legacy=document.createElement('details');legacy.className='panel tracker-source-research';
  legacy.innerHTML='<summary>Supplied Tracker lists and formation research</summary><div class="panel-body"></div>';
  const legacyBody=legacy.querySelector('.panel-body');[...content.children].slice(1).forEach(child=>legacyBody.appendChild(child));content.appendChild(legacy);
  renderAdaptive(content,catalog);
}

export function adaptiveGridRows(rows,filters){
  return rows.filter(row=>['bics_sector','rating_bucket','tracker_label','model'].every(key=>!filters[key]||String(row[key])===filters[key]));
}

const trackingStatuses=['Tracker','Non-tracker','Insufficient'];
const families=['b3','p1','integrated'];
const selectedModel=(selection,family)=>{
  const value=selection?.[family];
  return typeof value==='string'?value:(value?.model||value?.candidate_id||value?.selected_model||family);
};

// Each entry is an existing exact cell. Never add bond counts across monthly statuses.
export function adaptiveBucketChoices(rows){
  const cells=new Map();
  for(const row of rows.filter(row=>row.model==='p1')){
    const key=JSON.stringify([row.bics_sector,row.rating_bucket]);
    if(!cells.has(key))cells.set(key,{bics_sector:row.bics_sector,rating_bucket:row.rating_bucket,statuses:{},n:0});
    const cell=cells.get(key);cell.statuses[row.tracker_label]=row;cell.n+=Number(row.n);
  }
  return [...cells.values()].map(cell=>{
    const pair=['Tracker','Non-tracker'].map(status=>cell.statuses[status]);
    return {...cell,supported_pair:pair.every(row=>row&&Number(row.n)>=100&&Number(row.bonds)>=5),pair_n:Math.min(...pair.map(row=>Number(row?.n||0)))};
  }).sort((a,b)=>Number(b.supported_pair)-Number(a.supported_pair)||b.pair_n-a.pair_n||b.n-a.n||a.bics_sector.localeCompare(b.bics_sector)||a.rating_bucket.localeCompare(b.rating_bucket));
}

export function adaptiveBucketComparison(rows,sector,rating,selection){
  const exact=rows.filter(row=>row.bics_sector===sector&&row.rating_bucket===rating);
  return trackingStatuses.map(status=>{
    const statusRows=exact.filter(row=>row.tracker_label===status);
    const sample=statusRows.find(row=>row.model==='p1');
    return {status,sample:sample||null,models:families.map(family=>{
      const baseline=statusRows.find(row=>row.model===family)||null;
      const selected=statusRows.find(row=>row.model===selectedModel(selection,family))||null;
      return {family,baseline,selected,change:baseline&&selected?Number(selected.mae_bps)-Number(baseline.mae_bps):null};
    })};
  });
}

export function adaptiveBucketIntervals(rows,sector,rating,selection){
  return trackingStatuses.flatMap(status=>families.map(family=>{
    const model=selectedModel(selection,family),group=[sector,rating,status].join(' | ');
    const matches=rows.filter(row=>row.grouping==='sector_rating_tracker'&&row.group===group&&row.model===model&&row.method==='adaptive');
    return {status,family,model,ninety:matches.find(row=>Number(row.level)===.9)||null,ninetyfive:matches.find(row=>Number(row.level)===.95)||null};
  })).filter(row=>row.ninety||row.ninetyfive);
}

function renderBucketComparison(block,grid,selection,modelName,intervals){
  const choices=adaptiveBucketChoices(grid),panel=block.querySelector('#adaptive-bucket-focus');
  if(!choices.length){panel.innerHTML='<div class="panel-body"><p>No saved bucket results are available.</p></div>';return;}
  const sector=panel.querySelector('#bucket-focus-sector'),rating=panel.querySelector('#bucket-focus-rating'),version=panel.querySelector('#bucket-focus-version');
  const option=(value,label=value)=>`<option value="${esc(value)}">${esc(label)}</option>`;
  sector.innerHTML=[...new Set(choices.map(cell=>cell.bics_sector))].sort().map(value=>option(value)).join('');
  sector.value=choices[0].bics_sector;
  const setRatings=()=>{
    const before=rating.value,available=choices.filter(cell=>cell.bics_sector===sector.value);
    rating.innerHTML=available.map(cell=>cell.rating_bucket).sort().map(value=>option(value)).join('');
    rating.value=available.some(cell=>cell.rating_bucket===before)?before:available[0].rating_bucket;
  };
  setRatings();rating.value=choices[0].rating_bucket;
  const update=()=>{
    const groups=adaptiveBucketComparison(grid,sector.value,rating.value,selection);
    const versionKey=version.value==='baseline'?'baseline':'selected';
    const cell=choices.find(cell=>cell.bics_sector===sector.value&&cell.rating_bucket===rating.value);
    panel.querySelector('#bucket-focus-title').textContent=sector.value+' × '+rating.value;
    panel.querySelector('#bucket-focus-counts').innerHTML=groups.map(group=>card(group.status,group.sample?num(group.sample.n)+' trades':'No observations',group.sample?`${num(group.sample.bonds)} bonds · ${num(group.sample.dates)} dates${group.sample.sparse_cell?' · Small cell':''}`:'This status is absent in the selected bucket')).join('');
    panel.querySelector('#bucket-focus-support').textContent=cell.supported_pair?'Both Tracker and Non-tracker groups have at least 100 trades and 5 bonds.':'At least one Tracker/Non-tracker group is missing or has fewer than 100 trades or 5 bonds. Treat the comparison as sparse evidence.';
    const series=families.map(family=>({key:family,label:modelName(versionKey==='baseline'?family:selectedModel(selection,family)),color:COLORS[family]}));
    panel.querySelector('#bucket-focus-legend').innerHTML=chartLegend(series.map(item=>[item.label,item.color]));
    barChart(panel.querySelector('#bucket-focus-chart'),{rows:groups.filter(group=>group.sample).map(group=>({label:group.status,...Object.fromEntries(group.models.map(model=>[model.family,model[versionKey]?.mae_bps??null]))})),keys:series,height:280,title:`${sector.value} × ${rating.value}: ${versionKey} forecast errors by tracking status`,showValues:true});
    const rows=groups.filter(group=>group.sample).flatMap(group=>group.models.map(model=>[
      esc(group.status),esc(modelName(model.family)),num(model.baseline?.mae_bps,3),num(model.selected?.mae_bps,3),model.change==null?'—':(model.change>0?'+':'')+num(model.change,3),num(model.selected?.rmse_bps,3),group.sample.sparse_cell?'<span class="adaptive-status">Small cell</span>':'Sample available'
    ]));
    panel.querySelector('#bucket-focus-table').innerHTML=table(['Tracking status','Model family','Saved MAE · bp','Selected MAE · bp','Change · bp','Selected RMSE · bp','Sample'],rows);
    const intervalRows=adaptiveBucketIntervals(intervals,sector.value,rating.value,selection);
    panel.querySelector('#bucket-focus-intervals').innerHTML=intervalRows.length?table(['Tracking status','Selected model','90% coverage','95% coverage','95% width · bp','Available trades','Unavailable trades'],intervalRows.map(row=>[
      esc(row.status),esc(modelName(row.model)),row.ninety?.coverage!=null?num(row.ninety.coverage*100,2)+'%':'—',row.ninetyfive?.coverage!=null?num(row.ninetyfive.coverage*100,2)+'%':'—',num(row.ninetyfive?.mean_width_bps,2),num(row.ninetyfive?.n),num(row.ninetyfive?.unavailable_rows)
    ])):'<p>No saved interval diagnostics are available for this bucket.</p>';
  };
  sector.addEventListener('change',()=>{setRatings();update();});rating.addEventListener('change',update);version.addEventListener('change',update);update();
}

function renderAdaptive(content,catalog){
  const s=catalog.adaptive_research;
  if(!s)return;
  const assessment=s.assessment||s.sample||{};
  const labels={...names,...(s.model_labels||{})};
  const modelName=model=>labels[model]||String(model).replaceAll('_',' ');
  const selection=s.selected_models||s.selection?.selected_models||s.selection?.models||{};
  const selected=new Set(Object.values(selection).map(value=>typeof value==='string'?value:(value?.model||value?.candidate_id||value?.selected_model)).filter(Boolean));
  const metrics=(s.metrics||[]).filter(row=>row.period==='assessment');
  const baselines=new Set(['b3','p1','integrated']);
  const headline=metrics.filter(row=>baselines.has(row.model)||selected.has(row.model));
  const scores=headline.length?headline:metrics;
  const files=catalog.downloads||[];
  const link=(id,label)=>{const f=files.find(row=>row.id===id);return f?`<a class="button" href="${esc(f.url||'/download/'+f.id)}" download>${esc(label)}</a>`:'';};
  const scoreTable=rows=>table(['Model','Trades','MAE · bp','RMSE · bp','95th-percentile error · bp','Status'],rows.map(row=>[
    esc(modelName(row.model)),num(row.n),num(row.mae_bps,3),num(row.rmse_bps,3),num(row.p95_absolute_bps,3),
    baselines.has(row.model)?'Saved benchmark':selected.has(row.model)?'Development-selected':'Research candidate']));
  const grid=s.grid_metrics||[];
  const select=(id,key,label,all)=>`<label class="adaptive-field" for="${id}">${esc(label)}<select id="${id}"><option value="">${esc(all)}</option>${[...new Set(grid.map(row=>String(row[key]??'Unknown')))].sort().map(value=>`<option value="${esc(value)}">${esc(key==='model'?modelName(value):value)}</option>`).join('')}</select></label>`;
  const intervalRows=(s.interval_coverage||[]).filter(row=>row.grouping==='all'&&Number(row.level)===.9);
  const fixedStart=s.config?.interval_fixed_start||s.config?.interval_fixed_calibration_start;
  const fixedEnd=s.config?.interval_fixed_end||s.config?.interval_fixed_calibration_end;
  const fixedPeriod=fixedStart&&fixedEnd?`${fixedStart} – ${fixedEnd}`:'the earlier development period';
  const best=scores.reduce((a,b)=>Number(b.mae_bps)<Number(a?.mae_bps??Infinity)?b:a,null);
  const block=document.createElement('div');
  block.className='adaptive-research';
  block.innerHTML=`<style>
    .tracker-source-research>summary{cursor:pointer;padding:24px 28px;font-size:18px;font-weight:600;color:#0051a5}.adaptive-research{font-size:16px;margin-top:36px;scroll-margin-top:24px}.adaptive-research h2{font-size:22px}.adaptive-research h3{font-size:18px}
    .adaptive-research p,.adaptive-research .panel-subtitle,.adaptive-research .chart-note{font-size:16px;line-height:1.6}
    .adaptive-research .data-table th,.adaptive-research .data-table td,.adaptive-research .button,.adaptive-research .metric-caption,.adaptive-research .metric-label{font-size:14px}
    .adaptive-research .data-table td:first-child{white-space:normal;min-width:180px}.adaptive-research .data-table{font-variant-numeric:tabular-nums}
    .adaptive-controls{display:grid;grid-template-columns:repeat(4,minmax(160px,1fr));gap:16px}.adaptive-field{display:flex;flex-direction:column;gap:8px;font-size:14px;font-weight:600;color:#335e84}
    .adaptive-field select{font-size:16px;height:44px;padding:8px 10px;border:1px solid #cbdbea;border-radius:5px;background:white;color:#244d75;min-width:0}
    .adaptive-research .metric-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.adaptive-research .metric-value{font-size:30px}.adaptive-research details summary{cursor:pointer;font-size:16px;color:#0051a5;padding:12px 0}
    .adaptive-status{display:inline-block;padding:3px 8px;border-radius:4px;background:#fff4c7;color:#715700;font-size:14px}.adaptive-filter-status{font-size:14px!important;color:#506e8a}
    @media(max-width:1000px){.adaptive-controls{grid-template-columns:repeat(2,minmax(150px,1fr))}}@media(max-width:650px){.adaptive-controls,.adaptive-research .metric-grid{grid-template-columns:1fr}}
  </style>
  <div class="page-heading" id="adaptive-valuation"><div><div class="eyebrow">Adaptive valuation · completed experiments</div><h2>Tracking strength within the sector × rating grid</h2><p>Compare the original forecasts with four targeted extensions: changing ETF sensitivity, market-aligned smoothing, regression losses and prediction uncertainty.</p></div><div class="heading-actions">${link('adaptive_report_html','Download adaptive report')}</div></div>
  <div class="callout neutral bottom-gap"><strong>Separate assessment sample.</strong> ${esc(assessment.start||'See report')} – ${esc(assessment.end||'See report')} · ${num(assessment.n)} matched trades · ${num(assessment.bonds)} bonds. Research settings are selected using earlier development data. These variants do not replace the saved overview forecasts.</div>
  <section class="panel" id="adaptive-bucket-focus"><div class="panel-heading"><div><h3>Compare Tracker and Non-tracker bonds inside a bucket</h3><p class="panel-subtitle">Choose one sector and rating. Compare the three model families within each tracking group, then inspect where the extensions help.</p></div></div><div class="panel-body"><div class="adaptive-controls"><label class="adaptive-field" for="bucket-focus-sector">Sector<select id="bucket-focus-sector"></select></label><label class="adaptive-field" for="bucket-focus-rating">Rating<select id="bucket-focus-rating"></select></label><label class="adaptive-field" for="bucket-focus-version">Chart forecasts<select id="bucket-focus-version"><option value="selected">Development-selected extensions</option><option value="baseline">Saved benchmarks</option></select></label></div><h3 id="bucket-focus-title"></h3><div class="metric-grid" id="bucket-focus-counts"></div><p id="bucket-focus-support" class="adaptive-filter-status" aria-live="polite"></p><div id="bucket-focus-legend"></div><div class="chart-box" id="bucket-focus-chart"></div><p class="chart-note">The starting bucket has the largest smaller-group sample among supported Tracker/Non-tracker pairs; it is not selected for a favorable model result. The chart toggle changes only the displayed forecast version.</p></div><div id="bucket-focus-table"></div><div class="panel-body"><p><strong>Read each change within its own group.</strong> Change = selected-model MAE minus the saved benchmark for the same model family on identical trades. Negative values favor the extension. Comparing Tracker with Non-tracker describes different samples and does not establish a causal Tracker benefit.</p><p>Tracking status refreshes monthly from earlier observations. A bond can appear in more than one status over the assessment, so bond counts must not be added across statuses. Insufficient means the tracking rule could not be established; it is separate from Non-tracker. Sector and rating are reference snapshots.</p><details><summary>Prediction interval reliability in this bucket</summary><div id="bucket-focus-intervals"></div><p>These are adaptive bands for the selected model in each family. Coverage is the fraction of observed transaction prices inside the band; a nominal 95% band need not achieve 95% here. Width is the full interval relative to the forecast, in basis points. Missing intervals remain counted.</p></details>${link('adaptive_grid_metrics_csv','Download all bucket results')}</div></section>
  <div class="metric-grid">${card('Assessment trades',num(assessment.n),'Identical targets across the compared variants')}${card('Sector × rating cells',num(new Set(grid.map(row=>JSON.stringify([row.bics_sector,row.rating_bucket]))).size),'Tracker status is a third dimension within each cell')}${card('Lowest universe MAE',best?num(best.mae_bps,3)+' bp':'—',best?modelName(best.model):'No assessment results')}</div>
  <section class="panel"><div class="panel-heading"><div><h3>Whole-universe benchmarks and selected variants</h3><p class="panel-subtitle">Selection uses the development period. The table reports later assessment errors.</p></div></div>${scoreTable(scores)}<div class="panel-body"><details><summary>Inspect all evaluated candidates</summary>${scoreTable(metrics)}</details><p>MAE and RMSE are relative transaction-price errors in basis points. A lower error in a Tracker subgroup alone does not show that adding Tracker information improved a forecast; compare variants on the same target trades.</p>${link('adaptive_metrics_csv','Download all metrics')}${link('adaptive_selection_json','Download selection record')}</div></section>
  <section class="panel"><div class="panel-heading"><div><h3>All bucket results</h3><p class="panel-subtitle">These filters apply to the detailed table below. Use the selectors above for a paired comparison inside one sector and rating.</p></div></div><div class="panel-body"><div class="adaptive-controls">${select('adaptive-sector','bics_sector','Sector','All sectors')}${select('adaptive-rating','rating_bucket','Rating','All ratings')}${select('adaptive-tracker','tracker_label','Tracking status','All tracking statuses')}${select('adaptive-model','model','Prediction model','All prediction models')}</div><p id="adaptive-grid-count" class="adaptive-filter-status" aria-live="polite"></p></div><div id="adaptive-grid-table"></div><div class="panel-body"><p>Tracker means a sufficiently supported historical ETF relationship above the frozen formation correlation threshold. Non-tracker means the eligible bond did not meet that rule; Insufficient means the rule could not be established. These are separate from the prior-month liquidity tiers.</p><p>Small cells remain visible and are marked. A negative MAE change favors the candidate over saved P1 within that exact cell. Filtering this research table does not alter the overview sample.</p>${link('adaptive_grid_metrics_csv','Download grid results')}${link('adaptive_grid_liquidity_metrics_csv','Download grid with liquidity')}${link('adaptive_tracking_labels_csv','Download monthly coefficients')}</div></section>
  <section class="panel"><div class="panel-heading"><div><h3>Whole-universe prediction interval coverage</h3><p class="panel-subtitle">Coverage and interval width measure reliability as well as precision. Fixed bands use out-of-sample residuals from ${esc(fixedPeriod)}; adaptive bands refresh using earlier residuals.</p></div></div>${table(['Model','Interval method','Available trades','Coverage','Mean width · bp','Unavailable trades'],intervalRows.map(row=>[esc(modelName(row.model)),row.method==='adaptive'?'Adaptive historical calibration':'Fixed development-period bands',num(row.n),row.coverage==null?'—':num(Number(row.coverage)*100,1)+'%',num(row.mean_width_bps,2),num(row.unavailable_rows)]))}<div class="panel-body"><p>These intervals concern subsequent transaction prices. They do not identify a confidence range for an unobserved frictionless fair value. Missing intervals remain explicit rather than being removed from the sample.</p>${link('adaptive_interval_coverage_csv','Download interval diagnostics')}</div></section>
  <section class="panel"><div class="panel-heading"><h3>Interpretation and reproducibility</h3></div><div class="panel-body">${(s.limitations||[]).map(value=>`<p>${esc(value)}</p>`).join('')}<div class="heading-actions">${link('adaptive_predictions_parquet','Download prediction records')}${link('adaptive_folds_csv','Download walk-forward folds')}${link('adaptive_paired_comparisons_csv','Download paired comparisons')}${link('adaptive_filter_audit_csv','Download smoothing audit')}</div></div></section>`;
  content.insertBefore(block,content.children[1]||null);
  renderBucketComparison(block,grid,selection,modelName,s.interval_coverage||[]);
  const controls={bics_sector:block.querySelector('#adaptive-sector'),rating_bucket:block.querySelector('#adaptive-rating'),tracker_label:block.querySelector('#adaptive-tracker'),model:block.querySelector('#adaptive-model')};
  if(grid.some(row=>row.model==='p1'))controls.model.value='p1';
  const updateGrid=()=>{const filtered=adaptiveGridRows(grid,Object.fromEntries(Object.entries(controls).map(([key,input])=>[key,input.value])));
    block.querySelector('#adaptive-grid-count').textContent=`${num(filtered.length)} matching model/cell rows · showing ${num(Math.min(filtered.length,100))} · download the full table for all cells`;
    block.querySelector('#adaptive-grid-table').innerHTML=filtered.length?table(['Sector','Rating','Tracking status','Model','Trades','Bonds','MAE · bp','Change vs P1 · bp','Sample'],filtered.slice(0,100).map(row=>[esc(row.bics_sector),esc(row.rating_bucket),esc(row.tracker_label),esc(modelName(row.model)),num(row.n),num(row.bonds),num(row.mae_bps,3),(Number(row.mae_change_vs_baseline_bps)>0?'+':'')+num(row.mae_change_vs_baseline_bps,3),row.sparse_cell?'<span class="adaptive-status">Small cell</span>':'Sample available'])):'<div class="panel-body"><p>No cells match these filters.</p></div>';};
  Object.values(controls).forEach(input=>input.addEventListener('change',updateGrid));updateGrid();
}
