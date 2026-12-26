'use strict';
const $=id=>document.getElementById(id), all=s=>Array.from(document.querySelectorAll(s));
const fmt=(x,d=2)=>Number(x).toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d});
const f=x=>Number(x).toFixed(2), pct=x=>f(x*100)+'%',signed=x=>(x>0?'+':'')+fmt(x);
const sum=x=>x.reduce((a,b)=>a+b,0);
const safe=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const makeDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'});
const today=()=>makeDate.format(new Date());
const dayLabel=d=>d.replaceAll('-','.')+'  周'+'日一二三四五六'[new Date(d+'T12:00:00Z').getUTCDay()];
const path={
 print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1',
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',down:'M6 9l6 6 6-6',
 calendar:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1',
 focus:'M3 8V4h5m8 0h5v4M3 16v4h5m8 0h5v-4M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
 check:'M10 4h9v16H4V9m0-4 2 2 4-5M8 13l3 3 5-6',
 calc:'M6 2h12q2 0 2 2v16q0 2-2 2H6q-2 0-2-2V4q0-2 2-2M8 7h8M8 12h.1m3.9 0h.1m3.9 0h.1M8 17h.1m3.9 0h.1m3.9 0h.1',
 reset:'M3 11a9 9 0 1 1 2.6 7.5M3 4v7h6',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
 route:'M3 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0M9 17h6q5 0 5-5V4m-5 5 5-5 3 5M3 6h6m-3-3v6',
 external:'M6 18 18 6M6 6h12v12',chart:'M3 3v18h18M6 16l5-6 4 2 6-8',
 list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5'
};
all('[data-icon]').forEach(el=>el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+path[el.dataset.icon]+'"/></svg>');
let book,report,plan,item,current=0,pick=0,days=40,sample='full',lastDay=today(),page,reviewPromise;
const legend=(id,lines)=>$(id).innerHTML=lines.map(l=>'<span><i style="--line:'+l.color+'"></i>'+l.title+'</span>').join('');
function draw(id,dates,lines,dark=false){
 const box=$(id),w=box.clientWidth,h=box.clientHeight;
 if(!w||!h||dates.length<2)return;
 const values=lines.flatMap(l=>l.data), hi=Math.max(...values),lo=Math.min(...values);
 const margin=(hi-lo)*.09||1,a=lo-margin,b=hi+margin,top=12,base=h-26,end=w-(dark?43:55),start=5;
 const x=i=>start+i*(end-start)/(dates.length-1),y=v=>top+(base-top)*(b-v)/(b-a);
 const color=dark?'#a7c7c1':'#607877',grid=dark?'#ffffff26':'#dee7e4';
 let html='<svg viewBox="0 0 '+w+' '+h+'" aria-hidden="true" font-family="Segoe UI, sans-serif" font-size="11" fill="'+color+'">';
 html+='<defs><linearGradient id="shade'+id+'" x2="0" y2="1"><stop stop-color="'+lines[0].color+'" stop-opacity=".22"/><stop offset="100%" stop-color="'+lines[0].color+'" stop-opacity=".005"/></linearGradient></defs>';
 const levels=dark?3:4;
 for(let j=0;j<=levels;j++){
   const v=a+(b-a)*j/levels,p=y(v);
   html+='<path d="M'+start+' '+p+'H'+end+'" stroke="'+grid+'" stroke-dasharray="3 4"/><text x="'+w+'" y="'+(p+4)+'" text-anchor="end">'+(dark?fmt(v,0):fmt(v,1)+'%')+'</text>';
 }
 const ticks=w<440?3:5;
 for(let j=0;j<=ticks;j++){
   const i=Math.round((dates.length-1)*j/ticks);
   html+='<text x="'+x(i)+'" y="'+(h-4)+'" text-anchor="'+(j===0?'start':j===ticks?'end':'middle')+'">'+dates[i].slice(5).replace('-','/')+'</text>';
 }
 lines.forEach((l,k)=>{
   const points=l.data.map((v,i)=>x(i).toFixed(2)+' '+y(v).toFixed(2)).join('L');
   if(!k)html+='<path fill="url(#shade'+id+')" d="M'+points+'V'+base+'H'+start+'Z"/>';
   html+='<path fill="none" d="M'+points+'" stroke="'+l.color+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="'+(k?1.7:2.4)+'"/>';
   if(!k)html+='<circle cx="'+end+'" cy="'+y(l.data.at(-1))+'" r="7" fill="'+l.color+'" opacity=".20"/><circle cx="'+end+'" cy="'+y(l.data.at(-1))+'" r="3.7" fill="'+l.color+'" stroke="'+(dark?'#17453f':'white')+'" stroke-width="1.5"/>';
 });
 box.innerHTML=html+'<g></g></svg><div class="tip" hidden></div>';
 const mark=box.querySelector('g'),tip=box.querySelector('.tip');
 let index=dates.length-1;
 function point(i){
   index=Math.min(dates.length-1,Math.max(0,i));
   const xp=x(index);
   mark.innerHTML='<path d="M'+xp+' '+top+'V'+base+'" stroke="'+color+'" stroke-dasharray="4 3"/>'+lines.map(l=>'<circle r="4" cx="'+xp+'" cy="'+y(l.data[index])+'" fill="'+l.color+'" stroke="white"/>').join('');
   tip.innerHTML='<b>'+dates[index]+'</b>'+lines.map(l=>l.title+'　'+fmt(l.data[index])+(dark?'':'%')).join('<br>');
   tip.hidden=false;
   tip.style.left=Math.max(0,xp+tip.offsetWidth+10>w?xp-tip.offsetWidth-10:xp+10)+'px';
 }
 box.onpointermove=e=>point(Math.round((e.clientX-box.getBoundingClientRect().left-start)*(dates.length-1)/(end-start)));
 box.onpointerleave=box.onblur=()=>{tip.hidden=true;mark.innerHTML=''};
 box.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();point(index+(e.key==='ArrowRight'?1:-1))}};
}
function activate(nodes,v,attr){
 all(nodes).forEach(b=>{const on=b.dataset[attr]===String(v);b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
}
function indexChart(){
 if(!plan)return;
 const data=book.series.filter(r=>r[0]<=plan.source).slice(-days);
 const lines=[{title:'沪深 300',color:'#7ee7bf',data:data.map(r=>r[1])},{title:'MA20',color:'#ffcb7e',data:data.map(r=>r[2])}];
 activate('#ranges button',days,'days');legend('indexLegend',lines);
 draw('market',data.map(r=>r[0]),lines,true);
}
function archived(){return current!==book.plans.length-1||today()>plan.date||book.version!=='V3.2'||book.error||plan.error}
function showPlan(idx){
 current=idx;plan=book.plans[idx];item=null;
 const old=archived(),latest=idx===book.plans.length-1;
 $('planData').hidden=false;
 $('heading').textContent=old?'历史预案':plan.date===today()?'今日交易预案':'下一交易日预案';
 $('reference').textContent=plan.source+' 收盘数据　·　沪深主板 '+fmt(plan.count,0)+' 只';
 $('date').value=String(idx);$('displayDate').textContent=dayLabel(plan.date);
 $('prev').disabled=idx===0;$('next').disabled=latest;$('newest').hidden=latest;
 $('archive').hidden=!old;$('archive').textContent=latest?'最近一份预案已过期，等待新数据。当前仅供回看，仓位测算已停用。':'正在回看历史预案。当前为只读模式，指数和观察名单均截至当时的收盘日。';
 const data=book.series.filter(r=>r[0]<=plan.source),[,close,ma]=data.at(-1),change=close-data.at(-2)[1];
 $('condition').textContent=plan.weak?'弱势':plan.above?'站上均线':'均线下方';$('condition').className=plan.above?'up':'';
 $('quote').innerHTML=fmt(close)+'<small class="'+(change>0?'red':'')+'">'+(change<0?'↘ ':change>0?'↗ ':'')+signed(change)+'　'+signed(100*change/data.at(-2)[1])+'%</small>';
 $('context').textContent='20 日均线 '+fmt(ma)+'　·　'+(close>=ma?'高出 ':'低于 ')+pct(Math.abs(close/ma-1));
 $('ceiling').textContent=plan.weak?'15%':'35% / 60%';
 $('total').textContent=new Set(plan.items.map(t=>t.code)).size+' 只';
 $('allowed').textContent=plan.above?'突破 / 回踩':'仅放量突破';
 $('pool').textContent=plan.frame.join(' ');
 $('count').textContent=plan.items.length;
 $('picks').innerHTML=plan.items.length<2?'':plan.items.map((t,i)=>'<button data-pick="'+i+'">'+safe(t.name)+' · '+t.mode+'</button>').join('');
 all('#picks button').forEach(b=>b.onclick=()=>selectStock(Number(b.dataset.pick)));
 $('right').hidden=$('confirmation').hidden=old||!plan.items.length;
 $('candidate').style.gridColumn=old||!plan.items.length?'1/-1':'';
 if(plan.items.length)selectStock(0);
 else $('stock').innerHTML='<div class="empty"><b>空仓观察</b>本次没有符合条件的候选，保持现金，等待下一次收盘筛选。</div>';
 indexChart();
}
const modes={B:'放量突破',A:'缩量回踩',C:'旧版 C'};
function selectStock(j){
 pick=j;item=plan.items[j];const s=item,b=s.mode==='B';
 activate('#picks button',j,'pick');
 const levels=[['信号收盘区间',f(s.lower)+' – '+f(s.upper)],['关键位',f(s.key)],['初始失效位',f(s.stop)],['120 日高点',f(s.target)]];
 const rule=b?'前一根收盘不高于 '+f(s.key)+'，本根首次突破该价，收盘不低于当日累计均价，成交量至少为前五根均量的 1.3 倍。已突破过则不再追第二次。':'上一根缩量回踩昨日均价上下 1% 以内，量低于此前五根均量，最近两根低点高于失效位。本根收盘越过前高和关键位，且不低于当日累计均价。';
 $('stock').innerHTML='<div class="flex"><div class="stockName">'+safe(s.name)+'<span class="symbol">'+safe(s.code)+'</span><span class="tag">'+s.mode+' · '+modes[s.mode]+'</span></div><div class="muted">昨收 <b>'+f(s.prev)+'</b></div></div>'+
 '<div class="industry">'+safe(s.theme.replace(/^[A-Z]\d{2}/,''))+'　·　昨日行业广度 '+pct(s.prevwide)+'</div>'+
 '<div class="levels">'+levels.map(([k,v],i)=>'<div class="'+(i?'':'primary')+'">'+k+'<b>'+v+'</b></div>').join('')+'</div>'+
 '<p class="trigger"><b>5 分钟触发条件　</b>'+rule+'</p>'+
 '<p class="small muted">观察时段 10:05–11:25、13:15–14:30。下一根开价须在信号收盘价至其上方 0.5% 内，再检查止损距离和盈亏比。区间仅用于判断信号。</p>'+
 '<div class="refs"><span>行业龙头<b>'+safe(s.leaderName)+'</b><small>'+s.leader+'</small></span><span>容量核心<b>'+safe(s.coreName)+'</b><small>'+s.core+'</small></span><span>市场门槛<b>'+(b?'3 分':'至少 2 分')+'</b></span></div>';
 $('price').value=$('signal').value=f(s.lower);all('#checks input').forEach(e=>e.checked=false);
 for(const k of ['idx','breadth','amt'])$(k).value='';
 calculate();
}
const ru=x=>Math.round((x+1e-8)*100)/100,lot=x=>Math.max(0,100*Math.floor(x/100+1e-9)),num=id=>Number($(id).value);
function size(s,p,a){
 const {nav:n,held:h,group:g,risk:used,price:x,signal:y,idx:i,breadth:br,amt:vr}=a;
 const b=s.mode==='B',ready=[i,br,vr].every(v=>v!==null);
 const score=ready?Number(i>=0)+Number(br>=50)+Number(vr>=1):(b?3:2),strong=score===3&&s.prevwide>=.5;
 const cap=p.weak?.15:strong?.60:.35,r=x*1.013-s.stop,rr=(s.target-1.003*x)/r;
 const reject=error=>({error,ready,score,shares:0});
 if(![n,h,g,used,x,y].every(v=>Number.isFinite(v)&&v>=0&&v<1e15)||n<=0||h>n||g>h||x<=0||y<=0)return reject('请检查账户权益、持仓和报价。同行业持仓不能超过总持仓。');
 if(Math.abs(ru(x)-x)>.00001||Math.abs(ru(y)-y)>.00001)return reject('价格须精确到分。');
 if(y<s.lower-1e-6||y>s.upper+1e-6)return reject('信号收盘价须在 '+f(s.lower)+' 至 '+f(s.upper)+' 元之间。');
 if(x<y-.00001||x>y*1.005+.00001||x>=s.limit||x<=ru(s.prev*.9))return reject('下一根开盘价须为信号价的 100% 至 100.5%，并避开涨跌停。');
 if(!(rr>=2-1e-8&&r>0&&(x-s.stop)/x>=.01-1e-8&&(x-s.stop)/x<=.05+1e-8))return reject('净盈亏比不足 2 或止损距离超出 1% 至 5%。');
 if([i,br,vr].some(v=>v!==null&&!Number.isFinite(v))||(br!==null&&(br<0||br>100))||(vr!==null&&vr<0))return reject('请检查市场数据的取值范围。');
 if((i!==null&&i<=-1.5)||(br!==null&&br<30))return reject('触及市场暂停线，停止新增仓位。');
 if(ready&&score<(b?3:2))return reject('市场评分 '+score+' 分，未达到'+modes[s.mode]+'门槛。');
 if(!b&&!p.above)return reject('指数在均线下方，暂停回踩。');
 const rb=n*.0035*(b?1:.75)*(strong?1:.5);
 const base=lot(Math.min(rb/r,n*(strong?.4:.2)/x,n*.2/x,n*(b?.15:.12)/x,(n-5)/1.003/x));
 const mult=score===3&&!p.weak?3:2,shares=lot(Math.min(base*mult,n*.009/r,(n*.016-used)/r,(cap*n-h)/x,(.25*n-g)/x,.20*n/x,(n-h-5)/1.003/x));
 if(!base||!shares)return reject(!base?'原始风险预算不足一手，不能放大仓位。':'剩余总仓、行业、现金或风险额度不足一手。');
 return {shares,base,r,rr,cap,ready,score};
}
function calculate(){
 if(!item)return;
 const checked=all('#checks input:checked').length;
 $('checked').textContent=checked+' / 5 项';
 const a=Object.fromEntries(all('#plan input[type=number]').map(e=>[e.id,e.validity.badInput?NaN:e.value===''?null:num(e.id)]));
 const q=archived()?{error:'已有更新或预案过期，当前只读。',shares:0}:size(item,plan,a);
 const {error,shares,base,r,rr,cap,ready,score}=q, x=a.price;
 const ok=!error&&ready&&checked===5&&today()===plan.date;
 $('account').textContent=a.held===0&&a.risk===0&&a.group===0?'空仓':'已调整';
 $('calc').className=error?'bad':'';
 $('verdict').className='hint'+(ok?' pass':'');
 $('verdict').textContent=error?'未通过 · '+error:!ready?'还需填写三项市场数据，当前仅做假设测算。':checked!==5?'市场 '+score+' 分，仍有 '+(5-checked)+' 项待核对。':!ok?'预案日尚未到来。条件仅供演示，届时须重新核对。':'手工核对完成，仅作模拟观察。';
 if(error){
   $('calc').innerHTML='<b>模拟股数 0 股</b><br>'+safe(error);
   $('exit').textContent='未满足测算条件，暂无退出预案。';return;
 }
 $('calc').innerHTML='<div class="flex"><b>'+(ok?'手动模拟':'假设测算')+'</b><span>'+(ready?'市场 ':'假设市场 ')+score+' 分 · 总仓上限 '+fmt(cap*100,0)+'%</span></div>'+
 '<div class="flex"><span><strong>'+fmt(shares,0)+'</strong> 股</span><span class="money">¥ '+fmt(shares*x)+'</span></div>'+
 '<div class="cols3"><div>权益占比<b>'+pct(shares*x/a.nav)+'</b></div><div>计划风险（元）<b>'+fmt(shares*r)+'</b></div><div>计划盈亏比<b>'+f(rr)+'</b></div></div>'+
 '基础 '+fmt(base,0)+' 股　·　每股计划风险 '+f(r)+' 元';
 $('exit').innerHTML='<div>初始失效位 <b>'+f(item.stop)+'</b> 元，买入当日仅预警。</div>'+
 '<div>日收盘达到 <b>'+f(Math.ceil((x+r)*100-1e-7)/100)+'</b> 元后，次日保护位上调至 <b>'+f(ru(x*1.003))+'</b> 元。</div>'+
 '<div>'+(shares>=200?'首次止盈参考 <b>'+f(ru(x+1.5*r))+'</b> 元，按规则减 <b>'+lot(shares/2)+'</b> 股。':'仅一手，无法分批止盈。')+'</div>'+
 '<div>参考上限 <b>'+f(item.target)+'</b> 元，最迟于买入后第三个交易日 14:30 按规则退出。</div><p class="small muted">跳空或跌停可能导致实际亏损超出计划风险。保护位不保证扣费后保本。</p>';
}
const strategies=['P','V2','P0'],names={P:'V3.2',V2:'原版 V2',P0:'保留 V2 频率'};
const colors=['#087669','#b9741e','#7472b7'];
function backChart(){
 if(!report)return;const d=report[sample],lines=strategies.map((k,i)=>({title:names[k],color:colors[i],data:d[k].curve}));
 if($('indexToggle').checked)lines.push({title:'沪深 300',color:'#7d9399',data:d.index});
 legend('reviewLegend',lines);draw('backChart',d.days,lines);
}
const money=v=>'<span class="'+(v>0?'gain':v<0?'loss':'')+'">'+signed(v)+'</span>';
function row(cells){return '<tr>'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>'}
function showReview(){
 const d=report[sample],test=report.test;
 $('reviewData').hidden=false;
 activate('#samples button',sample,'sample');
 $('period').textContent=d.days[0]+' 至 '+d.days.at(-1)+'　·　'+d.days.length+' 个交易日　·　初始模拟资金 10 万元';
 $('metrics').innerHTML=strategies.map(k=>{
   const v=d[k];return row([names[k],v.n+' 笔',pct(v.wr),v.ratio==null?'—':f(v.ratio),money(v.ret*100)+'%',pct(v.mdd),pct(v.exposure),money(v.net)]);
 }).join('');
 $('basis').textContent='同期沪深 300 '+signed(d.P.benchmark*100)+'%。每笔买卖单边费用按 0.15% 计，最低 5 元。盈亏比为平均盈利额除以平均亏损额的绝对值，回撤与平均仓位均按每日收盘计。各段独立以空仓起步，最后三个交易日不新开仓，分段结果不可直接相加。';
 const lost=test.V2.trades.filter(t=>t.mode==='A'),b=test.V2.trades.filter(t=>t.mode==='B');
 const top=Math.max(...test.P.trades.map(t=>t.net));
 $('analysis').innerHTML='<p>后四个月沪深 300 下跌 '+pct(-test.P.benchmark)+'。原版 V2 的 '+lost.length+' 笔缩量回踩只有 '+lost.filter(t=>t.net>0).length+' 笔盈利，合计亏损 <b>'+fmt(-sum(lost.map(t=>t.net)))+' 元</b>。'+b.length+' 笔放量突破合计盈利 '+fmt(sum(b.map(t=>t.net)))+' 元，未能抵消回踩的亏损。</p>'+
 '<p>V3.2 在指数低于 20 日均线时暂停回踩，并加强突破确认。后段只成交 <b>'+test.P.n+' 笔</b>，合计净赚 '+fmt(test.P.net)+' 元。若只扣除最大一笔盈利、不重排其他交易，结果为 <b>'+signed(test.P.net-top)+' 元</b>。规则调整用过同一段行情，尚未获得独立样本验证。</p>';
 backChart();showTrades();
}
function filtered(){
 const val=$('tradeFilter').value;
 return report[sample][$('strategy').value].trades.filter(t=>val==='all'||(val==='win'?t.net>0:t.net<0));
}
function showTrades(){
 const t=filtered();
 $('summary').textContent=names[$('strategy').value]+'　·　'+t.length+' 笔　·　净盈亏 '+signed(sum(t.map(x=>x.net)))+' 元';
 $('trades').innerHTML=t.slice().reverse().map(x=>row([safe(x.name)+' '+x.code,x.day+' '+x.time,modes[x.mode],x.qty,f(x.price),x.end,f(x.exitavg),money(x.net),money(x.pct*100)+'%'])).join('')||'<tr><td colspan="9">本次筛选没有交易。</td></tr>';
 $('download').disabled=!t.length;
}
function download(){
 const rows=[['股票','代码','信号日','时刻','形态','股数','入场价','退出日','退出均价','净盈亏元','收益率'],...filtered().map(x=>[x.name,x.code,x.day,x.time,modes[x.mode],x.qty,f(x.price),x.end,f(x.exitavg),f(x.net),pct(x.pct)])];
 const csv=rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='模拟回测_'+sample+'_'+$('strategy').value+'_'+$('tradeFilter').value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
const rules=[
 ['盘后筛选行业与个股','以固定的 3,029 只沪深主板股票为研究范围，按期初行业分组。每组至少 10 只有效股票，近三日等权涨幅须超过沪深 300。昨日上涨且收盘不低于成交均价的股票占比至少 35%。','从有合格标的的领先行业中选前三个，每行业最多三只。重点考察近三日平均成交额位于行业前 20% 的股票。昨日成交额至少 5 亿元，三日涨幅不低于行业且不超过 12%，昨收不低于五日均线和再前一日低点，不超过昨日均价的 103%。还需通过空间、交易状态及近期除权检查。'],
 ['先看指数，再核对分时环境','沪深 300 收盘低于 20 日均线时，暂停 A 类回踩。若均线同时低于五个交易日前的均线，进入弱势状态，总仓上限降至 15%。','指数涨幅代理按沪深 300 开盘相对昨收的倍率，乘以 510300 当前价相对开盘的倍率，再减一。指数非负、样本上涨占比至少 50%、同刻累计成交额比至少 1，各计一分。指数不高于 −1.5% 或上涨占比低于 30% 时暂停。固定样本和同刻可比样本各至少 36 只。'],
 ['两种入场形态','<b>B · 放量突破</b>　市场须满 3 分。前一根收盘不高于前五日最高价，本根首次突破，收盘不低于累计均价，成交量至少为前五根均量的 1.3 倍。','<b>A · 缩量回踩</b>　市场至少 2 分。上一根缩量回踩昨日均价上下 1% 以内，成交量低于此前五根均量。最近两根低点均高于失效位，本根收盘越过上一根高点和关键位，且不低于当日累计均价。','只在 10:05–11:25、13:15–14:30 的五分钟收线时点判断。两只行业参照股不得同时跌破各自昨低，至少一只不同于拟买股票的参照股同时不低于当日累计均价与昨收的 99.5%。同刻优先容量核心，再比较相对强弱、盈亏比、成交额和代码。下一根开价须在信号价至其上方 0.5% 内，避开涨跌停。'],
 ['仓位与组合风险','每股风险 R 等于模拟买价 × 1.013 减初始失效位。买价与失效位的距离须为买价的 1% 至 5%，历史目标扣除买价的 1.003 倍后须至少为 2R。','先用权益的 0.35% 计算基础风险预算。A 类乘以 0.75，未同时满足市场 3 分和昨日行业广度至少 50% 时再减半。基础股数受 B 类 15%、A 类 12% 资金上限等限制，向下取整至 100 股，不足一手即放弃。','非弱势且市场满分时以基础股数的 3 倍测算，其他情况为 2 倍。再检查单笔风险 0.9%、组合风险 1.6%、单股 20%、单行业 25% 和现金余额。非弱势时，市场满分且昨日行业广度至少 50% 才允许总仓上限 60%，否则为 35%。','不加仓同一股票。同时最多持有两只，每日最多新开一只。当天净值回落至上日收盘的 99% 或日内连续亏损两笔后停止新开仓。'],
 ['止损、分批止盈与退出','买入日只预警，从下一交易日起执行退出。开盘越过止损按开价处理，跌停或无量则延后。任一参照股在五分钟收线跌破入场前一日低点，下一根开盘退出。','首先触及 1.5R 且至少持有 200 股时减半，向下取整到整手。龙头放量开板若先发生则按规则先减仓，二者不重复。日收盘盈利达到 1R 后，次日保护位上调到买价的 1.003 倍。剩余仓位触及历史目标、保护位或到买入后第三个交易日 14:30 时退出。跳空、流动性不足和连续跌停可能放大损失。'],
 ['数据与使用边界','历史行情来自通达信与 BaoStock，盘后更新使用腾讯公开行情。采用固定股票池和行业分组，未动态纳入后续新股和行业调整，成交量精度、停复牌及除权处理均会影响模拟结果。','预案按北京时间标注。每天 19:30 由本地任务尝试更新，依赖设备及网络正常运行。以页面实际收盘日及适用日期为准。回测为固定研究样本，未随每日预案滚动重算。','页面没有实时行情、证券账户或委托接口。输入仅用于本页临时演算，不保存个人资金和持仓。策略在同一年内多次调整，样本小、平均仓位低，尚需新的行情验证。']]
$('ruleBody').innerHTML=rules.map(([name,...list],i)=>'<article><h2><span>0'+(i+1)+'</span>'+name+'</h2>'+list.map(txt=>'<p>'+txt+'</p>').join('')+'</article>').join('');
$('date').onchange=()=>showPlan(Number($('date').value));
$('prev').onclick=()=>showPlan(current-1);$('next').onclick=()=>showPlan(current+1);$('newest').onclick=()=>showPlan(book.plans.length-1);
$('reset').onclick=()=>{$('nav').value=100000;for(const k of ['held','group','risk'])$(k).value=0;selectStock(pick)};
all('#plan input').forEach(e=>e.oninput=calculate);
all('#ranges button').forEach(el=>el.onclick=()=>{days=Number(el.dataset.days);indexChart()});
all('#samples button').forEach(el=>el.onclick=()=>{sample=el.dataset.sample;if(report)showReview()});
$('print').onclick=()=>window.print();$('strategy').onchange=$('tradeFilter').onchange=showTrades;$('download').onclick=download;$('indexToggle').onchange=backChart;
async function readFile(name){
 const res=await fetch('data/'+name+'.json',{cache:'no-store'});
 if(!res.ok)throw Error('数据暂不可用');
 return await res.json();
}
function validate(d){
 if(!d||d.error||d.version!=='V3.2'||!d.plans?.length||!d.series?.length)throw Error('bad version');
 const iso=x=>/^\d{4}-\d\d-\d\d$/.test(x);
 if(d.series.some(r=>!iso(r[0])||!Number.isFinite(r[1])||!Number.isFinite(r[2])))throw Error('bad series');
 d.plans.forEach((p,j)=>{
   if(p.error||!iso(p.date)||!iso(p.source)||p.source>=p.date||(j&&d.plans[j-1].date>=p.date)||!Array.isArray(p.items)||p.frame.length!==48||d.series.findIndex(s=>s[0]===p.source)<1)throw Error('bad session');
   p.items.forEach(s=>{
     if(!['A','B'].includes(s.mode)||!['code','leader','core'].every(k=>/^\d{6}$/.test(s[k]))||!['target','lower','upper','stop','prev','limit','prevwide','key'].every(k=>Number.isFinite(s[k])&&s[k]>0)||s.upper<s.lower||s.stop>=s.lower)throw Error('bad candidate');
   });
 });return d;
}
let loading=false,lastLoad=0;
async function loadPlan(){
 if(loading)return;
 loading=true;lastLoad=Date.now();
 try{
   const data=validate(await readFile('plans')),before=book;
   if(!before||JSON.stringify(before)!==JSON.stringify(data)){
     book=data;
     $('date').innerHTML=data.plans.map((p,i)=>'<option value="'+i+'">'+dayLabel(p.date)+'</option>').reverse().join('');
     showPlan(data.plans.length-1);
   }else indexChart();
   if(page==='plan')$('notice').hidden=true;
 }catch(e){
   book=plan=item=null;$('planData').hidden=true;$('reference').textContent='暂无可用数据';
   if(page==='plan')errorNotice('预案未能通过加载或完整性检查，测算已暂停。请刷新重试。');
 }finally{loading=false;all('.datebar button,.datebar select').forEach(e=>{if(!book)e.disabled=true;else if(e.id==='date')e.disabled=false})}
}
function errorNotice(msg){$('notice').textContent=msg;$('notice').hidden=false}
async function route(){
 page=location.hash==='#review'?'review':location.hash==='#rules'?'rules':'plan';
 all('main>section').forEach(el=>el.hidden=el.id!==page);
 all('nav a').forEach(a=>{if(a.hash==='#'+page){a.setAttribute('aria-current','page');document.title='来去由心 · '+a.textContent}else a.removeAttribute('aria-current')});
 $('notice').hidden=true;window.scrollTo(0,0);
 if(page==='plan'){
   if(!book||Date.now()-lastLoad>300000)await loadPlan();
   else indexChart();
 }else if(page==='review'){
   try{
     if(!report){reviewPromise??=readFile('review');report=await reviewPromise}
     if(page==='review')showReview();
   }catch(e){reviewPromise=null;if(page==='review')errorNotice('回测数据未能载入，请刷新重试。')}
 }
}
function refresh(){
 if(lastDay!==today()){
   lastDay=today();if(book)showPlan(current);
 }
 if(page==='plan'&&!document.hidden&&Date.now()-lastLoad>300000)loadPlan();
}
const resize=new ResizeObserver(()=>{if(page==='plan')indexChart();if(page==='review')backChart()});
resize.observe($('market'));resize.observe($('backChart'));
window.addEventListener('hashchange',route);window.addEventListener('focus',refresh);
document.addEventListener('visibilitychange',refresh);setInterval(refresh,30000);
route();
