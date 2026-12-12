// Changes applied to the approved design's script at build time (see scripts/build.mjs).
// Rule: wiring only. No patch changes layout, styles or a screen's design. Each one either hands an
// action to the API bridge (BR, src/bridge.js) or removes a hint that only made sense in the
// clickable prototype ("Prototype: use 123456", "simulate approval"), because it is false in the
// real app. Wherever a patch replaces design code, the design's own code still runs when BR.live is
// false (the API-off proof build), so that build behaves exactly like design/school-app-v2.html.
// `count` is how many times `find` must appear (default 1); the build fails otherwise.
// The design holds two merged apps: part 1 (Admin, Teaching, Non-teaching) in global scope, and
// part 2 (Principal, Vice Principal, sign-in) inside a closure. Part 1 also keeps an unused copy
// of the sign-in code, which is why some patches match twice.

import { readFileSync } from 'node:fs';
// The resend cooldown the API enforces (Node runs this type-free .ts file as is).
import { OTP_RESEND_COOLDOWN_SECONDS } from '../../../packages/shared-types/src/otp.ts';

// The Admin Timetable tab shows the user's School Timetable file (src/school-timetable.html,
// supplied 2026-12-03) exactly as given, in place of the older copy embedded in the design.
const ADMIN_TIMETABLE_B64 = readFileSync(
  new URL('./school-timetable.html', import.meta.url),
).toString('base64');

// The timetable file's fixed colours, restated in the app's theme colours (see the Admin Timetable patch).
const mix = (c, pct, base = 'var(--card)') => `color-mix(in srgb,${c} ${pct}%,${base})`;
const TT_APP_CSS = [
  `html body .chip{background:${mix('hsl(var(--h) 55% 50%)', 22)}!important;color:var(--ink)!important;border-left:3px solid hsl(var(--h) 50% 55%)}`,
  'html body .chip span{color:var(--mute)!important;opacity:1}',
  // sections as boxes like the app's cards (Academic setup), user's request 2026-12-03
  // text in the app's type (Public Sans, lighter weights and sizes), so the boxes read like the app's
  // no side gap of its own: the app's screen already has one (user's request 2026-12-04)
  'html body main{padding-left:0;padding-right:0}',
  'html body{font-size:14px}html body h2{font-weight:600;font-size:16px;letter-spacing:0}html body label{font-size:12.5px}',
  // title on its own line at the top, the Admin / Teacher / Student tabs below it (user's request 2026-12-04)
  'html body .top{flex-direction:column;align-items:flex-start;flex-wrap:nowrap;padding:0 0 4px;gap:10px}html body .top nav{margin:0;display:flex;align-self:stretch;width:100%}html body .top nav button{flex:1 1 0;text-align:center;justify-content:center}',
  'html body .logo{font-weight:700;font-size:26px;letter-spacing:-.02em;white-space:nowrap}html body nav button{font-size:13px}html body .btn,html body nav button.btn{font-weight:600;font-size:13px}',
  'html body .card:not(.nowbox){background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px;margin:14px 0 0}',
  'html body .logo u{background:var(--acc);color:var(--accT)}',
  `html body .bar{background:${mix('var(--ink)', 14, 'transparent')}}`,
  'html body .bar i{background:var(--acc)}',
  'html body td.now .chip,html body .dr.on .chip,html body .av.nowc{outline-color:var(--now)}',
  `html body .who.present i{background:${mix('var(--ok)', 22)};border-color:var(--ok);color:var(--ok)}`,
  `html body .who.absent i{background:${mix('var(--bad)', 18)};border-color:var(--bad);color:var(--bad)}`,
  `html body .stc.P,html body .av.free,html body .seg button.on.p{background:${mix('var(--ok)', 20)};color:var(--ok)}`,
  `html body .stc.A,html body .av.need,html body .seg button.on.a{background:${mix('var(--bad)', 18)};color:var(--bad)}`,
  `html body .av.busy{background:${mix('var(--acc)', 22)};color:var(--ink)}`,
  // period column (P1 + time) stays in view while the days scroll sideways, on phone and laptop alike
  'html body .wrap tr>th:first-child{position:sticky;left:0;z-index:2;background:var(--card);min-width:64px;padding-right:6px;box-shadow:6px 0 0 var(--card)}',
  'html body .wrap tr>th:first-child small{white-space:nowrap;font-size:11px}',
].join('');

// Holiday dots in the date picker: a clearer red than the theme's soft --bad (user's request 2026-12-04).
const HOL_RED = 'color-mix(in srgb,var(--bad) 40%,#ff2b2b)';

// Google Play (2026-12-11, user's request): every profile links to the public privacy policy, terms
// and account-deletion pages (static files in apps/student-app/public, served by the Student App
// web site). The School App's WebView opens them in the phone's browser (external https link).
// LEGAL_URL (build time) moves them, e.g. to the company domain; the Student App reads
// EXPO_PUBLIC_LEGAL_URL. Live only (the proof build matches the design). "Delete account" opens the
// in-app request (bridge lvDelAcct, POST /v1/me/deletion-request; AUDIT.md finding 8).
const LEGAL_BASE = (process.env.LEGAL_URL || 'https://school-erp-student-web.onrender.com').replace(
  /\/$/,
  '',
);
const LEGAL_LINKS =
  `(BR.live?'<p class="note" style="text-align:center;margin:16px 2px 4px">` +
  `<a href="${LEGAL_BASE}/privacy-policy.html" target="_blank" rel="noopener" style="color:inherit">Privacy policy</a> · ` +
  `<a href="${LEGAL_BASE}/terms.html" target="_blank" rel="noopener" style="color:inherit">Terms &amp; conditions</a> · ` +
  `<a role="button" tabindex="0" data-act="lvDelAcct" style="color:inherit;text-decoration:underline;cursor:pointer">Delete account</a></p>':'')`;

export const JS_PATCHES = [
  // Play Store (docs/play-store/AUDIT.md finding 4, user's decision 2026-12-12): no design sample
  // data in live mode for the Principal and Vice Principal either. BR.lv2 (src/bridge.js) gives the
  // sample-only screens the design's own "Coming soon" card; My profile shows the account's own
  // details; Classes and sections drops the invented exam and attendance figures.
  {
    name: 'principal and vice principal: live hooks for honest screens',
    find: 'function v2render(keep){',
    replace: 'if(BR.live)BR.lv2({V:V,NOTIFS:NOTIFS});\nfunction v2render(keep){',
  },
  {
    name: 'my profile: the signed-in role, not always the Principal',
    find: "V['pprofile']=function(){var r=ROLES.principal;",
    replace: "V['pprofile']=function(){var r=ROLES[BR.live&&ROLES[S.role]?S.role:'principal'];",
  },
  {
    name: "my profile: only the account's own details",
    find: "+kv({'Employee ID':'EMP-PR-0001','Designation':'Principal',",
    replace:
      "+kv(BR.live?BR.myKv(r.name,SCHOOL.code):{'Employee ID':'EMP-PR-0001','Designation':'Principal',",
  },
  {
    name: 'classes and sections: no invented pass rate per section',
    find: "end:'<span class=\"'+(st2.pass<85?'warn':'')+'\">'+st2.pass+'%</span><small>pass rate</small>',",
    replace:
      "end:BR.live?'':'<span class=\"'+(st2.pass<85?'warn':'')+'\">'+st2.pass+'%</span><small>pass rate</small>',",
  },
  {
    name: 'classes and sections: section sheet without invented results',
    find: "{'Students':st2.n+'<small>'+st2.b+' boys, '+st2.g+' girls</small>','Attendance':",
    replace:
      "BR.live?{'Students':st2.n+'<small>'+st2.b+' boys, '+st2.g+' girls</small>','Subjects':subjOf(c,s).join(', ')}:{'Students':st2.n+'<small>'+st2.b+' boys, '+st2.g+' girls</small>','Attendance':",
  },
  {
    name: 'classes and sections: class row without an invented pass rate',
    find: '+cn+\' students · pass rate \'+(cn?Math.round(cp/cn):0)+\'%</p></div><span class="lk" style="font-size:12px">Ranking</span>',
    replace:
      "+cn+' students'+(BR.live?'':' · pass rate '+(cn?Math.round(cp/cn):0)+'%')+'</p></div>'+(BR.live?'':'<span class=\"lk\" style=\"font-size:12px\">Ranking</span>')+'",
  },
  {
    name: 'classes and sections: real attendance today, no exam name',
    find: "return {title:'Classes and sections',sub:SCHOOL.year+' · Unit Test 2',body:\n  ms([[String(CLS12.length),'Classes'],[all.length,'Sections'],[tot.toLocaleString('en-IN'),'Students'],[(tot?Math.round(ta/tot):0)+'%','Attendance']])",
    replace:
      "return {title:'Classes and sections',sub:SCHOOL.year+(BR.live?'':' · Unit Test 2'),body:\n  ms([[String(CLS12.length),'Classes'],[all.length,'Sections'],[tot.toLocaleString('en-IN'),'Students'],[BR.live?(BR.today().stuPct===null?'—':BR.today().stuPct+'%'):(tot?Math.round(ta/tot):0)+'%','Attendance']])",
  },
  {
    // Admin home: the setup was sent and waits for the Principal; it is not asked for again after
    // signing in again (live app only).
    name: 'admin home: academic setup waiting for Principal approval',
    find: '\'\'+(FS.pending?\'<button class="flag" style="width:100%;text-align:left;border-left-color:var(--c4);margin-bottom:14px" data-go="setup">\'',
    replace:
      '\'\'+(BR.live&&FS.waiting?\'<button class="flag info" style="width:100%;text-align:left;margin-bottom:14px" data-go="myreq">\'+ic(\'clock\',\'s\')+\'<div><b>Waiting for Principal approval.</b><br>Your academic setup was sent. It will appear here once it is approved. Tap to see your requests.</div></button>\':FS.pending?\'<button class="flag" style="width:100%;text-align:left;border-left-color:var(--c4);margin-bottom:14px" data-go="setup">\'',
  },
  {
    // The Admin's request page: once an addition is approved, the login details of the new account
    // (shown once), the button that gets them, or where to ask when they are gone (live app only).
    name: 'approval detail: login details of an approved addition (the requester)',
    find: "  +sec('Approval history')+'<div class=\"card\"><ol class=\"tl\">'+steps+'</ol></div>'\n  +(a.status==='pending'&&dec?field('Comment'",
    replace:
      "  +(BR.live&&BR.credCard?BR.credCard(a):'')+sec('Approval history')+'<div class=\"card\"><ol class=\"tl\">'+steps+'</ol></div>'\n  +(a.status==='pending'&&dec?field('Comment'",
  },
  // Teacher homework: open one to see who submitted it, sample data (user's request 2026-12-08).
  {
    name: 'teacher homework: submitted students inside each homework',
    find: "V['hwnew']=function(){return {title:'Assign homework',body:'<div class=\"two\">'+field('Class','<select",
    replace:
      "var HWS=[['Exercise 7.3, Q1–Q8','8-B Mathematics','due Fri 11 Dec',7],['Worksheet: Linear equations','9-A Mathematics','due Sat 12 Dec',9],['Chapter 5 revision test','10-A Mathematics','due Mon 14 Dec',0],['Exercise 7.2','8-B Mathematics','closed 4 Dec',11],['Exercise 7.1','8-B Mathematics','closed 1 Dec',12]];\nvar HWN=['Aarav Bhoyar','Ananya Meshram','Arjun Wankhede','Diya Khobragade','Ishita Dhote','Kabir Thakre','Manav Gajbhiye','Neha Raut','Ojas Shende','Riya Tembhurne','Saanvi Raut','Vivaan Bisen'];\nif(BR.live){var hwRow=function(i){var h=HWS[i];return row({t:h[0],d:h[1]+', '+h[2],end:h[3]+'/'+HWN.length+'<small>submitted</small>',go:'hwd:'+i})};\nV['teacher.homework']=function(){return {title:'Homework',body:'<button class=\"bt w\" data-go=\"hwnew\">'+ic('plus','s')+'Assign homework</button>'+sec('Due soon')+card([0,1,2].map(hwRow))+sec('Closed')+card([3,4].map(hwRow))}};\nV.hwd=function(i){var h=HWS[+i]||HWS[0],who=function(list,done){return list.length?card(list.map(function(n){return row({av:n.split(' ').map(function(w){return w[0]}).join(''),t:n,end:done?'<span class=\"ok\">Submitted</span>':'<span class=\"bad\">Not submitted</span>'})})):'<div class=\"card pad\"><p class=\"faint\">No students.</p></div>'};\nreturn {title:h[0],sub:h[1]+', '+h[2],body:sec('Submitted ('+h[3]+')')+who(HWN.slice(0,h[3]),true)+sec('Not submitted ('+(HWN.length-h[3])+')')+who(HWN.slice(h[3]),false)}}}\nV['hwnew']=function(){return {title:'Assign homework',body:'<div class=\"two\">'+field('Class','<select",
  },
  // Teacher home, current period card: only class, subject, timing and Attendance (user's request
  // 2026-12-08).
  {
    name: 'teacher home: current period card without room and topic',
    find: ' +\'<div class="card pad" style="border-left:3px solid var(--ac)"><p class="faint">Now in R-204, until 11:30</p><h3 class="serif" style="font-size:19px;margin:4px 0 0;line-height:1.25">8-B Mathematics: Cubes and cube roots</h3><div class="btns"><button class="bt ol" data-go="tab:attendance">Attendance</button></div></div>\'',
    replace:
      ' +(BR.live?\'<div class="card pad" style="border-left:3px solid var(--ac)"><p class="faint">10:45 – 11:30</p><div style="display:flex;align-items:center;gap:10px;margin-top:6px"><h3 class="serif" style="font-size:19px;margin:0;flex:1;min-width:0;line-height:1.25">8-B Mathematics</h3><button class="bt ol" style="flex:none;padding:10px 14px" data-go="tab:attendance">Attendance</button></div></div>\':\'<div class="card pad" style="border-left:3px solid var(--ac)"><p class="faint">Now in R-204, until 11:30</p><h3 class="serif" style="font-size:19px;margin:4px 0 0;line-height:1.25">8-B Mathematics: Cubes and cube roots</h3><div class="btns"><button class="bt ol" data-go="tab:attendance">Attendance</button></div></div>\')',
  },
  // Teacher nav bar and the new home pages, with sample data (user's request 2026-12-08).
  {
    name: 'teacher: nav bar and sample pages',
    find: "V['tt']=function(){return {title:'My timetable',body:ttFrame('teacher')}};",
    replace: `V['tt']=function(){return {title:'My timetable',body:ttFrame('teacher')}};
if(BR.live){ROLES.teacher.tabs=[['home','Today','home'],['marks','Marks','pen'],['tassign','Assignment','doc'],['msgs','Community','msg'],['more','Profile','avatar']];
MORE.teacher=MORE.teacher.slice(1);
V.tassign=function(){return {title:'Assignments',sub:'Mathematics',body:sec('Open')+card([row({ico:'doc',t:'Linear equations project',d:'9-A, due 14 Dec',end:'12/40<small>submitted</small>'}),row({ico:'doc',t:'Cube roots practice set',d:'8-B, due 16 Dec',end:'6/25<small>submitted</small>'}),row({ico:'doc',t:'Trigonometry model',d:'10-A, due 20 Dec',end:'0/42<small>submitted</small>'})])+sec('Closed')+card([row({ico:'doc',t:'Data handling chart',d:'8-B, closed 2 Dec',end:'25/25'})])}};
var SYL=[['8-B','Mathematics',[['Rational numbers',['Properties of rational numbers','Rational numbers on a number line','Operations on rational numbers'],3],['Linear equations',['Solving equations','Variable on both sides','Word problems'],3],['Cubes and cube roots',['Perfect cubes','Cube root by prime factors','Cube root by estimation'],2],['Mensuration',['Area of trapezium','Surface area','Volume'],0]]],
['9-A','Mathematics',[['Number systems',['Irrational numbers','Real numbers','Laws of exponents'],3],['Polynomials',['Zeroes of a polynomial','Remainder theorem','Factorisation'],3],['Linear equations',['Equations in two variables','Graph of an equation'],1],['Triangles',['Congruence','Inequalities'],0]]],
['9-B','Science',[['Matter',['States of matter','Evaporation'],2],['Cell',['Cell structure','Cell organelles'],2],['Motion',['Speed and velocity','Acceleration','Graphs of motion'],1],['Gravitation',['Free fall','Mass and weight'],0]]],
['10-A','Mathematics',[['Real numbers',['Fundamental theorem','Irrational numbers'],2],['Quadratic equations',['Factorisation','Quadratic formula'],2],['Trigonometry',['Trigonometric ratios','Standard angles','Identities'],1],['Statistics',['Mean','Median and mode'],0]]]];
var SYLM={};try{SYLM=JSON.parse(localStorage.getItem('sylDone'))||{}}catch(e){}
var sylIs=function(c,l,t){var v=SYLM[c+'.'+l+'.'+t];return v===undefined?t<SYL[c][2][l][2]:v};
var sylLesson=function(c,l){var topics=SYL[c][2][l][1];return [topics.filter(function(_,t){return sylIs(c,l,t)}).length,topics.length]};
var sylClass=function(c){return SYL[c][2].reduce(function(n,_,l){var x=sylLesson(c,l);return [n[0]+x[0],n[1]+x[1]]},[0,0])};
var sylNum=function(n){return Math.round(n[0]*100/n[1])+'%'},sylEnd=function(n){return sylNum(n)+'<small>done</small>'};
window.sylAll=function(){return sylNum(SYL.reduce(function(n,_,c){var x=sylClass(c);return [n[0]+x[0],n[1]+x[1]]},[0,0]))};
window.sylMark=function(c,l,t){SYLM[c+'.'+l+'.'+t]=!sylIs(c,l,t);try{localStorage.setItem('sylDone',JSON.stringify(SYLM))}catch(e){}render(true)};
V.tsyll=function(){return {title:'Syllabus',body:card(SYL.map(function(c,i){return row({ico:'book',t:c[0],d:c[1],end:sylEnd(sylClass(i)),go:'tsylc:'+i})}))}};
V.tsylc=function(i){var c=SYL[+i]?+i:0;return {title:SYL[c][0],sub:SYL[c][1],body:sec('Lessons')+card(SYL[c][2].map(function(l,j){var n=sylLesson(c,j);return row({ico:'book',t:l[0],d:n[0]+' of '+n[1]+' topics done',end:sylEnd(n),go:'tsyll1:'+c+'.'+j})}))}};
V.tsyll1=function(k){var x=String(k).split('.'),c=+x[0],j=+x[1];if(!SYL[c]||!SYL[c][2][j]){c=0;j=0}var l=SYL[c][2][j];return {title:l[0],sub:SYL[c][0]+' '+SYL[c][1],body:sec(sylNum(sylLesson(c,j))+' done')+'<div class="card">'+l[1].map(function(name,t){var on=sylIs(c,j,t);return '<div class="mrow"><span class="rm">'+name+'</span><button class="'+(on?'ok':'bt ol')+'" style="flex:none;min-width:68px;height:36px;padding:0 12px;display:flex;align-items:center;justify-content:center'+(on?';background:none;border:0':'')+'" aria-label="'+(on?'Done, tap to undo':'Mark as done')+'" aria-pressed="'+on+'" onclick="sylMark('+c+','+j+','+t+')">'+(on?ic('tick'):'Mark as done')+'</button></div>'}).join('')+'</div><p class="note">Tap Mark as done when a topic is finished. Tap the tick to undo.</p>'}};
var EXS=[['ut1','Unit Test 1','2026-07-20','09:00'],['ut2','Unit Test 2','2026-09-14','09:00'],['ut3','Unit Test 3','2026-11-23','09:00'],['ut4','Unit Test 4','2026-12-10','09:00'],['mid','Mid Term','2026-12-15','10:00'],['end','End Sem','2027-03-16','10:00'],['pr','Practical','2027-01-05','11:00'],['or','Oral Test','2027-01-12','11:00'],['rt','Re-test','2027-01-19','10:00']],EXTABS=[['ut','Unit Test'],['mid','Mid Term'],['end','End Sem']],EXGRP={ut:['ut1','ut2','ut3','ut4','other']},EXOTH=['pr','or','rt'],EXSUB=['Mathematics','Science','English','Hindi','Social Science','Marathi'],EXCLS=['7-C','8-B','9-A','9-B','10-A'];
var exAdd=function(iso,n){var d=new Date(iso+'T00:00:00');while(n>0){d.setDate(d.getDate()+1);if(d.getDay()!==0)n--}return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
var exMine=function(){var me=BR.tchInfo?BR.tchInfo():null;me=me||{subjects:['Mathematics'],taught:['8-B','9-A','10-A'],ct:'8-B'};if(!me.subjects.length)me={subjects:['Mathematics','Science','Hindi','Marathi'],taught:me.taught.length>1?me.taught:['8-B','9-A','10-A'],ct:me.ct};me.subjects.forEach(function(x){if(EXSUB.indexOf(x)<0)EXSUB.push(x)});(me.taught||[]).concat(me.ct?[me.ct]:[]).forEach(function(x){if(EXCLS.indexOf(x)<0)EXCLS.push(x)});var out=[];EXS.forEach(function(x){EXSUB.forEach(function(s,i){EXCLS.forEach(function(c){var own=me.subjects.indexOf(s)>=0&&(!me.taught.length||me.taught.indexOf(c)>=0),ct=!!me.ct&&c===me.ct;if(own||ct)out.push({e:x[0],s:s,c:c,d:exAdd(x[2],i),t:x[3],own:own,mine:ct})})})});return out};
window.texamNext=function(){var t=todayIso(),n=exMine().filter(function(x){return x.d>=t}).sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0})[0];return n?n.d.slice(8)+' '+MN[+n.d.slice(5,7)-1]:'None'};
window.exPick=function(k,v){S[k]=v;render(true)};
V.texam=function(){var t=todayIso(),T=S.exT||'ut',ids=EXGRP[T],cur=T,k=T==='ut'?'exU':'exO';
if(ids){cur=S[k];if(ids.indexOf(cur)<0){var up=EXS.filter(function(x){return ids.indexOf(x[0])>=0&&exAdd(x[2],EXSUB.length-1)>=t})[0];cur=up?up[0]:ids[ids.length-1]}}
var OT=EXS.filter(function(x){return EXOTH.indexOf(x[0])>=0}),ex=cur==='other'?['other','Other',OT[0][2],'']:EXS.filter(function(x){return x[0]===cur})[0],last=cur==='other'?exAdd(OT[OT.length-1][2],EXSUB.length-1):exAdd(ex[2],EXSUB.length-1),f=function(i){return +i.slice(8)+' '+MN[+i.slice(5,7)-1]};
var rows=exMine().filter(function(r){return cur==='other'?EXOTH.indexOf(r.e)>=0:r.e===cur}).sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:a.c<b.c?-1:1});
var seg='<div style="display:flex;border:1px solid var(--line);border-radius:999px;padding:4px;margin-bottom:12px;background:var(--card)">'+EXTABS.map(function(x){var on=x[0]===T;return '<button style="flex:1;display:flex;align-items:center;justify-content:center;text-align:center;padding:9px 2px;border-radius:999px;font-size:12.5px;font-weight:600;border:0;white-space:nowrap;'+(on?'background:var(--ac);color:var(--on)':'background:none;color:var(--mut)')+'" aria-pressed="'+on+'" onclick="exPick(&quot;exT&quot;,&quot;'+x[0]+'&quot;)">'+x[1]+'</button>'}).join('')+'</div>';
var opts=(ids?EXS.filter(function(x){return ids.indexOf(x[0])>=0}).concat([['other','Other']]):[ex]);
var dd=!ids?'':'<select class="in" aria-label="Exam" style="margin-bottom:12px" onchange="exPick(&quot;'+k+'&quot;,this.value)"'+(ids?'':' disabled')+'>'+opts.map(function(x){return '<option value="'+x[0]+'"'+(x[0]===cur?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select>';
var EXM={ut1:[30,60],ut2:[30,60],ut3:[30,60],ut4:[30,60],mid:[50,120],end:[80,180],pr:[25,60],or:[20,30],rt:[30,60]},WDS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
var h12=function(m){var h=Math.floor(m/60)%24,mm=m%60;return (h%12||12)+':'+String(mm).padStart(2,'0')+' '+(h<12?'AM':'PM')},durT=function(n){return n%60?(n<60?n+' min':(n/60)+' hr'):(n/60)+' hr'};
var pill='display:inline-block;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:600;background:var(--card2,var(--line));color:var(--ac);margin-left:8px;vertical-align:middle';
var exCards=function(rows){var mon='';return rows.map(function(r){var dt=new Date(r.d+'T00:00:00'),xe=EXS.filter(function(x){return x[0]===r.e})[0],em=EXM[r.e]||[30,60],m0=xe[3].split(':'),st=+m0[0]*60+ +m0[1],ym=MNF[dt.getMonth()]+' '+dt.getFullYear(),hd=ym!==mon?'<h3 style="text-align:center;font-size:15px;font-weight:700;margin:14px 0 10px">'+ym+'</h3>':'';mon=ym;
return hd+'<div style="display:flex;align-items:center;gap:14px;padding:14px;margin-bottom:12px;border:1px solid var(--line);border-radius:14px;background:var(--card)"><div style="flex:none;width:44px;text-align:center;padding-right:14px;border-right:1px solid var(--line)"><div style="font-size:24px;font-weight:700;line-height:1.1">'+dt.getDate()+'</div><div style="font-size:13px;font-weight:700">'+MN[dt.getMonth()]+'</div><div class="faint" style="font-size:12px">'+WDS[dt.getDay()]+'</div></div><div style="min-width:0"><div style="font-size:17px;font-weight:700;line-height:1.3">'+r.s+'<span style="'+pill+'">'+xe[1]+'</span></div><div style="margin-top:6px;font-size:15px;font-weight:700">'+r.c+'</div><div class="faint" style="margin-top:4px;font-size:13.5px;display:flex;align-items:center;gap:6px">'+ic('clock','s')+h12(st)+' - '+h12(st+em[1])+' ('+durT(em[1])+')</div><div class="faint" style="margin-top:4px;font-size:13.5px;display:flex;align-items:center;gap:6px">'+ic('doc','s')+em[0]+' Marks</div></div></div>'}).join('')};
var tc=BR.tchInfo?BR.tchInfo():null;tc=tc||{ct:'8-B'};
var mineR=rows.filter(function(r){return r.own}),clsR=rows.filter(function(r){return r.mine}),list='';
var V2=S.exV||(tc.ct?'cls':'sub');
var sc='<div style="display:flex;gap:8px;margin:0 0 12px">'+[['cls','Your class'],['sub','Your subjects']].map(function(x){var on=x[0]===V2;return '<button style="flex:1;display:flex;align-items:center;justify-content:center;text-align:center;padding:10px 4px;border-radius:12px;font-size:14px;font-weight:700;border:1px solid '+(on?'var(--ac)':'var(--line)')+';'+(on?'background:var(--ac);color:var(--on)':'background:var(--card);color:var(--mut)')+'" aria-pressed="'+on+'" onclick="exPick(&quot;exV&quot;,&quot;'+x[0]+'&quot;)">'+x[1]+'</button>'}).join('')+'</div>';
if(V2==='cls'){if(!tc.ct)list='<div class="card pad"><p class="faint">You are not a class teacher.</p></div>';else if(clsR.length)list=sec('Class '+tc.ct)+exCards(clsR)}
else if(mineR.length)list=exCards(mineR);
if(!list)list='<div class="card pad"><p class="faint">No papers for this exam.</p></div>';
return {title:'Exam timetable',sub:'2026–27',body:seg+dd+sc+'<p class="note" style="margin:0 0 4px">'+ex[1]+': '+f(ex[2])+' to '+f(last)+' '+last.slice(0,4)+'</p>'+list}}}`,
  },
  {
    name: 'teacher: messages page is Community',
    find: "V['teacher.msgs']=function(){return {title:'Messages',sub:'Class and staff groups',",
    replace:
      "V['teacher.msgs']=function(){if(BR.live)return {title:'Community',sub:'Coming soon',body:'<div class=\"card empty\">Messages and groups are coming soon.</div>'};return {title:'Messages',sub:'Class and staff groups',",
  },
  // Messaging and groups are not in V1 (no backend): in live mode every role shows a design-styled
  // "Coming soon" instead of the prototype's sample groups and chats; API-off build unchanged.
  {
    name: 'principal and vice principal: Messages page is Coming soon',
    find: "V['comm']=function(){var D2=GROUPS.filter(function(g){return g.def})",
    replace:
      "V['comm']=function(){if(BR.live)return {title:'Messages',sub:'Coming soon',body:'<div class=\"card empty\">Messages and groups are coming soon.</div>'};var D2=GROUPS.filter(function(g){return g.def})",
  },
  {
    name: 'non-teaching staff: Messages page is Coming soon',
    find: "V['smsgs']=function(){return {title:'Messages',sub:'Internal only',body:'<button",
    replace:
      "V['smsgs']=function(){if(BR.live)return {title:'Messages',sub:'Coming soon',body:'<div class=\"card empty\">Messages and groups are coming soon.</div>'};return {title:'Messages',sub:'Internal only',body:'<button",
  },
  {
    name: 'admin: no sample Messages groups row on the Communication page',
    find: "  row({ico:'msg',t:'Messages',d:'Text-only groups with staff'",
    replace: "  BR.live?'':row({ico:'msg',t:'Messages',d:'Text-only groups with staff'",
  },
  // Teacher home: nothing repeats. Attendance is only on the top card; Marks, Homework and Community
  // are only in the nav bar (user's request 2026-12-08).
  {
    name: 'teacher home: tiles in priority order',
    count: 2,
    find: "+tiles([['tab:attendance','24/25','Present in 8-B today','--c1'],['tab:homework','3','Homework due this week','--c2'],['tab:msgs','2','Unread messages','--c3'],['marks','15','Marks left to enter','--c4']])\n +sec('Your class, 8-B')",
    replace:
      "+tiles(BR.live?[['tab:homework','3','Homework due','--c1'],['tsyll',sylAll(),'Syllabus done','--c2'],['tt','5','Timetable','--c3'],['texam',texamNext(),'Exam timetable','--c1']]:[['tab:attendance','24/25','Present in 8-B today','--c1'],['tab:homework','3','Homework due this week','--c2'],['tab:msgs','2','Unread messages','--c3'],['marks','15','Marks left to enter','--c4']])\n +sec('Your class, 8-B')",
  },

  // Assign homework: class and section as two dropdowns, the app calendar with past dates blocked,
  // no attachment (user's request 2026-12-08). What was typed is kept while the calendar opens.
  {
    name: 'assign homework: class + section, app calendar, no attachment',
    find: "V['hwnew']=function(){return {title:'Assign homework',body:'<div class=\"two\">'+field('Class','<select class=\"in\">'+[[1,4]",
    replace: `function hwF(){var t=todayIso();if(!S.hw)S.hw={c:'8',s:'B',sub:'Mathematics',t:'',i:'',a:t,d:dPlus(t,2)};if(S.hw.a<t)S.hw.a=t;if(S.hw.d<S.hw.a)S.hw.d=S.hw.a;return S.hw}
CALK.hwA={get:function(){return hwF().a},set:function(v){S.hw.a=v;if(S.hw.d<v)S.hw.d=v},lbl:'assigned date'};
CALK.hwD={get:function(){return hwF().d},set:function(v){S.hw.d=v},lbl:'submission date',min:function(){return hwF().a}};
function hwLive(){var F=hwF(),opt=function(list,sel){return list.map(function(v){return '<option'+(String(v)===sel?' selected':'')+'>'+v+'</option>'}).join('')},cls=[1,2,3,4,5,6,7,8,9,10,11,12];
 return {title:'Assign homework',body:'<div class="two">'+field('Class','<select class="in" aria-label="Class" onchange="S.hw.c=this.value;S.hw.s=SEC(+this.value)[0];render(true)">'+opt(cls,F.c)+'</select>')+field('Section','<select class="in" aria-label="Section" onchange="S.hw.s=this.value;render(true)">'+opt(SEC(+F.c),F.s)+'</select>')+'</div>'
 +field('Subject','<select class="in" aria-label="Subject" onchange="S.hw.sub=this.value">'+opt(['Mathematics'].concat(SUBJ.filter(function(x){return x!=='Mathematics'})),F.sub)+'</select>')
 +field('Title','<input class="in" value="'+esc(F.t)+'" placeholder="e.g. Exercise 7.4, Q1–Q10" oninput="S.hw.t=this.value">')
 +field('Instructions','<textarea class="in" placeholder="What should students do?" oninput="S.hw.i=this.value">'+esc(F.i)+'</textarea>')
 +'<div class="two">'+field('Assigned on',calTrig('hwA',dayShort(F.a)))+field('Submit by',calTrig('hwD',dayShort(F.d)))+'</div>',
 dock:'<div class="btns"><button class="bt" data-act="toast:Homework assigned to '+esc(F.c+'-'+F.s)+'|back">Assign to class</button></div>'}}
V['hwnew']=function(){if(BR.live)return hwLive();return {title:'Assign homework',body:'<div class="two">'+field('Class','<select class="in">'+[[1,4]`,
  },
  // Fee Structure: no "Development Fee" type, also not in the sample Class 10 structure (user's request 2026-12-04).
  {
    name: 'fee structure: no Development Fee type',
    find: "var FEE_T=['Admission Fee','Tuition Fee','Annual Charges','Development Fee','Examination Fee'];",
    replace: "var FEE_T=['Admission Fee','Tuition Fee','Annual Charges','Examination Fee'];",
  },
  {
    name: 'fee structure: sample Class 10 without Development Fee',
    find: "10:{'Tuition Fee':34000,'Annual Charges':5000,'Development Fee':3000,'Examination Fee':2500}",
    replace: "10:{'Tuition Fee':34000,'Annual Charges':5000,'Examination Fee':2500}",
  },
  {
    name: 'holiday picker: red dot on days that are already holidays',
    find: '.hpc button.hol::after{content:"";position:absolute;bottom:3px;left:50%;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:var(--bad);z-index:2}',
    replace: `.hpc button.hol::after{content:"";position:absolute;bottom:3px;left:50%;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:${HOL_RED};z-index:2}`,
  },
  {
    name: 'holiday picker: red dot in the "Already a holiday" key',
    find: '.hpdot{display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--bad);margin-right:6px;vertical-align:1px}',
    replace: `.hpdot{display:inline-block;width:6px;height:6px;border-radius:50%;background:${HOL_RED};margin-right:6px;vertical-align:1px}`,
  },
  // ---------- approvals (slice 3 rest): "Your requests" / "My approval requests" list the signed-in
  // member's own requests from the API, not the prototype's sample requester by name
  {
    name: 'my approval requests: own requests',
    find: "APPROVALS.filter(function(a){return a.by==='Kavita Joshi'})",
    replace: "APPROVALS.filter(function(a){return BR.live?!!a.mine:a.by==='Kavita Joshi'})",
    count: 3,
  },
  // The Principal's and Vice Principal's approval lists and "waiting" counts hold requests they
  // can decide: their own requests show only under "Your requests" (the server refuses them too).
  {
    name: 'approver lists: not their own requests (pending)',
    find: "function pending(){return APPROVALS.filter(function(a){return a.status==='pending'})}",
    replace:
      "function pending(){return APPROVALS.filter(function(a){return a.status==='pending'&&!(BR.live&&a.mine&&(S.role==='principal'||S.role==='vp'))})}",
    count: 2,
  },
  {
    name: 'approver lists: not their own requests (Approvals tab)',
    find: 'items=APPROVALS.filter(function(a){return a.status===f}),c=function(k){return APPROVALS.filter(function(a){return a.status===k}).length}',
    replace:
      'items=APPROVALS.filter(function(a){return a.status===f&&!(BR.live&&a.mine)}),c=function(k){return APPROVALS.filter(function(a){return a.status===k&&!(BR.live&&a.mine)}).length}',
  },
  // ---------- start-up: with the API, the first screen is drawn after the user's data is loaded
  {
    name: 'part 1: no early first render',
    find: "try{render()}catch(e){S.stack=[];S.tab='home';S.seg={};render()}",
    replace: "if(!BR.live){try{render()}catch(e){S.stack=[];S.tab='home';S.seg={};render()}}",
  },
  {
    name: 'part 1: admin school mode comes from the API',
    find: "{var amd=null;try{amd=localStorage.getItem('vps-adm-mode')}catch(_){}if(S.role==='admin')admMode(amd==='new')}",
    replace:
      "if(!BR.live){var amd=null;try{amd=localStorage.getItem('vps-adm-mode')}catch(_){}if(S.role==='admin')admMode(amd==='new')}",
  },
  {
    name: 'admMode: the school is the one loaded from the API',
    find: 'function admMode(fresh){if(!CLS0){',
    replace: 'function admMode(fresh){if(BR.live)return BR.admMode(fresh);if(!CLS0){',
  },
  {
    name: 'part 2: hand its own data to the bridge, then boot',
    find: '__unpatchEL();\nrender();\n\n})();',
    replace:
      'window.__P2={ADM:ADM,ROLES:ROLES,SCHOOL:SCHOOL,NOTICES:NOTICES,A:A,A_ADD:A_ADD,NA:NA,ago:ago,renderAuth:renderAuth,aEnter:aEnter,aPrincipalLogin:aPrincipalLogin,toast:toast,sheet:sheet,closeSheet:closeSheet,getCR:function(){return CR},setCR:function(v){CR=v},AS:AS,aHead:aHead,aField:aField,aIn:aIn,aBtn:aBtn,aRoleName:aRoleName};\n__unpatchEL();\nBR.boot(render);\n\n})();',
  },

  // ---------- actions: the bridge gets the first look at every button action
  {
    name: 'part 1 act: bridge first',
    find: 'function act(a,el){\n',
    replace: 'function act(a,el){if(BR.act1(a,el))return;\n',
  },
  {
    name: 'part 2 act: bridge first',
    find: 'function act(a){\n',
    replace: 'function act(a){if(BR.act2(a))return;\n',
  },

  // ---------- sign-in (part 2 draws every sign-in screen)
  {
    name: 'username sign-in goes to the API',
    find: "setTimeout(function(){A.busy=false;window.__admNew=A.role==='admin'&&String(A.user||'').toLowerCase()===A_ADM_NEW;aEnter(A.role)},700);return}break;",
    replace:
      "if(!BR.live){setTimeout(function(){A.busy=false;window.__admNew=A.role==='admin'&&String(A.user||'').toLowerCase()===A_ADM_NEW;aEnter(A.role)},700);return}BR.signIn(A.role,A.user,pw).then(function(go){A.busy=false;if(go!==false)aEnter(A.role)},function(m){A.busy=false;A.err={login:m};renderAuth()});return}break;",
  },
  {
    // A temporary password first shows the bridge's "Set your password" sign-in step (built from
    // the design's own sign-in parts, skippable until it expires); it takes the sign-in "next" button.
    // Part 1 keeps an unused copy of the sign-in code, hence 2.
    name: 'sign-in next: the bridge first (set your password)',
    find: 'function aNext(){',
    replace: 'function aNext(){if(BR.aNext())return;',
    count: 2,
  },
  {
    // Download, next to Copy, only right after an account is created with the API (never in the
    // API-off proof build, which must stay identical to the design). Uses the shown state only.
    name: 'login details: Download credentials (Admin adds staff and students)',
    find: "<button class=\"bt ol\" data-act=\"rqcp:all\">'+ic('attach','s')+'Copy login details</button></div>'",
    replace:
      "<button class=\"bt ol\" data-act=\"rqcp:all\">'+ic('attach','s')+'Copy login details</button>'+(BR.live?'<button class=\"bt ol\" data-act=\"rqdl\">'+ic('upload','s dl')+'Download credentials</button>':'')+'</div>'",
  },
  {
    name: 'login details: Download credentials (Principal adds Admin or Vice Principal)',
    find: "+'<span class=\"lbl\">Share login details</span><div class=\"shr v2s\">'+['whatsapp','copy','sms','email','more'].map(pShareBtn).join('')+'</div>'",
    replace:
      "+'<span class=\"lbl\">Share login details</span><div class=\"shr v2s\">'+['whatsapp','copy','sms','email','more'].map(pShareBtn).join('')+'</div>'+(BR.live&&!c.reset?'<div class=\"btns\" style=\"margin:-4px 0 6px\"><button class=\"bt ol\" data-act=\"credDl\">'+ic('upload','s dl')+'Download credentials</button></div>':'')",
  },
  {
    // The design draws passwords with Math.random and may leave out a capital or a small letter,
    // which the API refuses; the bridge draws them securely, by the API's rule.
    name: 'generated passwords come from the bridge',
    find: 'function admPass(){',
    replace: 'function admPass(){if(BR.live)return BR.pass();',
  },
  {
    // School usernames are SCH + 4 digits + role code (S, A, VP, TS, NTS) + 4 digits.
    name: 'username format allows three-letter role codes (NTS)',
    find: '/^sch\\d{4}[a-z]{1,2}\\d{4,6}$/i',
    replace: '/^sch\\d{4}[a-z]{1,3}\\d{4,6}$/i',
    count: 4,
  },
  {
    name: 'username examples in the real format',
    find: "var A_DEMO={vp:'sch0001vp101001',admin:'sch0001a0111',teacher:'sch0001t0201',staff:'sch0001s0301'};",
    replace:
      "var A_DEMO=BR.live?{principal:'name@school.in',vp:'SCH0001VP0001',admin:'SCH0001A0001',teacher:'SCH0001TS0001',staff:'SCH0001NTS0001'}:{vp:'sch0001vp101001',admin:'sch0001a0111',teacher:'sch0001t0201',staff:'sch0001s0301'};",
    count: 2,
  },
  // Public staging has no OTP (OTP_PROVIDER=disabled, GET /v1/auth/options): the Principal uses
  // the existing username/password screen with their email instead of the phone screens.
  {
    name: 'principal: password sign-in when OTP is off (role button)',
    find: "ago(A.role==='principal'?'p-phone':'login')",
    replace: "ago(A.role==='principal'&&!BR.otpOff?'p-phone':'login')",
    count: 2,
  },
  {
    name: 'principal: password sign-in when OTP is off (email, not a school username)',
    find: "else if(!/^sch\\d{4}[a-z]{1,3}\\d{4,6}$/i.test(A.user))E.user='Usernames look like '+A_DEMO[A.role]+'.';",
    replace:
      "else if(A.role==='principal'?!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(A.user):!/^sch\\d{4}[a-z]{1,3}\\d{4,6}$/i.test(A.user))E.user=A.role==='principal'?'Enter the email address of your account.':'Usernames look like '+A_DEMO[A.role]+'.';",
    count: 4,
  },
  {
    name: 'principal: password sign-in when OTP is off (who gave the password)',
    find: "who=(r==='vp'||r==='admin')?'your Principal':'your school admin'",
    replace:
      "who=r==='principal'?'the app team':(r==='vp'||r==='admin')?'your Principal':'your school admin'",
    count: 4,
  },
  {
    name: 'principal OTP request goes to the API',
    find: "renderAuthBusy(500,function(){ago('p-otp');toast('OTP sent to '+aPhone(A.phone))});return}break;",
    replace:
      // The timer starts at the API's cooldown, or at the seconds it says are left.
      `if(!BR.live){renderAuthBusy(500,function(){ago('p-otp');toast('OTP sent to '+aPhone(A.phone))});return}A.busy=true;renderAuth(true);BR.otpRequest(A.phone).then(function(w){A.busy=false;ago('p-otp');A.rs=w||${OTP_RESEND_COOLDOWN_SECONDS};renderAuth();toast('OTP sent to '+aPhone(A.phone))},function(m){A.busy=false;A.err={phone:m};renderAuth()});return}break;`,
    count: 2,
  },
  {
    // The design only restarts its 30-second timer; the live app asks the API for a new code and
    // restarts the timer at its cooldown (or the seconds it says are left).
    name: 'principal OTP resend goes to the API',
    find: "if(a==='resend'){A.rs=30;",
    replace: `if(a==='resend'&&BR.live){A.rs=${OTP_RESEND_COOLDOWN_SECONDS};A.otp='';A.err={};renderAuth();BR.otpRequest(A.phone).then(function(w){A.rs=w||${OTP_RESEND_COOLDOWN_SECONDS};renderAuth();if(!w)toast('New OTP sent to '+aPhone(A.phone))},function(m){A.rs=0;A.err={otp:m};renderAuth()});return true}if(a==='resend'){A.rs=30;`,
    count: 2,
  },
  {
    name: 'principal OTP check goes to the API',
    find: "setTimeout(function(){A.busy=false;if(A.otp!==A_OTP){A.err={otp:'That code is incorrect. Check the SMS and try again.'};A.otp='';renderAuth()}else aPrincipalLogin()},800);return}break;",
    replace:
      "if(!BR.live){setTimeout(function(){A.busy=false;if(A.otp!==A_OTP){A.err={otp:'That code is incorrect. Check the SMS and try again.'};A.otp='';renderAuth()}else aPrincipalLogin()},800);return}BR.otpVerify(A.phone,A.otp).then(function(r){A.busy=false;aPrincipalLogin(r)},function(m){A.busy=false;A.err={otp:m};A.otp='';renderAuth()});return}break;",
  },
  {
    name: 'after OTP: the account state comes from the API',
    find: "function aPrincipalLogin(){var rec=aPrincipals()[A.phone];A.otp='';",
    replace: "function aPrincipalLogin(rr){var rec=BR.live?rr:aPrincipals()[A.phone];A.otp='';",
  },
  {
    name: 'location screen opens once the UDISE states are loaded',
    find: "if(!Object.keys(E).length)return ago('p-location');break;",
    replace:
      "if(!Object.keys(E).length){if(!BR.live)return ago('p-location');A.busy=true;renderAuth(true);BR.loadStates().then(function(){A.busy=false;ago('p-location')},function(m){A.busy=false;renderAuth();toast(m)});return}break;",
    count: 2,
  },
  {
    name: 'location dropdowns: State, District, Taluka (block) from the UDISE directory',
    find: 'function locOpts(i){var n=LOC;',
    replace:
      "function locOpts(i){if(BR.live)return BR.locOpts(LK[i],A.loc,function(){if(A.scr==='p-location')renderAuth(true)});var n=LOC;",
    count: 2,
  },
  {
    name: 'location: with UDISE only State and District are required (some schools have no block)',
    find: "case 'p-location':LK.forEach(function(k,i){if(k!=='village'&&!A.loc[k])",
    replace:
      "case 'p-location':LK.forEach(function(k,i){if((BR.live?(k==='state'||k==='district'):k!=='village')&&!A.loc[k])",
    count: 2,
  },
  {
    name: 'school search box also searches the UDISE directory (the design still filters instantly)',
    find: "if(t.id==='schq'){A.schq=t.value;var q=",
    replace:
      "if(t.id==='schq'){A.schq=t.value;if(BR.live)BR.searchSchools(A.loc,t.value,function(){if(A.scr!=='p-school')return;renderAuth(true);var s=$('#schq');if(s){s.focus();s.setSelectionRange(s.value.length,s.value.length)}},function(m){toast(m)});var q=",
    count: 2,
  },
  {
    name: 'school search by location uses the school directory',
    find: "if(!Object.keys(E).length){A.school=null;A.schq='';return ago('p-school')}break;",
    replace:
      "if(!Object.keys(E).length){A.school=null;A.schq='';if(!BR.live)return ago('p-school');A.busy=true;renderAuth(true);BR.loadSchools(A.loc).then(function(){A.busy=false;ago('p-school')},function(m){A.busy=false;renderAuth();toast(m)});return}break;",
    count: 2,
  },
  {
    name: 'school list comes from the directory',
    find: 'function schoolsFor(){var place=A.loc.village||A.loc.city,h=aHash(',
    replace:
      'function schoolsFor(){if(BR.live)return BR.schoolList();var place=A.loc.village||A.loc.city,h=aHash(',
  },
  {
    name: 'registration is submitted as a verification request',
    find: "function aSubmit(){renderAuthBusy(700,function(){A.submitted=aToday();aSavePrincipal('pending');ago('pending')})}",
    replace:
      "function aSubmit(){if(!BR.live)return renderAuthBusy(700,function(){A.submitted=aToday();aSavePrincipal('pending');ago('pending')});A.busy=true;renderAuth(true);BR.submitRegistration(A).then(function(d){A.busy=false;A.submitted=d||aToday();ago('pending')},function(m){A.busy=false;renderAuth();toast(m)})}",
  },
  {
    name: 'first-run Add Admin / Add Vice Principal creates real accounts',
    find: 'renderAuthBusy(600,function(){aMakeCred(m);renderAuth()});return}break;',
    replace:
      "if(!BR.live){renderAuthBusy(600,function(){aMakeCred(m);renderAuth()});return}A.busy=true;renderAuth(true);BR.addLeader(m.role,A[nk],A[gk]).then(function(c){A.busy=false;A['cred_'+m.role]={name:A[nk],gender:A[gk],user:c.u,pw:c.p};renderAuth()},function(msg){A.busy=false;toast(msg);renderAuth()});return}break;",
  },

  // ---------- prototype-only hints that are false in the real app (removed in every build)
  {
    name: 'remove hint: any password works',
    find: "+'<div class=\"flag info\">'+ic('info','s')+'<div>Prototype: username <b>'+A_DEMO[r]+'</b> with any password of 6 or more characters.</div></div>'",
    replace: '',
  },
  {
    name: 'remove hint: demo principal number',
    find: "\n  +'<div class=\"flag info\">'+ic('info','s')+'<div>Prototype: <b>'+A_DEMO_PHONE+'</b> is a registered principal. Any other number starts registration.</div></div>',",
    replace: ',',
  },
  {
    name: 'remove hint: fixed OTP',
    find: "\n  +'<div class=\"flag info\">'+ic('info','s')+'<div>Prototype: no SMS is sent. Use <b>'+A_OTP+'</b>.</div></div>',",
    replace: ',',
    count: 2,
  },
  {
    name: 'remove: simulate verification approved',
    find: 'foot:\'<button class="lk sm" data-ago="verified">Prototype: simulate verification approved</button>\'',
    replace: "foot:''",
    count: 2,
  },
  {
    name: 'remove: approve setup request without the Principal',
    find: "+(x.status==='pending'?'<div style=\"padding:0 14px 12px\"><button class=\"bt ol w\" style=\"margin:0\" data-act=\"chgBypass:'+x.id+'\">'+ic('tick','s')+'Approve now (prototype bypass)</button></div>':'')",
    replace: '',
  },

  // ---------- values the API does not have are not invented
  {
    // Stored passwords are hashed: the field shows the password only when this session issued it
    // (just added or reset). Empty means "unchanged"; typing a new one resets it on save.
    name: 'edit forms: no invented password',
    find: 'function pwOf(x){return x.pw||(x.pw=admPass())}',
    replace: "function pwOf(x){if(BR.live)return x.pw||'';return x.pw||(x.pw=admPass())}",
  },
  {
    // The server issues the username when the account is created (shown on the next screen).
    name: 'add Admin / Vice Principal: no invented username preview',
    find: "'Username':'<span class=\"cred\">'+admUser(rl)+'</span><small>Generated automatically</small>",
    replace:
      "'Username':'<span class=\"cred\">'+(BR.live?'—':admUser(rl))+'</span><small>Generated automatically</small>",
  },
  {
    name: 'student attendance % (no attendance records yet)',
    find: "x.att+'%",
    replace: "BR.pct(x.att)+'",
    count: 7,
  },

  // ---------- home greetings use the signed-in person's name, not the design's sample person
  ...[
    ['admin', 'Kavita'],
    ['vp', 'Meera'],
    ['teacher', 'Rahul'],
    ['staff', 'Prakash'],
  ].map(([role, sample]) => ({
    name: `home greeting: ${role} name`,
    find: `title:'Good morning, ${sample}'`,
    replace: `title:'Good morning, '+(BR.live?ROLES.${role}.short:'${sample}')`,
    count: 2,
  })),

  // ---------- Admin dashboard: numbers with no records behind them yet (fees, attendance and
  // notices have no backend), so a new school starts at zero instead of the design's sample school
  // Admin home stat tiles: icons chosen by the user (2026-12-04) from the options shown in chat.
  // Same size, colours and line style as the design's icons. Students keep the design's cap; Teaching
  // Staff get a blackboard, Non-Teaching Staff a person with a gear (support), Pending Fees a rupee
  // with a clock (due). API-off build unchanged.
  {
    name: 'admin home icons: new icon shapes',
    find: "P.tchr='",
    replace:
      'P.aTch=\'<rect x="3" y="3.5" width="18" height="11" rx="1"/><path d="M7 7.5h10M7 10.5h6"/><path d="M12 14.5v3M8 21l4-3.5 4 3.5"/>\';\n' +
      'P.aNon=\'<circle cx="9" cy="7" r="3.2"/><path d="M3 20v-1a5 5 0 0 1 5-5h2.5"/><circle cx="17" cy="17" r="2.2"/><path d="M17 13.3v1.5M17 19.2v1.5M13.3 17h1.5M19.2 17h1.5M14.4 14.4l1 1M18.6 18.6l1 1M14.4 19.6l1-1M18.6 15.4l1-1"/>\';\n' +
      'P.aFee=\'<circle cx="10" cy="11" r="7.5"/><path d="M7.2 7.8h5.6M7.2 10.2h5.6M9.2 7.8c1.7 0 2.6.8 2.6 1.9s-1 2-2.7 2H8.2l3.6 3.9"/><circle cx="18" cy="17.5" r="4" style="fill:var(--ac)"/><path d="M18 15.6v2.1l1.4.9"/>\';\n' +
      'P.aSet=\'<path d="M2 9l9-4.5L20 9l-9 4.5z"/><path d="M5.5 11v4c0 1.4 2.3 2.6 5.5 2.6"/><circle cx="18" cy="17" r="2.2"/><path d="M18 13.3v1.5M18 19.2v1.5M14.3 17h1.5M20.2 17h1.5M15.4 14.4l1 1M19.6 18.6l1 1M15.4 19.6l1-1M19.6 15.4l1-1"/>\';\n' +
      "P.tchr='",
  },
  {
    // Academic Setup quick action: graduation cap with a gear (user's pick, 2026-12-04).
    name: 'admin home icons: Academic Setup',
    find: "qa('setup','Academic Setup','layers','--c2')",
    replace: "qa('setup','Academic Setup',BR.live?'aSet':'layers','--c2')",
  },
  ...[
    ["stc('staffreg:t','tchr','Teaching Staff'", 'aTch', 'tchr'],
    ["stc('staffreg:n','badge','Non-Teaching Staff'", 'aNon', 'badge'],
    ["stc('fees','bill','Pending Fees'", 'aFee', 'bill'],
  ].map(([find, icon, old]) => ({
    name: `admin home icons: ${icon}`,
    find,
    replace: find.replace(`'${old}'`, `BR.live?'${icon}':'${old}'`),
  })),
  {
    name: 'admin home: pending fees (no fees records yet)',
    find: "'Pending Fees','₹61,900'",
    replace: "'Pending Fees',BR.live?'₹0':'₹61,900'",
  },
  {
    name: 'admin home: no invented "2 new" communication badge',
    find: '<span class="nb2">2 new</span>',
    replace: "'+(BR.live?'':'<span class=\"nb2\">2 new</span>')+'",
  },
  {
    name: "admin home: today's student attendance (no attendance records yet)",
    find: '<b>96%</b><small>1,186 of 1,229 present</small>',
    replace:
      "'+(BR.live?'<b>—</b><small>0 of '+STU.length.toLocaleString('en-IN')+' marked</small>':'<b>96%</b><small>1,186 of 1,229 present</small>')+'",
  },
  {
    name: "admin home: today's staff attendance (no attendance records yet)",
    find: "<small>Staff Attendance</small><b>'+Math.round((tp+np)*100/(TCH.length+NON.length))+'%</b><small>'+(tp+np)+' of '+(TCH.length+NON.length)+' present</small>",
    replace:
      "<small>Staff Attendance</small>'+(BR.live?'<b>—</b><small>0 of '+(TCH.length+NON.length)+' marked</small>':'<b>'+Math.round((tp+np)*100/(TCH.length+NON.length))+'%</b><small>'+(tp+np)+' of '+(TCH.length+NON.length)+' present</small>')+'",
  },

  // School calendar shows the current month, not the prototype's November 2026 (user's report 2026-12-05).
  {
    name: 'school calendar: current month',
    find: "V['calendar']=function(){var ev={2:1,14:1,28:1}",
    replace:
      "V['calendar']=function(){if(BR.live)return BR.calendar({sec:sec,ic:ic,row:row,st:st,esc:esc,isheet:typeof isheet==='function'?isheet:null});var ev={2:1,14:1,28:1}",
    count: 2,
  },

  // Staff leave (Principal, Vice Principal): the real staff_leave requests, each with Reject and
  // Approve instead of Call and Message (user's request 2026-12-05). Part 1's copy has no sheets.
  // ---------- Principal and Vice Principal home: today's real figures (pilot, user's request
  // 2026-12-09: no design sample numbers in live mode). The API-off build keeps the design's values.
  {
    name: 'principal home: sections without attendance and staff away from the API',
    find: "['Sections without attendance',2,'unmarked'],['Staff away today',4,'leaves']",
    replace:
      "['Sections without attendance',BR.live?BR.today().unmarked.length:2,'unmarked'],['Staff away today',BR.live?BR.today().away.length:4,'leaves']",
  },
  {
    name: 'principal home: attendance today from the daily sheets',
    find: `+'<div class="card pad">'+bgo(bar('Students',95),'data-go="dir:stu"')+bgo(bar('Teaching staff',94),'data-go="dir:tch"')+bgo(bar('Non-teaching staff',92),'data-go="dir:non"')+'</div>'`,
    replace: `+(BR.live?BR.homeAtt({bar:bar,bgo:bgo}):'<div class="card pad">'+bgo(bar('Students',95),'data-go="dir:stu"')+bgo(bar('Teaching staff',94),'data-go="dir:tch"')+bgo(bar('Non-teaching staff',92),'data-go="dir:non"')+'</div>')`,
  },
  {
    name: 'vice principal home: today from the API',
    find: "V['vp.home']=function(){return {greet:true,",
    replace:
      "V['vp.home']=function(){var o=vpHomeDesign();if(BR.live)o.body=BR.vpHome({tiles:tiles,sec:sec,card:card,row:row,sk:sk,ic:ic,pending:pending,TCH:TCH});return o};function vpHomeDesign(){return {greet:true,",
    count: 2,
  },
  {
    name: 'sections without attendance: today from the API',
    find: "V['unmarked']=function(){return {title:'Sections without attendance',",
    replace:
      "V['unmarked']=function(){if(BR.live)return BR.unmarked({card:card,row:row,st:st});return {title:'Sections without attendance',",
    count: 2,
  },
  {
    name: 'staff leave: real leave requests with Approve and Reject',
    find: "V['leaves']=function(){return {title:'Staff leave',sub:'Today and next 7 days',body:",
    replace:
      "V['leaves']=function(){if(BR.live&&typeof isheet==='function')return BR.leaves({sec:sec,card:card,row:row,st:st,ini:ini,esc:esc,isheet:isheet});return {title:'Staff leave',sub:'Today and next 7 days',body:",
    count: 2,
  },

  // Academic performance (Principal, Vice Principal): Subject and Result are dropdowns with
  // checkboxes, so several can be chosen (user's request 2026-12-05). Uses the design's own
  // multi-select dropdown (.dd / .ddl.msel / .cbx, as in Add Teacher's Subjects). Several subjects:
  // a student's score is the average of those subjects, a pass needs every one passed. Several
  // results: a student matching any of them is shown. Logic in BR.pf* (src/bridge.js).
  {
    name: 'performance: subject dropdown with checkboxes',
    find: "chips([['All','All subjects']].concat(SL.map(function(s){return [s,s]})),f.sb,'pfsb')",
    replace:
      "(BR.live?BR.pfDD(f,'sb',SL.map(function(s){return [s,s]}),'All subjects','subjects',ic,esc):chips([['All','All subjects']].concat(SL.map(function(s){return [s,s]})),f.sb,'pfsb'))",
  },
  {
    name: 'performance: result dropdown with checkboxes',
    find: "chips([['All','All results'],['Pass','Passed'],['Fail','Failed'],['75','75% and above'],['40','Below 40%']],f.band,'pfb')",
    replace:
      "(BR.live?BR.pfDD(f,'band',[['Pass','Passed'],['Fail','Failed'],['75','75% and above'],['40','Below 40%']],'All results','results',ic,esc):chips([['All','All results'],['Pass','Passed'],['Fail','Failed'],['75','75% and above'],['40','Below 40%']],f.band,'pfb'))",
  },
  {
    name: 'performance: score over the chosen subjects',
    find: '{x:x,v:pct(x,f.e,f.sb),ok:passed(x,f.e,f.sb)}',
    replace: 'BR.live?BR.pfRow(f,x,pct,passed):{x:x,v:pct(x,f.e,f.sb),ok:passed(x,f.e,f.sb)}',
  },
  {
    name: 'performance: any of the chosen results',
    find: "(f.band==='All'||(f.band==='Pass'&&o.ok)||(f.band==='Fail'&&!o.ok)||(f.band==='75'&&o.v>=75)||(f.band==='40'&&o.v<40))",
    replace:
      "(BR.live?BR.pfBand(f,o):(f.band==='All'||(f.band==='Pass'&&o.ok)||(f.band==='Fail'&&!o.ok)||(f.band==='75'&&o.v>=75)||(f.band==='40'&&o.v<40)))",
  },
  {
    name: 'performance: subject averages for the chosen subjects',
    find: 'SL.map(function(sb){var a=cs.length',
    replace:
      '(BR.live&&f.sbs&&f.sbs.length?f.sbs.filter(function(s){return SL.indexOf(s)>-1}):SL).map(function(sb){var a=cs.length',
  },
  {
    name: 'performance: chosen subjects stay valid for the class and section',
    find: 'function pfFix(){',
    replace: 'function pfFix(){if(BR.live)BR.pfSync(PF,subjList(PF.c,PF.s));',
  },
  {
    name: 'performance: tapping a subject bar chooses that subject',
    find: "if(b=t.closest('[data-pfsb]')){PF.sb=b.dataset.pfsb;return render(true)}",
    replace:
      "if(b=t.closest('[data-pfsb]')){PF.sb=b.dataset.pfsb;if(BR.live)PF.sbs=PF.sb==='All'?[]:[PF.sb];return render(true)}",
  },
  {
    name: 'performance: dropdown open and checkbox actions',
    find: 'function act(a){',
    replace:
      'function act(a){if(BR.live&&/^pf(DD|T|O|A):/.test(a)){if(BR.pfAct(a,PF)){pfFix();render(true)}return}',
  },

  // Profile → Administration icons (user's request 2026-12-05): Admin accounts gets a person with a
  // shield instead of a key, School branding a colour palette instead of a brush. Same line style as
  // the design's other icons; API-off build unchanged.
  {
    name: 'profile: Admin accounts and School branding icons',
    find: "principal:[['Administration',[['admins','Admin accounts','key','Admins and vice principals'],['branding','School branding','brush','Name, logo, colours']]]]",
    replace:
      'principal:[[\'Administration\',[[\'admins\',\'Admin accounts\',BR.live?(P.admShield=\'<circle cx="9" cy="7" r="3.5"/><path d="M2.5 20v-1a6 6 0 0 1 6-6h1.5"/><path d="M17.5 11.5l4 1.5v3c0 2.6-1.7 4.4-4 5-2.3-.6-4-2.4-4-5v-3z"/>\',\'admShield\'):\'key\',\'Admins and vice principals\'],[\'branding\',\'School branding\',BR.live?(P.brandPal=\'<path d="M12 3a9 9 0 1 0 0 18c1 0 1.8-.8 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.8-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11.5" r="1.2"/><circle cx="10.5" cy="7.2" r="1.2"/><circle cx="15.5" cy="7.8" r="1.2"/>\',\'brandPal\'):\'brush\',\'Name, logo, colours\']]]]',
  },

  // Teaching staff: a period with no class says "Not assigned" instead of "Free" (user's request
  // 2026-12-05), on Today's period strip and in My timetable. The data keeps 'Free' as its marker.
  {
    name: 'teacher: empty period reads Not assigned (Today)',
    find: '\'</div><div class="c">\'+p.c+\'</div><div class="sj">\'',
    replace:
      "'</div><div class=\"c\">'+(BR.live&&p.c==='Free'?'<span style=\"font-size:13px\">Not assigned</span>':p.c)+'</div><div class=\"sj\">'",
    count: 2,
  },
  {
    name: 'teacher: empty period reads Not assigned (My timetable)',
    find: "(p.c==='Free'?'Free period':p.c+', '+p.s)",
    replace: "(p.c==='Free'?(BR.live?'Not assigned':'Free period'):p.c+', '+p.s)",
    count: 2,
  },

  // Teaching staff attendance: no Late (user's request 2026-12-05). A tap switches only between
  // Present and Absent, the tally has no "late" count and the hint no longer mentions Late.
  {
    name: 'teacher attendance: no late count',
    find: '</b>absent</span><span><b class="warn">\'+c.L+\'</b>late</span>',
    replace: "</b>absent</span>'+(BR.live?'':'<span><b class=\"warn\">'+c.L+'</b>late</span>')+'",
    count: 2,
  },
  {
    name: 'teacher attendance: tap switches Present and Absent only',
    find: "S.att[i]={P:'A',A:'L',L:'P'}[S.att[i]]",
    replace: "S.att[i]=(BR.live?{P:'A',A:'P',L:'P'}:{P:'A',A:'L',L:'P'})[S.att[i]]",
    count: 2,
  },
  {
    name: 'teacher attendance: submit sheet without a Late row',
    find: "</div><div class=\"kv\"><span>Late</span><b class=\"warn\">'+(la.join(', ')||'None')+'</b></div>",
    replace:
      "</div>'+(BR.live?'':'<div class=\"kv\"><span>Late</span><b class=\"warn\">'+(la.join(', ')||'None')+'</b></div>')+'",
    count: 2,
  },
  {
    name: 'teacher attendance: hint without Late',
    find: 'Tap a student to switch between Present, Absent and Late.',
    replace:
      "Tap a student to switch between Present'+(BR.live?' and Absent':', Absent and Late')+'.",
    count: 2,
  },

  // Teaching staff attendance on the API (attendance slice, 2026-12-05): the live screen comes from
  // BR.att (real roster, daily sheet for the class teacher, period sheet for the subject teacher
  // with "Mark same attendance as class teacher"). API-off build unchanged.
  {
    name: 'teacher attendance: live screen from the API',
    find: "V['teacher.attendance']=function(){var c={P:0,A:0,L:0};",
    replace:
      "V['teacher.attendance']=function(){if(BR.live&&S.role==='teacher')return BR.att({esc:esc,chips:chips,tabsH:tabsH,sec:sec,card:card,row:row,st:st});var c={P:0,A:0,L:0};",
    count: 2,
  },

  // ---------- Vice Principal = Principal (user's decision 2026-12-04): the VP signs in with their
  // username and gets the Principal's console (same tabs, screens and Profile menu), except Admin
  // accounts (no Admins list and no "Add admin"). The VP keeps their own name and role label.
  // API-off build unchanged.
  {
    name: 'vice principal: Principal console (tabs, Profile menu, screens)',
    find: "function curKey(){var t=S.stack[S.stack.length-1];if(t)return t;return V[S.role+'.'+S.tab]?S.role+'.'+S.tab:S.tab}",
    replace:
      "if(BR.live&&ROLES.vp&&ROLES.principal){ROLES.vp.tabs=ROLES.principal.tabs;MORE.vp=MORE.principal}\nfunction curKey(){var t=S.stack[S.stack.length-1];if(t)return t;var q=BR.live&&S.role==='vp'?'principal':S.role;return V[q+'.'+S.tab]?q+'.'+S.tab:S.tab}",
    count: 2,
  },
  {
    // The VP's Staff leave shortcut icon: a person with a calendar (user's pick, 2026-12-04).
    // Messages stays (user's correction 2026-12-04: only the Communication card was to go).
    name: 'vice principal: Staff leave icon on home',
    find: "+sk([['comm','Messages','msg'],['calendar','Calendar','cal'],['leaves','Staff leave','clock'],['perf','Reports','chart']])",
    replace:
      "+sk([['comm','Messages','msg'],['calendar','Calendar','cal'],['leaves','Staff leave',BR.live&&S.role==='vp'?(P.vpLeave='<circle cx=\"8\" cy=\"7\" r=\"3\"/><path d=\"M2.5 20v-1a5 5 0 0 1 5-5h1.5\"/><rect x=\"12.5\" y=\"12\" width=\"9\" height=\"9\" rx=\"1.5\"/><path d=\"M12.5 15h9M15 10.5v3M19 10.5v3\"/>','vpLeave'):'clock'],['perf','Reports','chart']])",
  },
  {
    // Back button on every screen except Home (user's request 2026-12-05); it returns to Home, as
    // the Admin, Teacher and Non-teaching app already does. Covers the VP's Performance tab too.
    name: 'principal and vice principal: back button on every tab but Home',
    find: "hb=inStack||(S.role==='principal'&&S.tab==='perf')",
    replace: "hb=inStack||(BR.live?S.tab!=='home':S.role==='principal'&&S.tab==='perf')",
  },
  {
    name: 'vice principal: Principal header (Profile is a tab)',
    find: "(inStack||S.role==='principal'?'':",
    replace: "(inStack||S.role==='principal'||BR.live&&S.role==='vp'?'':",
  },
  {
    name: 'vice principal: Profile page like the Principal',
    find: "title:S.role==='principal'?'Profile':'More'",
    replace: "title:S.role==='principal'||BR.live&&S.role==='vp'?'Profile':'More'",
  },
  {
    name: 'vice principal: Profile card like the Principal',
    find: "pr=S.role==='principal'",
    replace: "pr=S.role==='principal'||BR.live&&S.role==='vp'",
  },
  {
    name: 'vice principal: home greets the VP by name',
    find: "title:'Good morning, '+ROLES.principal.short",
    replace: "title:'Good morning, '+(BR.live&&S.role==='vp'?ROLES.vp:ROLES.principal).short",
  },
  {
    name: 'vice principal: Admin accounts page subtitle',
    find: "sub:'Only the Principal can create these',body:",
    replace:
      "sub:BR.live&&S.role==='vp'?'Vice Principal accounts':'Only the Principal can create these',body:",
    count: 2,
  },
  {
    name: 'vice principal: Admin accounts page without Admins',
    find: "sec('Admins')+(ad.length?'<div class=\"card\">'+ad.join('')+'</div>':'<div class=\"card empty\">No admins yet.</div>')",
    replace:
      "(BR.live&&S.role==='vp'?'':sec('Admins')+(ad.length?'<div class=\"card\">'+ad.join('')+'</div>':'<div class=\"card empty\">No admins yet.</div>'))",
  },
  {
    name: 'vice principal: no Add admin button',
    find: "<button class=\"bt ol\" data-go=\"addacct:admin\">'+ic('plus','s')+'Add admin</button>",
    replace:
      "'+(BR.live&&S.role==='vp'?'':'<button class=\"bt ol\" data-go=\"addacct:admin\">'+ic('plus','s')+'Add admin</button>')+'",
  },

  // ---------- Holidays: dates follow the form (user's report 2026-12-03). Changing the holiday type clears
  // the chosen dates (one-day and date-range types read them differently), and opening Add Holidays from
  // another screen starts an empty form instead of showing dates left from an earlier, unsaved try.
  {
    name: 'render: remember the screen shown before this one',
    find: "var key=curKey(),parts=key.split(':'),fn=V[parts[0]]||V[S.role+'.'+parts[0]]",
    replace:
      "var key=curKey();if(window.__curKey!==key){window.__prevKey=window.__curKey;window.__curKey=key}var parts=key.split(':'),fn=V[parts[0]]||V[S.role+'.'+parts[0]]",
    count: 2,
  },
  {
    // Vice Principal = Principal (user's report 2026-12-04): screens that only exist as Principal
    // screens (People directory from the home tiles) open for the VP too, instead of stopping the
    // page (no screen, so Back did nothing).
    name: 'vice principal: Principal-only screens open',
    find: "var parts=key.split(':'),fn=V[parts[0]]||V[S.role+'.'+parts[0]]",
    replace:
      "var parts=key.split(':'),fn=V[parts[0]]||V[(BR.live&&S.role==='vp'?'principal':S.role)+'.'+parts[0]]",
    count: 2,
  },
  {
    name: 'holidays: a form opened from another screen starts empty',
    find: "V['holiday']=function(ed){var G=S.seg;if(!ed&&G.hEdit!=null)holClear();",
    replace:
      "V['holiday']=function(ed){var G=S.seg;if(!ed&&G.hEdit!=null)holClear();if(BR.live&&!ed&&window.__curKey==='holiday'&&!/^hol/.test(window.__prevKey||'')){holClear();window.__prevKey='holiday'}",
  },
  {
    name: 'holidays: changing the type clears the chosen dates',
    find: "if(ev.target.id==='hT'){holSave();if(!HOL_MULTI[S.seg.hT])S.seg.hTo='';render(true)}",
    replace:
      "if(ev.target.id==='hT'){holSave();if(BR.live){S.seg.hF='';S.seg.hTo='';delete S.seg.hDates}else if(!HOL_MULTI[S.seg.hT])S.seg.hTo='';render(true)}",
  },

  // ---------- Exam timetable (user's report 2026-12-03): Save added nothing, the prototype only showed a
  // toast. A saved timetable now joins the exam list (Upcoming / All) and opens in its detail page. Exams
  // are not in the API yet, so the list lives in the app until that slice is built.
  {
    name: 'exam timetable: Save adds it to the exam list',
    find: "S.exF=null;toast('Exam timetable saved. Sent for approval');return act('back')}",
    replace:
      "if(BR.live)BR.addExam(F);S.exF=null;toast('Exam timetable saved. Sent for approval');return act('back')}",
  },

  // ---------- Exam timetable date (user's request 2026-12-03): the app's own calendar (as for the academic
  // year and notices) instead of the browser's date box. Opening and closing it redraws the form, so the
  // subject, time and date chosen are kept in the form (S.exF) and cleared once the subject is added.
  {
    name: 'exam timetable: date uses the app calendar',
    find: '+field(\'Exam Date\'+rq,\'<div class="ifld">\'+ic(\'cal\')+\'<input class="in" type="date" id="exD"></div>\')',
    replace:
      "+field('Exam Date'+rq,BR.live?(CALK.exD=CALK.exD||BR.examCal(),calTrig('exD',F.d?dayShort(F.d):'Select date')):'<div class=\"ifld\">'+ic('cal')+'<input class=\"in\" type=\"date\" id=\"exD\"></div>')",
  },
  {
    name: 'exam timetable: the chosen subject stays chosen',
    find: "sl('exSub','Select Subject',SUBJ,'')",
    replace: "sl('exSub','Select Subject',SUBJ,BR.live?F.sub||'':'')",
  },
  {
    name: 'exam timetable: the chosen time stays chosen',
    find: "'1:00 – 3:00 PM'],'').replace('</select>','<option value=\"custom\">Custom time…</option></select>')",
    replace:
      "'1:00 – 3:00 PM'],BR.live?F.t||'':'').replace('</select>','<option value=\"custom\"'+(BR.live&&F.t==='custom'?' selected':'')+'>Custom time…</option></select>')",
  },
  {
    name: 'exam timetable: custom time stays open',
    find: '<div class="two" id="exTC" hidden>',
    replace: "<div class=\"two\" id=\"exTC\"'+(BR.live&&F.t==='custom'?'':' hidden')+'>",
  },
  {
    name: 'exam timetable: custom start time kept',
    find: '<input class="in" type="time" id="exTs">',
    replace: '<input class="in" type="time" id="exTs" value="\'+(BR.live?F.ts||\'\':\'\')+\'">',
  },
  {
    name: 'exam timetable: custom end time kept',
    find: '<input class="in" type="time" id="exTe">',
    replace: '<input class="in" type="time" id="exTe" value="\'+(BR.live?F.te||\'\':\'\')+\'">',
  },
  {
    name: 'exam timetable: a subject added clears its subject, date and time',
    find: 'F.rows.push([su,dt,tm]);',
    replace: "F.rows.push([su,dt,tm]);if(BR.live){F.sub='';F.d='';F.t='';F.ts='';F.te=''}",
  },

  // Timetable accent: sky blue (sample 1, chosen by the user 2026-12-04) in place of the tab's theme colour, also for
  // the current-period outline; light theme uses a deeper blue so white text stays readable.
  // ---------- Admin Timetable tab: the user's School Timetable file, unchanged (teacher view keeps the design's copy).
  // Colours follow the app (user's request 2026-12-03): the file's dark-mode rules apply when the app is
  // dark, and its colour variables and fixed colours take the app's theme values and the tab's accent,
  // read when the frame is drawn. Class picker: classes six to a row, Section as its own block.
  // The file itself is untouched; these rules are added after its own styles. Its time field uses the
  // app's clock (BR.tpSrc, the same picker as the rest of the app).
  {
    // The page title "Timetable" is not shown: the file's own "Timetable" heading is the page's heading
    // (user's request 2026-12-04).
    name: 'admin timetable tab: no page title above the file heading',
    find: "V['admin.timetable']=function(){return {title:'Timetable',body:ttFrame()}};",
    replace:
      "V['admin.timetable']=function(){return {title:'Timetable',body:(BR.live?'<style>#main>.pt{display:none}</style>':'')+ttFrame()}};",
  },
  {
    name: 'admin timetable tab: School Timetable file as given, in the app colours',
    find: 'function ttSrc(m){if(!ttSrc.c)ttSrc.c=decodeURIComponent(escape(atob(TTSRC)))',
    replace: `var TTSRC_ADMIN='${ADMIN_TIMETABLE_B64}';
function ttTheme(){var r=getComputedStyle(document.documentElement),g=function(k){return r.getPropertyValue(k).trim()},ro=ROLES[S.role],ti=ro?ro.tabs.findIndex(function(t){return t[0]===S.tab}):0,ac=g(TAB_AC[ti<0?0:ti]||'--c1')||g('--c1');
 var dk=document.documentElement.getAttribute('data-theme')==='dark';ac=dk?'#7DB9F0':'#2F7FC8';var on=dk?'#0B2236':'#FFFFFF';
 return ':root:root:root{--bg:'+g('--bg')+';--card:'+g('--card')+';--ink:'+g('--ink')+';--mute:'+g('--mut')+';--line:'+g('--line')+';--acc:'+ac+';--accT:'+on+';--ok:'+g('--ok')+';--bad:'+g('--bad')+';--now:'+ac+'}body[data-role][data-role]{--acc:'+ac+';--accT:'+on+'}'+TT_APP_CSS}
var TT_APP_CSS='${TT_APP_CSS}';
function ttSrc(m){if(BR.live){if(!ttSrc.a)ttSrc.a=decodeURIComponent(escape(atob(TTSRC_ADMIN)));return ttSrc.a.split('family=Lexend:wght@300;400;500;600;700;800').join('family=Public+Sans:wght@400;500;600;700').split('Lexend').join('Public Sans').split('@media (prefers-color-scheme:dark)').join(document.documentElement.getAttribute('data-theme')==='dark'?'@media all':'@media not all').replace('</style>','html,body{scrollbar-width:none}html::-webkit-scrollbar,body::-webkit-scrollbar{display:none}.row:has([data-cls]){display:grid;grid-template-columns:repeat(6,minmax(38px,1fr));gap:6px;overflow:visible;padding-bottom:0}.row:has([data-cls]) .pl{grid-column:1/-1;margin:0}.row:has([data-cls]) .pl~.pl{margin-top:4px;padding-top:8px;border-top:1px solid var(--line)}'+(m==='teacher'?'#tabs,#page>.card:nth-child(-n+2),.row:has([data-v]){display:none}':'')+ttTheme()+'</style>').replace('</body>','<script>'+BR.tpSrc+'</'+'script>'+(m==='teacher'?'<script>ui.view="week";render()</'+'script>':'')+'</body>')}if(!ttSrc.c)ttSrc.c=decodeURIComponent(escape(atob(TTSRC)))`,
  },
  // ---------- Notices and holidays (slice 5b, 2026-12-06): notices, holidays and calendar events
  // come from the API (BR.ncLoad); publishing, editing and removing go to it.
  {
    name: 'notices: expired list from the API',
    find: "+sec('Expired')+card([row({t:'Diwali vacation",
    replace:
      "+sec('Expired')+(BR.live?BR.ntExp({card:card,row:row,st:st,esc:esc}):card)([row({t:'Diwali vacation",
    count: 2,
  },
  {
    name: 'admin school notice: send, schedule and edit through the API',
    find: "if(H.i===''){SNOT.unshift(rec)}else{SNOT[H.i]=rec}",
    replace:
      "if(BR.live)return BR.snSave(H,rec);if(H.i===''){SNOT.unshift(rec)}else{SNOT[H.i]=rec}",
  },
  {
    name: 'new notice: publish today, no expiry by default',
    find: "field('Publish on',input('2026-11-26','','date'))+field('Expires on',input('2026-12-05','','date'))",
    replace:
      "field('Publish on',input(BR.live?BR.isoToday():'2026-11-26','','date'))+field('Expires on',input(BR.live?'':'2026-12-05','','date'))",
    count: 2,
  },
  {
    name: 'notice sheet: Remove withdraws the notice; no made-up read counts or resend',
    find: "'Seen by':(n.a==='Teachers'?'58 of 62':'1,102 of 1,248')},'<button class=\"bt ol\" data-act=\"toast:Notice removed\">Remove</button><button class=\"bt\" data-act=\"toast:Notice sent again\">Resend</button>'",
    replace:
      '\'Seen by\':BR.live?\'—\':(n.a===\'Teachers\'?\'58 of 62\':\'1,102 of 1,248\')},BR.live&&n.id?\'<button class="bt ol" data-act="close">Close</button><button class="bt del" data-act="ntRm:\'+n.id+\'">Remove</button>\':\'<button class="bt ol" data-act="toast:Notice removed">Remove</button><button class="bt" data-act="toast:Notice sent again">Resend</button>\'',
  },
  {
    name: 'add event: today by default',
    find: '<input class="in" type="date" value="2026-12-01"><select class="in"><option>All students</option>',
    replace:
      '<input class="in" type="date" value="\'+(BR.live?BR.isoToday():\'2026-12-01\')+\'"><select class="in"><option>All students</option>',
  },
  {
    // Teacher and non-teaching staff see notices on Home (user's request 2026-12-07): the design has
    // no notice screen for them, so the section uses the design's own sec, card and row.
    name: 'teacher home: notices for teachers',
    find: "end:'12:15'})])}};",
    replace: "end:'12:15'})])+(BR.live?BR.ntHome({sec:sec,card:card,row:row,esc:esc}):'')}};",
    count: 2,
  },
  {
    name: 'non-teaching staff home: notices for them',
    find: "['profile','Profile','users']])}};",
    replace:
      "['profile','Profile','users']])+(BR.live?BR.ntHome({sec:sec,card:card,row:row,esc:esc}):'')}};",
    count: 2,
  },
  {
    // Teacher leave and substitutes (Prompt 14): the new screens live in bridge.js and use the
    // design's own helpers, handed over once its views exist.
    name: 'leave and substitutes: register the live screens',
    find: 'function render(keep){',
    replace:
      'if(BR.live)BR.lv({V:V,row:row,card:card,sec:sec,st:st,ms:ms,tabsH:tabsH,chips:chips,field:field,input:input,sheet:sheet,closeSheet:closeSheet,NOTIFS:NOTIFS,MORE:MORE});\nfunction render(keep){',
  },
  {
    name: 'add teacher: new section from the dropdown',
    find: "sel('trS','Section',cn?SEC(cn):['A','B','C','D'],G.trS)",
    replace: "sel('trS','Section',BR.live&&cn?BR.secOpts(cn):cn?SEC(cn):['A','B','C','D'],G.trS)",
  },
  {
    // The card names the person to be added and says who asked (user's request 2026-12-08).
    name: 'approval list: name of the new person',
    find: "<p>'+a.by+', '+a.scope+'</p><p>'+a.date+'</p></div>",
    replace:
      "<p>'+(BR.live&&a.who?'<b>'+a.who+'</b> · '+a.scope+'</p><p>'+a.role+': '+a.by:a.by+', '+a.scope)+'</p><p>'+a.date+'</p></div>",
  },
  {
    // Every teacher of the school, whatever class is chosen in the form (user's request 2026-12-08).
    name: 'add teacher: list shows all teachers',
    find: "if(!cn)return card2('All teaching staff',TCH);",
    replace: "if(!cn||BR.live)return card2('All teaching staff',TCH);",
  },
  // ---------- school profile, mediums and syllabus (docs/api/school-syllabus.md): the design's
  // actions are handled by BR.act1; these hand its textbook list, chapter loading and drag order to the API.
  {
    name: 'syllabus: suggested textbooks come from the API',
    find: 'function sylBooks(c,sb,m){var md=medById(m);',
    replace: 'function sylBooks(c,sb,m){if(BR.live)return BR.sylBooks(c,sb,m);var md=medById(m);',
  },
  {
    name: 'syllabus: a textbook by id from the API',
    find: 'function bookById(id){return CATB',
    replace: 'function bookById(id){if(BR.live)return BR.book(id);return CATB',
  },
  {
    name: 'syllabus screen: load its chapters when it opens',
    find: 'var ms=clsMeds(c);if(ms.indexOf(S.seg.sym)<0)S.seg.sym=ms[0];var m=S.seg.sym,',
    replace:
      'var ms=clsMeds(c);if(ms.indexOf(S.seg.sym)<0)S.seg.sym=ms[0];if(BR.live)BR.sylOpen(c,stv,sb,S.seg.sym);var m=S.seg.sym,',
  },
  {
    name: 'syllabus: chapter order after a drag is saved through the API',
    find: "cur.y.ch=ord.map(function(i){return cur.y.ch[i]});render(true);toast('Chapter order saved')}",
    replace:
      "if(BR.live)return BR.sylOrder(cur.y,ord);cur.y.ch=ord.map(function(i){return cur.y.ch[i]});render(true);toast('Chapter order saved')}",
  },
  {
    name: 'principal academic setup: the school profile line from the API',
    find: "d:'Maharashtra State Board · <span data-i18n-medium>Semi-English Marathi, English</span>'",
    replace:
      "d:BR.live?BR.profLine():'Maharashtra State Board · <span data-i18n-medium>Semi-English Marathi, English</span>'",
  },
  // Security hardening M5 (2026-12-08): bridge.js escapes "&" and "'" in API text as &#38; and &#39;.
  // esc() leaves exactly those two entities as they are, so "D'Souza" or "Arts & Crafts" never shows
  // as an entity; every other "&" (and < > ") is escaped as before. The embedded pages esc() puts
  // into srcdoc contain neither entity, so they reach their frames byte for byte as before.
  // Round 1 (bugs 6, 8): once the Principal decides, the Admin's "Request pending" screen (redrawn by
  // the approvals poll) says so: heading, steps, the real requester, no "until approved" notes.
  {
    name: 'request pending screen: approved / rejected heading',
    find: "'<div class=\"hero warn\">'+ic('clock')+'</div><h1 class=\"gt\">Request pending</h1>",
    replace:
      "(BR.live&&a.status!=='pending'?'<div class=\"hero'+(a.status==='approved'?' ok\">'+ic('tick')+'</div><h1 class=\"gt\">Request approved':'\">'+ic('clock')+'</div><h1 class=\"gt\">Request rejected')+'</h1>':'<div class=\"hero warn\">'+ic('clock')+'</div><h1 class=\"gt\">Request pending</h1>')+'",
  },
  {
    name: 'request pending screen: real requester and decided steps',
    find: "<h3>Submitted by Kavita Joshi</h3><p>'+(a.date||'')+'</p></li>'\n +'<li class=\"now\"><h3>Waiting for Principal or Vice Principal</h3><p>Either can approve</p></li>'\n +'<li><h3>'+(r.fin||",
    replace:
      "<h3>'+(BR.live?(a.by?'Submitted by '+esc(a.by):'Submitted'):'Submitted by Kavita Joshi')+'</h3><p>'+(a.date||'')+'</p></li>'\n +(BR.live&&a.status!=='pending'?'<li class=\"done\"><h3>'+(a.status==='approved'?'Approved':'Rejected')+'</h3><p>'+esc(a.decidedBy||'')+'</p></li>':'<li class=\"now\"><h3>Waiting for Principal or Vice Principal</h3><p>Either can approve</p></li>')\n +'<li'+(BR.live&&a.status==='approved'?' class=\"done\"':'')+'><h3>'+(r.fin||",
  },
  {
    name: 'request pending screen: no "until approved" notes once decided',
    find: "+'<p class=\"note\">'+esc(r.n)+' is listed with a Pending tag until the request is approved.</p>'",
    replace:
      "+(BR.live&&a.status!=='pending'?'':'<p class=\"note\">'+esc(r.n)+' is listed with a Pending tag until the request is approved.</p>')",
  },
  {
    name: 'request pending screen: login details note once approved',
    find: "'. They can sign in once the request is approved.</p>'",
    replace:
      // A staff login works as soon as the request is sent (2026-12-11): it opens after approval.
      "(BR.live&&a.status==='approved'?'. They can sign in now.':BR.live&&r.role!=='Student'?'. They can sign in now; the app opens for them once the request is approved.':'. They can sign in once the request is approved.')+'</p>'",
  },
  {
    name: "esc(): API text's &#38; and &#39; stay as they are",
    find: 'function esc(s){return String(s).replace(/[&<>"]/g,',
    replace: 'function esc(s){return String(s).replace(/&(?!#3[89];)|[<>"]/g,',
    count: 2,
  },

  // ---------- Staff accounts (user's decisions 2026-12-12), live mode only ----------
  // The Vice Principal adds no staff: no "Add Vice Principal" on Admin accounts, and resets no
  // password (no Reset password on an account). Only the Admin adds teachers (its own Add Teacher
  // flow): no "Add a teacher" in the Principal's or VP's teacher directory.
  {
    name: 'vice principal: no Add Vice Principal button',
    find: "<button class=\"bt ol\" data-go=\"addacct:vp\">'+ic('plus','s')+'Add Vice Principal</button>",
    replace:
      "'+(BR.live&&S.role==='vp'?'':'<button class=\"bt ol\" data-go=\"addacct:vp\">'+ic('plus','s')+'Add Vice Principal</button>')+'",
  },
  {
    name: 'principal, vice principal: no Add a teacher in the teacher directory',
    find: "+'<button class=\"bt ol w\" data-act=\"addT\">'+ic('plus','s')+'Add a teacher</button>'",
    replace:
      "+(BR.live?'':'<button class=\"bt ol w\" data-act=\"addT\">'+ic('plus','s')+'Add a teacher</button>')",
  },
  // The Principal does not deactivate a Vice Principal from the account page (no Deactivate there;
  // Reactivate stays for an account that is already inactive).
  {
    name: 'principal: no Deactivate on a Vice Principal account',
    find: "<button class=\"bt '+(on?'dg':'ol')+'\" data-act=\"tglA:'+i+'\">'+(on?'Deactivate':'Reactivate')+'</button>",
    replace:
      "'+(BR.live&&on&&x.role==='Vice Principal'?'':'<button class=\"bt '+(on?'dg':'ol')+'\" data-act=\"tglA:'+i+'\">'+(on?'Deactivate':'Reactivate')+'</button>')+'",
  },
  // A temporary password signs in and asks for the person's own password, which they may skip; it
  // expires after 7 days (user decisions 2026-12-12). The design's texts said "must set".
  {
    name: 'account page: reset note (optional change)',
    find: "The person must set their own password at next sign-in.</p>'}};",
    replace:
      "'+(BR.live?'The person can sign in with it and is asked to set their own password, which they may skip for now; it expires after 7 days.':'The person must set their own password at next sign-in.')+'</p>'}};",
  },
  {
    name: 'shown-once password: optional change',
    find: "'. They must set a new password at first sign-in.</div></div>'",
    replace:
      "(BR.live?'. They can sign in with it and are asked to set their own password, which they may skip for now; it expires after 7 days.':'. They must set a new password at first sign-in.')+'</div></div>'",
  },
  {
    name: 'reset confirm: optional change',
    find: "The current password stops working immediately, and '+esc(rx.n.split(' ')[0])+' must set a new one at next sign-in. The old password is never shown.</p>",
    replace:
      "The current password stops working immediately'+(BR.live?'. '+esc(rx.n.split(' ')[0])+' can sign in with it and is asked to set their own password, which they may skip for now; it expires after 7 days.':', and '+esc(rx.n.split(' ')[0])+' must set a new one at next sign-in.')+' The old password is never shown.</p>",
  },
  {
    name: 'vice principal: no Reset password on an account',
    find: "<button class=\"bt ol\" data-act=\"rstA:'+i+'\">'+ic('key','s')+'Reset password</button>",
    replace:
      "'+(BR.live&&S.role==='vp'?'':'<button class=\"bt ol\" data-act=\"rstA:'+i+'\">'+ic('key','s')+'Reset password</button>')+'",
  },
  // The Principal: a Reset password section on Admin accounts, one Reset per Admin and Vice
  // Principal (the design's own confirm sheet and shown-once "New password issued" screen follow).
  {
    name: 'principal: Reset password section on Admin accounts',
    find: "Passwords are never shown here; use Reset password to issue a new one.</p>'}};",
    replace:
      "Passwords are never shown here; use Reset password to issue a new one.</p>'+(BR.live&&S.role==='principal'?BR.pwResetSec(ADM,{sec:sec,ini:ini,esc:esc}):'')}};",
  },
  // "Set your password" is optional: a reminder on Home while the temporary password is in use,
  // and in Profile who resets passwords (no self-service change; both apps of the design).
  {
    name: 'home: temporary password reminder',
    find: ":'<div class=\"pt\">'+v.title+'</div>'+(v.sub?'<p class=\"gs\">'+v.sub+'</p>':'')))+v.body+'</main>'",
    replace:
      ":'<div class=\"pt\">'+v.title+'</div>'+(v.sub?'<p class=\"gs\">'+v.sub+'</p>':'')))+(BR.live&&!S.stack.length&&S.tab==='home'?BR.pwNote():'')+v.body+'</main>'",
    count: 2,
  },
  {
    name: 'profile: who resets passwords (Admin, teaching, non-teaching)',
    find: "+MORE[S.role].map(function(g){return (g[0]?sec(g[0]):'<div style=\"height:14px\"></div>')+card(g[1].map(function(x){return row({ico:x[2],t:x[1],d:x[3],go:x[0]})}))}).join('')",
    replace:
      "+MORE[S.role].map(function(g){return (g[0]?sec(g[0]):'<div style=\"height:14px\"></div>')+card(g[1].map(function(x){return row({ico:x[2],t:x[1],d:x[3],go:x[0]})}))}).join('')+(BR.live?BR.pwRow({sec:sec,card:card,row:row}):'')",
  },
  {
    name: 'profile: who resets passwords (Principal, Vice Principal)',
    find: "+(MORE[S.role].map(function(g){return sec(g[0])+card(g[1].map(function(x){return row({ico:x[2],t:x[1],d:x[3],go:x[0]})}))}).join(''))",
    replace:
      "+(MORE[S.role].map(function(g){return sec(g[0])+card(g[1].map(function(x){return row({ico:x[2],t:x[1],d:x[3],go:x[0]})}))}).join(''))+(BR.live?BR.pwRow({sec:sec,card:card,row:row}):'')",
  },
  {
    name: 'profile (Admin, teaching, non-teaching): privacy, terms and delete-account links',
    find: "+'<div class=\"btns\"><button class=\"bt dg\" data-act=\"signout\">'+ic('out','s')+'Log out</button></div>'}};",
    replace:
      "+'<div class=\"btns\"><button class=\"bt dg\" data-act=\"signout\">'+ic('out','s')+'Log out</button></div>'+" +
      LEGAL_LINKS +
      '}};',
  },
  {
    name: 'profile (Principal, Vice Principal): privacy, terms and delete-account links',
    find: '+\'<div class="btns"><button class="bt ol" data-act="roles">Switch role</button><button class="bt dg" data-act="signout">Log out</button></div>\'}};',
    replace:
      '+\'<div class="btns"><button class="bt ol" data-act="roles">Switch role</button><button class="bt dg" data-act="signout">Log out</button></div>\'+' +
      LEGAL_LINKS +
      '}};',
  },
];
