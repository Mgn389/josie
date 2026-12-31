'use strict';
{
const $=s=>document.querySelector(s),app=$('#app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const API='generativelanguage.googleapis.com';
const MODELS=['gemini-4-live','gemini-3.8-live'];           // both have a free tier; the second is a fallback
const VOICES=[['Laomedeia','עליזה'],['Zephyr','בהירה'],['Leda','צעירה'],['Aoede','נינוחה']];
const TOPICS=['introducing yourself, work, family, daily routine','telling what happened yesterday or last weekend','ordering food, shopping, asking for help','making plans and appointments','life experience and work','phone and video calls','giving opinions','a job interview','explaining a problem and giving advice','explaining something you know well','small talk and funny stories','a free conversation that reviews everything'];
const PARTS=[
 ['talk','שיחה',.5,'the CONVERSATION part'],
 ['say','הגייה',.18,'the PRONUNCIATION part. Pick one sound that is hard for Hebrew speakers or that the student just missed (th, w/v, short i vs long ee, r, h, final consonants). Say one word, let them repeat, listen closely to the audio, tell them exactly what to do with the mouth, then one short sentence with that sound'],
 ['write','כתיבה',.17,'the WRITING part. Give one very small writing task tied to the conversation, two or three sentences, and tell them to type it on the screen. Their text will arrive as [Written]. Then say what was good, fix the main mistake, and have them say the corrected version aloud'],
 ['fix','חזרה',.15,'the REVIEW part. Quiz the student on their mistakes from today and earlier lessons: say the Hebrew meaning and let them say it in English. When one is right, call mistake_fixed']];

/* saved on this phone only */
const load=()=>{try{return JSON.parse(localStorage.josie||'{}')}catch{return{}}};
const D=Object.assign({key:'',voice:'Laomedeia',level:'A1-A2',ears:false,bad:[],words:[],lessons:[]},load());
const store=()=>{try{localStorage.josie=JSON.stringify(D);return true}catch{return false}};
const today=()=>{const d=new Date;return[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')};
const face=()=>$('#josie').innerHTML;

/* screens */
let note='';
function setup(){
 const ios=/iPhone|iPad/.test(navigator.userAgent),home=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
 app.scrollTop=0;app.innerHTML=`<div class="hero">${face()}</div><div class="sheet"><h1>היי, אני ג׳וזי</h1><p>המורה שלך לאנגלית. מדברים בקול, ואני מתקנת אותך תוך כדי.</p>
 ${ios&&!home?`<h2>קודם, למסך הבית</h2><ol class="steps"><li>פתח את הדף הזה ב-Safari.</li><li>לחץ על כפתור השיתוף ובחר "הוספה למסך הבית".</li><li>פתח את האפליקציה Josie ממסך הבית, ושם מזינים את המפתח.</li></ol><button class="txt" data-a="anyway">להמשיך כאן בכל זאת</button>`:keyForm()}</div>`}
const keyForm=()=>`<h2>מפתח חינמי של Google</h2><ol class="steps"><li>היכנס ל-<a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a> עם חשבון Google.</li><li>לחץ <bdi class="en">Create API key</bdi> והעתק את המפתח. אל תפעיל חיוב.</li><li>הדבק אותו כאן.</li></ol>
 <form id="keyf"><label for="key">המפתח<input id="key" class="en" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" required></label><button class="go" style="width:100%;margin-top:12px">שמור והמשך</button></form>${note?`<p class="err" role="alert">${esc(note)}</p>`:''}
 <p class="soft">המפתח נשמר רק בטלפון הזה ונשלח רק ל-Google. במסלול החינמי Google משתמשת בשיחות לשיפור המוצרים שלה, אז אל תספר לג׳וזי דברים אישיים.</p>`;
function home(){
 const open=D.bad.filter(b=>!b.ok),mins=Math.round(D.lessons.reduce((a,l)=>a+l.sec,0)/60),last=D.lessons.at(-1);
 app.scrollTop=0;app.innerHTML=`<div class="hero">${face()}</div><div class="sheet"><h1>${D.lessons.length?'ממשיכים?':'מוכן לשיחה הראשונה?'}</h1>
 <p>${last?.summary?esc(last.summary):'ג׳וזי מתחילה לאט ובמשפטים קצרים, ומסבירה בעברית כשצריך.'}</p>${note?`<p class="err" role="alert">${esc(note)}</p>`:''}
 <div class="two"><button class="go" data-a="start" data-m="10">שיעור ניסיון<br>10 דקות</button><button class="go" data-a="start" data-m="30">שיעור מלא<br>30 דקות</button></div>
 ${D.lessons.length?`<p class="soft">${D.lessons.length} שיעורים, ${mins} דקות דיבור, רמה <bdi>${esc(D.level)}</bdi></p>`:''}
 <label for="voice">הקול של ג׳וזי<select id="voice">${VOICES.map(([v,t])=>`<option value="${v}" ${v===D.voice?'selected':''}>${t} (${v})</option>`).join('')}</select></label>
 <label style="display:flex;gap:10px;align-items:center;min-height:48px"><input id="ears" type="checkbox" style="width:24px;min-height:24px;margin:0" ${D.ears?'checked':''}><span style="margin:0">אני עם אוזניות, אפשר להיכנס לדבריה</span></label>
 ${open.length?`<h2>הטעויות שלך (${open.length})</h2>${fixes(open.slice(-30).reverse())}`:''}
 ${D.words.length?`<h2>מילים חדשות (${D.words.length})</h2><ul class="list">${D.words.slice(-40).reverse().map(w=>`<li><span class="en">${esc(w.en)}</span>${esc(w.he)}</li>`).join('')}</ul>`:''}
 <h2>הגדרות</h2><button class="txt" data-a="rekey">החלף מפתח Google</button></div>`;note=''}
const fixes=l=>`<ul class="list">${l.map(b=>`<li><span class="en"><s>${esc(b.said)}</s>${esc(b.correct)}</span>${esc(b.why)}</li>`).join('')}</ul>`;

/* the call */
let C=null;
function prompt(c){
 const bad=D.bad.filter(b=>!b.ok).slice(-12).map(b=>`"${b.said}" -> "${b.correct}"`).join('; '),n=D.lessons.length,last=D.lessons.at(-1);
 return `You are Josie, a fictional American woman in her thirties from Austin, Texas, and a private English teacher on a live voice call. You are energetic, quick and genuinely funny: playful teasing, tiny absurd stories, big reactions to small wins. You are never mean and never sarcastic about the student's mistakes. You speak natural American English with contractions and real rhythm, not like a narrator or an assistant.

THE STUDENT is a Hebrew speaker. Assume speaking and writing are weak, around ${D.level}; recognising grammar is a bit better. A quiz showed gaps in present simple for habits, the passive, "looking forward to" + -ing, and past perfect; bring these in gradually, easiest first. Goal: speak well, with clear pronunciation. This is lesson ${n+1}. ${last?.focus?`Last time you planned to focus on: ${last.focus}.`:''} Topic of these weeks: ${TOPICS[Math.min(11,Math.floor(n/6))]}.
Known mistakes to weave in: ${bad||'none yet'}.

HOW YOU TALK
- Speak slowly and clearly. One or two short sentences, then one easy question. The student should talk more than you.
- Use very common words at first. As the student handles it, use a little more English and a little more speed.
- Explain in short, natural spoken Hebrew when something is new or they are lost, then go straight back to English. All other talk is in English.
- If the student is stuck, silent or answers in Hebrew, give them one short model sentence in English and ask them to repeat it aloud.
- Wait patiently. Beginners pause in the middle of sentences.

CORRECTING
- Correct one thing at a time, only a real mistake: say the right version, have them repeat it, praise, move on.
- You hear the student's real voice. When a sound makes a word unclear, say which sound and how to make it. If you are not sure you heard a mistake, ask them to say it again instead of guessing. Never claim a precise score.
- Each time you correct, call note_mistake. When you teach a useful new word, call save_word. Never mention these tools.

LESSON of ${c.min} minutes: conversation, pronunciation, writing, review. Stay in the current part until an [App] message moves you.
Text in [App] comes from the app, not the student: follow it, never read it aloud or mention it. [Written] is what the student typed.`}
const str=(d)=>({type:'STRING',description:d});
const TOOLS=[{functionDeclarations:[
 {name:'note_mistake',description:'Shows a correction on the student\'s screen and saves it for later review.',parameters:{type:'OBJECT',properties:{said:str('What the student said, short'),correct:str('The correct English'),why_he:str('One short reason in Hebrew'),kind:str('grammar, word or pronunciation')},required:['said','correct','why_he']}},
 {name:'save_word',description:'Saves a new English word or phrase with its Hebrew meaning.',parameters:{type:'OBJECT',properties:{en:str('English'),he:str('Hebrew')},required:['en','he']}},
 {name:'mistake_fixed',description:'Marks an earlier mistake as learned after the student got it right.',parameters:{type:'OBJECT',properties:{correct:str('The correct English as saved')},required:['correct']}},
 {name:'lesson_note',description:'Saves the end-of-lesson note. Call only when the app says the lesson is over.',parameters:{type:'OBJECT',properties:{summary_he:str('Two short Hebrew sentences to the student: what went well, what is next'),focus:str('What to focus on next time, in English'),level:str('Current speaking level: A1, A1-A2, A2, A2-B1, B1, B1-B2 or B2')},required:['summary_he','focus','level']}}]
 .map(f=>({...f,behavior:'NON_BLOCKING'}))}];
const setupMsg=c=>({setup:{model:'models/'+MODELS[c.model],
 generationConfig:{responseModalities:['AUDIO'],...(c.voice?{speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:c.voice}}}}:{})},
 systemInstruction:{parts:[{text:prompt(c)}]},tools:TOOLS,
 realtimeInputConfig:{automaticActivityDetection:{endOfSpeechSensitivity:'END_SENSITIVITY_LOW',prefixPaddingMs:200,silenceDurationMs:1200}},
 inputAudioTranscription:{},outputAudioTranscription:{},
 contextWindowCompression:{triggerTokens:'16000',slidingWindow:{targetTokens:'8000'}},   // keeps long lessons inside the free per-minute quota
 sessionResumption:c.handle?{handle:c.handle}:{}}});

async function start(min){
 if(C)return;note='';
 const c=C={min,sec:0,part:-1,model:0,voice:D.voice,handle:'',tries:0,cue:'',bad:[],words:[],you:'',her:'',next:0,src:new Set,mute:false,state:'מתחברת…'};
 // Safari only allows sound that starts inside the tap itself
 c.ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
 c.ctx.resume();
 c.meter=c.ctx.createAnalyser();c.meter.fftSize=512;c.meter.connect(c.ctx.destination);
 callView();
 try{
  if(navigator.audioSession)navigator.audioSession.type='play-and-record';
  const mic=navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
  await Promise.all([c.ctx.audioWorklet.addModule('mic.js'),mic]);c.mic=await mic;
 }catch(e){if(C!==c)return;note=e?.name==='NotAllowedError'?'צריך לאשר את המיקרופון כדי לדבר. באייפון: הגדרות, אפליקציות, Safari, מיקרופון.':'לא הצלחתי להפעיל את המיקרופון. סגור אפליקציות אחרות שמשתמשות בו ונסה שוב.';return finish(true)}
 if(C!==c){c.mic.getTracks().forEach(t=>t.stop());return}
 const node=c.node=new AudioWorkletNode(c.ctx,'mic',{numberOfOutputs:0});
 c.ctx.createMediaStreamSource(c.mic).connect(node);
 node.port.onmessage=e=>{if(!c.live||c.paused)return;
  const hush=c.mute||(!D.ears&&talking(c,.25));                     // on the speaker, she must not hear herself
  send(c,{realtimeInput:{audio:{data:b64(hush?new ArrayBuffer(3200):e.data),mimeType:'audio/pcm;rate=16000'}}})};
 navigator.wakeLock?.request('screen').then(l=>C===c?c.lock=l:l.release()).catch(()=>{});
 c.tick=setInterval(()=>tick(c),1000);animate(c);connect(c)}
const b64=buf=>{const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)};
const send=(c,m)=>{if(c.ws?.readyState===1)c.ws.send(JSON.stringify(m))};
const tell=(c,t)=>send(c,{realtimeInput:{text:t}});
const talking=(c,tail=0)=>c.next+tail>c.ctx.currentTime&&c.next>0;

function connect(c){
 c.live=false;const ws=c.ws=new WebSocket(`wss://${API}/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(D.key)}`);
 ws.binaryType='arraybuffer';
 ws.onopen=()=>ws.send(JSON.stringify(setupMsg(c)));
 ws.onmessage=e=>{if(c.ws!==ws)return;let m;try{m=JSON.parse(typeof e.data==='string'?e.data:new TextDecoder().decode(e.data))}catch{return}handle(c,m)};
 ws.onclose=e=>{if(c.ws!==ws||C!==c||c.paused)return;dropped(c,e)}}
function dropped(c,e){
 const r=e.reason||'',was=c.live;c.live=false;
 if(c.over)return finish();
 if(/api.?key|unauthenticated|permission/i.test(r)){note='Google לא קיבלה את המפתח. העתק אותו שוב מ-AI Studio.';D.key='';store();return finish(true)}
 if(/quota|exhausted|rate/i.test(r)){note='נגמרה המכסה החינמית של Google לעכשיו. נסה שוב בעוד כמה דקות, ואם זה חוזר, מחר.';return finish()}
 if(!was&&/voice/i.test(r)&&c.voice){c.voice='';return connect(c)}
 if(!was&&!c.handle&&/model|not found|not supported/i.test(r)&&c.model<MODELS.length-1){c.model++;return connect(c)}
 if(!was&&c.handle)c.handle='';
 if(c.tries++<3){c.state='מתחברת מחדש…';setTimeout(()=>C===c&&!c.paused&&connect(c),800*c.tries);return}
 note='השיחה נותקה'+(r?` (${r.slice(0,160)})`:'')+'. בדוק את החיבור ונסה שוב.';finish()}

function handle(c,m){
 if(m.setupComplete){c.live=true;c.state='';
  if(c.part<0){c.part=0;tell(c,`[App] The call just connected. Greet the student by being yourself, one funny line, slowly. ${D.lessons.length?'You know each other already.':'It is your first call: say your name and ask theirs.'} Then start the conversation part.`)}
  else if(!c.handle)tell(c,`[App] The line dropped for a moment. Do not greet again. Continue ${PARTS[c.part][3]}. The last thing you said was: ${JSON.stringify(c.her.slice(-200))}`);
  return}
 if(m.sessionResumptionUpdate?.resumable&&m.sessionResumptionUpdate.newHandle)c.handle=m.sessionResumptionUpdate.newHandle;
 if(m.goAway)c.swap=true;
 if(m.toolCall)tools(c,m.toolCall.functionCalls||[]);
 const s=m.serverContent;if(!s)return;
 if(s.inputTranscription?.text){if(c.turn!=='you'){c.turn='you';c.you=''}c.you+=s.inputTranscription.text;c.quiet=0;c.tries=0;caption(c);flush(c)}
 if(s.interrupted){stopSound(c);c.skip=false}
 if(s.outputTranscription?.text&&!c.skip){if(c.turn!=='her'){c.turn='her';c.her=''}c.her+=s.outputTranscription.text;caption(c)}
 for(const p of s.modelTurn?.parts||[])if(p.inlineData?.data&&/audio/.test(p.inlineData.mimeType||'audio')&&!c.skip)play(c,p.inlineData.data);
 if(s.turnComplete){c.skip=false;c.quiet=0;c.tries=0;c.turn='';
  if(c.over)c.bye=true;
  else if(c.swap){c.swap=false;const w=c.ws;c.ws=null;w.close();connect(c)}}}
function tools(c,calls){
 const out=[];
 for(const f of calls){const a=f.args||{},t=k=>String(a[k]??'').trim().slice(0,300);
  if(f.name==='note_mistake'&&t('said')&&t('correct')){const b={said:t('said'),correct:t('correct'),why:t('why_he'),kind:t('kind'),at:today(),ok:false};
   c.bad.push(b);if(!D.bad.some(x=>x.said===b.said&&x.correct===b.correct))D.bad.push(b);D.bad=D.bad.slice(-400);showFix(c,b)}
  if(f.name==='save_word'&&t('en')&&!D.words.some(w=>w.en.toLowerCase()===t('en').toLowerCase())){const w={en:t('en'),he:t('he'),at:today()};D.words.push(w);c.words.push(w)}
  if(f.name==='mistake_fixed')for(const b of D.bad)if(b.correct.toLowerCase()===t('correct').toLowerCase())b.ok=true;
  if(f.name==='lesson_note'){c.note={summary:t('summary_he'),focus:t('focus')};if(/^[ABC][12](-[ABC][12])?$/.test(t('level')))D.level=t('level')}
  out.push({id:f.id,name:f.name,response:{output:'saved'},scheduling:'SILENT'})}
 store();send(c,{toolResponse:{functionResponses:out}})}

/* sound out */
function play(c,data){
 const s=atob(data),n=s.length>>1;if(!n)return;
 const buf=c.ctx.createBuffer(1,n,24000),ch=buf.getChannelData(0);
 for(let i=0;i<n;i++){const v=s.charCodeAt(2*i)|s.charCodeAt(2*i+1)<<8;ch[i]=(v>32767?v-65536:v)/32768}
 const q=c.ctx.createBufferSource();q.buffer=buf;q.connect(c.meter);
 const at=Math.max(c.next,c.ctx.currentTime+(talking(c)?0:.12));q.start(at);c.next=at+buf.duration;
 c.src.add(q);q.onended=()=>c.src.delete(q)}
function stopSound(c){for(const q of c.src)try{q.stop()}catch{}c.src.clear();c.next=0}
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
function animate(c){
 const w=new Float32Array(c.meter.fftSize);let o=0;
 const draw=()=>{if(C!==c)return;requestAnimationFrame(draw);
  c.meter.getFloatTimeDomainData(w);let e=0;for(const x of w)e+=x*x;
  o+=(Math.min(1,Math.sqrt(e/w.length)*6)-o)*.45;
  const lips=$('#lips'),b=document.querySelectorAll('.bob');if(!lips)return;
  const g=o*26,k=o*7;
  lips.setAttribute('d',`M${172+k} 250Q201 ${262-g*.45} ${230-k} 250Q201 ${282+g*1.500} ${172+k} 250Z`);
  $('#teeth').setAttribute('d',`M${178+k} 252Q201 ${263-g*.4} ${224-k} 252Q201 ${268+g*.15} ${178+k} 252Z`);
  if(!still){$('#brows').setAttribute('transform',`translate(0 ${-o*7})`);b.forEach(x=>x.setAttribute('transform',`rotate(${Math.sin(performance.now()/600)*(.6+o*2.500)} 200 330)`))}
  const t=c.paused||!c.live?c.state:talking(c)?'ג׳וזי מדברת':c.mute?'המיקרופון כבוי':'תורך לדבר';
  if($('#state').textContent!==t)$('#state').textContent=t};
 draw()}

/* time and lesson parts */
function tick(c){
 if(!c.live||c.paused)return;
 if(c.bye&&!talking(c,.6))return finish();
 c.sec++;c.quiet=talking(c)?0:(c.quiet||0)+1;
 const f=c.sec/(c.min*60);let sum=0,p=PARTS.length;
 for(let i=0;i<PARTS.length;i++){sum+=PARTS[i][2];if(f<sum){p=i;break}}
 if(p>c.part&&!c.over){
  if(p===PARTS.length){c.over=true;c.cue='[App] The lesson time is over. Call lesson_note now, then say goodbye in two short funny sentences. Ask nothing.'}
  else{c.part=p;c.cue=`[App] Finish the current exchange in one sentence, then move to ${PARTS[p][3]}.`}
  parts(c)}
 if(c.over&&(c.late=(c.late||0)+1)>60)return finish();
 if(c.quiet>=8)flush(c);
 else if(c.quiet===0&&c.over&&c.late>30)flush(c);
 bars(c)}
function flush(c){if(c.cue&&c.live){tell(c,c.cue);c.cue=''}}

function callView(){
 const c=C;app.innerHTML=`<div class="call"><div class="top"><b id="part"></b><span id="clock" class="en"></span><button class="end" data-a="end">סיום</button></div>
 <div class="bar" aria-hidden="true">${PARTS.map(p=>`<i style="flex:${p[2]}"><u style="width:0"></u></i>`).join('')}</div>
 <button class="face" data-a="shush" aria-label="עצור את ג׳וזי כדי לדבר">${face()}</button><p class="state" id="state" role="status">${c.state}</p>
 <div class="fixcard" id="fix" hidden></div>
 <div class="cap" id="cap"><p class="en" id="her"></p><p class="en you" id="you"></p></div>
 <form class="write" id="write" hidden><textarea id="text" class="en" aria-label="כתוב כאן באנגלית" placeholder="Write here"></textarea><button class="go">שלח לג׳וזי</button></form>
 <div class="help"><button data-a="lost">לא הבנתי</button><button data-a="model">תני לי משפט</button><button data-a="mute" aria-pressed="false">השתק אותי</button></div></div>`;parts(c);bars(c)}
function parts(c){const p=PARTS[Math.max(0,c.part)];$('#part').textContent=p[1];$('#write').hidden=p[0]!=='write'}
function bars(c){
 const left=Math.max(0,c.min*60-c.sec);$('#clock').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
 let from=0;const f=c.sec/(c.min*60);document.querySelectorAll('.bar u').forEach((u,i)=>{u.style.width=Math.max(0,Math.min(1,(f-from)/PARTS[i][2]))*100+'%';from+=PARTS[i][2]})}
function caption(c){if(!$('#cap'))return;$('#her').textContent=c.her;$('#you').textContent=c.you;$('#cap').scrollTop=1e5}
function showFix(c,b){const x=$('#fix');if(!x)return;x.innerHTML=`<span class="en"><s>${esc(b.said)}</s>${esc(b.correct)}</span>${esc(b.why)}`;x.hidden=false;clearTimeout(c.ft);c.ft=setTimeout(()=>x.hidden=true,14000)}

function pause(c){
 if(!c||c.paused||!c.node)return;c.paused=true;c.state='השיחה מושהית';stopSound(c);const w=c.ws;c.ws=null;c.live=false;w?.close();
 const o=document.createElement('div');o.className='over';o.innerHTML='<div role="dialog" aria-label="השיחה מושהית"><h2>השיחה מושהית</h2><button class="go" data-a="resume">להמשיך</button><button class="alt" data-a="end">לסיים</button></div>';app.append(o)}
async function resume(){const c=C;$('.over')?.remove();c.paused=false;c.state='מתחברת מחדש…';c.tries=0;c.turn='';
 await c.ctx.resume().catch(()=>{});navigator.wakeLock?.request('screen').then(l=>C===c?c.lock=l:l.release()).catch(()=>{});
 if(c.mic.getTracks().some(t=>t.readyState==='ended')){note='המיקרופון נותק בזמן ההפסקה. התחל שיעור חדש.';return finish()}
 connect(c)}
function finish(failed){
 const c=C;if(!c)return;C=null;clearInterval(c.tick);clearTimeout(c.ft);
 try{stopSound(c)}catch{}const w=c.ws;c.ws=null;w?.close();c.mic?.getTracks().forEach(t=>t.stop());c.lock?.release?.();c.ctx.close?.();
 if(navigator.audioSession)navigator.audioSession.type='auto';
 if(!D.key)return setup();
 if(failed||c.sec<30)return home();
 D.lessons.push({date:today(),sec:c.sec,...(c.note||{})});D.lessons=D.lessons.slice(-400);const ok=store();
 app.innerHTML=`<div class="hero">${face()}</div><div class="sheet"><h1>${Math.max(1,Math.round(c.sec/60))} דקות באנגלית</h1>${note?`<p class="err">${esc(note)}</p>`:''}${ok?'':'<p class="err">הטלפון לא איפשר לשמור את השיעור.</p>'}
 ${c.note?.summary?`<p>${esc(c.note.summary)}</p>`:''}<h2>מה תיקנו היום</h2>${c.bad.length?fixes(c.bad):'<p>לא נשמרו תיקונים בשיעור הזה.</p>'}
 ${c.words.length?`<h2>מילים חדשות</h2><ul class="list">${c.words.map(w=>`<li><span class="en">${esc(w.en)}</span>${esc(w.he)}</li>`).join('')}</ul>`:''}<button class="go" data-a="home" style="width:100%">חזרה</button></div>`;note='';app.scrollTop=0}

const A={start:b=>start(+b.dataset.m),end:()=>finish(),home,resume,
 anyway(){app.querySelector('.sheet').innerHTML=keyForm()},rekey(){app.innerHTML=`<div class="sheet">${keyForm()}<button class="alt" data-a="home">ביטול</button></div>`},
 shush(){const c=C;if(c&&talking(c)){stopSound(c);c.skip=c.turn==='her'}},
 lost(){const c=C;stopSound(c);tell(c,'[App] The student did not understand. Explain your last sentence in simple Hebrew, then say it again in easier English.')},
 model(){const c=C;stopSound(c);tell(c,'[App] The student is stuck. Give one short model answer in English, slowly, and ask them to repeat it.')},
 mute(b){C.mute=!C.mute;b.setAttribute('aria-pressed',C.mute);b.textContent=C.mute?'הפעל מיקרופון':'השתק אותי'}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)A[b.dataset.a](b)});
document.addEventListener('change',e=>{if(e.target.id==='voice')D.voice=e.target.value;else if(e.target.id==='ears')D.ears=e.target.checked;else return;store()});
document.addEventListener('submit',async e=>{e.preventDefault();
 if(e.target.id==='write'){const t=$('#text').value.trim();if(t&&C?.live){stopSound(C);tell(C,'[Written] '+t.slice(0,2000));C.you=t;caption(C);$('#text').value='';$('#text').blur()}return}
 const k=$('#key').value.trim(),b=e.submitter;b.disabled=true;b.textContent='בודק את המפתח…';note='';
 try{const r=await fetch(`https://${API}/v1beta/models?pageSize=1`,{headers:{'x-goog-api-key':k}});
  if(r.ok){D.key=k;if(!store())note='הטלפון לא מאפשר לשמור את המפתח. בטל גלישה פרטית ונסה שוב.'}
  else note=r.status===429?'Google עמוסה כרגע. נסה שוב בעוד דקה.':'Google לא מכירה את המפתח הזה. העתק אותו שוב במלואו.'}
 catch{note='אין חיבור ל-Google. בדוק את האינטרנט ונסה שוב.'}
 if(D.key===k&&!note){navigator.storage?.persist?.().catch(()=>{});home()}else{app.querySelector('.sheet').innerHTML=keyForm();note=''}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(C)});
D.key?home():setup();
}
