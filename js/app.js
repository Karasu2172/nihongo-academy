(()=>{'use strict';
const D=window.DATA,KEY='nihongo-academy-v1';
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const parse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const today=()=>fmt(new Date()),addDays=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return fmt(d)},diff=(a,b)=>Math.round((parse(a)-parse(b))/864e5);
const sh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const blank=()=>({v:1,xp:0,awards:{},days:{},done:{},results:{},srs:{},stats:{},errs:{},ach:{},hist:[],last:null,rate:0.85,best:{},rev:{},shadow:{},practice:{scenes:{},listening:{attempts:0,best:null,lastScore:null,lastAt:null}}});
let TAB='home',S=blank(),V={type:'tab',tab:'home'},L=null,Q=null;
const load=()=>{try{const r=JSON.parse(localStorage.getItem(KEY));if(r&&r.v===1)return Object.assign(blank(),r)}catch(e){}return blank()};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('無法儲存（儲存空間被禁止或已滿）')}};
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),3200)};
const day=()=>S.days[today()]||(S.days[today()]={sec:0,acts:0});
const act=()=>{day().acts++;save()};
function award(key,xp,label){if(S.awards[key])return false;S.awards[key]=xp;S.xp+=xp;save();toast('+'+xp+' XP　'+label);return true}
const lvl=()=>Math.floor(Math.sqrt(S.xp/50))+1;
function streak(){let n=0,d=today();const ok=x=>{const r=S.days[x];return r&&(r.sec>=60||r.acts>0)};if(!ok(d))d=addDays(d,-1);while(ok(d)){n++;d=addDays(d,-1)}return n}
const totalSec=()=>Object.values(S.days).reduce((a,b)=>a+b.sec,0);
const mastered=()=>Object.entries(S.srs).filter(([k,v])=>k[0]!=='q'&&v.box>=4).length;
// ---- 語音
let voices=[];const loadV=()=>{try{voices=speechSynthesis.getVoices().filter(v=>/^ja/i.test(v.lang))}catch(e){}};
if('speechSynthesis' in window){loadV();speechSynthesis.onvoiceschanged=loadV}
function say(t){if(!('speechSynthesis' in window)){toast('此瀏覽器不支援語音播放');return}
loadV();speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';if(voices[0])u.voice=voices[0];u.rate=S.rate;speechSynthesis.speak(u);
if(!voices[0])toast('偵測不到日文語音，可能沒有聲音。iPhone：設定›輔助使用›朗讀內容›聲音›日文，下載語音')}
// ---- 間隔複習
const IV=[0,1,3,7,14,30];
const srsAdd=id=>{if(!S.srs[id])S.srs[id]={box:0,due:today(),n:0,w:0}};
function srsRes(id,ok){srsAdd(id);const r=S.srs[id];r.n++;if(ok)r.box=Math.min(5,r.box+1);else{r.w++;r.box=Math.max(0,r.box-2)}r.due=ok?addDays(today(),IV[r.box]):today()}
const dueIds=()=>Object.keys(S.srs).filter(k=>S.srs[k].due<=today());
function vq(v){const o=sh([v,...sh(D.vocab.filter(x=>x.id!==v.id)).slice(0,3)]),k=Math.random()*3|0;
const m=(q,key,s)=>({t:s?'listen':'mc',q,say:s,opts:o.map(x=>x[key]),a:o.indexOf(v),skill:s?'listen':'vocab',why:v.jp+'（'+v.kana+'）＝'+v.zh,_id:v.id});
return k==0?m('「'+v.jp+'」的意思是？','zh'):k==1?m('「'+v.zh+'」的日文是？','jp'):m('聽音，選出意思','zh',v.kana)}
function reviewQs(ids){return ids.map(id=>{if(id[0]==='q'){const[,l,i]=id.split(':');const q=D.lessons[l]&&D.lessons[l].quiz[+i];return q&&Object.assign({},q,{_id:id})}const v=D.vocab.find(x=>x.id===id);return v&&vq(v)}).filter(Boolean)}
// ---- 評分
const norm=s=>String(s||'').normalize('NFKC').replace(/[\s、。，．,.！？!?　]/g,'').toLowerCase();
function grade(q,a){switch(q.t){case'mc':case'listen':case'tf':return a===q.a;case'multi':return Array.isArray(a)&&a.length===q.a.length&&q.a.every(x=>a.includes(x));case'input':return q.ok.map(norm).includes(norm(a));case'order':return Array.isArray(a)&&[q.a,...(q.alts||[])].some(x=>x.join('|')===a.join('|'));case'match':return Array.isArray(a)&&q.pairs.every((p,i)=>a[i]===p[1])}return false}
function ansText(q,a){if(a==null||a==='')return'（未作答）';switch(q.t){case'mc':case'listen':return q.opts[a];case'multi':return a.map(i=>q.opts[i]).join('、');case'tf':return a?'正確':'錯誤';case'order':return a.join(' ');case'match':return q.pairs.map((p,i)=>p[0]+'→'+(a[i]||'?')).join('、');default:return a}}
const corrText=q=>q.t=='tf'?(q.a?'正確':'錯誤'):q.t=='input'?q.ok[0]:q.t=='order'?q.a.join(' '):q.t=='match'?q.pairs.map(p=>p.join('→')).join('、'):q.t=='multi'?q.a.map(i=>q.opts[i]).join('、'):q.opts[q.a];
window.__NA={grade,norm,buildComprehensiveQuiz};
const TN={mc:'單選',multi:'多選',tf:'是非',input:'輸入作答',order:'排列句子',match:'配對',listen:'聽力選擇'};
// ---- 測驗
function startQuiz(qs,title,onEnd,done,lessonCtx){Q={qs,i:0,ans:[],title,onEnd,done,lessonCtx};V={type:'quiz'};enterQ();render()}
function enterQ(){const q=Q.qs[Q.i];Q.cur=null;Q.perm=null;if(['mc','listen','multi'].includes(q.t))Q.perm=sh(q.opts.map((_,i)=>i));if(q.t=='multi')Q.cur=[];if(q.t=='order'){Q.cur=[];Q.pool=sh(q.tiles)}if(q.t=='match'){Q.cur=q.pairs.map(()=>'');Q.perm=sh(q.pairs.map(p=>p[1]))}}
function ready(){const q=Q.qs[Q.i],c=Q.cur;return q.t=='multi'?c.length>0:q.t=='order'?c.length==q.tiles.length:q.t=='match'?c.every(x=>x):q.t=='input'?!!(c&&c.trim()):c!==null}
function quizV(){const q=Q.qs[Q.i],n=Q.qs.length,c=Q.cur;
let h=`<div class="top"><button type="button" class="ghost na-icon-button" data-act="qquit" aria-label="離開測驗"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button><div class="bar"><i style="width:${Q.i/n*100}%"></i></div><span class="mut">${Q.i+1}/${n}</span></div><div class="card"><span class="qtype">${TN[q.t]}</span><h2>${esc(q.q)}</h2>`;
if(q.say)h+=`<button class="btn" data-say="${q.say}">${soundIcon} 播放（可重複）</button>`;
if(q.t=='mc'||q.t=='listen')h+=Q.perm.map(i=>`<button class="opt ${c===i?'sel':''}" data-act="pick" data-k="${i}">${esc(q.opts[i])}</button>`).join('');
if(q.t=='multi')h+=Q.perm.map(i=>`<button class="opt ${c.includes(i)?'sel':''}" data-act="pick" data-k="${i}">${c.includes(i)?'已選':'選取'} ${esc(q.opts[i])}</button>`).join('');
if(q.t=='tf')h+=[true,false].map(b=>`<button class="opt ${c===b?'sel':''}" data-act="pick" data-k="${b}">${b?'正確':'錯誤'}</button>`).join('');
if(q.t=='input')h+=`<input type="text" id="qi" value="${esc(c||'')}" autocomplete="off" autocapitalize="off" placeholder="輸入答案">`;
if(q.t=='order')h+=`<div class="ans">${c.map((t,i)=>`<button class="opt tile" data-act="untile" data-i="${i}">${esc(t)}</button>`).join('')}</div><div>${Q.pool.filter(t=>!c.includes(t)).map(t=>`<button class="opt tile" data-act="tile" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
if(q.t=='match')h+=q.pairs.map((p,i)=>`<div class="row" style="margin:8px 0"><b style="min-width:70px;font-size:20px">${esc(p[0])}</b><select data-m="${i}"><option value="">選擇…</option>${Q.perm.map(r=>`<option ${c[i]===r?'selected':''}>${esc(r)}</option>`).join('')}</select></div>`).join('');
h+=`<p class="mut">先全部作答，完成後統一批改並說明原因。</p></div><button class="btn full" id="qn" data-act="qnext" ${ready()?'':'disabled'}>${Q.i==n-1?'完成並批改':'下一題'}</button>`;return '<div class="ef-assessment">'+h+'</div>'}
function finishQuiz(){const res=Q.qs.map((q,i)=>({q,a:Q.ans[i],ok:grade(q,Q.ans[i]),i}));
res.forEach(r=>{const s=r.q.skill||'grammar',st=S.stats[s]||(S.stats[s]={c:0,t:0});st.t++;if(r.ok)st.c++;else{const k=r.q.tag||s;S.errs[k]=(S.errs[k]||0)+1}});
act();const extra=Q.onEnd?Q.onEnd(res):'';checkAch();save();V={type:'result',res,title:Q.title,extra,done:Q.done};Q=null;render()}
function resultV(){const r=V.res,c=r.filter(x=>x.ok).length,w=r.filter(x=>!x.ok);
let h=`<h1>${esc(V.title)}</h1><div class="card row sp"><div><b style="font-size:34px">${Math.round(c/r.length*100)}%</b><div class="mut">答對 ${c} / ${r.length}</div></div><div class="mut">${w.length?'下方是錯題與原因':'全部答對！'}</div></div>${V.extra||''}`;
w.forEach(x=>{h+=`<div class="card"><span class="tag">${TN[x.q.t]}</span><p><b>${esc(x.q.q)}</b></p><p class="bad">你的答案：${esc(ansText(x.q,x.a))}</p><p class="good">正確答案：${esc(corrText(x.q))}</p><p class="mut">原因：${esc(x.q.why||'')}</p></div>`});
return '<div class="ef-results">'+h+`<button class="btn full" data-act="resdone">完成</button></div>`}
// ---- 課程
function startLesson(id,resume){const l=S.last&&resume?S.last:null;L={id,stage:l?l.stage:0,max:l?l.max:0,elapsed:l?l.elapsed:0,zh:false,flip:l?l.flip:[],sz:{}};V={type:'lesson'};render()}
const tm=()=>{const f=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');return f(L.elapsed)+' / 30:00'};
const vl=z=>z.vocab.map(id=>D.vocab.find(v=>v.id===id));
const unlocked=id=>{const key=String(id),isN1=key.startsWith('n1_'),isN2=key.startsWith('n2_'),isN3=key.startsWith('n3_'),isN4=key.startsWith('n4_');const order=isN1?(D.orderN1||[]):isN2?(D.orderN2||[]):isN3?(D.orderN3||[]):isN4?(D.orderN4||[]):D.order;const i=order.indexOf(id);if(i<0)return true;if(i===0&&isN4)return D.order.every(x=>!!S.done[x]);if(i===0&&isN3)return (D.orderN4||[]).every(x=>!!S.done[x]);if(i===0&&isN2)return (D.orderN3||[]).every(x=>!!S.done[x]);if(i===0&&isN1)return (D.orderN2||[]).every(x=>!!S.done[x]);return i===0||!!S.done[order[i-1]]};
const learned=()=>D.vocab.filter(v=>S.srs[v.id]);
const soundIcon='<svg class="na-sound-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6l-5 4H4z"/><path d="M16 9a5 5 0 0 1 0 6M18.5 6.5a8.5 8.5 0 0 1 0 11"/></svg>';
const pageIndex=n=>'<span class="na-page-index"><b>'+String(n).padStart(2,'0')+'</b><i>/</i><span>06</span></span>';
const sbtn=t=>`<button class="spk" data-say="${t}" aria-label="播放日語發音">${soundIcon}</button>`;
function lessonV(){const z=D.lessons[L.id],st=L.stage,N=['情境輸入','單字與聽音','文法教學','跟讀與輸出','測驗與總結'],M=[8,6,6,6,4];
let h=`<div class="top"><button type="button" class="ghost na-pause-button" data-act="pause" aria-label="暫停課程"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg><span>暫停</span></button><b>${esc(z.title.split('：')[0])}</b><span id="tm" class="mut">${tm()}</span></div><div class="steps">${N.map((n,i)=>`<button class="step ${i==st?'on':''} ${i<L.max?'ok':''}" data-act="stage" data-i="${i}" ${i>L.max?'disabled':''}><s>${i+1}</s>${n}<small>${M[i]} 分</small></button>`).join('')}</div>`;
h+=[s0,s1,s2,s3,s4][st](z);
return '<div class="ef-learning">'+h+`<div class="foot">${st>0?'<button class="btn ghost" data-act="prev">← 上一階段</button>':''}${st<4?'<button class="btn" data-act="next">下一階段 →</button>':''}</div></div>`}
const s0=z=>`<div class="card"><h3>${z.sceneTitle}</h3><p class="mut">先聽、先猜，再看中文。</p>${z.scene.map((l,i)=>`<div class="bub ${i%2?'b':'a'}">${sbtn(l.kana)}<div><div class="jp">${esc(l.jp)}</div><div class="kana">${l.kana}</div><div class="zh ${L.zh?'':'hid'}">${l.zh}</div></div></div>`).join('')}<button class="btn ghost sm" data-act="zh">${L.zh?'隱藏':'顯示'}中文</button></div>
<div class="card"><h3>${z.formTitle}</h3><div class="f2">${z.forms.map(f=>`<div class="fc ${f.c}"><span class="mut">${f.k}</span><div class="jp">${f.jp}</div><div class="kana">${f.kana}</div><div class="ro">${f.ro?esc(f.ro)+'・':''}${esc(f.zh)}</div><div class="mut">${f.how}</div>${sbtn(f.kana)}</div>`).join('')}</div><p class="mut">${z.formNote}</p></div>`;
const s1=z=>`<div class="card"><h3>單字與聽音</h3><p class="mut">先想意思，再點卡片翻面。已翻 <b id="fc">${L.flip.length}</b>/${z.vocab.length}</p><div class="vgrid">${vl(z).map((v,i)=>`<div class="vc ${L.flip.includes(i)?'on':''}" data-act="flip" data-i="${i}"><div class="f"><div class="jp">${v.jp}</div><div class="mut">點一下看答案</div></div><div class="b"><b>${v.zh}</b><div class="kana">${v.kana}</div><div class="ro">${v.ro?esc(v.ro)+'・':''}${esc(v.cat)}</div><div class="exs">${v.ex}<br>${v.exzh}</div></div>${sbtn(v.kana)}</div>`).join('')}</div></div>`;
const s2=z=>`<div class="card"><h3>句子結構</h3>${z.sentences.map(s=>`<div style="margin:10px 0 16px"><div class="row">${sbtn(s.kana)}<div>${s.parts.map(p=>`<span class="chip ${p[2]}">${p[0]}<small>${p[1]}</small></span>`).join('')}</div></div><div class="kana">${s.kana}</div>${s.ro?`<div class="ro">${esc(s.ro)}</div>`:''}<div>${s.zh}</div></div>`).join('')}${z.reading?`<div class="card"><h3>${esc(z.reading.title)}</h3><div class="jp" style="line-height:1.9">${esc(z.reading.jp)}</div><div class="kana" style="line-height:1.9;margin-top:8px">${esc(z.reading.kana)}</div><p class="mut" style="margin-top:10px">${esc(z.reading.zh)}</p></div>`:'' }<p class="mut">${z.timeNote}</p></div>
<div class="card"><h3>${esc(z.wrongTitle||'常見錯誤')}</h3>${z.wrong.map(w=>`<p><span class="bad">錯誤：${w[0]}</span> → <span class="good">正確：${w[1]}</span><br><span class="mut">${w[2]}</span></p>`).join('')}</div>
<div class="card"><h3>${z.tblTitle}</h3><table>${z.classes.map(c=>`<tr><td><b>${c[0]}</b></td><td>${c[1]}<br><span class="mut">${c[2]}</span></td></tr>`).join('')}</table><p class="mut">${z.classNote}</p></div>${(z.extra||[]).map(x=>`<div class="card"><h3>${x[0]}</h3><table>${x[1].map(r=>`<tr><td><b>${r[0]}</b></td><td>${r[1]}<br><span class="mut">${r[2]}</span></td></tr>`).join('')}</table>${x[2]?`<p class="mut">${x[2]}</p>`:''}</div>`).join('')}`;
const s3=z=>`<div class="card"><h3>跟讀與輸出</h3><p class="mut">1 聽原音 → 2 看日文 → 3 隱藏中文再聽 → 4 出聲跟讀 → 5 自我評估。本 App 無法評分發音，以你的自我評估為準。</p>${z.sentences.map((s,i)=>{const r=S.shadow[z.id+i];return`<div class="card"><div class="row">${sbtn(s.kana)}<div class="jp">${s.jp}</div></div><div class="zh ${L.sz[i]?'':'hid'}">${s.zh}</div><div class="row" style="margin-top:8px;flex-wrap:wrap"><button class="btn ghost sm" data-act="szh" data-i="${i}">${L.sz[i]?'隱藏':'顯示'}中文</button><button class="btn sm" data-act="rate" data-i="${i}" data-v="ok">我跟讀了</button><button class="btn ghost sm" data-act="rate" data-i="${i}" data-v="redo">要重練</button></div><div class="mut">${r=='ok'?'已標記：可以':r=='redo'?'已標記：需要重練':'尚未自評'}</div></div>`}).join('')}</div>`;
const s4=z=>{const r=S.results[z.id],types=String(z.id).startsWith('b')?'混合題型（單選與輸入）':'混合題型（含聽力、輸入、排列）';return`<div class="card"><h3>測驗與總結</h3><p>${z.quiz.length} 題・${types}。先全部作答，再統一批改。</p>${r?`<p class="mut">上次：${r.c}/${r.t}　${r.pass?'已通過':'未通過'}</p>`:''}<button class="btn full" data-act="startq">開始測驗</button></div><div class="card"><h3>本堂重點</h3>${z.summary.map(s=>`<p>・${s}</p>`).join('')}</div>`};
const nextMsg=id=>{const key=String(id);if(key.startsWith('b'))return'本堂入門課程已完成。入門與 JLPT N5 是獨立學習路線，可依自己的進度選擇。';const level=key.startsWith('n1_')?'N1':key.startsWith('n2_')?'N2':key.startsWith('n3_')?'N3':key.startsWith('n4_')?'N4':'N5';const order=level==='N1'?(D.orderN1||[]):level==='N2'?(D.orderN2||[]):level==='N3'?(D.orderN3||[]):level==='N4'?(D.orderN4||[]):D.order;const next=order[order.indexOf(key)+1];return next?'下一堂「'+D.lessons[next].title.split('：')[1]+'」已解鎖。':'已完成目前所有 '+level+' 課程。可透過複習與挑戰鞏固已學內容。'};
function lessonQuizEnd(res){const z=D.lessons[L.id],f={};res.forEach(r=>(r.q.form||[]).forEach(k=>{const o=f[k]||(f[k]={c:0,t:0});o.t++;if(r.ok)o.c++}));
const c=res.filter(r=>r.ok).length,t=res.length,pass=c/t>=.75&&Object.values(f).every(o=>o.c/o.t>=.5);
S.results[z.id]={c,t,pass,date:today(),f};S.hist.unshift({id:z.id,title:z.title,date:today(),c,t});S.hist=S.hist.slice(0,30);
res.forEach(r=>{if(!r.ok)srsAdd('q:'+z.id+':'+r.i)});
if(pass){S.done[z.id]=today();award('quiz:'+z.id,20,'通過測驗');award('lesson:'+z.id,50,'完成課程')}
let h=`<div class="card"><h3>各考核項目掌握度</h3>${Object.keys(f).map(k=>{const o=f[k]||{c:0,t:0};return`<p><span class="na-result-mark ${o.c==o.t?'is-good':o.c/o.t>=.5?'is-mid':'is-bad'}"></span>${k}　${o.c}/${o.t}</p>`}).join('')}</div>`;
h+=pass?`<div class="card"><h3>通過</h3><p>已完成本課。答錯的題目已加入複習。${nextMsg(z.id)}</p></div>`:`<div class="card"><h3>尚未解鎖</h3><p>需要總正確率 75% 以上，且每個考核項目各至少答對一半。請回到階段 3「文法教學」複習錯題，再重考。</p></div>`;
return h+`<div class="card"><h3>複習排程</h3><p class="mut">單字已排入今天複習；之後依 當天→1→3→7→14→30 天。答錯會縮短間隔。</p></div>`}
// ---- 頁面
const ring=(p,a,b)=>`<div class="ring"><svg width="104" height="104"><circle cx="52" cy="52" r="44" fill="none" stroke="#26263f" stroke-width="9"/><circle cx="52" cy="52" r="44" fill="none" stroke="#9d8fff" stroke-width="9" stroke-linecap="round" stroke-dasharray="${p*276.5} 276.5"/></svg><div><b>${a}</b>${b}</div></div>`;
const mins=s=>Math.floor(s/60);
function lastDays(n){const o=[];for(let i=n-1;i>=0;i--){const d=addDays(today(),-i);o.push([d,(S.days[d]||{sec:0}).sec])}return o}
function bars(a){const m=Math.max(60,...a.map(x=>x[1]));return`<div class="bars">${a.map(x=>`<div><i style="height:${x[1]/m*70}px"></i>${mins(x[1])}'<br>${x[0].slice(8)}日</div>`).join('')}</div>`}

function home(){
  const sec=day().sec;
  const due=dueIds().length;
  const progress=Math.min(1,sec/1800);
  const percent=Math.round(progress*100);
  const current=S.last&&D.lessons[S.last.id]?D.lessons[S.last.id]:null;

  let rec='';
  if(current){
    rec=`
      <div class="ef-mission-panel">
        <div class="ef-kicker">CONTINUE LEARNING / 繼續學習</div>
        <div class="ef-mission-title">${esc(current.title)}</div>
        <div class="ef-mission-meta">
          上次進度　階段 ${Number(S.last.stage||0)+1} / 5
        </div>
        <button class="btn full" data-act="resume">
          繼續學習 <span>→</span>
        </button>
      </div>`;
  }else{
    const next=D.order.find(id=>!S.done[id]);
    const nextN4=(D.orderN4||[]).find(id=>!S.done[id]);
    const nextN3=(D.orderN3||[]).find(id=>!S.done[id]);
    const nextN2=(D.orderN2||[]).find(id=>!S.done[id]);
    const nextN1=(D.orderN1||[]).find(id=>!S.done[id]);
    const beginnerNext=D.curriculum.flatMap(s=>s.units.flatMap(u=>u.lessons))
      .find(item=>item&&item.id&&item.id.startsWith('b')&&!S.done[item.id]);
    const nextId=next||nextN4||nextN3||nextN2||nextN1||(beginnerNext&&beginnerNext.id);
    if(nextId&&D.lessons[nextId]){
      const isN5=nextId.startsWith('g');
      const isN4=nextId.startsWith('n4_');
      const isN3=nextId.startsWith('n3_');
      const isN2=nextId.startsWith('n2_');
      const isN1=nextId.startsWith('n1_');
      rec=`
        <div class="ef-mission-panel">
          <div class="ef-kicker">RECOMMENDED OPERATION / 今日課程</div>
          <div class="ef-mission-title">${esc(D.lessons[nextId].title)}</div>
          <div class="ef-mission-meta">${isN5?'N5 課程':isN4?'N4 課程':isN3?'N3 課程':isN2?'N2 課程':isN1?'N1 課程':'入門課程'} · 建議學習 30 分鐘</div>
          <button class="btn full" data-act="start" data-id="${nextId}">
            開始課程 <span>→</span>
          </button>
        </div>`;
    }else{
      rec=`
        <div class="ef-mission-panel">
          <div class="ef-kicker">DAILY OPERATION / 今日任務</div>
          <div class="ef-mission-title">目前所有課程已完成</div>
          <div class="ef-mission-meta">繼續複習，鞏固已學內容。</div>
          <button class="btn full" data-act="tab" data-t="review">
            前往複習 <span>→</span>
          </button>
        </div>`;
    }
  }

  const hist=S.hist.slice(0,3);
  const beginnerOrder=Object.keys(D.lessons).filter(id=>id.startsWith('b')).sort();
  const n5Order=(D.order||[]).filter(id=>id.startsWith('g'));
  const n4Order=(D.orderN4||[]).filter(id=>id.startsWith('n4_'));
  const n3Order=(D.orderN3||[]).filter(id=>id.startsWith('n3_'));
  const n2Order=(D.orderN2||[]).filter(id=>id.startsWith('n2_'));
  const n1Order=(D.orderN1||[]).filter(id=>id.startsWith('n1_'));
  const progressGroups=[
    {id:'beginner',label:'入門課程',ids:beginnerOrder},
    {id:'n5',label:'JLPT N5',ids:n5Order},
    {id:'n4',label:'JLPT N4',ids:n4Order},
    {id:'n3',label:'JLPT N3',ids:n3Order},
    {id:'n2',label:'JLPT N2',ids:n2Order},
    {id:'n1',label:'JLPT N1',ids:n1Order}
  ];
  const overallIds=[...beginnerOrder,...n5Order,...n4Order,...n3Order,...n2Order,...n1Order];
  const progressPanel=(id,label,ids)=>{
    const done=ids.filter(key=>!!S.done[key]).length;
    const total=ids.length;
    const pct=total?Math.round(done/total*100):0;
    return `<div class="ef-record-panel" data-progress-level="${id}">
      <div class="ef-record-top"><span>${label}</span><b>${done} / ${total}</b></div>
      <div class="ef-progress-track"><i style="width:${pct}%"></i></div>
      <div class="ef-muted">已完成課程數量 · ${pct}%</div>
    </div>`;
  };

  return `
  <div class="ef-home">

    <header class="ef-header">
      <div>
        <div class="ef-kicker">EDUCATION SYSTEM / JAPANESE LEARNING PROGRAM</div>
        <div class="ef-brand">日本語學院</div>
      </div>
      <div class="ef-header-mark">${pageIndex(1)}</div>
    </header>

    <section class="ef-hero">
      <div class="ef-hero-top">
        <div>
          <div class="ef-kicker">PERSONAL LEARNING TERMINAL</div>
          <div class="ef-hero-title">學習狀態</div>
          <div class="ef-hero-sub">WELCOME BACK / 歡迎回來</div>
        </div>
        <div class="ef-status">
          <i></i> ONLINE
        </div>
      </div>

      <div class="ef-hero-main">
        ${ring(progress,percent+'%','DAILY')}
        <div class="ef-hero-info">
          <div class="ef-kicker">DAILY OBJECTIVE</div>
          <div class="ef-big-number">${mins(sec)}<small> / 30 MIN</small></div>
          <div class="ef-progress-track">
            <i style="width:${percent}%"></i>
          </div>
          <div class="ef-muted">今日學習目標完成度</div>
        </div>
      </div>

      <div class="ef-level-strip">
        <div>
          <span class="ef-kicker">ACADEMY LEVEL</span>
          <b>LV. ${lvl()}</b>
        </div>
        <div>
          <span class="ef-kicker">TOTAL EXPERIENCE</span>
          <b>${S.xp} <small>XP</small></b>
        </div>
      </div>
    </section>

    ${rec}

    <section class="ef-section">
      <div class="ef-section-heading">
        <div>
          <div class="ef-kicker">PERSONAL DATA</div>
          <h3>學習數據</h3>
        </div>
        <span class="ef-section-index">01 / STATUS</span>
      </div>

      <div class="ef-stat-grid">
        <div class="ef-stat">
          <span class="ef-stat-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/></svg></span>
          <b>${streak()}</b>
          <span>連續學習天數</span>
        </div>
        <div class="ef-stat">
          <span class="ef-stat-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v8.5l6 3.5"/></svg></span>
          <b>${(totalSec()/3600).toFixed(1)}<small>h</small></b>
          <span>累積學習時間</span>
        </div>
        <div class="ef-stat">
          <span class="ef-stat-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 7v5h-5M4 17v-5h5"/><path d="M6 9a7 7 0 0 1 11.5-2L20 12M4 12l2.5 5A7 7 0 0 0 18 15"/></svg></span>
          <b>${due}</b>
          <span>待複習項目</span>
        </div>
        <div class="ef-stat">
          <span class="ef-stat-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m12 3 8 9-8 9-8-9z"/><path d="m8.5 12 2.3 2.3 4.7-5"/></svg></span>
          <b>${mastered()}</b>
          <span>已掌握單字</span>
        </div>
      </div>
    </section>

    <section class="ef-section">
      <div class="ef-section-heading">
        <div>
          <div class="ef-kicker">CURRICULUM PROGRESS</div>
          <h3>課程進度</h3>
        </div>
        <span class="ef-section-index">02 / PROGRAM</span>
      </div>

      <div class="ef-progress-list">
        ${progressGroups.map(group=>progressPanel(group.id,group.label,group.ids)).join('')}
        ${progressPanel('overall','整體課程',overallIds)}
      </div>
    </section>

    <section class="ef-section">
      <div class="ef-section-heading">
        <div>
          <div class="ef-kicker">LEARNING HISTORY</div>
          <h3>最近學習</h3>
        </div>
        <span class="ef-section-index">03 / RECORD</span>
      </div>

      <div class="ef-record-panel">
        ${hist.length?hist.map((x,i)=>`
          <div class="ef-history-row">
            <span class="ef-history-no">0${i+1}</span>
            <div class="ef-history-info">
              <b>${esc(x.title)}</b>
              <small>${esc(x.date)}</small>
            </div>
            <span class="ef-history-score">${x.c}/${x.t}</span>
          </div>
        `).join(''):'<div class="ef-empty">尚無學習紀錄</div>'}
      </div>
    </section>

    <section class="ef-section">
      <div class="ef-section-heading">
        <div>
          <div class="ef-kicker">ACTIVITY ANALYSIS</div>
          <h3>本週學習時間</h3>
        </div>
        <span class="ef-section-index">04 / WEEK</span>
      </div>

      <div class="ef-chart-panel">
        <div class="ef-chart-summary">
          <b>${mins(lastDays(7).reduce((a,b)=>a+b[1],0))}</b>
          <span>MINUTES / 7 DAYS</span>
        </div>
        ${bars(lastDays(7))}
      </div>
    </section>

    <div class="ef-footer">
      <span>NIHONGO ACADEMY</span>
      <span>LEARNING SYSTEM / 2026</span>
    </div>

  </div>`;
}

function course(){
  let actual=0,completed=0,planned=0;

  const groups=D.curriculum.map((section,si)=>{
    const levelMark=section.name.includes('入門')?'N0':(section.name.match(/N[1-5]/)||[])[0]||'N1+';
    let sectionActual=0,sectionDone=0;

    const units=section.units.map((unit,ui)=>{
      const items=unit.lessons.map(item=>{
        if(typeof item==='string'){
          planned++;
          return `
            <div class="ef-course-item is-planned">
              <span class="ef-course-item-mark">—</span>
              <span class="ef-course-item-name">${esc(item)}</span>
              <span class="ef-course-item-status">規劃中</span>
            </div>`;
        }

        actual++;
        sectionActual++;
        const done=!!S.done[item.id];
        const open=unlocked(item.id);

        if(done){
          completed++;
          sectionDone++;
        }

        return `
          <div class="ef-course-item ${done?'is-done':''} ${!open?'is-locked':''}">
            <span class="ef-course-item-mark ${done?'is-done':open?'is-open':'is-locked'}" aria-label="${done?'已完成':open?'可學習':'未解鎖'}">${done?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4.2 4.2L19 6.8"/></svg>':open?'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7"/><path d="M12 8v8m-4-4h8"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="1"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>'}</span>
            <span class="ef-course-item-name">${esc(item.title)}</span>
            ${
              open
              ? `<button class="btn sm" data-act="start" data-id="${item.id}">${done?'重新學習':'開始課程'} →</button>`
              : `<span class="ef-course-item-status">尚未解鎖</span>`
            }
          </div>`;
      }).join('');

      return `
        <div class="ef-course-unit">
          <div class="ef-course-unit-title">${esc(unit.name)}</div>
          ${items || '<div class="ef-course-empty">課程內容尚未建立</div>'}
        </div>`;
    }).join('');

    const pct=sectionActual
      ? Math.round(sectionDone/sectionActual*100)
      : 0;

    return `
      <details class="ef-course-group">
        <summary>
          <span class="ef-course-group-no">${levelMark}</span>
          <span class="ef-course-group-info">
            <b>${esc(section.name)}</b>
            <small>${sectionActual?`${sectionDone} / ${sectionActual} 堂完成`:'課程內容規劃中'}</small>
          </span>
          <span class="ef-course-group-percent">${pct}%</span>
        </summary>
        <div class="ef-course-group-content">${units}</div>
      </details>`;
  }).join('');

  const pct=actual?Math.round(completed/actual*100):0;

  return `
    <div class="ef-course">
      <header class="ef-page-header na-standard-header">
        <div class="ef-kicker">ACADEMY DATABASE / CURRICULUM</div>
        <div class="na-standard-heading"><div><h1>課程資料庫</h1><p>從文字、發音到 JLPT，逐步建立完整日語能力。</p></div>${pageIndex(2)}</div>
      </header>

      <section class="ef-course-overview">
        <div class="ef-kicker">LEARNING PROGRAM / BEGINNER + JLPT PROGRAM</div>
        <div class="ef-course-overview-title">日本語課程總覽</div>
        <p>目前提供入門、JLPT N5、N4、N3、N2 與完整 N1 課程；進階自然日語教材持續擴充中。</p>
        <div class="ef-course-overview-stats">
          <div>
            <b>${completed}<small> / ${actual}</small></b>
            <span>已完成課程</span>
          </div>
          <div>
            <b>${planned}</b>
            <span>規劃中項目</span>
          </div>
          <div>
            <b>${pct}%</b>
            <span>整體完成率</span>
          </div>
        </div>
        <div class="ef-progress-track">
          <i style="width:${pct}%"></i>
        </div>
      </section>

      <div class="ef-course-section-heading">
        <div>
          <div class="ef-kicker">COURSE ARCHIVE</div>
          <h3>學習路線</h3>
        </div>
        <span class="ef-section-index">01 / PROGRAM</span>
      </div>

      <div class="ef-course-groups">${groups}</div>

      <section class="ef-course-tools">
        <div class="ef-kicker">TRAINING TOOLS</div>
        <h3>基礎訓練工具</h3>
        <p>隨時複習平假名與片假名。</p>
        <button class="btn full" data-act="kana">開啟假名資料庫 →</button>
      </section>
    </div>`;
}


function review(){
  const ids=Object.keys(S.srs),
  due=dueIds(),
  over=ids.filter(k=>S.srs[k].due<today()),
  weak=ids.filter(k=>S.srs[k].w>0&&S.srs[k].box<=2),
  ma=ids.filter(k=>S.srs[k].box>=4),
  done=S.rev[today()]||0,
  total=done+due.length,
  pct=total?Math.round(done/total*100):0;

  return`
  <div class="ef-review">
    <header class="ef-review-header">
      <div class="ef-kicker">ACADEMY MODULE / 04 OF 06</div>
      <div class="ef-review-heading">
        <div>
          <h1>複習中心</h1>
          <p>整理記憶，穩定累積你的日語能力。</p>
        </div>
        <div class="ef-review-index">${pageIndex(4)}</div>
      </div>
      <div class="ef-review-line"></div>
    </header>

    <section class="ef-review-main">
      <div class="ef-kicker">TODAY'S OVERVIEW</div>
      <div class="ef-review-overview">
        <div class="ef-review-total">
          <strong>${due.length}</strong>
          <span>待複習項目</span>
        </div>
        <div class="ef-review-progress">
          <div class="ef-review-progress-head">
            <span>今日複習進度</span>
            <strong>${pct}%</strong>
          </div>
          <div class="ef-review-track">
            <i style="width:${pct}%"></i>
          </div>
          <div class="ef-review-progress-foot">
            <span>已完成 ${done} 題</span>
            <span>剩餘 ${due.length} 題</span>
          </div>
        </div>
      </div>
    </section>

    <section class="ef-review-stats">
      <div class="ef-review-stat">
        <span class="ef-review-stat-label">OVERDUE / 逾期</span>
        <strong>${over.length}</strong>
        <span class="ef-review-stat-note">需要優先處理</span>
      </div>
      <div class="ef-review-stat">
        <span class="ef-review-stat-label">WEAK / 待加強</span>
        <strong>${weak.length}</strong>
        <span class="ef-review-stat-note">尚未穩定掌握</span>
      </div>
      <div class="ef-review-stat">
        <span class="ef-review-stat-label">MASTERED / 已掌握</span>
        <strong>${ma.length}</strong>
        <span class="ef-review-stat-note">記憶程度較穩定</span>
      </div>
    </section>

    <section class="ef-review-action">
      <div class="ef-kicker">TRAINING SESSION</div>
      <div class="ef-review-action-title">
        <div>
          <h2>今日記憶訓練</h2>
          <p>${due.length?'準備好檢查今天的記憶成果了嗎？':'目前沒有需要複習的項目。'}</p>
        </div>
        <span class="ef-review-action-mark">R.</span>
      </div>
      ${due.length
        ?`<button class="btn full ef-review-start" data-act="review">開始複習 <span>→</span></button>
          <div class="ef-review-limit">SESSION LIMIT / 最多 15 題</div>`
        :`<div class="ef-review-empty">目前沒有到期項目。完成課程後，單字與錯題會自動排程。</div>`
      }
    </section>

    <section class="ef-review-rule">
      <div class="ef-kicker">SPACED REPETITION SYSTEM</div>
      <h3>記憶間隔機制</h3>
      <div class="ef-review-intervals">
        <span>當天</span><i>→</i>
        <span>1 天</span><i>→</i>
        <span>3 天</span><i>→</i>
        <span>7 天</span><i>→</i>
        <span>14 天</span><i>→</i>
        <span>30 天</span>
      </div>
      <p>答錯的項目會退回較低階段，並於當天再次出現。</p>
    </section>
  </div>`;
}



function ensurePractice(){
  S.practice=S.practice||{scenes:{},listening:{}};
  S.practice.scenes=S.practice.scenes||{};
  S.practice.listening=Object.assign({attempts:0,best:null,lastScore:null,lastAt:null},S.practice.listening||{});
  return S.practice;
}
function buildListeningQuiz(){
  const vocab=D.vocab.filter(v=>v.jp&&v.kana&&v.zh);
  const phrases=(D.scenarios||[]).flatMap(s=>s.lines.map(l=>({say:l.kana,zh:l.zh,why:l.jp+'＝'+l.zh})));
  if(vocab.length<5||phrases.length<5)return [];
  const items=sh(vocab).slice(0,5).map(v=>({say:v.kana,zh:v.zh,why:v.jp+'（'+v.kana+'）＝'+v.zh,pool:vocab}))
    .concat(sh(phrases).slice(0,5).map(v=>Object.assign({},v,{pool:phrases})));
  return items.map(item=>{
    const opts=[item.zh];
    sh(item.pool.filter(x=>x.zh!==item.zh)).forEach(x=>{if(opts.length<4&&!opts.includes(x.zh))opts.push(x.zh)});
    const shuffled=sh(opts);
    return {t:'listen',q:'聽取日語後，選出正確意思',say:item.say,opts:shuffled,a:shuffled.indexOf(item.zh),skill:'listen',tag:'listening',why:item.why};
  });
}


function buildComprehensiveQuiz(){
  const groups=[
    {prefix:'b',count:3},
    {prefix:'g',count:4},
    {prefix:'n4_',count:4},
    {prefix:'n3_',count:3},
    {prefix:'n2_',count:3},
    {prefix:'n1_',count:3}
  ];
  // Sample lessons first, then one question per lesson. This prevents a
  // single lesson from occupying several slots in a cross-course session.
  const picked=groups.flatMap(group=>{
    const lessons=sh(Object.values(D.lessons)
      .filter(lesson=>lesson.id.startsWith(group.prefix)&&lesson.quiz.length));
    return lessons.slice(0,group.count).map(lesson=>{
      const index=Math.floor(Math.random()*lesson.quiz.length);
      return Object.assign({},lesson.quiz[index],{_id:'q:'+lesson.id+':'+index});
    });
  });
  return sh(picked);
}

function challenge(){
  const p=ensurePractice(),scenes=D.scenarios||[];
  const cleared=scenes.filter(s=>p.scenes[s.id]&&p.scenes[s.id].completed).length;
  const best=p.listening.best;
  return '<div class="ef-challenge">'+
    '<header class="ef-challenge-header"><div class="ef-kicker">ACADEMY MODULE / 05 OF 06</div><div class="ef-challenge-heading"><div><h1>實戰訓練</h1><p>透過聽力測驗與情境演練，檢驗你的日語能力。</p></div><div class="ef-challenge-index">'+pageIndex(5)+'</div></div><div class="ef-challenge-line"></div></header>'+
    '<section class="ef-challenge-intro"><div class="ef-kicker">AVAILABLE OPERATIONS</div><h2>訓練項目</h2><p>選擇一項訓練，開始今天的實戰測試。</p></section>'+
    '<section class="ef-challenge-list">'+
    '<article class="ef-challenge-card"><div class="ef-challenge-card-top"><span class="ef-challenge-no">01</span><span class="ef-challenge-type">KATAKANA / READING</span><span class="ef-challenge-status">AVAILABLE</span></div><div class="ef-challenge-card-body"><div><h3>片假名速讀</h3><p>辨識片假名，測試你的反應與熟悉程度。</p></div><div class="ef-challenge-best"><span>PERSONAL BEST</span><strong>'+(S.best.kata==null?'—':S.best.kata+'/10')+'</strong></div></div><div class="ef-challenge-card-bottom"><span>10 QUESTIONS / 10 題</span><button class="btn" data-act="kana10" data-s="k">開始訓練 <b>→</b></button></div></article>'+
    '<article class="ef-challenge-card"><div class="ef-challenge-card-top"><span class="ef-challenge-no">02</span><span class="ef-challenge-type">HIRAGANA / READING</span><span class="ef-challenge-status">AVAILABLE</span></div><div class="ef-challenge-card-body"><div><h3>平假名速讀</h3><p>強化平假名辨識，建立閱讀基礎。</p></div><div class="ef-challenge-best"><span>PERSONAL BEST</span><strong>'+(S.best.hira==null?'—':S.best.hira+'/10')+'</strong></div></div><div class="ef-challenge-card-bottom"><span>10 QUESTIONS / 10 題</span><button class="btn" data-act="kana10" data-s="h">開始訓練 <b>→</b></button></div></article>'+
    '<article class="ef-challenge-card"><div class="ef-challenge-card-top"><span class="ef-challenge-no">03</span><span class="ef-challenge-type">AUDIO / LISTENING</span><span class="ef-challenge-status">AVAILABLE</span></div><div class="ef-challenge-card-body"><div><h3>聽力挑戰</h3><p>不必先完成課程；從單字到完整句子，聽音辨義。</p></div><div class="ef-challenge-best"><span>PERSONAL BEST</span><strong>'+(best==null?'—':best+'/10')+'</strong></div></div><div class="ef-challenge-card-bottom"><span>10 QUESTIONS / 10 題</span><button class="btn" data-act="listen10">開始訓練 <b>→</b></button></div></article>'+
    '</section>'+
    '<section class="ef-challenge-scene"><div class="ef-kicker">FIELD SIMULATION / 04</div><div class="ef-challenge-scene-heading"><div><h2>實戰日語</h2><p>從日常生活到遊戲溝通，透過對話與理解測驗練習。</p></div><span class="ef-challenge-scene-mark">SC.</span></div><div class="ef-challenge-scene-panel"><span>SCENARIO DATABASE</span><strong>'+scenes.length+' 種情境　/　已通過 '+cleared+' 種</strong><button class="btn full" data-act="scene">開啟情境資料庫 <b>→</b></button></div><p class="ef-challenge-note">每種情境包含日語對話、逐句語音、假名與中文提示，以及理解測驗。</p></section>'+
    '<section class="ef-challenge-boss"><div class="ef-challenge-boss-top"><div class="ef-kicker">CROSS-COURSE OPERATIONS</div><span>AVAILABLE</span></div><div class="ef-challenge-boss-title"><div><h2>跨課程綜合應用</h2><p>混合入門、N5、N4 與 N3 題目，檢查能否在不同情境中靈活運用。</p></div><strong>20</strong></div><div class="ef-challenge-boss-list"><span>05 / 入門基礎</span><span>06 / JLPT N5</span><span>05 / JLPT N4</span><span>04 / JLPT N3</span><span>20 / MIXED QUESTIONS</span></div><div class="ef-challenge-boss-foot"><button class="btn full" data-act="comprehensive">開始綜合測驗 →</button></div></section>'+
    '</div>';
}
const ACH=[['first','第一次完成課程',()=>Object.keys(S.done).length>0],['t30','單日學習滿 30 分鐘',()=>Object.values(S.days).some(d=>d.sec>=1800)],['s3','連續學習 3 天',()=>streak()>=3],['s7','連續學習 7 天',()=>streak()>=7],['w100','掌握 100 個單字',()=>mastered()>=100],['n5','完成 N5 全部課程',()=>D.order.length>0&&D.order.every(id=>!!S.done[id])],['listen','完成第一次聽力挑戰',()=>S.best.listen10!=null||S.best.listen!=null]];
function checkAch(){let n=0;ACH.forEach(a=>{if(!S.ach[a[0]]&&a[2]()){S.ach[a[0]]=today();n++;toast('成就解鎖：'+a[1])}});if(n)save()}
function profile(){
const SK={vocab:'詞彙',kanji:'漢字',grammar:'文法',reading:'閱讀',listen:'聽力',output:'輸出'};
let tc=0,tt=0;
Object.values(S.stats).forEach(s=>{tc+=s.c;tt+=s.t});
const L0=50*(lvl()-1)**2,L1=50*lvl()**2;
const w=lastDays(7).reduce((a,b)=>a+b[1],0);
const xpPct=Math.max(0,Math.min(100,(S.xp-L0)/(L1-L0)*100));
const accuracy=tt?Math.round(tc/tt*100):0;

return`<div class="ef-profile">
  <header class="ef-profile-header">
    <div class="ef-profile-code">ACADEMY MODULE / 06 OF 06</div>
    <div class="ef-profile-heading">
      <div>
        <h1>個人檔案</h1>
        <p>學習紀錄、能力分析與系統設定</p>
      </div>
      <div class="ef-profile-index">${pageIndex(6)}</div>
    </div>
    <div class="ef-profile-line"></div>
  </header>

  <section class="ef-profile-identity">
    <div class="ef-profile-identity-top">
      <span>OPERATOR STATUS</span>
      <span class="ef-profile-online">● ACTIVE</span>
    </div>
    <div class="ef-profile-level">
      <div>
        <div class="ef-profile-label">CURRENT LEVEL</div>
        <strong>LV.${lvl()}</strong>
      </div>
      <div class="ef-profile-xp">
        <strong>${S.xp.toLocaleString()}</strong>
        <span>XP</span>
      </div>
    </div>
    <div class="ef-profile-progress">
      <div class="ef-profile-progress-fill" style="width:${xpPct}%"></div>
    </div>
    <div class="ef-profile-progress-foot">
      <span>LEVEL ${lvl()} PROGRESS</span>
      <span>${Math.max(0,L1-S.xp)} XP TO NEXT LEVEL</span>
    </div>
    <div class="ef-profile-metrics">
      <div><strong>${(totalSec()/3600).toFixed(1)}</strong><span>累積時數</span></div>
      <div><strong>${mins(w)}</strong><span>本週分鐘</span></div>
      <div><strong>${streak()}</strong><span>連續天數</span></div>
      <div><strong>${accuracy}%</strong><span>測驗正確率</span></div>
    </div>
  </section>

  <section class="ef-profile-section">
    <div class="ef-profile-section-head">
      <div><span>01 / PERFORMANCE</span><h2>能力分析</h2></div>
      <span>依實際作答</span>
    </div>
    <div class="ef-profile-skills">
      ${Object.keys(SK).map(k=>{
        const s=S.stats[k];
        const pct=s&&s.t?Math.round(s.c/s.t*100):0;
        return`<div class="ef-profile-skill">
          <div class="ef-profile-skill-top">
            <span>${SK[k]}</span>
            <strong>${s?s.c+'/'+s.t:'—'}</strong>
          </div>
          <div class="ef-profile-skill-track">
            <i style="width:${pct}%"></i>
          </div>
          <div class="ef-profile-skill-foot">${s?pct+'% 正確率':'尚無作答資料'}</div>
        </div>`;
      }).join('')}
    </div>
    <p class="ef-profile-note">能力數據依實際作答紀錄計算；漢字、閱讀與聽力題型會隨課程內容持續擴充。</p>
  </section>

  <section class="ef-profile-section">
    <div class="ef-profile-section-head">
      <div><span>02 / ERROR ANALYSIS</span><h2>錯誤紀錄</h2></div>
      <span>${Object.keys(S.errs).length} TYPES</span>
    </div>
    <div class="ef-profile-errors">
      ${Object.keys(S.errs).length?
        Object.entries(S.errs).sort((a,b)=>b[1]-a[1]).map(e=>`
          <div class="ef-profile-error">
            <span>${e[0]}</span><strong>${e[1]} <small>次</small></strong>
          </div>`).join(''):
        '<div class="ef-profile-empty">目前沒有錯題紀錄</div>'}
    </div>
  </section>

  <section class="ef-profile-section">
    <div class="ef-profile-section-head">
      <div><span>03 / ACHIEVEMENTS</span><h2>成就紀錄</h2></div>
      <span>${ACH.filter(a=>S.ach[a[0]]).length} / ${ACH.length} UNLOCKED</span>
    </div>
    <div class="ef-profile-achievements">
      ${ACH.map(a=>`
        <div class="ef-profile-achievement ${S.ach[a[0]]?'unlocked':''}">
          <div class="ef-profile-achievement-icon">${S.ach[a[0]]?'◆':'◇'}</div>
          <div>
            <strong>${a[1]}</strong>
            <span>${S.ach[a[0]]?'已解鎖':'尚未解鎖'}</span>
          </div>
          <b>${S.ach[a[0]]?'UNLOCKED':'LOCKED'}</b>
        </div>`).join('')}
    </div>
  </section>

  <section class="ef-profile-section">
    <div class="ef-profile-section-head">
      <div><span>04 / SYSTEM SETTINGS</span><h2>系統設定</h2></div>
      <span>CONFIGURATION</span>
    </div>
    <div class="ef-profile-setting">
      <div class="ef-profile-setting-title">
        <strong>日語語音播放速度</strong>
        <span>${S.rate.toFixed(2)}×</span>
      </div>
      <input type="range" id="rt" min="0.5" max="1.2" step="0.05" value="${S.rate}">
      <div class="ef-profile-setting-foot">
        <span>慢速</span>
        <button class="btn sm" data-say="こんにちは、はじめまして">▶ 試聽語音</button>
        <span>快速</span>
      </div>
    </div>
  </section>

  <section class="ef-profile-section ef-profile-backup">
    <div class="ef-profile-section-head">
      <div><span>05 / DATA MANAGEMENT</span><h2>資料管理</h2></div>
      <span>LOCAL DATA</span>
    </div>
    <p class="ef-profile-note">備份學習進度，或從既有備份還原資料。請妥善保存備份檔案。</p>
    <div class="ef-profile-backup-actions">
      <button class="btn sm" data-act="export">匯出 JSON</button>
      <button class="btn sm ghost" data-act="import">匯入 JSON</button>
    </div>
    <div class="ef-profile-backup-divider">TEXT BACKUP</div>
    <textarea id="bk" rows="4" placeholder="貼上備份文字後，按下方按鈕還原資料"></textarea>
    <div class="ef-profile-backup-actions">
      <button class="btn sm" data-act="copybk">複製備份文字</button>
      <button class="btn sm ghost" data-act="textimp">從文字匯入</button>
    </div>
    <div class="ef-profile-danger">
      <span>危險操作 / IRREVERSIBLE</span>
      <button class="btn sm ghost" data-act="reset">清除全部資料</button>
    </div>
  </section>
</div>`;
}

let GRAMMAR_FILTER='all',GRAMMAR_QUERY='';
function grammar(){
  const G=window.GRAMMAR_GRAPH,all=G.nodes;
  const q=GRAMMAR_QUERY.trim().toLowerCase();
  const filtered=all.filter(n=>(GRAMMAR_FILTER==='all'||n.level===GRAMMAR_FILTER)&&(!q||n.searchText.includes(q)));
  const levelCards=G.levels.map(l=>{
    const count=G.counts[l.id]||0,active=GRAMMAR_FILTER===l.id;
    return '<button class="gg-level '+(active?'active':'')+' '+(l.status==='planned'?'planned':'')+'" data-act="grammarLevel" data-level="'+l.id+'"><strong>'+l.name+'</strong><span>'+(l.status==='available'?count+' 個知識節點':'架構規劃中')+'</span></button>';
  }).join('');
  const cards=filtered.map(n=>{
    const done=!!S.done[n.lessonId],isUnlocked=unlocked(n.lessonId);
    return '<button class="gg-node" data-act="grammarOpen" data-id="'+n.id+'"><span class="gg-node-index">'+n.level.toUpperCase()+' / '+String(n.index).padStart(2,'0')+'</span><strong>'+esc(n.title)+'</strong><span class="gg-node-foot">'+(done?'已完成':isUnlocked?'可學習':'尚未解鎖')+' <b>→</b></span></button>';
  }).join('');
  const detail=V.grammarId?G.nodes.find(n=>n.id===V.grammarId):null;
  let body='';
  if(detail){
    const forms=detail.forms.map(f=>{
      if(Array.isArray(f))return '<div class="gg-form"><b>'+esc(f[0])+'</b><span>'+esc(f[1]||'')+'</span><small>'+esc(f[2]||'')+'</small></div>';
      return '<div class="gg-form"><b>'+esc(f.k||f.label||'形式')+'</b><span>'+esc(f.jp||'')+'</span><small>'+esc(f.zh||f.how||'')+'</small></div>';
    }).join('');
    const examples=detail.sentences.slice(0,8).map(s=>{
      const jp=Array.isArray(s)?s[0]:s.jp, kana=Array.isArray(s)?s[1]:s.kana, zh=Array.isArray(s)?s[2]:s.zh;
      return '<article class="gg-example"><strong>'+esc(jp||'')+'</strong><span>'+esc(kana||'')+'</span><small>'+esc(zh||'')+'</small></article>';
    }).join('');
    const prev=detail.previous&&G.nodes.find(n=>n.lessonId===detail.previous);
    const next=detail.next&&G.nodes.find(n=>n.lessonId===detail.next);
    body='<section class="gg-detail"><button class="btn ghost sm" data-act="grammarClose">← 返回知識圖譜</button><div class="gg-detail-kicker">'+detail.level.toUpperCase()+' KNOWLEDGE NODE / '+String(detail.index).padStart(2,'0')+'</div><h2>'+esc(detail.title)+'</h2><p class="gg-muted">'+esc(detail.fullTitle)+'</p>'+
      (detail.goals.length?'<h3>學習目標</h3><ul>'+detail.goals.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+
      (detail.prereq.length?'<h3>先備知識</h3><ul>'+detail.prereq.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+
      (forms?'<h3>核心形式</h3><div class="gg-forms">'+forms+'</div>':'')+
      (examples?'<h3>例句與語境</h3><div class="gg-examples">'+examples+'</div>':'')+
      (detail.summary.length?'<h3>掌握重點</h3><ul>'+detail.summary.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+
      '<div class="gg-relations"><span>前置節點：'+(prev?esc(prev.title):'本級起點')+'</span><span>後續節點：'+(next?esc(next.title):'本級完成')+'</span></div>'+
      '<button class="btn full" data-act="grammarLesson" data-id="'+detail.lessonId+'">'+(unlocked(detail.lessonId)?'前往對應課程 →':'查看對應課程（依序解鎖） →')+'</button></section>';
  }else{
    body='<section class="gg-results"><div class="gg-results-head"><div><h2>知識節點</h2><p>'+filtered.length+' / '+all.length+' 個已建立節點</p></div><span>INDEX / '+String(filtered.length).padStart(2,'0')+'</span></div>'+(cards?'<div class="gg-node-list">'+cards+'</div>':'<div class="gg-empty">找不到符合條件的文法節點。</div>')+'</section>';
  }
  return '<div class="gg-page"><header class="gg-header"><div class="gg-kicker">KNOWLEDGE NETWORK / ACADEMIC SYSTEM</div><div class="gg-heading"><div><h1>文法知識圖譜</h1><p>以文法概念為節點，連結課程、先備知識與後續學習。</p></div>'+pageIndex(3)+'</div><div class="gg-line"></div></header>'+
    '<section class="gg-overview"><div><span>ACTIVE NODES</span><b>'+all.length+'</b></div><div><span>LEVELS PLANNED</span><b>5 / 5</b></div><div><span>COURSE LINKS</span><b>'+all.length+'</b></div></section>'+
    '<section class="gg-level-section"><div class="gg-section-title"><span>01 / LEVEL SELECT</span><b>學習級別</b></div><div class="gg-levels"><button class="gg-level '+(GRAMMAR_FILTER==='all'?'active':'')+'" data-act="grammarLevel" data-level="all"><strong>全部</strong><span>'+all.length+' 個節點</span></button>'+levelCards+'</div><p class="gg-note">N3、N2 與 N1 均已開放完整 24 堂課程；各級教材可依解鎖順序逐步學習。</p></section>'+
    '<section class="gg-search"><label for="gg-search-input">搜尋文法、句型或學習目標</label><input id="gg-search-input" type="search" value="'+esc(GRAMMAR_QUERY)+'" placeholder="例如：可能形、條件、推測" autocomplete="off" autocapitalize="off" spellcheck="false"></section><div id="gg-results-container">'+body+'</div>'+
    '</div>';
}
function kanaV(){const k=V.k||'h';return`<div class="top"><button class="ghost" data-act="back">← 返回</button><div class="row"><button class="btn sm ${k=='h'?'':'ghost'}" data-act="kt" data-k="h">平假名</button><button class="btn sm ${k=='k'?'':'ghost'}" data-act="kt" data-k="k">片假名</button></div></div><div class="kg">${D.kana.map(c=>`<button data-say="${c.h}">${c[k]}<small>${c.r}</small></button>`).join('')}</div><p class="mut">點擊播放發音。</p>`}
function sceneListV(){
  const p=ensurePractice(),scenes=D.scenarios||[];
  const cards=scenes.map((s,i)=>{
    const r=p.scenes[s.id];
    return '<article class="ef-challenge-card"><div class="ef-challenge-card-top"><span class="ef-challenge-no">'+String(i+1).padStart(2,'0')+'</span><span class="ef-challenge-type">'+esc(s.level)+' / '+esc(s.category)+'</span><span class="ef-challenge-status">'+(r&&r.completed?'CLEARED':'AVAILABLE')+'</span></div><div class="ef-challenge-card-body"><div><h3>'+esc(s.title)+'</h3><p>'+esc(s.objective)+'</p></div><div class="ef-challenge-best"><span>BEST SCORE</span><strong>'+(r?r.best+'%':'—')+'</strong></div></div><div class="ef-challenge-card-bottom"><span>'+s.lines.length+' LINES / '+s.quiz.length+' QUESTIONS</span><button class="btn" data-act="sceneOpen" data-id="'+s.id+'">'+(r&&r.completed?'再次練習':'開始練習')+' <b>→</b></button></div></article>';
  }).join('');
  return '<div class="ef-challenge"><header class="ef-challenge-header"><button class="btn ghost sm" data-act="back">← 返回訓練中心</button><div class="ef-kicker">FIELD SIMULATION / SCENARIO DATABASE</div><div class="ef-challenge-heading"><div><h1>情境資料庫</h1><p>選擇場景，聆聽對話並完成理解測驗。</p></div><div class="ef-challenge-index">'+scenes.length+'<span> SCENARIOS</span></div></div><div class="ef-challenge-line"></div></header><section class="ef-challenge-list">'+cards+'</section></div>';
}
function sceneV(){
  const s=(D.scenarios||[]).find(x=>x.id===V.sceneId);
  if(!s)return sceneListV();
  const r=ensurePractice().scenes[s.id];
  const lines=s.lines.map((l,i)=>'<div class="bub '+(i%2?'b':'a')+'">'+sbtn(l.kana)+'<div><div class="ef-kicker">'+esc(l.speaker)+' / '+String(i+1).padStart(2,'0')+'</div><div class="jp">'+esc(l.jp)+'</div><div class="kana '+(V.showKana===false?'hid':'')+'">'+esc(l.kana)+'</div><div class="zh '+(V.zh?'':'hid')+'">'+esc(l.zh)+'</div></div></div>').join('');
  return '<div class="ef-challenge"><header class="ef-challenge-header"><button class="btn ghost sm" data-act="sceneList">← 情境列表</button><div class="ef-kicker">'+esc(s.level)+' / '+esc(s.category)+' / FIELD SIMULATION</div><div class="ef-challenge-heading"><div><h1>'+esc(s.title)+'</h1><p>'+esc(s.objective)+'</p></div><div class="ef-challenge-index">SC<span>.'+String((D.scenarios||[]).findIndex(x=>x.id===s.id)+1).padStart(2,'0')+'</span></div></div><div class="ef-challenge-line"></div></header>'+
    '<section class="ef-challenge-card"><div class="ef-challenge-card-top"><span class="ef-challenge-type">DIALOGUE TRAINING</span><span class="ef-challenge-status">'+(r&&r.completed?'CLEARED':'IN PROGRESS')+'</span></div><div class="ef-challenge-card-body"><div><h3>對話練習</h3><p>點擊每句旁邊的喇叭即可重播日語語音。</p></div><div class="ef-challenge-best"><span>BEST SCORE</span><strong>'+(r?r.best+'%':'—')+'</strong></div></div><div class="ef-challenge-card-bottom"><button class="btn sm" data-act="sceneSpeakAll">'+soundIcon+' 播放整段</button><button class="btn sm ghost" data-act="skana">'+(V.showKana===false?'顯示假名':'隱藏假名')+'</button><button class="btn sm ghost" data-act="szh2">'+(V.zh?'隱藏中文':'顯示中文')+'</button></div>'+lines+'</section>'+
    '<section class="ef-challenge-scene"><div class="ef-kicker">COMPREHENSION CHECK</div><div class="ef-challenge-scene-heading"><div><h2>對話理解測驗</h2><p>完成 '+s.quiz.length+' 題，檢查是否理解對話內容。</p></div><span class="ef-challenge-scene-mark">Q.</span></div><div class="ef-challenge-scene-panel"><span>PASS MARK / 50%</span><strong>'+(r?'已練習 '+r.attempts+' 次':'尚未完成測驗')+'</strong><button class="btn full" data-act="sceneQuiz">開始理解測驗 <b>→</b></button></div></section><button class="btn ghost full" data-act="sceneList">返回情境列表</button></div>';
}
// ---- 渲染與事件
const TABS=[['home','首頁','home'],['course','課程','course'],['grammar','文法','grammar'],['review','複習','review'],['challenge','挑戰','challenge'],['profile','我','profile']];
const NAV_GLYPHS={
home:'<path d="M3 10.5 12 3l9 7.5M5.5 9.5V21h13V9.5M9 21v-7h6v7"/>',
course:'<path d="M4 4.5h13a3 3 0 0 1 3 3V20H7a3 3 0 0 1-3-3zM4 4.5v12.5a3 3 0 0 0 3 3M8 8h8M8 12h8"/>',
grammar:'<path d="M12 3v18M3 12h18M5.5 5.5l13 13M18.5 5.5l-13 13"/><circle cx="12" cy="12" r="3"/>',
review:'<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.2 9a7 7 0 0 1 11.5-2L20 12M4 12l2.3 5a7 7 0 0 0 11.5-2"/>',
challenge:'<path d="M12 3 4 7v5c0 5 3.5 8 8 9 4.5-1 8-4 8-9V7z"/><path d="m9 12 2 2 4-5"/>',
profile:'<circle cx="12" cy="8" r="3.5"/><path d="M5 21c.5-4 3-6 7-6s6.5 2 7 6"/>'
};
let lastRenderKey='';
function render(keep){const a=$('#app');const renderKey=V.type==='tab'?'tab:'+V.tab:V.type;const sameView=renderKey===lastRenderKey;const previousY=window.scrollY;let view=V.type=='tab'?({home,course,grammar,review,challenge,profile})[V.tab]():({lesson:lessonV,quiz:quizV,result:resultV,kana:kanaV,sceneList:sceneListV,scene:sceneV})[V.type]();if(V.type==='kana')view='<div class="ef-field-screen ef-kana-screen">'+view+'</div>';if(V.type==='sceneList'||V.type==='scene')view='<div class="ef-field-screen ef-simulation-screen">'+view+'</div>';a.innerHTML=view;a.classList.remove('ef-view-enter');if(!keep){void a.offsetWidth;a.classList.add('ef-view-enter')}
const n=$('#nav');n.style.display=V.type=='tab'?'flex':'none';n.innerHTML=TABS.map(t=>`<button type="button" class="${V.tab==t[0]?'on':''}" data-act="tab" data-t="${t[0]}" aria-label="${t[1]}" aria-current="${V.tab==t[0]?'page':'false'}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="square" stroke-linejoin="miter">${NAV_GLYPHS[t[2]]}</g></svg><span>${t[1]}</span></button>`).join('');if(!keep){if(sameView){requestAnimationFrame(()=>window.scrollTo(0,previousY))}else{window.scrollTo(0,0)}}lastRenderKey=renderKey}
const back=()=>{V={type:'tab',tab:TAB};L=null;render()};
function pauseLesson(){if(L){S.last={id:L.id,stage:L.stage,max:L.max,elapsed:L.elapsed,flip:L.flip};save()}L=null}
function kana10(s){const pool=sh(D.kana.filter(c=>c.h!='を')).slice(0,10);const qs=pool.map((c,i)=>{const o=sh([c,...sh(D.kana.filter(x=>x!==c&&x.r!==c.r)).slice(0,3)]);const rev=i%2;return rev?{t:'mc',q:'哪一個是「'+c.r+'」？',opts:o.map(x=>x[s]),a:o.indexOf(c),skill:'vocab',tag:'kana',why:c[s]+' 讀作 '+c.r}:{t:'mc',q:'「'+c[s]+'」怎麼念？',opts:o.map(x=>x.r),a:o.indexOf(c),skill:'vocab',tag:'kana',why:c[s]+' 讀作 '+c.r}});
const key=s=='k'?'kata':'hira';startQuiz(qs,(s=='k'?'片假名':'平假名')+'速讀',res=>{const c=res.filter(r=>r.ok).length;if(S.best[key]==null||c>S.best[key])S.best[key]=c;award('kana:'+key+':'+today(),10,'假名挑戰');return''},back)}
const A={grammarLevel(d){GRAMMAR_FILTER=d.level;V.grammarId=null;render()},grammarOpen(d){V.grammarId=d.id;render()},grammarClose(){V.grammarId=null;render()},grammarLesson(d){const id=d.id;if(!unlocked(id)){toast('請先完成前置課程');return}startLesson(id,false)},tab(d){TAB=d.t;V={type:'tab',tab:d.t};render()},start(d){if(!unlocked(d.id)){toast('請先通過上一堂課');return}startLesson(d.id,false)},resume(){startLesson(S.last.id,true)},
pause(){pauseLesson();toast('已暫停，可從首頁繼續');back()},stage(d){L.stage=+d.i;render()},prev(){L.stage--;render()},next(){L.stage++;L.max=Math.max(L.max,L.stage);render()},
zh(){L.zh=!L.zh;render(1)},szh(d){L.sz[d.i]=!L.sz[d.i];render(1)},szh2(){V.zh=!V.zh;render(1)},
flip(d,el){el.classList.toggle('on');const i=+d.i;if(!L.flip.includes(i))L.flip.push(i);$('#fc').textContent=L.flip.length;const zz=D.lessons[L.id];if(L.flip.length==zz.vocab.length){zz.vocab.forEach(id=>srsAdd(id));if(award('vocab5:'+L.id,15,'學會新單字'))act()}},
rate(d){const z=D.lessons[L.id];S.shadow[z.id+d.i]=d.v;save();const done=z.sentences.every((s,i)=>S.shadow[z.id+i]);if(done&&award('shadow:'+z.id,15,'完成跟讀'))act();render(1)},
startq(){const z=D.lessons[L.id];startQuiz(z.quiz,'課程測驗',lessonQuizEnd,()=>{pauseLesson();S.last=null;save();TAB='course';V={type:'tab',tab:'course'};render()},true)},
pick(d){const q=Q.qs[Q.i],k=d.k;if(q.t=='tf')Q.cur=k=='true';else if(q.t=='multi'){const i=+k,x=Q.cur.indexOf(i);x<0?Q.cur.push(i):Q.cur.splice(x,1)}else Q.cur=+k;render(1)},
tile(d){Q.cur.push(d.t);render(1)},untile(d){Q.cur.splice(+d.i,1);render(1)},
qnext(){Q.ans[Q.i]=Q.cur;if(Q.i==Q.qs.length-1)finishQuiz();else{Q.i++;enterQ();render()}},
qquit(){if(confirm('離開測驗？本次作答不會保存。')){const lc=Q.lessonCtx;Q=null;if(lc&&L){V={type:'lesson'};render()}else back()}},resdone(){const f=V.done;f?f():back()},
review(){const qs=reviewQs(sh(dueIds()).slice(0,15));if(!qs.length){toast('沒有可複習的題目');return}startQuiz(qs,'複習',res=>{res.forEach(r=>srsRes(r.q._id,r.ok));S.rev[today()]=(S.rev[today()]||0)+res.length;award('rev:'+today(),10,'今日複習');return''},back)},comprehensive(){const qs=buildComprehensiveQuiz();if(qs.length!==20){toast('課程題庫尚未完整，暫時無法開始綜合測驗');return}startQuiz(qs,'跨課程綜合應用',res=>{res.forEach(r=>srsRes(r.q._id,r.ok));const correct=res.filter(r=>r.ok).length,score=Math.round(correct/res.length*100);S.best.comprehensive=Math.max(S.best.comprehensive||0,score);award('comprehensive:'+today(),25,'跨課程綜合測驗');save();return '<div class="ef-challenge-scene-panel"><span>COMPREHENSIVE RESULT</span><strong>'+score+'%　／　'+correct+' of '+res.length+'</strong><p>涵蓋入門、N5、N4、N3、N2 與 N1；本次錯題已加入間隔複習。</p></div>'},back)},
listen10(){const qs=buildListeningQuiz();if(qs.length!==10){toast('聽力資料尚未準備完整，請稍後再試');return}startQuiz(qs,'聽力挑戰',res=>{const p=ensurePractice().listening,c=res.filter(r=>r.ok).length,score=Math.round(c/res.length*100);p.attempts++;p.lastScore=score;p.lastAt=today();p.best=p.best==null?score:Math.max(p.best,score);S.best.listen10=p.best;award('listen10:'+today(),10,'完成聽力挑戰');save();return '<div class="ef-challenge-scene-panel"><span>LISTENING RESULT</span><strong>'+score+'%　／　'+c+' of '+res.length+'</strong><p>已完成 '+p.attempts+' 次聽力訓練；個人最佳 '+p.best+'%。</p></div>'},back)},
kana10(d){kana10(d.s)},kana(){V={type:'kana',k:'h',tab:V.tab};render()},kt(d){V.k=d.k;render(1)},back,scene(){V={type:'sceneList',tab:'challenge'};render()},sceneList(){V={type:'sceneList',tab:'challenge'};render()},sceneOpen(d){if(!(D.scenarios||[]).some(s=>s.id===d.id))return;V={type:'scene',tab:'challenge',sceneId:d.id,zh:false,showKana:true};render()},skana(){V.showKana=V.showKana===false;render(1)},sceneSpeakAll(){const s=(D.scenarios||[]).find(x=>x.id===V.sceneId);if(s)say(s.lines.map(l=>l.kana).join('。'))},sceneQuiz(){const s=(D.scenarios||[]).find(x=>x.id===V.sceneId);if(!s)return;startQuiz(s.quiz,'情境理解：'+s.title,res=>{const p=ensurePractice(),r=p.scenes[s.id]||(p.scenes[s.id]={attempts:0,best:0,completed:false});const correct=res.filter(x=>x.ok).length,score=Math.round(correct/res.length*100),passed=score>=50;r.attempts++;r.best=Math.max(r.best,score);r.lastScore=score;r.lastAt=today();r.completed=r.completed||passed;if(passed)award('scene:'+s.id,20,'通過情境訓練');save();return '<div class="ef-challenge-scene-panel"><span>SCENARIO RESULT / '+(passed?'CLEARED':'TRY AGAIN')+'</span><strong>'+score+'%　／　'+correct+' of '+res.length+'</strong><p>'+(passed?'已通過此情境，可以繼續挑戰其他場景。':'至少答對一半即可通過，再試一次吧。')+'</p></div>'},()=>{V={type:'scene',tab:'challenge',sceneId:s.id,zh:false,showKana:true};render()})},export(){const b=new Blob([JSON.stringify(S,null,1)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='nihongo-backup-'+today()+'.json';document.body.appendChild(a);a.click();a.remove();toast('已匯出備份')},
import(){$('#imp').click()},copybk(){const t=JSON.stringify(S);const ta=$('#bk');ta.value=t;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('已複製備份文字'),()=>{ta.select();toast('已放入文字框，請手動全選複製')})},textimp(){importText($('#bk').value)},reset(){if(confirm('確定清除全部學習資料？此動作無法復原。')){S=blank();save();render()}}};
document.addEventListener('click',e=>{const s=e.target.closest('[data-say]');if(s){e.preventDefault();say(s.dataset.say);return}const t=e.target.closest('[data-act]');if(t&&A[t.dataset.act]){e.preventDefault();A[t.dataset.act](t.dataset,t)}});
document.addEventListener('input',e=>{if(e.target.id=='qi'&&Q){Q.cur=e.target.value;$('#qn').disabled=!ready()}if(e.target.id=='rt'){S.rate=+e.target.value;save()}if(e.target.id=='gg-search-input'){GRAMMAR_QUERY=e.target.value;const host=$('#gg-results-container');if(host){const tpl=document.createElement('template');tpl.innerHTML=grammar();const next=tpl.content.querySelector('#gg-results-container');if(next)host.innerHTML=next.innerHTML}}});
document.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.m!=null&&Q){Q.cur[+e.target.dataset.m]=e.target.value;$('#qn').disabled=!ready()}
if(e.target.id=='imp'){const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{importText(r.result);e.target.value=''};r.readAsText(f)}});
function importText(t){try{const o=JSON.parse(t);if(o.v!==1||typeof o.xp!=='number')throw 0;if(!confirm('匯入會覆蓋目前的學習資料，確定？'))return;S=Object.assign(blank(),o);save();toast('匯入成功');V={type:'tab',tab:'profile'};render()}catch(x){toast('匯入失敗：內容格式不正確')}}
function init(){S=load();checkAch();setInterval(()=>{if(document.hidden)return;if(V.type=='lesson'||V.type=='quiz'||V.type=='scene'||V.type=='kana'){const d=day();d.sec++;if(L&&(V.type=='lesson'||(Q&&Q.lessonCtx)))L.elapsed++;if(d.sec==1800)award('daily:'+today(),20,'完成每日目標');if(V.type=='lesson'&&$('#tm'))$('#tm').textContent=tm();if(d.sec%10==0){if(L&&V.type=='lesson'){}save()}}},1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});render();setTimeout(()=>{document.documentElement.classList.add('ef-ready');const boot=$('#ef-boot');if(boot){boot.classList.add('out');setTimeout(()=>boot.remove(),520)}},720);
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('service-worker.js').catch(()=>{}))}
if(typeof document!=='undefined'&&document.getElementById('app'))init();
})();
