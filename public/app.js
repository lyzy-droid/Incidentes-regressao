// Config
const PIE_H = 360; const BAR_H = 420; const LM = 220;
const STATUS_COLORS = { 'COBERTO':'#1e8e3e', 'COBERTURA PARCIAL':'#f29900', 'NÃO COBERTO':'#d93025', 'NA':'#9aa0a6', 'NÃO INFORMADO':'#9aa0a6' };
const SEG_COLOR = '#660099';
const $ = s => document.querySelector(s);
const grid = $('#grid'); const modalBg = $('#modalBg'); const md_id=$('#md_id'); const md_meta=$('#md_meta'); const md_detail=$('#md_detail');
const q=$('#q'); const fStatus=$('#f_status'); const fFluxo=$('#f_fluxo'); const fSegmento=$('#f_segmento'); const fFunc=$('#f_func'); const selValues=$('#chkValues');

let DATA = []; let CN_DATA = []; let FLUXOS=[]; let FUNCS=[]; const STATUSES=['COBERTO','COBERTURA PARCIAL','NÃO COBERTO','NÃO INFORMADO'];

function showValues(){ return selValues.value==='1'; }
function opt(sel, val){ const o=document.createElement('option'); o.value=val; o.textContent=val; sel.appendChild(o); }

function normalizeFluxo(s){ return (s||'').toLowerCase().replace(/\s+/g,'_').replace(/[()]/g,'').replace(/ç/g,'c').replace(/á|à|ã|â/g,'a').replace(/é|ê/g,'e').replace(/í/g,'i').replace(/ó|ô|õ/g,'o').replace(/ú/g,'u'); }

function populateFilters(){
  // status
  for(const s of STATUSES) opt(fStatus, s);
  // fluxos
  FLUXOS = Array.from(new Set(DATA.map(d=>d.fluxo))).sort((a,b)=>(''+a).localeCompare(b));
  for(const f of FLUXOS) opt(fFluxo, f);
  // segmentos
  const segs = new Set(); DATA.forEach(d => (d.segmentos||[]).forEach(s=>segs.add(s)));
  Array.from(segs).sort().forEach(s=>opt(fSegmento,s));
  // funcs
  FUNCS = Array.from(new Set(DATA.map(d=>d.func).filter(Boolean))).sort();
  for(const fu of FUNCS) opt(fFunc, fu);
}

function statusClass(s){ if(s==='COBERTO') return 'badge ok'; if(s==='COBERTURA PARCIAL') return 'badge warn'; return 'badge err'; }

function applyFilters(){
  const term=(q.value||'').trim().toLowerCase(); const fs=fStatus.value, ff=fFluxo.value, fg=fSegmento.value, fu=fFunc.value;
  return DATA.filter(d=>(!fs||d.status===fs) && (!ff||d.fluxo===ff) && (!fg||((d.segmentos||[]).includes(fg))) && (!fu||d.func===fu) && (!term||[d.id,d.fluxo,d.cn,d.just,(d.segmentos||[]).join(', '),d.func].join(' ').toLowerCase().includes(term)) );
}

function updateKPIs(items){ const total=items.length; const c={}; STATUSES.forEach(s=>c[s]=0); items.forEach(it=> c[it.status]=(c[it.status]||0)+1 );
  $('#kpiTotal').textContent=total; $('#kpiOk').textContent=c['COBERTO']||0; $('#kpiPartial').textContent=c['COBERTURA PARCIAL']||0; $('#kpiNo').textContent=(c['NÃO COBERTO']||0)+(c['NA']||0)+(c['NÃO INFORMADO']||0);
}

function openDetail(i){ md_id.textContent=i.id+' • '+i.status; md_meta.textContent=['Fluxo: '+i.fluxo, 'Segmento(s): '+((i.segmentos||[]).join(', ')||'—'), 'Funcionalidade: '+(i.func||'—')].join(' · ');
  md_detail.textContent=(i.cn?('CN correspondente: '+i.cn+'\n\n'):'') + (i.just||''); document.body.classList.add('modal-open'); modalBg.style.display='flex'; }

function renderCards(items){ grid.innerHTML=''; for(const i of items){ const art=document.createElement('article'); art.className='card'; const header=document.createElement('header'); const h3=document.createElement('h3'); h3.textContent=i.id; const bs=document.createElement('div'); bs.className='badges'; const b1=document.createElement('span'); b1.className=statusClass(i.status); b1.textContent=i.status; bs.appendChild(b1); const b2=document.createElement('span'); b2.className='badge'; b2.textContent=i.fluxo; bs.appendChild(b2); if((i.segmentos||[]).length){ const b3=document.createElement('span'); b3.className='badge'; b3.textContent=(i.segmentos||[]).join(', '); bs.appendChild(b3); } if(i.func){ const b4=document.createElement('span'); b4.className='badge'; b4.textContent=i.func; bs.appendChild(b4); } header.appendChild(h3); header.appendChild(bs); const p=document.createElement('p'); p.className='desc'; p.textContent=i.cn || '—'; const ft=document.createElement('footer'); ft.textContent=i.just||''; art.appendChild(header); art.appendChild(p); art.appendChild(ft); art.addEventListener('click', ()=>openDetail(i)); grid.appendChild(art);} }

function applyOrder(keys, counts){ const pairs=keys.map((k,i)=>({k,v:counts[i]})); pairs.sort((a,b)=> b.v - a.v || (''+a.k).localeCompare(''+b.k)); return {keys:pairs.map(p=>p.k), counts:pairs.map(p=>p.v)}; }

function buildStatusChart(items){ const c={}; STATUSES.forEach(s=>c[s]=0); items.forEach(it=> c[it.status]=(c[it.status]||0)+1 ); const labels=Object.keys(c); const vals=labels.map(k=>c[k]); const colors=labels.map(l=> STATUS_COLORS[l]||'#bdbdbd'); const textinfo= showValues()? 'percent+value' : 'percent'; const data=[{labels, values: vals, type:'pie', hole:.5, marker:{colors}, textinfo, textposition:'inside', insidetextorientation:'auto'}]; const layout={height:PIE_H, title:'Distribuição por Status', showlegend:true, margin:{t:40,l:20,r:220,b:20}, legend:{x:1, xanchor:'left'}, uniformtext:{mode:'hide', minsize:12}}; Plotly.newPlot('chartStatus', data, layout, {displayModeBar:false, responsive:true}); }

function buildFuncPie(items){ const c={}; items.forEach(it=>{ const k=it.func||'—'; c[k]=(c[k]||0)+1; }); let labels=Object.keys(c); let vals=labels.map(k=>c[k]); const colors=labels.map((_,i)=> ['#7E57C2','#AB47BC','#8E24AA','#5E35B1','#CE93D8','#B39DDB','#9575CD'][i%7]); const textinfo= showValues()? 'percent+value' : 'percent'; const data=[{labels, values: vals, type:'pie', hole:.5, marker:{colors}, textinfo, textposition:'inside', insidetextorientation:'auto'}]; const layout={height:PIE_H, title:'Distribuição por Funcionalidade', showlegend:true, margin:{t:40,l:20,r:220,b:20}, legend:{x:1, xanchor:'left'}, uniformtext:{mode:'hide', minsize:12}}; Plotly.newPlot('chartFunc', data, layout, {displayModeBar:false, responsive:true}); }

function buildSegmentoChart(){ const fu=fFunc.value; const rows = CN_DATA.filter(r=> !fu || r.func===fu); const counts={}; rows.forEach(r=> (r.segmentos||[]).forEach(seg=> counts[seg]=(counts[seg]||0)+1 )); let labels=Object.keys(counts); let vals=labels.map(k=>counts[k]); const texts= showValues()? vals.map(v=>String(v)) : []; const titleBase='Cenários por Segmento (base de CNs)'+(fu?` – Funcionalidade: ${fu}`:''); const data=[{x:vals, y:labels, type:'bar', orientation:'h', marker:{color:SEG_COLOR}, text:texts, textposition:'auto', cliponaxis:false}]; const layout={height:BAR_H, title:titleBase, xaxis:{automargin:true}, yaxis:{automargin:true}, margin:{t:40,l:LM,r:10,b:40}}; Plotly.newPlot('chartSegmento', data, layout, {displayModeBar:false, responsive:true}); }

function buildFluxoChart(items){ const c={}; items.forEach(it=>{ c[it.fluxo]=(c[it.fluxo]||0)+1; }); let labels=Object.keys(c); let vals=labels.map(k=>c[k]); const texts= showValues()? vals.map(String) : []; const data=[{x:vals, y:labels, type:'bar', orientation:'h', marker:{color:SEG_COLOR}, text:texts, textposition:'auto', cliponaxis:false}]; const layout={height:BAR_H, title:'Incidentes por Fluxo', xaxis:{automargin:true}, yaxis:{automargin:true}, margin:{t:40,l:LM,r:10,b:40}}; Plotly.newPlot('chartFluxo', data, layout, {displayModeBar:false, responsive:true}); }

function buildSegStatusChart(items){ const segSet=new Set(); const bySegStatus={}; const sts=Array.from(STATUSES); items.forEach(it=>{ (it.segmentos||[]).forEach(s=>{ segSet.add(s); bySegStatus[s]=bySegStatus[s]||{}; bySegStatus[s][it.status]=(bySegStatus[s][it.status]||0)+1; }); }); let segs=Array.from(segSet); const traces=[]; for(const st of sts){ const x= segs.map(s=> (bySegStatus[s]&&bySegStatus[s][st])?bySegStatus[s][st]:0); const texts= showValues()? x.map(v=> String(v)) : []; traces.push({name:st, x, y:segs, type:'bar', orientation:'h', marker:{color: (STATUS_COLORS[st]||'#bdbdbd')}, text:texts, textposition:'auto', cliponaxis:false}); } const layout={height:BAR_H, barmode:'stack', title:'Segmentos por Incidentes (detalhe por Status)', xaxis:{automargin:true}, yaxis:{automargin:true}, margin:{t:40,l:LM,r:10,b:40}}; Plotly.newPlot('chartSegStatus', traces, layout, {displayModeBar:false, responsive:true}); }

function renderAll(){ const items=applyFilters(); updateKPIs(items); renderCards(items); buildStatusChart(items); buildFuncPie(items); buildSegmentoChart(); buildFluxoChart(items); buildSegStatusChart(items); }

async function init(){
  // Carrega dados externos
  const [inc, cn] = await Promise.all([
    fetch('dados/incidentes.json',{cache:'no-cache'}).then(r=>r.json()),
    fetch('dados/cn.json',{cache:'no-cache'}).then(r=>r.json())
  ]);
  DATA = inc; CN_DATA = cn;
  populateFilters();
  renderAll();

  // Handlers
  ['input','change'].forEach(ev=>{
    ['#q','#f_status','#f_fluxo','#f_segmento','#f_func','#chkValues'].forEach(sel=>{
      document.querySelector(sel).addEventListener(ev, renderAll);
    });
  });
  $('#btnClear').addEventListener('click', ()=>{ q.value=''; fStatus.value=''; fFluxo.value=''; fSegmento.value=''; fFunc.value=''; selValues.value='0'; renderAll(); });
  $('#btnClose').addEventListener('click', ()=>{ document.querySelector('#modalBg').style.display='none'; document.body.classList.remove('modal-open'); });
  $('#modalBg').addEventListener('click', (e)=>{ if(e.target===document.querySelector('#modalBg')) { document.querySelector('#modalBg').style.display='none'; document.body.classList.remove('modal-open'); } });
}
init();
