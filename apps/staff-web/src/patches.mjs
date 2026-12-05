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

export const JS_PATCHES = [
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
      'window.__P2={ADM:ADM,ROLES:ROLES,SCHOOL:SCHOOL,A:A,A_ADD:A_ADD,NA:NA,ago:ago,renderAuth:renderAuth,aEnter:aEnter,toast:toast,sheet:sheet,closeSheet:closeSheet,getCR:function(){return CR},setCR:function(v){CR=v},AS:AS,aHead:aHead,aField:aField,aIn:aIn,aBtn:aBtn,aRoleName:aRoleName};\n__unpatchEL();\nBR.boot(render);\n\n})();',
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
    // A temporary password must be replaced before anything else: the bridge's "Set your password"
    // sign-in step (built from the design's own sign-in parts) takes the sign-in "next" button.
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
      "var A_DEMO=BR.live?{vp:'SCH0001VP0001',admin:'SCH0001A0001',teacher:'SCH0001TS0001',staff:'SCH0001NTS0001'}:{vp:'sch0001vp101001',admin:'sch0001a0111',teacher:'sch0001t0201',staff:'sch0001s0301'};",
    count: 2,
  },
  {
    name: 'principal OTP request goes to the API',
    find: "renderAuthBusy(500,function(){ago('p-otp');toast('OTP sent to '+aPhone(A.phone))});return}break;",
    replace:
      "if(!BR.live){renderAuthBusy(500,function(){ago('p-otp');toast('OTP sent to '+aPhone(A.phone))});return}A.busy=true;renderAuth(true);BR.otpRequest(A.phone).then(function(){A.busy=false;ago('p-otp');toast('OTP sent to '+aPhone(A.phone))},function(m){A.busy=false;A.err={phone:m};renderAuth()});return}break;",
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
];
