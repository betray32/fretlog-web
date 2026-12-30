/* Fretlog by Vespernode: app logic. Settings live in config.js and texts in i18n.js. */
(function(){
'use strict';

/* ---------------- data ---------------- */
var CFG=window.FRETLOG_CONFIG,I18N=window.FRETLOG_I18N;
var SLUG=CFG.appName.toLowerCase();
var KEY=CFG.storageKey,LOCALE=CFG.locales,NUM=CFG.measurements,TXT=CFG.textFields;

var state=load();
var requestedLang=new URLSearchParams(location.search).get('lang');
var lang=I18N[requestedLang]?requestedLang:(state.lang||pickLang());
var metric='actionBass';
var view='calendar',calMonth=null,pickYear=null;
try{if(localStorage.getItem('fretlog.view')==='chart')view='chart';}catch(e){}
var editingEntry=null,editingGuitar=null;

function pickLang(){
  var l=CFG.defaultLang;
  try{l=localStorage.getItem('bitacora.lang')||(navigator.language||l).slice(0,2);}catch(e){}
  return I18N[l]?l:CFG.defaultLang;
}
function blank(){return {v:1,guitars:[],entries:[],selected:null,lang:null,savedAt:0};}
function load(){
  try{var raw=localStorage.getItem(KEY);if(raw)return clean(JSON.parse(raw));}catch(e){}
  return blank();
}
/* Keeps the browser copy. Does not count as a data change. */
function persistLocal(){
  try{localStorage.setItem(KEY,JSON.stringify(state));}
  catch(e){toast(T('toast.saveFail'));}
}
/* A data or settings change: stamp it, keep the browser copy and write the autosave file if there is one. */
function save(){state.savedAt=Date.now();persistLocal();writeFile();}
function str(v,max){return typeof v==='string'?v.trim().slice(0,max):'';}
function num(v){
  if(typeof v==='number')return isFinite(v)&&v>=0?v:null;
  if(typeof v!=='string'||!v.trim())return null;
  var n=Number(v.trim().replace(',','.'));
  return isFinite(n)&&n>=0?n:null;
}
/* Normalises anything read from storage or from a file into the known shape. Throws if it is not ours. */
function clean(d){
  var out=blank();
  if(!d||!Array.isArray(d.guitars)||!Array.isArray(d.entries))throw new Error('format');
  var ids={};
  d.guitars.forEach(function(g){
    var id=str(g&&g.id,60),name=str(g&&g.name,40);
    if(!id||!name||ids[id])return;
    ids[id]=1;
    out.guitars.push({id:id,name:name,count:parseInt(g.count,10)||6,scale:str(g.scale,20)});
  });
  d.entries.forEach(function(e){
    if(!e||!ids[e.guitarId]||!/^\d{4}-\d{2}-\d{2}$/.test(e.date))return;
    var o={id:str(e.id,60)||uid(),guitarId:e.guitarId,date:e.date,at:Number(e.at)||0,newStrings:!!e.newStrings,notes:str(e.notes,1200)};
    TXT.forEach(function(f){o[f.k]=str(e[f.k],80);});
    NUM.forEach(function(f){o[f.k]=num(e[f.k]);});
    out.entries.push(o);
  });
  out.selected=ids[d.selected]?d.selected:(out.guitars[0]?out.guitars[0].id:null);
  out.lang=I18N[d.lang]?d.lang:null;
  out.savedAt=Number(d.savedAt)||0;
  return out;
}
function uid(){return (window.crypto&&crypto.randomUUID)?crypto.randomUUID():'id-'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);}
/* Replaces everything with data that came from a file. The file's language wins if it has one. */
function adopt(data){
  state=data;
  if(state.lang)lang=state.lang;else state.lang=lang;
  persistLocal();applyLang(lang,true);
}

/* ---------------- i18n ---------------- */
function T(k,vars){
  var s=I18N[lang][k];
  if(s===undefined)s=I18N.en[k];
  if(s===undefined)return k;
  for(var v in vars||{})s=s.split('{'+v+'}').join(vars[v]);
  return s.split('{app}').join(CFG.appName);
}
function P(k,n){return T(k+(n===1?'.one':'.other'),{n:n});}
function applyLang(l,quiet){
  var changed=l!==state.lang;
  lang=l;state.lang=l;
  try{localStorage.setItem('bitacora.lang',l);}catch(e){}
  document.documentElement.lang=l;
  document.title=T('doc.title');
  each('[data-app]',function(el){el.textContent=CFG.appName.toUpperCase();});
  each('[data-i18n]',function(el){el.textContent=T(el.dataset.i18n);});
  each('[data-i18n-html]',function(el){el.innerHTML=T(el.dataset.i18nHtml);});
  each('[data-i18n-ph]',function(el){el.placeholder=T(el.dataset.i18nPh);});
  each('[data-i18n-aria]',function(el){el.setAttribute('aria-label',T(el.dataset.i18nAria));});
  each('[data-i18n-tipkey]',function(el){el.setAttribute('aria-label',T(el.dataset.i18nTipkey));});
  each('.lang',function(b){var on=b.dataset.lang===l;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on?'true':'false');});
  buildNumFields();render();renderBackup();
  if(changed&&!quiet)save();
}
function each(sel,fn){Array.prototype.forEach.call(document.querySelectorAll(sel),fn);}

/* ---------------- helpers ---------------- */
function $(s){return document.querySelector(s);}
function h(tag,attrs){
  var el=document.createElement(tag),i,k;
  for(k in attrs||{}){
    if(attrs[k]==null||attrs[k]===false)continue;
    if(k==='class')el.className=attrs[k];
    else if(k==='text')el.textContent=attrs[k];
    else el.setAttribute(k,attrs[k]);
  }
  for(i=2;i<arguments.length;i++){
    var c=arguments[i];
    if(c==null||c===false)continue;
    el.appendChild(typeof c==='string'?document.createTextNode(c):c);
  }
  return el;
}
function svg(tag,attrs){
  var el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(var k in attrs||{})if(attrs[k]!=null)el.setAttribute(k,attrs[k]);
  for(var i=2;i<arguments.length;i++)if(arguments[i])el.appendChild(arguments[i]);
  return el;
}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function fmt(n){return n.toLocaleString(LOCALE[lang],{maximumFractionDigits:2});}
function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function toDate(s){var p=s.split('-');return new Date(+p[0],+p[1]-1,+p[2]);}
function today(){return iso(new Date());}
function longDate(s){return toDate(s).toLocaleDateString(LOCALE[lang],{day:'numeric',month:'long',year:'numeric'});}
function shortDate(s){return toDate(s).toLocaleDateString(LOCALE[lang],{day:'numeric',month:'short',year:'2-digit'});}
function daysBetween(a,b){return Math.round((toDate(b)-toDate(a))/864e5);}
function ago(s){
  var d=daysBetween(s,today());
  if(d===0)return T('ago.today');
  if(d===1)return T('ago.yesterday');
  if(d<0)return T('ago.future',{n:-d});
  if(d<60)return T('ago.days',{n:d});
  if(d<730)return T('ago.months',{n:Math.round(d/30.44)});
  return T('ago.years',{n:Math.round(d/365.25)});
}
function guitar(id){return state.guitars.filter(function(g){return g.id===id;})[0]||null;}
/* Entries of a guitar, newest first. */
function entriesOf(id){
  return state.entries.filter(function(e){return e.guitarId===id;})
    .sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:b.at-a.at;});
}
/* Latest known value of a field, looking at the entries from index `from` on (list is newest first). */
function lastKnown(list,k,from){
  for(var i=from||0;i<list.length;i++){var v=list[i][k];if(v!==null&&v!=='')return v;}
  return null;
}
function download(blob,name){
  var a=h('a',{href:URL.createObjectURL(blob),download:name});
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href);},1000);
}

/* ---------------- render ---------------- */
function render(){
  var has=state.guitars.length>0;
  $('#welcome').hidden=has;$('#workspace').hidden=!has;
  if(!has)return;
  if(!guitar(state.selected))state.selected=state.guitars[0].id;
  renderGuitars();renderSummary();renderTrack();renderHistory();
}

function renderGuitars(){
  var box=$('#guitarList');box.textContent='';
  state.guitars.forEach(function(g){
    var n=entriesOf(g.id).length;
    var sub=[T('strings.count',{n:g.count})];
    if(g.scale)sub.push(g.scale);
    sub.push(n?P('entries',n):T('entries.none'));
    var edit=h('span',{class:'guitar-edit',role:'button',tabindex:'0','aria-label':T('btn.edit')+' '+g.name,'data-edit-guitar':g.id,'data-tip-key':'tip.editGuitar'});
    edit.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>';
    box.appendChild(h('button',{class:'guitar'+(g.id===state.selected?' active':''),type:'button','data-guitar':g.id,'aria-pressed':g.id===state.selected?'true':'false'},
      h('span',{class:'guitar-badge',text:String(g.count)}),
      h('span',{class:'guitar-info'},h('strong',{text:g.name}),h('small',{text:sub.join(' · ')})),
      edit));
  });
}

function renderSummary(){
  var list=entriesOf(state.selected),box=$('#nowList');
  box.textContent='';
  var since=null,marked=false;
  for(var i=0;i<list.length;i++)if(list[i].newStrings){since=list[i].date;marked=true;break;}
  if(!since&&list.length)since=list[list.length-1].date;
  var days=since?Math.max(0,daysBetween(since,today())):0;
  countTo($('#daysNum'),days);
  $('#daysUnit').textContent=T(days===1?'days.one':'days.other');
  $('#daysSub').textContent=!list.length?T('sub.none'):T(marked?'sub.new':'sub.first',{d:shortDate(since)});
  TXT.forEach(function(f){row(T('txt.'+f.k),lastKnown(list,f.k));});
  NUM.forEach(function(f){var v=lastKnown(list,f.k);row(T('num.'+f.k+'.short'),v===null?null:fmt(v)+' '+f.unit);});
  function row(label,v){
    box.appendChild(h('div',null,h('dt',{text:label}),h('dd',{class:v===null?'none':'',text:v===null?'—':v})));
  }
}

function countTo(el,target){
  var from=parseInt(el.textContent,10)||0,t0=null;
  if(from===target||matchMedia('(prefers-reduced-motion:reduce)').matches){el.textContent=target;return;}
  function step(t){
    if(t0===null)t0=t;
    var p=Math.min(1,(t-t0)/600),e=1-Math.pow(1-p,3);
    el.textContent=Math.round(from+(target-from)*e);
    if(p<1)requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* Section 02: a calendar of the selected guitar's entries, or the trend chart. */
function renderTrack(){
  var cal=view==='calendar';
  closePicker(false);
  each('[data-view]',function(b){var on=b.dataset.view===view;b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1;});
  $('#calBox').hidden=!cal;$('#calNav').hidden=!cal;
  $('#chartBox').hidden=cal;$('#metricSeg').hidden=cal;
  if(cal)renderCalendar();else{renderSeg();renderChart();}
}

function renderCalendar(){
  var box=$('#calBox');box.textContent='';
  var now=new Date(),list=entriesOf(state.selected);
  if(!calMonth){
    var latest=list.length?toDate(list[0].date):now;
    calMonth=new Date(latest.getFullYear(),latest.getMonth(),1);
  }
  var y=calMonth.getFullYear(),m=calMonth.getMonth(),loc=LOCALE[lang];
  var title=calMonth.toLocaleDateString(loc,{month:'long',year:'numeric'});
  $('#calTitle').textContent=title.charAt(0).toUpperCase()+title.slice(1);
  var byDay={},inMonth=0;
  list.forEach(function(e){
    var d=toDate(e.date);
    if(d.getFullYear()!==y||d.getMonth()!==m)return;
    (byDay[d.getDate()]=byDay[d.getDate()]||[]).push(e);inMonth++;
  });
  /* Weeks start on Sunday in English and on Monday in Spanish and Portuguese. */
  var start=lang==='en'?0:1,grid=h('div',{class:'cal'});
  for(var w=0;w<7;w++){
    var ref=new Date(2026,1,1+((start+w)%7));
    grid.appendChild(h('div',{class:'cal-dow','aria-hidden':'true',text:ref.toLocaleDateString(loc,{weekday:'short'}).replace('.','')}));
  }
  var lead=(new Date(y,m,1).getDay()-start+7)%7,days=new Date(y,m+1,0).getDate(),todayIso=today(),n=0;
  for(var i=0;i<lead;i++)grid.appendChild(h('div',{class:'cal-day out','aria-hidden':'true'}));
  for(var d=1;d<=days;d++){
    var iso_=iso(new Date(y,m,d)),es=byDay[d]||[],isNew=es.some(function(e){return e.newStrings;});
    var cls='cal-day'+(iso_===todayIso?' today':'')+(es.length?' has':'')+(isNew?' new':'');
    var cell=h(es.length?'button':'div',{class:cls,type:es.length?'button':null,style:'animation-delay:'+(n++*0.012).toFixed(3)+'s',
      'data-cal-day':es.length?es[0].id:null,'data-tip':es.length?dayTip(iso_,es):null,'aria-label':es.length?longDate(iso_):null},h('b',{text:String(d)}));
    if(es.length){
      var dots=h('span',{class:'cal-dots'});
      es.forEach(function(e){dots.appendChild(h('i',{class:e.newStrings?'new':''}));});
      cell.appendChild(dots);
    }
    grid.appendChild(cell);
  }
  box.appendChild(grid);
  box.appendChild(h('div',{class:'cal-foot'},
    h('span',{text:inMonth?P('cal.month',inMonth):T('cal.monthNone')}),
    h('div',{class:'legend'},h('span',null,h('i',{class:'fill'}),T('legend.entry')),h('span',null,h('i',{class:'fill gold'}),T('legend.newStrings')))));
}
/* ---------- month / year picker ----------
 * Opened from the month title: a year (arrows or a list) and its twelve months; months with entries are marked. */
function pickerOpen(){return !$('#calPop').hidden;}
function openPicker(){
  pickYear=(calMonth||new Date()).getFullYear();
  $('#calPop').hidden=false;$('#calTitle').setAttribute('aria-expanded','true');
  renderPicker();
  var sel=$('#calPop .pop-month.sel')||$('#calPop .pop-month');if(sel)sel.focus();
}
function closePicker(focusTitle){
  if(!pickerOpen())return;
  $('#calPop').hidden=true;$('#calTitle').setAttribute('aria-expanded','false');
  if(focusTitle)$('#calTitle').focus();
}
function renderPicker(){
  var pop=$('#calPop'),loc=LOCALE[lang],list=entriesOf(state.selected),now=new Date();
  pop.textContent='';
  /* Year list: from ten years before the first entry (or today) to five years ahead. */
  var first=list.length?toDate(list[list.length-1].date).getFullYear():now.getFullYear();
  var lo=Math.min(first,pickYear,now.getFullYear())-10,hi=Math.max(pickYear,now.getFullYear())+5;
  var years=h('select',{'aria-label':T('cal.year'),'data-pick-year-select':'1'});
  for(var y=hi;y>=lo;y--)years.appendChild(h('option',{value:String(y),text:String(y)}));
  years.value=String(pickYear);
  pop.appendChild(h('div',{class:'pop-head'},
    h('button',{class:'cal-arrow',type:'button','data-pick':'-1','aria-label':T('cal.prevYear'),text:'‹'}),
    years,
    h('button',{class:'cal-arrow',type:'button','data-pick':'1','aria-label':T('cal.nextYear'),text:'›'})));
  var count={},fresh={};
  list.forEach(function(e){
    var d=toDate(e.date);if(d.getFullYear()!==pickYear)return;
    count[d.getMonth()]=(count[d.getMonth()]||0)+1;
    if(e.newStrings)fresh[d.getMonth()]=1;
  });
  var grid=h('div',{class:'pop-months'});
  for(var m=0;m<12;m++){
    var d0=new Date(pickYear,m,1),isSel=calMonth&&calMonth.getFullYear()===pickYear&&calMonth.getMonth()===m;
    var isNow=now.getFullYear()===pickYear&&now.getMonth()===m;
    grid.appendChild(h('button',{type:'button',
      class:'pop-month'+(count[m]?' has':'')+(fresh[m]?' new':'')+(isNow?' now':'')+(isSel?' sel':''),
      'data-pick-month':String(m),'aria-pressed':isSel?'true':'false',
      'aria-label':d0.toLocaleDateString(loc,{month:'long',year:'numeric'})+(count[m]?', '+P('cal.monthEntries',count[m]):''),
      'data-tip':count[m]?P('cal.monthEntries',count[m]):null,
      text:d0.toLocaleDateString(loc,{month:'short'}).replace('.','')}));
  }
  pop.appendChild(grid);
  var foot=h('div',{class:'pop-foot'},h('button',{class:'btn sm',type:'button','data-pick-jump':'today',text:T('cal.today')}));
  if(list.length){
    foot.appendChild(h('button',{class:'btn sm',type:'button','data-pick-jump':'first',text:T('cal.first')}));
    foot.appendChild(h('button',{class:'btn sm',type:'button','data-pick-jump':'latest',text:T('cal.latest')}));
  }
  pop.appendChild(foot);
}
function jumpTo(d){calMonth=new Date(d.getFullYear(),d.getMonth(),1);closePicker(true);renderCalendar();}

/* Tooltip of a calendar day: what was logged that day. */
function dayTip(day,es){
  var out='<b>'+esc(longDate(day))+'</b>';
  es.forEach(function(e){
    var bits=[];
    if(e.newStrings)bits.push(T('tag.newStrings'));
    TXT.forEach(function(f){if(e[f.k])bits.push(esc(e[f.k]));});
    NUM.forEach(function(f){if(e[f.k]!==null)bits.push(esc(T('num.'+f.k+'.short'))+' '+fmt(e[f.k])+' '+f.unit);});
    out+='<br>'+(bits.length?bits.join(' · '):'—');
  });
  return out+'<br><span style="color:var(--muted)">'+T('cal.open')+'</span>';
}
function gotoEntry(id){
  var card=document.querySelector('.entry[data-id="'+id+'"]');
  if(!card)return;
  card.scrollIntoView({behavior:'smooth',block:'center'});
  card.classList.remove('flash');void card.offsetWidth;card.classList.add('flash');
}

function renderSeg(){
  var box=$('#metricSeg');box.textContent='';
  NUM.filter(function(f){return f.chart;}).forEach(function(f){
    box.appendChild(h('button',{type:'button',class:f.k===metric?'active':'','data-metric':f.k,'aria-pressed':f.k===metric?'true':'false',text:T('num.'+f.k+'.short')}));
  });
}

function renderChart(){
  var box=$('#chartBox');box.textContent='';
  var f=NUM.filter(function(x){return x.k===metric;})[0],name=T('num.'+f.k+'.short').toLowerCase();
  var pts=entriesOf(state.selected).filter(function(e){return e[metric]!==null;}).reverse();
  if(pts.length<2){
    box.appendChild(h('div',{class:'chart-empty',text:T(pts.length?'chart.need1':'chart.need0',{m:name})}));
    return;
  }
  var W=720,H=240,L=48,R=18,Tp=16,B=34;
  var vals=pts.map(function(p){return p[metric];});
  var lo=Math.min.apply(null,vals),hi=Math.max.apply(null,vals);
  var pad=(hi-lo)*0.25||Math.max(0.05,hi*0.1);lo=Math.max(0,lo-pad);hi+=pad;
  var t0=+toDate(pts[0].date),t1=+toDate(pts[pts.length-1].date),span=t1-t0||1;
  function X(p,i){return t1===t0?L+(W-L-R)*(i/(pts.length-1)):L+(W-L-R)*((+toDate(p.date)-t0)/span);}
  function Y(v){return Tp+(H-Tp-B)*(1-(v-lo)/(hi-lo));}
  var root=svg('svg',{class:'chart',viewBox:'0 0 '+W+' '+H,role:'img','aria-label':T('chart.aria',{m:name})});
  root.appendChild(svg('defs',null,svg('linearGradient',{id:'areaGrad',x1:0,y1:0,x2:0,y2:1},
    svg('stop',{offset:'0','stop-color':'var(--accent)','stop-opacity':'.28'}),svg('stop',{offset:'1','stop-color':'var(--accent)','stop-opacity':'0'}))));
  for(var g=0;g<=3;g++){
    var v=lo+(hi-lo)*g/3,y=Y(v);
    root.appendChild(svg('line',{class:'grid',x1:L,x2:W-R,y1:y,y2:y}));
    var lab=svg('text',{x:L-10,y:y+4,'text-anchor':'end'});lab.textContent=fmt(Math.round(v*100)/100);root.appendChild(lab);
  }
  var d='',xs=[];
  pts.forEach(function(p,i){var x=X(p,i);xs.push(x);d+=(i?'L':'M')+x.toFixed(1)+' '+Y(p[metric]).toFixed(1)+' ';});
  root.appendChild(svg('path',{class:'area',fill:'url(#areaGrad)',d:d+'L'+xs[xs.length-1].toFixed(1)+' '+(H-B)+' L'+xs[0].toFixed(1)+' '+(H-B)+' Z'}));
  root.appendChild(svg('path',{class:'line',pathLength:1,d:d.trim()}));
  var first=svg('text',{x:xs[0],y:H-10,'text-anchor':'start'});first.textContent=shortDate(pts[0].date);root.appendChild(first);
  var last=svg('text',{x:xs[xs.length-1],y:H-10,'text-anchor':'end'});last.textContent=shortDate(pts[pts.length-1].date);root.appendChild(last);
  pts.forEach(function(p,i){
    root.appendChild(svg('circle',{class:'pt'+(p.newStrings?' new':''),cx:xs[i].toFixed(1),cy:Y(p[metric]).toFixed(1),r:5,tabindex:0,
      style:'animation-delay:'+(0.25+i*0.08).toFixed(2)+'s',
      'data-tip':'<b>'+fmt(p[metric])+' '+f.unit+'</b> · '+esc(longDate(p.date))+(p.tuning?'<br>'+esc(p.tuning):'')+(p.newStrings?'<br>'+T('tag.newStrings'):'')}));
  });
  box.appendChild(root);
  box.appendChild(h('div',{class:'legend'},h('span',null,h('i'),T('legend.entry')),h('span',null,h('i',{class:'gold'}),T('legend.newStrings')),h('span',{text:T('legend.unit',{u:f.unit})})));
}

function renderHistory(){
  var box=$('#history'),list=entriesOf(state.selected),g=guitar(state.selected);
  box.textContent='';
  $('#historyCount').textContent=list.length?g.name+' · '+P('entries',list.length):'';
  if(!list.length){
    var e=h('div',{class:'empty'});
    e.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 50c8-22 14 6 22-10s12-8 22-22" stroke="var(--accent)" stroke-width="2.5"/><circle cx="10" cy="50" r="3" fill="var(--gold)"/><circle cx="54" cy="18" r="3" fill="var(--gold)"/></svg>';
    e.appendChild(h('h3',{text:T('hist.emptyTitle')}));
    e.appendChild(h('p',{text:T('hist.emptyText',{name:g.name})}));
    e.appendChild(h('div',{class:'row'},h('button',{class:'btn primary',type:'button','data-act':'add-entry',text:T('hist.emptyBtn')})));
    box.appendChild(e);return;
  }
  var tl=h('div',{class:'timeline'});
  list.forEach(function(en,i){
    var card=h('article',{class:'entry'+(en.newStrings?' new-strings':''),'data-id':en.id,style:'animation-delay:'+Math.min(i*0.06,0.5).toFixed(2)+'s'});
    card.appendChild(h('div',{class:'entry-head'},
      h('div',{class:'entry-date'},h('strong',{text:longDate(en.date)}),h('small',{text:ago(en.date)})),
      h('div',{class:'entry-actions'},h('button',{class:'btn sm ghost',type:'button','data-edit-entry':en.id,text:T('btn.edit')}),
        h('button',{class:'btn sm ghost danger',type:'button','data-del-entry':en.id,text:T('btn.delete')}))));
    var tags=h('div',{class:'tags'});
    if(en.newStrings)tags.appendChild(h('span',{class:'tag gold',text:T('tag.newStrings')}));
    TXT.forEach(function(f){
      if(!en[f.k])return;
      var prev=lastKnown(list,f.k,i+1),changed=prev!==null&&prev!==en[f.k];
      tags.appendChild(h('span',{class:'tag'+(changed?' changed':''),tabindex:changed?'0':null,'data-tip':changed?T('tip.changed',{v:esc(prev)}):null},T('txt.'+f.k)+' ',h('b',{text:en[f.k]})));
    });
    if(tags.children.length)card.appendChild(tags);
    var grid=h('div',{class:'metrics'});
    NUM.forEach(function(f){
      if(en[f.k]===null)return;
      var prev=lastKnown(list,f.k,i+1);
      var m=h('div',{class:'metric'},h('span',{text:T('num.'+f.k+'.short')}),h('strong',null,fmt(en[f.k]),h('small',{text:f.unit})));
      if(prev!==null&&Math.abs(prev-en[f.k])>1e-9){
        var diff=en[f.k]-prev;
        m.appendChild(h('span',{class:'delta '+(diff>0?'up':'down'),tabindex:'0',
          'data-tip':T(diff>0?'tip.up':'tip.down',{d:fmt(Math.abs(diff))+' '+f.unit,p:fmt(prev)+' '+f.unit}),text:(diff>0?'▲ ':'▼ ')+fmt(Math.abs(diff))}));
      }
      grid.appendChild(m);
    });
    if(grid.children.length)card.appendChild(grid);
    if(en.notes)card.appendChild(h('p',{class:'entry-notes',text:en.notes}));
    tl.appendChild(card);
  });
  box.appendChild(tl);
}

/* ---------------- entry form ---------------- */
var NUMCOMBO={};
function buildNumFields(){
  var box=$('#numFields');box.textContent='';
  NUM.forEach(function(f){
    var other=h('div',{class:'unit','data-unit':f.unit,hidden:'hidden'},h('input',{type:'text',inputmode:'decimal',id:'f_'+f.k+'Other',placeholder:fmt(f.ph),'aria-label':T('num.'+f.k+'.label'),autocomplete:'off',maxlength:'8'}));
    box.appendChild(h('div',{class:'field'},
      h('div',{class:'label-row'},h('label',{for:'f_'+f.k,text:T('num.'+f.k+'.label')}),h('button',{class:'help',type:'button','aria-label':T('aria.help'),'data-tip-key':'num.'+f.k+'.tip',text:'?'})),
      h('div',{class:'combo'},h('select',{id:'f_'+f.k}),other)));
    NUMCOMBO[f.k]=combo('f_'+f.k);
    NUMCOMBO[f.k].fill(f.options.map(String),function(v){return fmt(Number(v))+' '+f.unit;});
  });
}
/* A dropdown of suggestions with an "Other…" option that reveals a free-text input. Values are plain text. */
var OTHER='__other';
function combo(id){
  var sel=$('#'+id),inp=$('#'+id+'Other');
  var wrap=inp.closest('.unit')||inp;
  function sync(){wrap.hidden=sel.value!==OTHER;}
  sel.addEventListener('change',function(){sync();if(!wrap.hidden)inp.focus();});
  return {
    /* groups: optional [{label, items:[{value,text}]}]; with groups the plain values get their own heading too. */
    fill:function(values,label,groups){
      sel.textContent='';
      sel.appendChild(h('option',{value:'',text:'—'}));
      var plain=groups&&groups.length?h('optgroup',{label:T('opt.plain')}):sel;
      values.forEach(function(v){plain.appendChild(h('option',{value:v,text:label?label(v):v}));});
      if(plain!==sel)sel.appendChild(plain);
      (groups||[]).forEach(function(gr){
        var og=h('optgroup',{label:gr.label});
        gr.items.forEach(function(it){og.appendChild(h('option',{value:it.value,text:it.text}));});
        sel.appendChild(og);
      });
      sel.appendChild(h('option',{value:OTHER,text:T('opt.other')}));
    },
    /* A value that is not one of the suggestions is kept as free text. */
    /* shown is the text for the free input when it differs from the stored value (a localised number). */
    set:function(v,shown){
      v=v||'';
      var known=!v||Array.prototype.some.call(sel.options,function(o){return o.value===v&&v!==OTHER;});
      sel.value=known?v:OTHER;inp.value=known?'':(shown||v);sync();
    },
    get:function(){return sel.value===OTHER?inp.value:sel.value;}
  };
}
var COMBO={strings:combo('fStrings'),gauges:combo('fGauges'),tuning:combo('fTuning')};
function tuningName(n){var m=/^(.+) standard$/.exec(n);return m?T('tuning.std',{n:m[1]}):n;}
/* "E standard" saved in another language is shown in the active one, so it still matches the list. */
function localTuning(v){
  if(!v)return v;
  for(var l in I18N){
    var p=I18N[l]['tuning.std'].split('{n}');
    if(v.length>p[0].length+p[1].length&&v.indexOf(p[0])===0&&v.slice(v.length-p[1].length)===p[1])return T('tuning.std',{n:v.slice(p[0].length,v.length-p[1].length)});
  }
  return v;
}
/* Gauges and tunings offered depend on the string count of the guitar. */
function fillCombos(guitarId){
  var g=guitar(guitarId),count=g?g.count:6;
  COMBO.strings.fill(CFG.brands);
  /* A hybrid is stored as "8–48 (8 11 14 28 38 48)" so the history shows every gauge in any language. */
  var hyb=(CFG.hybridGauges[count]||[]).map(function(s){
    var g=s.g,range=g[0]+'–'+g[g.length-1],full=g.join(' ');
    return {value:range+' ('+full+')',text:range+' · '+T('hyb.'+s.key)+' — '+full};
  });
  COMBO.gauges.fill(CFG.gaugesByCount[count]||CFG.gaugesByCount[6],null,hyb.length?[{label:T('hyb.group'),items:hyb}]:null);
  COMBO.tuning.fill((CFG.tuningsByCount[count]||CFG.tuningsByCount[6]).map(tuningName));
}

function openEntry(id){
  if(!state.guitars.length){openGuitar();return;}
  editingEntry=id?state.entries.filter(function(e){return e.id===id;})[0]:null;
  var sel=$('#fGuitar');sel.textContent='';
  state.guitars.forEach(function(g){sel.appendChild(h('option',{value:g.id,text:g.name}));});
  sel.value=editingEntry?editingEntry.guitarId:state.selected;
  $('#entryTitle').textContent=T(editingEntry?'entry.edit':'entry.new');
  $('#fDate').value=editingEntry?editingEntry.date:today();
  $('#fNew').checked=editingEntry?editingEntry.newStrings:false;
  $('#fNotes').value=editingEntry?editingEntry.notes:'';
  fillFromGuitar();
  each('#entryForm .bad',function(el){el.classList.remove('bad');});
  $('#entryDlg').showModal();
}
/* A new entry starts from the guitar's latest known values, so you only change what you adjusted. */
function fillFromGuitar(){
  var list=editingEntry?[editingEntry]:entriesOf($('#fGuitar').value);
  fillCombos($('#fGuitar').value);
  TXT.forEach(function(f){var v=lastKnown(list,f.k);COMBO[f.k].set(f.k==='tuning'?localTuning(v):v);});
  NUM.forEach(function(f){var v=lastKnown(list,f.k);NUMCOMBO[f.k].set(v===null?'':String(v),v===null?'':fmt(v));});
  $('#entryHint').textContent=T(editingEntry?'hint.edit':(list.length?'hint.carry':'hint.first'));
}
$('#fGuitar').addEventListener('change',function(){
  if(!editingEntry){fillFromGuitar();return;}
  /* Editing: keep what is typed, only refresh the suggestions for the other guitar. */
  var keep={};TXT.forEach(function(f){keep[f.k]=COMBO[f.k].get();});
  fillCombos(this.value);
  TXT.forEach(function(f){COMBO[f.k].set(keep[f.k]);});
});

$('#entryForm').addEventListener('submit',function(ev){
  ev.preventDefault();
  var ok=true,date=$('#fDate').value;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){bad($('#fDate'));ok=false;}
  var o={guitarId:$('#fGuitar').value,date:date,newStrings:$('#fNew').checked,notes:str($('#fNotes').value,1200),
    strings:str(COMBO.strings.get(),80),gauges:str(COMBO.gauges.get(),60),tuning:str(COMBO.tuning.get(),60)};
  NUM.forEach(function(f){
    var el=$('#f_'+f.k+'Other'),raw=NUMCOMBO[f.k].get().trim(),v=num(raw);
    if(raw&&(v===null||v>99)){bad(el);ok=false;}
    o[f.k]=raw?v:null;
  });
  if(!ok)return;
  var wasEdit=!!editingEntry;
  if(wasEdit){Object.assign(editingEntry,o);}
  else{o.id=uid();o.at=Date.now();state.entries.push(o);}
  state.selected=o.guitarId;editingEntry=null;
  save();$('#entryDlg').close();render();
  toast(T(wasEdit?'toast.entryUpdated':'toast.entrySaved'));
});
function bad(el){el.classList.remove('bad');void el.offsetWidth;el.classList.add('bad');el.focus();
  el.addEventListener('input',function(){el.classList.remove('bad');},{once:true});}

/* ---------------- guitar form ---------------- */
function openGuitar(id){
  editingGuitar=id?guitar(id):null;
  $('#guitarTitle').textContent=T(editingGuitar?'guitar.edit':'guitar.new');
  $('#gName').value=editingGuitar?editingGuitar.name:'';
  $('#gCount').value=String(editingGuitar?editingGuitar.count:6);
  $('#gScale').value=editingGuitar?editingGuitar.scale:'';
  var del=$('#gDelete');del.hidden=!editingGuitar;disarm(del,T('btn.delete'));
  $('#gName').classList.remove('bad');
  $('#guitarDlg').showModal();
}
$('#guitarForm').addEventListener('submit',function(ev){
  ev.preventDefault();
  var name=str($('#gName').value,40);
  if(!name){bad($('#gName'));return;}
  var data={name:name,count:parseInt($('#gCount').value,10)||6,scale:str($('#gScale').value,20)};
  var isNew=!editingGuitar;
  if(isNew){data.id=uid();state.guitars.push(data);state.selected=data.id;}
  else Object.assign(editingGuitar,data);
  save();$('#guitarDlg').close();render();
  toast(T(isNew?'toast.guitarAdded':'toast.guitarUpdated'));
});
$('#gDelete').addEventListener('click',function(){
  var n=entriesOf(editingGuitar.id).length;
  if(!arm(this,n?T('confirm.guitar',{n:n}):T('confirm.sure')))return;
  state.entries=state.entries.filter(function(e){return e.guitarId!==editingGuitar.id;});
  state.guitars=state.guitars.filter(function(g){return g.id!==editingGuitar.id;});
  state.selected=state.guitars[0]?state.guitars[0].id:null;
  save();$('#guitarDlg').close();render();toast(T('toast.guitarDeleted'));
});

/* Two-step delete: the first click arms the button, the second one within 3 s confirms. */
function arm(btn,label){
  if(btn.classList.contains('arming')){disarm(btn);return true;}
  btn.dataset.label=btn.textContent;btn.textContent=label;btn.classList.add('arming');
  btn._t=setTimeout(function(){disarm(btn);},3000);
  return false;
}
function disarm(btn,label){
  clearTimeout(btn._t);btn.classList.remove('arming');
  if(label)btn.textContent=label;else if(btn.dataset.label)btn.textContent=btn.dataset.label;
}

/* ---------------- events ---------------- */
document.addEventListener('click',function(ev){
  var t=ev.target,el;
  if((el=t.closest('[data-close]'))){el.closest('dialog').close();return;}
  if((el=t.closest('[data-lang]'))){if(el.dataset.lang!==lang)applyLang(el.dataset.lang);return;}
  if((el=t.closest('[data-edit-guitar]'))){ev.stopPropagation();openGuitar(el.dataset.editGuitar);return;}
  if((el=t.closest('[data-guitar]'))){
    if(state.selected!==el.dataset.guitar){state.selected=el.dataset.guitar;calMonth=null;persistLocal();render();}
    return;
  }
  if((el=t.closest('[data-act]'))){el.dataset.act==='add-guitar'?openGuitar():openEntry();return;}
  if((el=t.closest('[data-metric]'))){metric=el.dataset.metric;renderSeg();renderChart();return;}
  if((el=t.closest('[data-view]'))){
    if(view!==el.dataset.view){view=el.dataset.view;try{localStorage.setItem('fretlog.view',view);}catch(e){}renderTrack();}
    return;
  }
  if(pickerOpen()&&!t.closest('.cal-pick'))closePicker(false);
  if((el=t.closest('#calTitle'))){pickerOpen()?closePicker(false):openPicker();return;}
  if((el=t.closest('[data-pick]'))){pickYear+=Number(el.dataset.pick);renderPicker();$('#calPop [data-pick="'+el.dataset.pick+'"]').focus();return;}
  if((el=t.closest('[data-pick-month]'))){jumpTo(new Date(pickYear,Number(el.dataset.pickMonth),1));return;}
  if((el=t.closest('[data-pick-jump]'))){
    var all=entriesOf(state.selected),j=el.dataset.pickJump;
    jumpTo(j==='today'||!all.length?new Date():toDate(all[j==='first'?all.length-1:0].date));
    return;
  }
  if((el=t.closest('[data-cal]'))){
    var c=el.dataset.cal,base=calMonth||new Date();
    calMonth=c==='today'?new Date(new Date().getFullYear(),new Date().getMonth(),1):new Date(base.getFullYear(),base.getMonth()+(c==='next'?1:-1),1);
    renderCalendar();return;
  }
  if((el=t.closest('[data-cal-day]'))){gotoEntry(el.dataset.calDay);return;}
  if((el=t.closest('[data-edit-entry]'))){openEntry(el.dataset.editEntry);return;}
  if((el=t.closest('[data-file]'))){fileAction(el.dataset.file);return;}
  if((el=t.closest('[data-del-entry]'))){
    if(!arm(el,T('confirm.sure')))return;
    var id=el.dataset.delEntry;
    el.closest('.entry').classList.add('leaving');
    setTimeout(function(){
      state.entries=state.entries.filter(function(e){return e.id!==id;});
      save();render();toast(T('toast.entryDeleted'));
    },260);
  }
});
document.addEventListener('change',function(ev){
  if(ev.target.matches('[data-pick-year-select]')){pickYear=Number(ev.target.value);renderPicker();$('#calPop select').focus();}
});
document.addEventListener('keydown',function(ev){
  if(ev.key==='Escape'&&pickerOpen()){ev.preventDefault();closePicker(true);return;}
  if((ev.key==='ArrowLeft'||ev.key==='ArrowRight')&&ev.target.matches('[data-view]')){
    var next=ev.target.dataset.view==='calendar'?'chart':'calendar';
    document.querySelector('[data-view="'+next+'"]').click();document.querySelector('[data-view="'+next+'"]').focus();return;
  }
  if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches('[data-edit-guitar]')){ev.preventDefault();openGuitar(ev.target.dataset.editGuitar);}
});
/* Click on the backdrop closes the dialog. */
each('dialog',function(d){d.addEventListener('mousedown',function(ev){if(ev.target===d)d.close();});});

/* ---------------- JSON export / import ---------------- */
function payload(){return JSON.stringify(Object.assign({app:SLUG},state),null,2);}
function confirmReplace(data){
  return !state.guitars.length||confirm(T('import.confirm',{g1:state.guitars.length,e1:state.entries.length,g2:data.guitars.length,e2:data.entries.length}));
}
$('#exportBtn').addEventListener('click',function(){
  download(new Blob([payload()],{type:'application/json'}),SLUG+'-'+today()+'.json');
  toast(T('toast.exported'));
});
$('#importBtn').addEventListener('click',function(){$('#importFile').click();});
$('#importFile').addEventListener('change',function(){
  var file=this.files[0];this.value='';
  if(!file)return;
  var reader=new FileReader();
  reader.onload=function(){
    var data;
    try{data=clean(JSON.parse(reader.result));}catch(e){toast(T('toast.importBad'));return;}
    if(!confirmReplace(data))return;
    adopt(data);save();toast(T('toast.imported'));
  };
  reader.readAsText(file);
});

/* ---------------- autosave file (File System Access API) ----------------
 * The picked file handle is remembered in IndexedDB. Every save() rewrites the whole file. When the file is
 * connected again (page load, or after granting permission) the newer of file and browser copy wins. */
var FS=!!(window.showSaveFilePicker&&window.showOpenFilePicker&&window.indexedDB);
var FILE_TYPES=[{description:CFG.appName+' JSON',accept:{'application/json':['.json']}}];
var fileHandle=null,fileState='none',lastFileSave=null,writing=Promise.resolve();

function idb(mode,fn){
  return new Promise(function(res,rej){
    var open=indexedDB.open('bitacora',1);
    open.onupgradeneeded=function(){open.result.createObjectStore('kv');};
    open.onerror=function(){rej(open.error);};
    open.onsuccess=function(){
      var db=open.result,tx=db.transaction('kv',mode),q;
      try{q=fn(tx.objectStore('kv'));}catch(e){db.close();rej(e);return;}
      tx.oncomplete=function(){db.close();res(q.result);};
      tx.onerror=function(){db.close();rej(tx.error);};
    };
  });
}
function rememberHandle(hd){
  return idb('readwrite',function(s){return hd?s.put(hd,'file'):s.delete('file');}).catch(function(){});
}
function writeFile(){
  if(!fileHandle||fileState!=='ok')return Promise.resolve(false);
  var hd=fileHandle,text=payload();
  writing=writing.then(function(){return hd.createWritable();})
    .then(function(w){return w.write(text).then(function(){return w.close();});})
    .then(function(){lastFileSave=new Date();renderBackup();return true;})
    .catch(function(e){
      if(hd!==fileHandle)return false;
      fileState=e&&e.name==='NotAllowedError'?'prompt':'error';
      renderBackup();toast(T('toast.fileFail'));return false;
    });
  return writing;
}
function syncFromFile(){
  var hd=fileHandle;
  return hd.getFile().then(function(f){return f.text();}).then(function(text){
    var data=null;
    try{data=clean(JSON.parse(text));}catch(e){}
    fileState='ok';
    if(data&&data.savedAt>state.savedAt){
      adopt(data);lastFileSave=new Date(data.savedAt);renderBackup();
      toast(T('toast.fileLoaded',{name:hd.name}));
      return;
    }
    return writeFile();
  }).catch(function(){fileState='error';renderBackup();});
}
function ignoreAbort(e){if(!e||e.name!=='AbortError'){toast(T('toast.fileFail'));}}
function fileAction(what){
  if(what==='new'){
    window.showSaveFilePicker({suggestedName:SLUG+'.json',types:FILE_TYPES}).then(function(hd){
      fileHandle=hd;fileState='ok';rememberHandle(hd);
      return writeFile().then(function(ok){if(ok)toast(T('toast.fileLinked',{name:hd.name}));});
    }).catch(ignoreAbort);
  }else if(what==='open'){
    window.showOpenFilePicker({types:FILE_TYPES}).then(function(list){
      var hd=list[0];
      /* Ask for write access first, while the click still counts as a user gesture. */
      return hd.requestPermission({mode:'readwrite'}).then(function(p){
        if(p!=='granted'){toast(T('toast.fileDenied'));return;}
        return hd.getFile().then(function(f){return f.text();}).then(function(text){
          var data;
          try{data=clean(JSON.parse(text));}catch(e){toast(T('toast.importBad'));return;}
          if(!confirmReplace(data))return;
          fileHandle=hd;fileState='ok';lastFileSave=data.savedAt?new Date(data.savedAt):null;rememberHandle(hd);
          adopt(data);toast(T('toast.fileLinked',{name:hd.name}));
        });
      });
    }).catch(ignoreAbort);
  }else if(what==='reconnect'){
    fileHandle.requestPermission({mode:'readwrite'}).then(function(p){
      if(p!=='granted'){toast(T('toast.fileDenied'));return;}
      return syncFromFile().then(renderBackup);
    }).catch(ignoreAbort);
  }else if(what==='save'){
    var name=fileHandle.name;
    writeFile().then(function(ok){if(ok)toast(T('toast.fileSaved',{name:name}));});
  }else if(what==='unlink'){
    fileHandle=null;fileState='none';lastFileSave=null;rememberHandle(null);renderBackup();toast(T('toast.fileUnlinked'));
  }
}
function renderBackup(){
  var text=$('#fileText'),box=$('#fileActions'),name=fileHandle?esc(fileHandle.name):'';
  box.textContent='';
  function btn(key,act,cls){box.appendChild(h('button',{class:'btn sm'+(cls?' '+cls:''),type:'button','data-file':act,text:T(key)}));}
  if(!FS){text.textContent=T('file.unsupported');}
  else if(fileState==='none'){text.textContent=T('file.none');btn('btn.fileNew','new','primary');btn('btn.fileOpen','open');}
  else if(fileState==='ok'){
    text.innerHTML=lastFileSave?T('file.okAt',{name:name,t:lastFileSave.toLocaleTimeString(LOCALE[lang],{hour:'2-digit',minute:'2-digit',hour12:false})}):T('file.ok',{name:name});
    btn('btn.fileSaveNow','save');btn('btn.fileUnlink','unlink','ghost');
  }else{
    text.innerHTML=T(fileState==='prompt'?'file.prompt':'file.error',{name:name});
    btn('btn.fileReconnect','reconnect','primary');btn('btn.fileUnlink','unlink','ghost');
  }
  var linked=fileState==='ok';
  $('#fileCard').classList.toggle('linked',linked);
  $('#statusDot').classList.toggle('file',linked);
  $('#statusText').textContent=T(linked?'status.file':'status.browser');
}
function initFile(){
  if(!FS)return;
  idb('readonly',function(s){return s.get('file');}).then(function(hd){
    if(!hd||!hd.queryPermission)return;
    fileHandle=hd;
    return hd.queryPermission({mode:'readwrite'}).then(function(p){
      if(p==='granted')return syncFromFile();
      fileState='prompt';
    });
  }).catch(function(){}).then(renderBackup);
}

/* ---------------- Excel export ----------------
 * A real .xlsx is a zip of XML parts. This writes one without compression, so no library is needed. */
var CRC=(function(){var t=[],n,c,k;for(n=0;n<256;n++){c=n;for(k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(u8){var c=0xFFFFFFFF;for(var i=0;i<u8.length;i++)c=CRC[(c^u8[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function zip(files,type){
  var enc=new TextEncoder(),parts=[],central=[],offset=0,csize=0;
  files.forEach(function(f){
    var name=enc.encode(f.name),data=enc.encode(f.text),crc=crc32(data),n=data.length;
    var lh=new DataView(new ArrayBuffer(30));
    lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(12,0x21,true);
    lh.setUint32(14,crc,true);lh.setUint32(18,n,true);lh.setUint32(22,n,true);lh.setUint16(26,name.length,true);
    parts.push(lh.buffer,name,data);
    var ch=new DataView(new ArrayBuffer(46));
    ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(14,0x21,true);
    ch.setUint32(16,crc,true);ch.setUint32(20,n,true);ch.setUint32(24,n,true);ch.setUint16(28,name.length,true);ch.setUint32(42,offset,true);
    central.push(ch.buffer,name);
    offset+=30+name.length+n;csize+=46+name.length;
  });
  var end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,csize,true);end.setUint32(16,offset,true);
  return new Blob(parts.concat(central,[end.buffer]),{type:type});
}
function xml(s){return String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
/* rows: arrays of strings, numbers or null. The first row is the bold header. widths are in characters. */
function sheetXml(rows,widths){
  var out='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+
    '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>';
  widths.forEach(function(w,i){out+='<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>';});
  out+='</cols><sheetData>';
  rows.forEach(function(row,r){
    out+='<row r="'+(r+1)+'">';
    row.forEach(function(v,c){
      if(v===null||v==='')return;
      var ref=String.fromCharCode(65+c)+(r+1),s=r===0?' s="1"':'';
      out+=typeof v==='number'?'<c r="'+ref+'"'+s+'><v>'+v+'</v></c>':'<c r="'+ref+'"'+s+' t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>';
    });
    out+='</row>';
  });
  return out+'</sheetData></worksheet>';
}
function exportRows(){
  var head=[T('col.date'),T('col.guitar'),T('txt.strings'),T('txt.gauges'),T('txt.tuning'),T('tag.newStrings')]
    .concat(NUM.map(function(f){return T('num.'+f.k+'.short')+' ('+f.unit+')';}),[T('col.notes')]);
  var rows=[head];
  state.guitars.forEach(function(g){
    entriesOf(g.id).reverse().forEach(function(e){
      rows.push([e.date,g.name,e.strings,e.gauges,e.tuning,e.newStrings?T('col.yes'):'']
        .concat(NUM.map(function(f){return e[f.k];}),[e.notes]));
    });
  });
  return rows;
}
$('#xlsxBtn').addEventListener('click',function(){
  if(!state.guitars.length){toast(T('toast.nothing'));return;}
  var guitars=[[T('col.name'),T('col.count'),T('col.scale'),T('col.entries')]].concat(state.guitars.map(function(g){return [g.name,g.count,g.scale,entriesOf(g.id).length];}));
  var X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',NS='http://schemas.openxmlformats.org/',CT='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  var blob=zip([
    {name:'[Content_Types].xml',text:X+'<Types xmlns="'+NS+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+
      '<Override PartName="/xl/workbook.xml" ContentType="'+CT+'sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="'+CT+'worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="'+CT+'worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="'+CT+'styles+xml"/></Types>'},
    {name:'_rels/.rels',text:X+'<Relationships xmlns="'+NS+'package/2006/relationships"><Relationship Id="rId1" Type="'+NS+'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
    {name:'xl/workbook.xml',text:X+'<workbook xmlns="'+NS+'spreadsheetml/2006/main" xmlns:r="'+NS+'officeDocument/2006/relationships"><sheets><sheet name="'+xml(T('xlsx.entries'))+'" sheetId="1" r:id="rId1"/><sheet name="'+xml(T('xlsx.guitars'))+'" sheetId="2" r:id="rId2"/></sheets></workbook>'},
    {name:'xl/_rels/workbook.xml.rels',text:X+'<Relationships xmlns="'+NS+'package/2006/relationships"><Relationship Id="rId1" Type="'+NS+'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="'+NS+'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="'+NS+'officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'},
    {name:'xl/styles.xml',text:X+'<styleSheet xmlns="'+NS+'spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>'},
    {name:'xl/worksheets/sheet1.xml',text:sheetXml(exportRows(),[12,26,30,14,18,14,16,16,12,16,16,60])},
    {name:'xl/worksheets/sheet2.xml',text:sheetXml(guitars,[30,10,14,10])}
  ],'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  download(blob,SLUG+'-'+today()+'.xlsx');
  toast(T('toast.xlsx'));
});

/* ---------------- PDF export ----------------
 * Builds a plain report and opens the print dialog; the print styles show only the report. */
function buildReport(){
  var box=$('#report');box.textContent='';
  box.appendChild(h('h1',{text:CFG.appName.toUpperCase()}));
  box.appendChild(h('p',{class:'r-sub',text:T('report.title')+' · '+T('report.generated',{d:longDate(today())})+' · Vespernode'}));
  state.guitars.forEach(function(g){
    var list=entriesOf(g.id);
    box.appendChild(h('h2',{text:g.name}));
    box.appendChild(h('p',{class:'r-meta',text:[T('strings.count',{n:g.count}),g.scale,list.length?P('entries',list.length):T('entries.none')].filter(Boolean).join(' · ')}));
    if(!list.length){box.appendChild(h('p',{text:T('report.empty')}));return;}
    var head=h('tr',null,h('th',{text:T('col.date')}));
    TXT.forEach(function(f){head.appendChild(h('th',{text:T('txt.'+f.k)}));});
    NUM.forEach(function(f){head.appendChild(h('th',{text:T('num.'+f.k+'.short')+' ('+f.unit+')'}));});
    head.appendChild(h('th',{text:T('col.notes')}));
    var body=h('tbody');
    list.forEach(function(e){
      var tr=h('tr',null,h('td',{class:'d',text:shortDate(e.date)+(e.newStrings?' ●':'')}));
      TXT.forEach(function(f){tr.appendChild(h('td',{text:e[f.k]}));});
      NUM.forEach(function(f){tr.appendChild(h('td',{class:'n',text:e[f.k]===null?'':fmt(e[f.k])}));});
      tr.appendChild(h('td',{text:e.notes}));
      body.appendChild(tr);
    });
    box.appendChild(h('table',null,h('thead',null,head),body));
  });
  box.appendChild(h('p',{class:'r-meta',text:'● '+T('tag.newStrings')}));
}
$('#pdfBtn').addEventListener('click',function(){
  if(!state.guitars.length){toast(T('toast.nothing'));return;}
  buildReport();window.print();
});

/* ---------------- demo data ---------------- */
$('#demoBtn').addEventListener('click',function(){
  function d(n){var x=new Date();x.setDate(x.getDate()-n);return iso(x);}
  var a=uid(),b=uid(),at=Date.now(),E=T('tuning.std',{n:'E'}),Eb=T('tuning.std',{n:'Eb'}),B=T('tuning.std',{n:'B'});
  state=clean({lang:lang,guitars:[{id:a,name:T('demo.g1'),count:6,scale:'25.5"'},{id:b,name:T('demo.g2'),count:7,scale:'26.5"'}],selected:a,entries:[
    {guitarId:a,date:d(310),at:at-5,newStrings:true,strings:'Ernie Ball',gauges:'10–46',tuning:E,actionBass:2.0,actionTreble:1.6,relief:0.30,pickupNeck:2.4,pickupBridge:2.0,notes:T('demo.n1')},
    {guitarId:a,date:d(240),at:at-4,actionBass:1.8,actionTreble:1.5,relief:0.25,notes:T('demo.n2')},
    {guitarId:a,date:d(150),at:at-3,newStrings:true,strings:'Ernie Ball',gauges:'10–46',tuning:Eb,relief:0.20,notes:T('demo.n3')},
    {guitarId:a,date:d(70),at:at-2,actionBass:1.7,actionTreble:1.4,relief:0.25,pickupBridge:1.8,notes:T('demo.n4')},
    {guitarId:a,date:d(12),at:at-1,newStrings:true,strings:"D'Addario",gauges:'10–52',tuning:Eb,actionBass:1.8,relief:0.28,notes:T('demo.n5')},
    {guitarId:b,date:d(40),at:at,newStrings:true,strings:'Ernie Ball',gauges:'10–56',tuning:B,actionBass:2.1,actionTreble:1.6,relief:0.30,notes:T('demo.n6')}
  ]});
  save();render();toast(T('toast.demo'));
});

/* ---------------- tooltip ---------------- */
(function(){
  var tip=$('#tip'),cur=null,SEL='[data-tip],[data-tip-key]';
  function show(el){
    /* In a modal dialog the tooltip must live in the top layer too, so it moves into the open dialog. */
    var host=el.closest('dialog')||document.body;
    if(tip.parentNode!==host)host.appendChild(tip);
    cur=el;tip.innerHTML=el.dataset.tipKey?T(el.dataset.tipKey):el.dataset.tip;
    var r=el.getBoundingClientRect(),w=tip.offsetWidth,ht=tip.offsetHeight;
    var x=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2));
    var y=r.top-ht-10;if(y<8)y=r.bottom+10;
    tip.style.left=x+'px';tip.style.top=y+'px';tip.classList.add('show');
  }
  function hide(){cur=null;tip.classList.remove('show');}
  document.addEventListener('pointerover',function(ev){
    var el=ev.target.closest&&ev.target.closest(SEL);
    if(el&&el!==cur)show(el);else if(!el&&cur&&!cur.matches(':focus-visible'))hide();
  });
  document.addEventListener('focusin',function(ev){var el=ev.target.closest&&ev.target.closest(SEL);if(el)show(el);});
  document.addEventListener('focusout',hide);
  document.addEventListener('scroll',hide,true);
  document.addEventListener('keydown',function(ev){if(ev.key==='Escape')hide();});
  each('dialog',function(d){d.addEventListener('close',function(){hide();document.body.appendChild(tip);});});
})();

/* ---------------- toast ---------------- */
var toastT;
function toast(msg){
  var el=$('#toast');
  (document.querySelector('dialog[open]')||document.body).appendChild(el);
  el.textContent=msg;el.classList.add('show');
  clearTimeout(toastT);toastT=setTimeout(function(){el.classList.remove('show');},2400);
}

applyLang(lang,true);
initFile();
})();
