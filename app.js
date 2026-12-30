'use strict';
const $=id=>document.getElementById(id);
let db, rows=[], charts=[], generation=0, metadata=null;
const translations = {"s0": ["Anmelden", "Iniciar sesión"], "s1": ["E-Mail", "Correo electrónico"], "s2": ["Passwort", "Contraseña"], "s3": ["Aktualisieren", "Actualizar"], "s4": ["Abmelden", "Cerrar sesión"], "s5": ["Vermögensverlauf", "Evolución del patrimonio"], "s6": ["Investment", "Inversión"], "s7": ["Gesamt", "Total"], "s8": ["Währung", "Moneda"], "s9": ["Zeitraum", "Período"], "s10": ["7 Tage", "Últimos 7 días"], "s11": ["30 Tage", "Últimos 30 días"], "s12": ["90 Tage", "Últimos 90 días"], "s13": ["6 Monate", "Últimos 6 meses"], "s14": ["1 Jahr", "Último año"], "s15": ["Vergleich · Wertentwicklung", "Comparación · Evolución del valor"], "s16": ["Veränderung gegenüber dem ersten gemeinsamen verfügbaren Wert im gewählten Zeitraum. Keine um Ein- und Auszahlungen bereinigte Rendite.", "Variación respecto al primer valor común disponible del período seleccionado. No corresponde a una rentabilidad ajustada por aportes y retiros."], "s17": ["CLP-Werte werden mit dem UF-Kurs des Bewertungsdatums berechnet. Nur gemeinsame Bewertungstage beider Verträge werden angezeigt. Fehlende Tage werden nicht geschätzt.", "Los valores en CLP se calculan con la UF de la fecha de valoración. Solo se muestran fechas comunes a ambos contratos. No se estiman datos faltantes."], "total": ["Gesamt", "Total"], "missing": ["Nicht verfügbar", "No disponible"], "loading": ["Daten werden geladen …", "Cargando datos …"], "empty": ["Keine gemeinsamen Bewertungstage vorhanden. Prüfe Import und RLS.", "No hay fechas de valoración comunes. Revisa la importación y las políticas RLS."], "fetch": ["Datenabruf fehlgeschlagen: ", "Error al cargar los datos: "], "unknown": ["Unbekannter Fehler", "Error desconocido"], "asof": ["Bewertungsstand: ", "Fecha de valoración: "], "rate": ["UF-Kurs: ", "Valor de la UF: "], "absent": ["fehlt", "no disponible"], "high": ["Höchststand", "Valor máximo"], "low": ["Tiefststand", "Valor mínimo"], "change": ["Veränderung", "Variación"], "config": ["Bitte Project URL und Publishable Key in config.js eintragen.", "Configura la URL del proyecto y la clave publicable en config.js."], "libs": ["Bibliotheken konnten nicht geladen werden.", "No se pudieron cargar las bibliotecas."], "login": ["Anmeldung läuft …", "Iniciando sesión …"], "loginerr": ["Anmeldung fehlgeschlagen: ", "Error al iniciar sesión: "], "logout": ["Abmeldung fehlgeschlagen. Bitte erneut versuchen.", "No se pudo cerrar sesión. Intenta nuevamente."], "theme": ["Farbschema wechseln", "Cambiar tema"]};
Object.assign(translations,{wealthChange:["Gewinn / Verlust","Ganancia / pérdida"],wealthNote:["Vermögensänderung, nicht um Ein- und Auszahlungen bereinigt.","Variación del patrimonio, sin ajuste por aportes y retiros."],wealthSince:["Seit ","Desde "],wealthUntil:[" bis "," hasta "]});
Object.assign(translations,{sourceRefresh:["Alles aktualisieren","Actualizar todo"],sourceConfuturo:["Confuturo aktualisieren","Actualizar Confuturo"],sourceUF:["UF aktualisieren","Actualizar UF"]});
Object.assign(translations,{stored:['APV gespeichert: ','APV guardados: '],todayRate:['UF heute: ','UF de hoy: '],ufStored:['UF gespeichert: ','UF guardada: '],valuationClp:['CLP am Bewertungsdatum: ','CLP a la fecha de valoración: '],rate:['UF am Bewertungsdatum: ','UF a la fecha de valoración: '],deltaClp:['Veränderung in CLP: ','Variación en CLP: ']});
const chileDay=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).filter(p=>['year','month','day'].includes(p.type)).map(p=>p.value).join('-');
const stamp=v=>v?new Intl.DateTimeFormat(locale(),{timeZone:'America/Santiago',dateStyle:'short',timeStyle:'short'}).format(new Date(v)):t('missing');
async function getMetadata(day){const today=chileDay();const [a,u]=await Promise.all([db.from('investment_snapshots').select('product_id,collected_at,entry_source,manual_entered_at,last_auto_checked_at').eq('provider','Confuturo').eq('snapshot_date',day).in('product_id',['PC0524555','PC0524554']),db.from('uf_rates').select('rate_date,value_clp,collected_at').lte('rate_date',today).order('rate_date',{ascending:false}).limit(1)]);let apv=a.data||[];if(a.error){const fallback=await db.from('investment_snapshots').select('product_id,collected_at').eq('provider','Confuturo').eq('snapshot_date',day).in('product_id',['PC0524555','PC0524554']);apv=fallback.data||[];}return {today,apv,uf:u.error?null:u.data?.[0]||null};}
let lang=localStorage.getItem('tracker-language')==='de'?'de':'es';
const t=k=>translations[k][lang==='de'?0:1];
const locale=()=>lang==='de'?'de-DE':'es-CL';
const names={get total(){return t('total')},apv1:'APV 1',apv2:'APV 2'};
let currentStatus=['', ''];
function applyLanguage(){document.documentElement.lang=locale();$('language').value=lang;document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=t(el.dataset.i18n));$('theme').setAttribute('aria-label',t('theme'));status(...currentStatus);render();renderSource();renderManual();renderCashflowControls();}
$('language').onchange=()=>{lang=$('language').value;localStorage.setItem('tracker-language',lang);applyLanguage();};

const fmt=(v,c)=>v==null?t('missing'):c==='clp'?new Intl.NumberFormat(locale(),{style:'currency',currency:'CLP',maximumFractionDigits:0}).format(v):new Intl.NumberFormat(locale(),{minimumFractionDigits:3,maximumFractionDigits:3}).format(v)+' UF';
const date=s=>s.split('-').reverse().join(lang==='de'?'.':'-');
const status=(key,detail='')=>{currentStatus=[key,detail];$('status').textContent=(key?t(key):'')+detail;};
function clear(){clearCashflows();resetManual();sourceEpoch++;sourceResults=[];sourceMessage="";$("sourceStatus").hidden=true;$("sourceStatus").replaceChildren();setSourceBusy(false);rows=[];metadata=null;charts.forEach(c=>c.destroy());charts=[];for(const id of ['wealth','secondary','rate','date','products','stats','wealthDelta','wealthPercent','wealthPeriod','wealthPercentClp','stored','todayRate','ufStored','deltaClp'])$(id).replaceChildren();$('dashboard').hidden=true;}
function card(title,value,detail){const el=document.createElement('div');el.className='panel';for(const [tag,t] of [['p',title],['h3',value],['p',detail]]){const n=document.createElement(tag);n.textContent=t;el.append(n)}return el;}
function productCard(k,last){
 const el=card(names[k],fmt(last[k+'_uf'],'uf'),fmt(last[k+'_clp'],'clp'));
 const source=metadata?.apv?.find(r=>r.product_id===manualProducts[k==='apv1'?0:1].id);
 if(source?.entry_source){const origin=document.createElement('small');origin.className='entry-origin';origin.textContent=t('manualOrigin')+(source.entry_source==='manual'?t('originManual'):source.entry_source==='automatic'?t('originAutomatic'):t('originLegacy'));el.append(origin);for(const [key,value] of [['manualTime',source.manual_entered_at],['autoTime',source.last_auto_checked_at]]){if(value){const detail=document.createElement('small');detail.className='entry-origin';detail.textContent=t(key)+stamp(value);el.append(detail);}}}
 const base=rows.find(r=>Number.isFinite(r[k+'_uf']));
 const section=document.createElement('div');section.className='product-change';
 const label=document.createElement('small');label.textContent=t('flowGainSince')+(base?date(base.snapshot_date):t('missing'));section.append(label);
 for(const unit of ['uf','clp']){
  const result=performance(base,last,k,unit);const delta=result.gain;
  const line=document.createElement('p');line.className='product-delta'+(delta>0?' positive':delta<0?' negative':'');
  line.textContent=signed(delta,unit)+(result.percent===null?'':' · '+pct(result.percent));section.append(line);
 }
 el.append(section);return el;
}
async function load(){const ticket=++generation;status('loading');try{let all=[];for(let offset=0;;offset+=500){const {data,error}=await db.from('apv_chart_data').select('snapshot_date,apv1_uf,apv2_uf,total_uf,uf_rate,apv1_clp,apv2_clp,total_clp').order('snapshot_date',{ascending:true}).range(offset,offset+499);if(error)throw error;all.push(...data);if(data.length<500)break;}const [meta,flows]=await Promise.all([getMetadata(all.at(-1)?.snapshot_date||chileDay()),fetchCashflows()]);if(ticket!==generation)return;metadata=meta;cashflows=flows.list;flowsReady=flows.ready;rows=all.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,k==='snapshot_date'||v===null?v:Number(v)])));$('dashboard').hidden=false;render();status(rows.length?'':'empty');return true;}catch(e){if(ticket!==generation)return;flowsReady=false;render();renderCashflowControls();status('fetch',e.message||t('unknown'));$('dashboard').hidden=false;return false;}}
function renderWealthChange(data,last){
 const first=data[0];
 const validPeriod=Boolean(first&&first.snapshot_date!==last.snapshot_date);
 for(const [unit,amountId,percentId] of [['uf','wealthDelta','wealthPercent'],['clp','deltaClp','wealthPercentClp']]){
  const amount=$(amountId),percent=$(percentId),result=performance(first,last,'total',unit);
  amount.classList.remove('positive','negative');percent.classList.remove('positive','negative');
  amount.textContent=signed(result.gain,unit);percent.textContent=pct(result.percent);
  if(result.gain)amount.classList.add(result.gain>0?'positive':'negative');
  if(result.percent)percent.classList.add(result.percent>0?'positive':'negative');
 }
 $('wealthPeriod').textContent=validPeriod?t('wealthSince')+date(first.snapshot_date)+t('wealthUntil')+date(last.snapshot_date):'';
}
function renderStats(data,p){
 const labels=lang==='de'?['Anfangswert','Höchststand','Tiefststand',t('change')]:['Valor inicial','Valor máximo','Valor mínimo',t('change')];
 const stats=['uf','clp'].map(unit=>{
  const key=p+'_'+unit, values=data.map(r=>r[key]).filter(Number.isFinite);
  const first=data[0]?.[key],last=data.at(-1)?.[key];
  const result=performance(data[0],data.at(-1),p,unit),delta=result.gain;
  const max=values.length?Math.max(...values):null,min=values.length?Math.min(...values):null;
  const dates=[null,max===null?null:data.find(r=>r[key]===max)?.snapshot_date,min===null?null:data.find(r=>r[key]===min)?.snapshot_date,null];
  return {unit,values:[first,max,min,delta],dates,percent:result.percent};
 });
 $('stats').replaceChildren(...labels.map((label,i)=>{
  const el=document.createElement('div');el.className='panel stat-card';
  const heading=document.createElement('p');heading.textContent=label;el.append(heading);
  for(const {unit,values,dates,percent} of stats){
   const value=values[i],line=document.createElement(unit==='uf'?'h3':'p');
   line.className='stat-value'+(i===3?(value>0?' positive':value<0?' negative':''):'');
   line.textContent=(i===3&&value>0?'+':'')+fmt(value,unit);el.append(line);
   if((i===1||i===2)&&dates[i]){const detail=document.createElement('small');detail.textContent=date(dates[i]);el.append(detail);}
   if(i===3&&percent!==null){const detail=document.createElement('small');detail.className=percent>0?'positive':percent<0?'negative':'';detail.textContent=(percent>0?'+':'')+percent.toLocaleString(locale(),{minimumFractionDigits:2,maximumFractionDigits:2})+' % '+unit.toUpperCase();el.append(detail);}
  }
  if(i===0&&data.length){const detail=document.createElement('small');detail.textContent=date(data[0].snapshot_date);el.append(detail);}
  return el;
 }));
}
function render(){charts.forEach(c=>c.destroy());charts=[];if(!rows.length){renderCashflowSummary([],'total');return;}const last=rows.at(-1),mode=$('currency').value,c=mode==='both'?'uf':mode,p=$('product').value,n=Number($('period').value);const cutoff=new Date(last.snapshot_date+'T00:00:00Z');cutoff.setUTCDate(cutoff.getUTCDate()-n+1);const data=n?rows.filter(r=>r.snapshot_date>=cutoff.toISOString().slice(0,10)):rows;renderWealthChange(data,last);$('date').textContent=t('asof')+date(last.snapshot_date);$('wealth').textContent=fmt(last.total_uf,'uf');$('secondary').textContent=t('valuationClp')+fmt(last.total_clp,'clp');const times=(metadata?.apv||[]).map(r=>r.collected_at).filter(Boolean).sort();$('stored').textContent=t('stored')+(times.length===2?stamp(times[0])+(times[0]!==times[1]?' – '+stamp(times[1]):''):t('missing'));const uf=metadata?.uf;$('todayRate').textContent=t('todayRate')+(uf?Number(uf.value_clp).toLocaleString(locale(),{minimumFractionDigits:2,maximumFractionDigits:2})+' CLP ('+date(uf.rate_date)+')'+(uf.rate_date!==metadata.today?' · '+(lang==='de'?'letzter verfügbarer Kurs':'último valor disponible'):''):t('missing'));$('ufStored').textContent=t('ufStored')+stamp(uf?.collected_at);$('rate').textContent=t('rate')+(last.uf_rate==null?t('absent'):last.uf_rate.toLocaleString(locale())+' CLP');$('products').replaceChildren(...['apv1','apv2'].map(k=>productCard(k,last)));renderStats(data,p);renderCashflowSummary(data,p);const color=getComputedStyle(document.documentElement).getPropertyValue('--muted');const line=(label,points,borderColor)=>({label,data:points,borderColor,backgroundColor:borderColor,tension:0,pointRadius:2,spanGaps:false});const labels=data.map(r=>date(r.snapshot_date));const options={responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},plugins:{legend:{labels:{color}},tooltip:{callbacks:{label:ctx=>ctx.dataset.label+': '+fmt(ctx.parsed.y,c)}}},scales:{x:{ticks:{color,maxTicksLimit:7}},y:{ticks:{color}}}};const units=mode==='both'?['uf','clp']:[mode];const historyDatasets=units.map(unit=>({...line(names[p]+' · '+unit.toUpperCase(),data.map(r=>r[p+'_'+unit]),unit==='uf'?'#60a5fa':'#32b68a'),yAxisID:unit==='clp'&&mode==='both'?'yClp':'y',unit}));const axis=unit=>({type:'linear',position:unit==='clp'&&mode==='both'?'right':'left',title:{display:true,text:unit.toUpperCase(),color:unit==='uf'?'#60a5fa':'#32b68a'},ticks:{color:unit==='uf'?'#60a5fa':'#32b68a',callback:v=>Number(v).toLocaleString(locale(),{maximumFractionDigits:unit==='uf'?2:0})},grid:{drawOnChartArea:!(unit==='clp'&&mode==='both')}});const historyScales={x:options.scales.x,y:axis(units[0])};if(mode==='both')historyScales.yClp=axis('clp');charts.push(new Chart($('history'),{type:'line',data:{labels,datasets:[...historyDatasets,...flowMarkerDatasets(data,p,units[0])]},options:{...options,scales:historyScales,plugins:{...options.plugins,tooltip:{callbacks:{label:historyTooltip}}}}}));const base=data[0];const datasets=['apv1','apv2','total'].map((k,i)=>line(names[k],data.map(r=>!base||!flowsReady?null:r.snapshot_date===base.snapshot_date?(validNumber(r[k+'_'+c])?0:null):performance(base,r,k,c).percent),['#60a5fa','#32b68a','#e7a74a'][i]));charts.push(new Chart($('comparison'),{type:'line',data:{labels,datasets},options:{...options,plugins:{...options.plugins,tooltip:{callbacks:{label:ctx=>ctx.dataset.label+': '+ctx.parsed.y.toLocaleString(locale(),{minimumFractionDigits:2,maximumFractionDigits:2})+' %'}}},scales:{...options.scales,y:{ticks:{color,callback:v=>v+' %'}}}}}));}
$('theme').onclick=()=>{document.documentElement.classList.toggle('light');localStorage.setItem('tracker-theme',document.documentElement.classList.contains('light')?'light':'dark');render()};if(localStorage.getItem('tracker-theme')==='light')document.documentElement.classList.add('light');for(const id of ['product','currency','period'])$(id).onchange=render;
let sourceEpoch=0, sourceResults=[], sourceMessage='';
const sourceWords={reloadFailed:['Abruf erfolgreich; Dashboard konnte nicht neu laden','Actualización exitosa; no se pudieron recargar los datos'],queued:['Gestartet','Iniciado'],waiting:['Warte auf GitHub','Esperando a GitHub'],in_progress:['Läuft','En proceso'],success:['Erfolgreich','Completado'],failed:['Fehlgeschlagen','Fallido'],error:['Start fehlgeschlagen','Error al iniciar'],unknown:['Status unbekannt','Estado desconocido'],timeout:['Zeitlimit erreicht; GitHub prüfen','Tiempo agotado; revisa GitHub'],starting:['Starte Datenabruf','Iniciando actualización'],done:['Daten neu geladen','Datos recargados'],partial:['Nicht alle Abrufe erfolgreich; GitHub prüfen','No todas las tareas finalizaron correctamente; revisa GitHub']};
function renderSource(){const el=$('sourceStatus');if(el.hidden)return;el.replaceChildren();const tr=k=>sourceWords[k]?.[lang==='de'?0:1]||k;if(sourceMessage){const p=document.createElement('p');p.textContent=tr(sourceMessage);el.append(p);}for(const r of sourceResults){const p=document.createElement('p');p.textContent=(r.workflow==='update_uf.yml'?'UF':'Confuturo')+': '+tr(r.state)+(r.detail?' ('+r.detail+')':'');el.append(p);}}
const sourceButtons=['sourceConfuturo','sourceUF','sourceRefresh'];
function setSourceBusy(busy){for(const id of sourceButtons)$(id).disabled=busy;}
async function startSource(target){
 const epoch=++sourceEpoch;setSourceBusy(true);$('sourceStatus').hidden=false;sourceResults=[];sourceMessage='starting';renderSource();
 const id=crypto.randomUUID();
 const expected=target==='all'?['update_confuturo.yml','update_uf.yml']:[target==='confuturo'?'update_confuturo.yml':'update_uf.yml'];
 const call=async action=>{const {data,error}=await db.functions.invoke('trigger-updates',{body:{action,id,target}});if(error)throw error;if(!Array.isArray(data?.results))throw Error('Invalid response');return data.results;};
 const terminal=r=>['success','failed','error'].includes(r.state);
 const refreshed=new Set();let reloadFailed=false;
 try{
  const started=await call('start');if(epoch!==sourceEpoch)return;
  if(started.length!==expected.length||!expected.every(w=>started.some(r=>r.workflow===w)))throw Error('Update Edge Function to V1.5');
  sourceResults=expected.map(w=>started.find(r=>r.workflow===w));sourceMessage='';renderSource();
  for(let i=0;i<120&&!sourceResults.every(terminal);i++){
   await new Promise(r=>setTimeout(r,5000));if(epoch!==sourceEpoch)return;
   let polled;try{polled=await call('status');}catch{if(epoch!==sourceEpoch)return;continue;}
   if(epoch!==sourceEpoch)return;
   sourceResults=sourceResults.map(r=>terminal(r)?r:polled.find(p=>p.workflow===r.workflow)||r);renderSource();
   const fresh=sourceResults.filter(r=>r.state==='success'&&!refreshed.has(r.workflow));
   if(fresh.length){fresh.forEach(r=>refreshed.add(r.workflow));reloadFailed=(await load())!==true;if(epoch!==sourceEpoch)return;}
  }
  if(epoch!==sourceEpoch)return;
  sourceMessage=sourceResults.some(r=>!terminal(r))?'timeout':sourceResults.every(r=>r.state==='success')?(reloadFailed?'reloadFailed':'done'):'partial';
 }catch(e){if(epoch!==sourceEpoch)return;sourceMessage='unknown';if(!sourceResults.length)sourceResults=expected.map(workflow=>({workflow,state:'unknown',detail:e.message||''}));}
 finally{if(epoch===sourceEpoch){setSourceBusy(false);renderSource();}}
}

Object.assign(translations,{
 manualTitle:['APV-Werte erfassen / iPhone-Import','Ingreso de valores APV / iPhone'],
 iphoneTitle:['Vom iPhone importieren','Importar desde iPhone'],
 iphoneHelp:['Kopiere die Daten mit dem Safari-Kurzbefehl und füge sie hier ein. Prüfe die Werte vor dem Speichern.','Copia los datos con el atajo de Safari y pégalos aquí. Revisa los valores antes de guardarlos.'],
 iphonePaste:['Kopierte APV-Daten','Datos APV copiados'],
 iphoneImport:['Werte übernehmen','Cargar valores'],
 iphoneInvalid:['Ungültige oder unvollständige Importdaten. Bitte den Kurzbefehl auf der geladenen APV-Übersicht erneut ausführen.','Datos de importación inválidos o incompletos. Ejecuta el atajo en la vista APV ya cargada.'],
 iphoneReady:['Beide APV-Werte übernommen. Bitte Datum und Werte prüfen, dann speichern.','Ambos valores APV cargados. Revisa las fechas y montos, luego guarda.'],
 manualHelp:['Erfasse Bewertungsdatum und UF-Wert eines oder beider Verträge. Dezimalkomma verwenden (z. B. 1.787,674). Keine CLP-Beträge eingeben.','Ingresa la fecha de valoración y el saldo en UF de uno o ambos contratos. Usa la coma decimal (ej. 1.787,674). No ingreses el valor en CLP.'],
 manualDate:['Bewertungsdatum','Fecha de valoración'],
 manualValue:['Wert in UF','Saldo en UF'],
 manualReplace:['Bereits manuell erfasste Werte korrigieren (niemals automatische oder ältere Bestandsdaten überschreiben).','Permitir corregir registros manuales existentes (nunca los automáticos ni históricos).'],
 manualSave:['APV-Werte speichern','Guardar valores APV'],
 manualNote:['CLP werden über den UF-Kurs des Bewertungstags berechnet. Die Gesamtkurve zeigt nur gemeinsame Bewertungstage beider Verträge.','La conversión a CLP usa la UF de la fecha indicada. El gráfico total solo incluye fechas comunes a ambos contratos.'],
 manualOrigin:['Erfassung: ','Origen: '],
 manualTime:['Letzte manuelle Eingabe: ','Último ingreso manual: '],
 autoTime:['Letzter automatischer Abruf: ','Última consulta automática: '],
 originManual:['Manuell','Manual'],
 originAutomatic:['Automatisch','Automático'],
 originLegacy:['Älterer Datenbestand','Registro anterior'],
 manualRequired:['Mindestens einen Vertrag mit Datum und UF-Wert ausfüllen.','Completa al menos un contrato con fecha y saldo en UF.'],
 manualInvalid:['Datum und UF-Wert prüfen (Dezimalkomma, maximal 4 Nachkommastellen, kein zukünftiges Datum).','Revisa fecha y saldo en UF (coma decimal, hasta 4 decimales, sin fechas futuras).'],
 manualSaving:['Werte werden gespeichert …','Guardando valores …'],
 manualError:['Speichern fehlgeschlagen. SQL-Installation und Berechtigung prüfen.','No se pudo guardar. Revisa la instalación SQL y los permisos.'],
 manualDenied:['Dieses Konto ist nicht für manuelle Eingaben freigeschaltet.','Esta cuenta no está autorizada para registros manuales.'],
 manualMigration:['Die SQL-Erweiterung 2.0 fehlt oder ist noch nicht verfügbar.','Falta la actualización SQL 2.0 o aún no está disponible.'],
 manualReloadFailed:['Gespeichert, aber Dashboard konnte nicht neu geladen werden. Bitte Aktualisieren drücken.','Guardado, pero no se pudieron recargar los datos. Presiona Actualizar.'],
 manualResult:['Ergebnis der Eingabe','Resultado del ingreso'],
 manualInserted:['Gespeichert','Guardado'],
 manualUpdated:['Manueller Wert korrigiert','Valor manual corregido'],
 manualUnchanged:['Identischer Wert bereits vorhanden','El mismo valor ya existe'],
 manualProtected:['Vorhandener Wert geschützt, nicht überschrieben','Registro existente protegido, sin cambios'],
 manualReplaceRequired:['Anderer manueller Wert vorhanden. Korrektur aktivieren, falls gewünscht.','Ya existe otro valor manual. Activa la corrección si corresponde.'],
 manualExisting:['Vorhanden: ','Valor existente: ']
});
const manualProducts=[{id:'PC0524555',label:'APV 1',n:1},{id:'PC0524554',label:'APV 2',n:2}];
let manualEpoch=0,manualMessage='',manualResults=[],manualBusy=false,manualDetail='';
function parseManualUf(raw){
 let s=raw.trim().replace(/^UF\s*/i,'').trim();
 // Spanish/German locale: decimal comma, optional grouped thousands.
 if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,4})?$/.test(s))return null;
 s=s.replace(/\./g,'').replace(',','.');
 const parts=s.split('.');
 parts[0]=parts[0].replace(/^0+(?=\d)/,'');
 if(parts[0].length>14)return null;
 return parts.join('.');
}
function resetManual(){
 manualEpoch++;manualMessage='';manualDetail='';manualResults=[];manualBusy=false;
 $('manualForm').reset();$('iphonePayload').value='';$('manualPanel').open=false;renderManual();
}
function renderManual(){
 const today=chileDay();
 for(const p of manualProducts){
  $('manualDate'+p.n).max=today;
  $('manualDate'+p.n).disabled=manualBusy;
  $('manualValue'+p.n).disabled=manualBusy;
 }
 $('manualSave').disabled=manualBusy;$('manualReplace').disabled=manualBusy;$('iphoneImport').disabled=manualBusy;$('iphonePayload').disabled=manualBusy;
 const el=$('manualStatus');el.replaceChildren();
 el.hidden=!manualMessage&&!manualResults.length;
 if(manualMessage){const line=document.createElement('p');line.textContent=t(manualMessage)+(manualDetail?' · '+manualDetail:'');el.append(line);}
 if(manualResults.length){
  const heading=document.createElement('p');heading.textContent=t('manualResult');el.append(heading);
  const statusKeys={inserted:'manualInserted',updated:'manualUpdated',unchanged:'manualUnchanged',protected:'manualProtected',replace_required:'manualReplaceRequired'};
  for(const r of manualResults){
   const line=document.createElement('p');
   const p=manualProducts.find(p=>p.id===r.product_id);
   line.className=['inserted','updated','unchanged'].includes(r.status)?'positive':'';
   line.textContent=(p?.label||'APV')+' · '+date(r.snapshot_date)+' · '+t(statusKeys[r.status]||'unknown')+(r.existing_value!=null?' · '+t('manualExisting')+fmt(Number(r.existing_value),'uf'):'');
   el.append(line);
  }
 }
}
function parseIphonePayload(raw){
 if(typeof raw!=='string'||raw.length>2000)return null;
 let input;try{input=JSON.parse(raw);}catch{return null;}
 if(!input||input.type!=='confuturo-apv-v1'||!Array.isArray(input.entries)||input.entries.length!==2)return null;
 const seen=new Set(), result=[];
 for(const e of input.entries){
  if(!e||!manualProducts.some(p=>p.id===e.product_id)||seen.has(e.product_id))return null;
  if(typeof e.snapshot_date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(e.snapshot_date)||e.snapshot_date<'2000-01-01'||e.snapshot_date>chileDay())return null;
  const parsed=new Date(e.snapshot_date+'T00:00:00Z');
  if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==e.snapshot_date)return null;
  if(typeof e.value_uf!=='string'||!/^\d{1,14}(?:\.\d{1,4})?$/.test(e.value_uf))return null;
  seen.add(e.product_id);result.push({product_id:e.product_id,snapshot_date:e.snapshot_date,value_uf:e.value_uf});
 }
 return result;
}
$('iphoneImport').onclick=()=>{
 if(manualBusy)return;
 const entries=parseIphonePayload($('iphonePayload').value.trim());
 manualResults=[];manualDetail='';
 if(!entries){manualMessage='iphoneInvalid';renderManual();return;}
 for(const e of entries){
  const p=manualProducts.find(p=>p.id===e.product_id);
  $('manualDate'+p.n).value=e.snapshot_date;
  $('manualValue'+p.n).value=e.value_uf.replace('.',',');
 }
 $('manualReplace').checked=false;
 $('iphonePayload').value='';
 manualMessage='iphoneReady';renderManual();
};
$('manualForm').onsubmit=async event=>{
 event.preventDefault();if(manualBusy||!db)return;
 manualResults=[];manualDetail='';manualMessage='';
 const entries=[];
 for(const p of manualProducts){
  const day=$('manualDate'+p.n).value, raw=$('manualValue'+p.n).value.trim();
  if(!day&&!raw)continue;
  const value=parseManualUf(raw);
  if(!day||day<'2000-01-01'||day>chileDay()||value===null){manualMessage='manualInvalid';manualDetail=p.label;renderManual();return;}
  entries.push({product_id:p.id,snapshot_date:day,value_uf:value});
 }
 if(!entries.length){manualMessage='manualRequired';renderManual();return;}
 const epoch=++manualEpoch;manualBusy=true;manualMessage='manualSaving';renderManual();
 try{
  const {data,error}=await db.rpc('save_manual_apv_v2',{p_entries:entries,p_replace_manual:$('manualReplace').checked});
  if(epoch!==manualEpoch)return;
  if(error)throw error;
  if(!Array.isArray(data)||data.length!==entries.length)throw Error('invalid response');
  manualResults=data;manualMessage='';
  for(const r of data){
   if(!['inserted','updated','unchanged'].includes(r.status))continue;
   const p=manualProducts.find(p=>p.id===r.product_id);
   if(p){$('manualDate'+p.n).value='';$('manualValue'+p.n).value='';}
  }
  $('manualReplace').checked=false;
  if(data.some(r=>['inserted','updated','unchanged'].includes(r.status))){
   if(await load()!==true&&epoch===manualEpoch)manualMessage='manualReloadFailed';
  }
 }catch(e){
  if(epoch!==manualEpoch)return;
  manualMessage=e.code==='42501'?'manualDenied':e.code==='PGRST202'||e.code==='42883'?'manualMigration':'manualError';
 }finally{
  if(epoch===manualEpoch){manualBusy=false;renderManual();}
 }
};

function openIphonePanel(){
 if(window.location.hash!=='#iphone')return;
 $('manualPanel').open=true;
 try{window.history.replaceState(null,'',window.location.pathname+window.location.search);}catch{}
 window.requestAnimationFrame(()=>{$('manualPanel').scrollIntoView({block:'start',behavior:'smooth'});});
}
window.addEventListener('hashchange',()=>{if(!$('dashboard').hidden)openIphonePanel();});

// 2.3: cash flows, net gains and Modified Dietz return.
Object.assign(translations,{
 flowTitle:['Ein- und Auszahlungen','Aportes y retiros'],flowHelp:['Trage das Datum ein, an dem die Buchung im APV-Saldo enthalten ist. Confuturo-Salden bleiben unverändert.','Registra la fecha en que el movimiento se refleja en el saldo APV. No modifica los saldos de Confuturo.'],
 flowKind:['Art','Tipo'],deposit:['Einzahlung','Aporte'],withdrawal:['Auszahlung','Retiro'],flowDate:['Buchungsdatum','Fecha del movimiento'],flowAmount:['Betrag','Monto'],flowNote:['Notiz (optional)','Nota (opcional)'],
 flowSave:['Buchung speichern','Guardar movimiento'],flowUpdate:['Änderung speichern','Guardar cambios'],flowCancel:['Bearbeitung abbrechen','Cancelar edición'],flowHistory:['Buchungsverlauf','Historial de movimientos'],
 flowEdit:['Bearbeiten','Editar'],flowDelete:['Löschen','Eliminar'],flowConfirm:['Diese Buchung wirklich löschen?','¿Eliminar este movimiento?'],flowEmpty:['Noch keine Buchungen.','Sin movimientos registrados.'],
 flowUnavailable:['Buchungen konnten nicht geladen werden. Prüfe die SQL-Installation und deine Berechtigung. Bereinigte Gewinne sind nicht verfügbar.','No se pudieron cargar los movimientos. Revisa la instalación SQL y tus permisos. Ganancias ajustadas no disponibles.'],
 flowInvalid:['Bitte Datum und positiven Betrag prüfen. UF: maximal 4 Nachkommastellen, CLP: ganze Pesos.','Revisa la fecha y el monto positivo. UF: hasta 4 decimales; CLP: pesos enteros.'],
 flowSaved:['Buchung gespeichert.','Movimiento guardado.'],flowDeleted:['Buchung gelöscht.','Movimiento eliminado.'],flowError:['Speichern/Löschen fehlgeschlagen. Bitte erneut versuchen.','No se pudo guardar/eliminar. Intenta nuevamente.'],
 flowPending:['Noch nicht im letzten Bewertungsstand enthalten.','Aún no incluido en la última valoración.'],flowBaseline:['Liegt am/vor dem ersten Bewertungsdatum; bereits im Anfangswert berücksichtigt, sofern gebucht.','En la fecha inicial o anterior; ya incluido en el saldo inicial si fue contabilizado.'],
 flowNoRate:['UF-Kurs am Buchungstag fehlt; Umrechnung nicht verfügbar.','Falta la UF del día; conversión no disponible.'],
 flowMarkers:['Marker zeigen Buchungen bei der nächsten verfügbaren Bewertung; der Tooltip enthält das Buchungsdatum.','Los marcadores muestran movimientos en la siguiente valoración disponible; el detalle incluye la fecha real.'],
 flowScope:['Geldflüsse im gewählten Zeitraum und Investment; nach dem letzten Bewertungsdatum noch nicht eingerechnet.','Movimientos del período e inversión seleccionados; los posteriores a la última valoración aún no se incluyen.'],
 flowDeposits:['Einzahlungen','Aportes'],flowWithdrawals:['Auszahlungen','Retiros'],flowNet:['Netto-Geldfluss','Flujo neto'],flowCapital:['Anfangswert + Netto-Geldfluss','Saldo inicial + flujo neto'],
 wealthNote:['Gewinn nach Abzug der Geldflüsse; Rendite näherungsweise nach Modified Dietz.','Ganancia neta de aportes y retiros; rentabilidad estimada (Modified Dietz).'],
 s15:['Vergleich · Bereinigte Rendite','Comparación · Rentabilidad ajustada'],s16:['Geschätzte Rendite nach Modified Dietz, bereinigt um Ein- und Auszahlungen. Bei UF + CLP zeigt der Vergleich UF.','Rentabilidad estimada mediante Modified Dietz, neta de aportes y retiros. En UF + CLP la comparación usa UF.'],
 flowGainSince:['Bereinigter Gewinn seit ','Ganancia ajustada desde '],change:['Bereinigter Gewinn','Ganancia ajustada']
});
let cashflows=[],flowsReady=false,flowBusy=false,flowEpoch=0,flowEditing=null,flowDraftId=null,flowMessage='';
const flowProducts={apv1:'PC0524555',apv2:'PC0524554'};
const flowUnit=(f,u)=>f['amount_'+u]==null?null:Number(f['amount_'+u]);
const flowMatch=(f,p)=>p==='total'||f.product_id===flowProducts[p];
const dayNumber=d=>Date.parse(d+'T00:00:00Z')/86400000;
const validNumber=v=>Number.isFinite(v);
function intervalFlows(start,end,p,list=cashflows){
 return list.filter(f=>flowMatch(f,p)&&f.flow_date>start&&f.flow_date<=end);
}
function performance(first,last,p,unit,list=cashflows,ready=flowsReady){
 const invalid={gain:null,percent:null,deposits:null,withdrawals:null,net:null,capital:null};
 if(!first||!last||!ready)return invalid;
 const a=first[p+'_'+unit],b=last[p+'_'+unit];
 const days=dayNumber(last.snapshot_date)-dayNumber(first.snapshot_date);
 if(days<0)return invalid;
 let deposits=0,withdrawals=0,weighted=0;
 for(const f of intervalFlows(first.snapshot_date,last.snapshot_date,p,list)){
  const v=flowUnit(f,unit);
  if(!validNumber(v)||v<0)return invalid;
  const sign=f.kind==='deposit'?1:-1;
  if(sign===1)deposits+=v;else withdrawals+=v;
  if(days>0)weighted+=sign*v*(dayNumber(last.snapshot_date)-dayNumber(f.flow_date))/days;
 }
 const net=deposits-withdrawals;
 const capital=validNumber(a)?a+net:null;
 const gain=days>0&&validNumber(a)&&validNumber(b)?b-a-net:null;
 const denominator=a+weighted;
 return {gain,percent:gain!==null&&denominator>0?gain/denominator*100:null,deposits,withdrawals,net,capital};
}
const signed=(v,u)=>(v>0?'+':'')+fmt(v,u);
const pct=v=>v==null?'':(v>0?'+':'')+v.toLocaleString(locale(),{minimumFractionDigits:2,maximumFractionDigits:2})+' %';
async function fetchCashflows(){
 try{const {data,error}=await db.rpc('get_cashflows_v23');if(error||!Array.isArray(data))return {ready:false,list:[]};return {ready:true,list:data};}
 catch{return {ready:false,list:[]};}
}
function resetFlowForm(){
 flowEditing=null;flowDraftId=null;
 $('cashflowForm').reset();
 $('flowDate').max=chileDay();$('flowDate').value=chileDay();
 updateFlowCurrency();
}
function clearCashflows(){
 flowEpoch++;cashflows=[];flowsReady=false;flowBusy=false;flowMessage='';
 resetFlowForm();$('cashflowPanel').open=false;
 $('cashflowSummary').replaceChildren();$('cashflowList').replaceChildren();$('cashflowStatus').textContent='';
}
function updateFlowCurrency(){
 const uf=$('flowCurrency').value==='UF';
 $('flowAmount').inputMode=uf?'decimal':'numeric';$('flowAmount').placeholder=uf?'100,00':'1.000.000';
}
function parseFlowAmount(raw,currency){
 const s=raw.trim();
 let normalized;
 if(currency==='CLP'){
  if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(s))return null;
  normalized=s.replace(/\./g,'');
 }else{
  if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,4})?$/.test(s))return null;
  normalized=s.replace(/\./g,'').replace(',','.');
 }
 const n=Number(normalized);
 return Number.isFinite(n)&&n>0&&n<1e14?normalized:null;
}
function renderCashflowControls(){
 $('flowSave').textContent=t(flowEditing?'flowUpdate':'flowSave');
 $('flowSave').disabled=flowBusy||!flowsReady;
 $('flowCancel').hidden=!flowEditing;
 $('flowCancel').disabled=flowBusy;
 for(const id of ['flowProduct','flowKind','flowDate','flowCurrency','flowAmount','flowNote'])$(id).disabled=flowBusy||!flowsReady;
 $('cashflowStatus').textContent=[flowMessage?t(flowMessage):'',!flowsReady?t('flowUnavailable'):''].filter(Boolean).join(' · ');
 const list=$('cashflowList');
 if(!flowsReady||!cashflows.length){list.textContent=flowsReady?t('flowEmpty'):'';return;}
 list.replaceChildren(...cashflows.map(f=>{
  const row=document.createElement('div');row.className='cashflow-row';
  const content=document.createElement('div');
  const title=document.createElement('p');title.textContent=(f.product_id===flowProducts.apv1?'APV 1':'APV 2')+' · '+t(f.kind)+' · '+date(f.flow_date);content.append(title);
  const value=document.createElement('p');
  const sign=f.kind==='deposit'?1:-1;
  const original=document.createElement('small');original.textContent=f.currency+' · '+Number(f.amount).toLocaleString(locale(),{maximumFractionDigits:f.currency==='UF'?4:0});content.append(original);
  value.className=sign>0?'positive':'negative';value.textContent=['uf','clp'].map(u=>flowUnit(f,u)===null?t('missing'):signed(sign*flowUnit(f,u),u)).join(' · ');content.append(value);
  for(const message of [f.note,flowUnit(f,'uf')===null||flowUnit(f,'clp')===null?t('flowNoRate'):'',rows.length&&f.flow_date>rows.at(-1).snapshot_date?t('flowPending'):'',rows.length&&f.flow_date<=rows[0].snapshot_date?t('flowBaseline'):'']){
   if(message){const small=document.createElement('small');small.textContent=message;content.append(small);}
  }
  const actions=document.createElement('div');actions.className='cashflow-actions';
  for(const [label,fn] of [['flowEdit',()=>editCashflow(f)],['flowDelete',()=>deleteCashflow(f)]]){
   const button=document.createElement('button');button.type='button';button.disabled=flowBusy;button.textContent=t(label);button.onclick=fn;actions.append(button);
  }
  row.append(content,actions);return row;
 }));
}
function renderCashflowSummary(data,p){
 const first=data[0],last=data.at(-1);
 const results=['uf','clp'].map(u=>performance(first,last,p,u));
 $('cashflowSummary').replaceChildren(...[['flowDeposits','deposits'],['flowWithdrawals','withdrawals'],['flowNet','net'],['flowCapital','capital']].map(([label,key])=>card(t(label),fmt(results[0][key],'uf'),fmt(results[1][key],'clp'))));
 renderCashflowControls();
}
function editCashflow(f){
 if(flowBusy||!flowsReady)return;
 flowEditing=f.id;flowDraftId=f.id;flowMessage='';
 $('flowProduct').value=f.product_id;$('flowKind').value=f.kind;$('flowDate').value=f.flow_date;$('flowCurrency').value=f.currency;
 $('flowAmount').value=f.currency==='CLP'?String(f.amount).split('.')[0]:String(f.amount).replace('.',',');
 $('flowNote').value=f.note||'';updateFlowCurrency();renderCashflowControls();$('flowAmount').focus();
}
$('flowCurrency').onchange=updateFlowCurrency;
$('flowCancel').onclick=()=>{resetFlowForm();flowMessage='';renderCashflowControls();};
$('cashflowForm').onsubmit=async e=>{
 e.preventDefault();if(flowBusy||!flowsReady)return;
 const currency=$('flowCurrency').value,d=$('flowDate').value,amount=parseFlowAmount($('flowAmount').value,currency);
 if(!amount||!/^\d{4}-\d{2}-\d{2}$/.test(d)||d<'2000-01-01'||d>chileDay()){flowMessage='flowInvalid';renderCashflowControls();return;}
 const epoch=flowEpoch;
 try{
  flowDraftId=flowDraftId||crypto.randomUUID();
  flowBusy=true;flowMessage='';renderCashflowControls();
  const {error}=await db.rpc('save_cashflow_v23',{p_id:flowDraftId,p_product_id:$('flowProduct').value,p_flow_date:d,p_kind:$('flowKind').value,p_currency:currency,p_amount:amount,p_note:$('flowNote').value.trim()});
  if(error)throw error;if(epoch!==flowEpoch)return;
  resetFlowForm();flowMessage='flowSaved';await load();
 }catch{if(epoch===flowEpoch)flowMessage='flowError';}
 finally{if(epoch===flowEpoch){flowBusy=false;renderCashflowControls();}}
};
async function deleteCashflow(f){
 if(flowBusy||!flowsReady||!window.confirm(t('flowConfirm')))return;
 const epoch=flowEpoch;flowBusy=true;flowMessage='';renderCashflowControls();
 try{
  const {error,data}=await db.rpc('delete_cashflow_v23',{p_id:f.id});
  if(error||data!==true)throw Error();if(epoch!==flowEpoch)return;
  if(flowEditing===f.id)resetFlowForm();flowMessage='flowDeleted';await load();
 }catch{if(epoch===flowEpoch)flowMessage='flowError';}
 finally{if(epoch===flowEpoch){flowBusy=false;renderCashflowControls();}}
}
function flowMarkerDatasets(data,p,unit){
 if(!flowsReady||!data.length)return [];
 return ['deposit','withdrawal'].flatMap(kind=>{
  const events=data.map(()=>[]);
  for(const f of intervalFlows(data[0].snapshot_date,data.at(-1).snapshot_date,p).filter(f=>f.kind===kind)){
   const i=data.findIndex(r=>r.snapshot_date>=f.flow_date&&validNumber(r[p+'_'+unit]));
   if(i>=0)events[i].push(f);
  }
  if(!events.some(e=>e.length))return [];
  const color=kind==='deposit'?'#32b68a':'#ef6666';
  return [{label:t(kind),data:data.map((r,i)=>events[i].length?r[p+'_'+unit]:null),flowEvents:events,yAxisID:'y',unit,showLine:false,borderColor:color,backgroundColor:color,pointStyle:'triangle',rotation:kind==='withdrawal'?180:0,pointRadius:7,pointHoverRadius:9,order:-1}];
 });
}
function historyTooltip(ctx){
 if(ctx.dataset.flowEvents)return ctx.dataset.flowEvents[ctx.dataIndex].map(f=>t(f.kind)+' · '+date(f.flow_date)+' · '+Number(f.amount).toLocaleString(locale(),{maximumFractionDigits:f.currency==='UF'?4:0})+' '+f.currency+' · '+(f.product_id===flowProducts.apv1?'APV 1':'APV 2'));
 return ctx.dataset.label+': '+fmt(ctx.parsed.y,ctx.dataset.unit);
}
resetFlowForm();

applyLanguage();
(async()=>{try{const cfg=window.INVESTMENT_CONFIG;if(!cfg||!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cfg.url)||!cfg.key.startsWith('sb_publishable_')||cfg.key.includes('DEIN_KEY'))throw Error('config');if(!window.supabase||!window.Chart)throw Error('libs');db=window.supabase.createClient(cfg.url,cfg.key);$('form').onsubmit=async e=>{e.preventDefault();status('login');const {error}=await db.auth.signInWithPassword({email:$('email').value,password:$('password').value});$('password').value='';if(error)status('loginerr',error.message);};$('logout').onclick=async()=>{const {error}=await db.auth.signOut();if(error)status('logout');};$('refresh').onclick=load;$('sourceRefresh').onclick=()=>startSource('all');$('sourceConfuturo').onclick=()=>startSource('confuturo');$('sourceUF').onclick=()=>startSource('uf');db.auth.onAuthStateChange((event,session)=>{setTimeout(()=>{if(session){$('login').hidden=true;$('dashboard').hidden=false;if(event==='INITIAL_SESSION'||event==='SIGNED_IN'){load();openIphonePanel();}}else{generation++;clear();$('login').hidden=false;status('');}},0)});}catch(e){status(translations[e.message]?e.message:'fetch',translations[e.message]?'':e.message);$('form').querySelector('button').disabled=true;}})();
