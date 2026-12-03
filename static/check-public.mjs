import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {PublicStore,csvCell} from './public-store.js';
import {adaptiveGridRows,adaptiveBucketChoices,adaptiveBucketComparison,adaptiveBucketIntervals} from './trackers.js';
const root=path.resolve(import.meta.dirname,'..');
const json=async p=>JSON.parse(await fs.readFile(path.join(root,p),'utf8'));
const manifest=await json('data/manifest.json'),chunks=[];
for(const c of manifest.chunks){const b=await fs.readFile(path.join(root,c.url));assert.equal(createHash('sha256').update(b).digest('hex'),c.sha256);chunks.push(JSON.parse(gunzipSync(b)));}
const catalog=await json('data/catalog.json'),lab=await json('data/lab.json');
const store=new PublicStore(manifest,catalog,await json('data/bonds.json'),chunks,lab,await json('data/lab-options.json'));
const expected=await json('data/default-summary.json'),actual=store.summary({});
assert.deepEqual(actual.selection,expected.selection);
for(const [i,row] of actual.metrics.entries())for(const k of ['mae_bps','rmse_bps','bias_bps','p95_absolute_bps','bond_equal_mae_bps'])assert.ok(Math.abs(row[k]-expected.metrics[i][k])<1e-8,`${row.model} ${k}`);
assert.equal(actual.daily.length,expected.daily.length);
for(const row of actual.daily){const source=expected.daily.find(r=>r.date===row.date&&r.model===row.model);assert.equal(row.n,source.n);assert.ok(Math.abs(row.mae_bps-source.mae_bps)<1e-8);}
for(const test of await json('data/verification.json')){
  const got=store.summary(test.params);assert.deepEqual(got.selection,test.summary.selection);
  for(const m of got.metrics){const reference=test.summary.metrics.find(r=>r.model===m.model);for(const k of ['mae_bps','rmse_bps','bias_bps','p95_absolute_bps','bond_equal_mae_bps']){if(reference[k]==null)assert.equal(m[k],null);else assert.ok(Math.abs(m[k]-reference[k])<1e-8,JSON.stringify(test.params)+' '+k);}}
  const buckets=store.buckets(test.params).rows;assert.equal(buckets.length,test.buckets.rows.length);
  for(const b of buckets){const source=test.buckets.rows.find(r=>r.key===b.key);assert.ok(source);assert.equal(b.n,source.n);assert.equal(b.bonds,source.bonds);for(const m of ['b3','p1','integrated'])assert.ok(Math.abs(b['mae_'+m]-source['mae_'+m])<1e-8);}
}
const records=store.predictions({cusip:'00130HCK9',start:'2026-07-09',end:'2026-07-09'});assert.equal(records.total,2);assert.equal(records.rows[0].actual_price,101.49);
assert.equal(store.bond('00130HCK9',{start:'2026-07-09',end:'2026-07-09'}).series.length,2);
assert.equal(store.buckets({group:'liquidity'}).rows.reduce((s,r)=>s+r.n,0),actual.selection.n);
if(lab)assert.equal(store.select({start_time:'15:30',end_time:'16:00'}).length,0);
assert.ok(store.select({session:'all',evaluation_run:'saved'}).length>actual.selection.n);
assert.equal(store.predictions({q:'NO_MATCH_AT_ALL'}).total,0);
assert.throws(()=>store.select({start_time:'15:30',end_time:'10:00'}));
assert.equal(csvCell('=bad()'),"'=bad()");assert.equal(csvCell('a,b'),'"a,b"');assert.equal(csvCell(-1),'-1');
const csv=await store.export({kind:'predictions',cusip:'00130HCK9',start:'2026-07-09',end:'2026-07-09'}).blob.text();assert.equal(csv.trim().split('\r\n').length,3);
for(const file of [...catalog.downloads,...(lab?.downloads||[])]){const b=await fs.readFile(path.join(root,file.url));assert.equal(createHash('sha256').update(b).digest('hex'),file.sha256);assert.ok(b.length<100*1024*1024);assert.ok(!file.url.startsWith('/'));}
assert.ok(!(await fs.readFile(path.join(root,'index.html'),'utf8')).includes('href="/static/'));
assert.ok(!catalog.downloads.some(d=>d.id.startsWith('bloomberg_raw_')));
assert.equal(catalog.defaults.end,catalog.prediction_period.end);
assert.deepEqual(store.request('/api/lab/runs').runs,lab?[lab]:[]);
if(!lab){assert.equal(manifest.evaluation,null);assert.equal(catalog.evaluation,null);assert.throws(()=>store.select({evaluation_run:'experiment_not_in_snapshot'}));}
for(const key of ['tracker_research','adaptive_research'])if(catalog[key]){
  assert.equal(catalog[key].snapshot_run_id,manifest.snapshot);
  for(const [id,run] of Object.entries(catalog[key].source_runs))assert.equal(catalog.sources.find(s=>s.id===id)?.run_id,run);
}
if(catalog.adaptive_research){
  const a=catalog.adaptive_research;
  assert.equal(a.assessment.end,catalog.prediction_period.end);
  for(const model of new Set(a.grid_metrics.map(r=>r.model)))assert.equal(a.grid_metrics.filter(r=>r.model===model).reduce((s,r)=>s+r.n,0),a.assessment.n);
  const example=a.grid_metrics.find(r=>r.tracker_label==='Tracker');assert.ok(example);
  const filters={bics_sector:example.bics_sector,rating_bucket:example.rating_bucket,tracker_label:example.tracker_label,model:example.model};
  const filtered=adaptiveGridRows(a.grid_metrics,filters);assert.equal(filtered.length,1);assert.deepEqual(filtered[0],example);
  assert.equal(adaptiveGridRows(a.grid_metrics,{bics_sector:'NOT_A_SECTOR'}).length,0);
  const choices=adaptiveBucketChoices(a.grid_metrics);assert.ok(choices.length);
  assert.equal(choices.reduce((total,cell)=>total+cell.n,0),a.assessment.n);
  assert.ok(choices[0].supported_pair);
  for(const cell of choices){
    const groups=adaptiveBucketComparison(a.grid_metrics,cell.bics_sector,cell.rating_bucket,a.selected_models);
    assert.equal(groups.reduce((total,group)=>total+(group.sample?.n||0),0),cell.n);
    for(const group of groups)for(const pair of group.models)if(pair.baseline&&pair.selected){
      assert.equal(pair.baseline.n,pair.selected.n);assert.equal(pair.baseline.bonds,pair.selected.bonds);
      assert.equal(pair.change,pair.selected.mae_bps-pair.baseline.mae_bps);
    }
    for(const interval of adaptiveBucketIntervals(a.interval_coverage,cell.bics_sector,cell.rating_bucket,a.selected_models)){
      const sample=groups.find(group=>group.status===interval.status).sample;
      for(const band of [interval.ninety,interval.ninetyfive].filter(Boolean))assert.equal(band.n+band.unavailable_rows,sample.n);
    }
  }
  assert.ok(catalog.downloads.some(d=>d.id==='adaptive_predictions_parquet'));
  const intervals=catalog.downloads.filter(d=>d.id.startsWith('adaptive_interval_predictions_parquet_'));
  assert.equal(intervals.length,new Set(a.interval_coverage.filter(r=>r.grouping==='month').map(r=>r.group)).size);
  assert.ok(catalog.downloads.some(d=>d.id==='trackers_labeled_predictions_parquet'));
  console.log(`Adaptive: ${a.assessment.n.toLocaleString()} assessment trades, ${a.grid_metrics.length} grid rows, sector/rating/Tracker/model filters, ${intervals.length} interval partitions.`);
}
console.log(`Passed: ${actual.selection.n.toLocaleString()} exact evaluation trades, all model/daily metrics, bond exploration, filters, CSV exports and ${catalog.downloads.length+(lab?.downloads?.length||0)} downloads.`);
