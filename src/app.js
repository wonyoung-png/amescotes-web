gsap.registerPlugin(ScrollTrigger);
const lenis=new Lenis({lerp:.09}); lenis.on('scroll',ScrollTrigger.update);
gsap.ticker.add(t=>lenis.raf(t*1000)); gsap.ticker.lagSmoothing(0);
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const wide=()=>innerWidth>820, body=document.body, clamp=gsap.utils.clamp(0,1);

// shapes chapters & tab bar are pre-rendered in static HTML for SEO/crawlers
const bar=$('#shapebar'), chapters=$$('#works > .ch');
bar.querySelectorAll('button').forEach(b=>b.onclick=()=>lenis.scrollTo('#ch'+b.dataset.i,{duration:1.2}));

// loader -> hero
if(matchMedia('(prefers-reduced-motion:reduce)').matches){
  gsap.set('#loader',{display:'none'});gsap.set('.hero .tt-hero .ln>span',{y:0});if(wide())body.classList.remove('drawer-closed');
}else{
  gsap.timeline()
    .to('#loader img',{opacity:0,duration:.22,delay:.12})
    .to('#loader',{yPercent:-100,duration:.42,ease:'power4.inOut',onComplete:()=>gsap.set('#loader',{display:'none'})})
    .add(()=>{if(wide())body.classList.remove('drawer-closed')},'-=.28')
    .from('.hero .bg',{scale:1.12,duration:1.1,ease:'power3.out'},'-=.35')
    .to('.hero .tt-hero .ln>span',{y:0,duration:.85,stagger:.1,ease:'power4.out'},'-=.95')
    .from(['.hero .btn','.hero .sub'],{opacity:0,duration:.45},'-=.45');
}

// drawer: open on the hero, folds into the right-edge handle after
ScrollTrigger.create({trigger:'.hero',start:'top top',end:'bottom 70%',onLeave:()=>body.classList.add('drawer-closed'),onEnterBack:()=>{if(wide())body.classList.remove('drawer-closed')}});
$('#handle').onclick=()=>body.classList.remove('drawer-closed');
$$('[data-go]').forEach(a=>a.onclick=e=>{if(!document.getElementById(a.dataset.go))return;e.preventDefault();lenis.scrollTo('#'+a.dataset.go,{duration:1.4});if(a.dataset.go!=='hero')setTimeout(()=>body.classList.add('drawer-closed'),300)});
document.addEventListener('click',e=>{if(!e.target.closest('#drawer,#handle')&&scrollY>innerHeight*.5)body.classList.add('drawer-closed')});

// story: camera pushes in, one sentence at a time, its cards pop in
const lis=$$('#story li'),cards=$$('#story .card');
// big photo panels: two per sentence sit left/right, a lone one centers
cards.forEach(c=>{const g=cards.filter(x=>x.dataset.i===c.dataset.i);c.removeAttribute('style');c.classList.remove('tall');c.classList.add(g.length===1?'solo':g[0]===c?'l':'r')});
ScrollTrigger.create({trigger:'#story',start:'top top',end:'bottom bottom',onUpdate(st){
  const p=st.progress,n=lis.length,i=Math.min(n-1,Math.floor(p/.86*n)),end=p>.86;
  gsap.set('#story .bg',{scale:1+p*.35});
  lis.forEach((l,j)=>l.classList.toggle('on',!end&&j===i));
  cards.forEach(c=>c.classList.toggle('on',!end&&+c.dataset.i===i));
  gsap.set('#story ul',{opacity:end?0:1});gsap.set('#story .end',{opacity:end?clamp((p-.86)/.06):0});
}});

// unfold: small photo grows to full bleed, titles swap, columns rise
const imgs=$$('#unfold .win img'),tts=$$('#unfold .tt span');
ScrollTrigger.create({trigger:'#unfold',start:'top top',end:'bottom bottom',onUpdate(st){
  const p=st.progress,g=clamp(p/.35),e=gsap.parseEase('power2.inOut')(g),c=clamp((p-.4)/.1),I=gsap.utils.interpolate;
  const SB=$('#unfold .sticky'),SW=SB.clientWidth,SH=SB.clientHeight;
  gsap.set('#unfold .win',{width:I(SW*(wide()?.34:.7),SW,e),height:I(SH*.34,SH,e),top:I(SH*.56,SH*.5,e),borderRadius:6*(1-e),'--dim':e});
  unfoldDark=g>.6;
  gsap.set('#unfold .t0',{opacity:1-g*2.2,y:-g*60});gsap.set('#unfold .tt',{opacity:g>.9?1:0});
  const k=p<.55?0:p<.78?1:2;tts.forEach((t,j)=>t.classList.toggle('on',j===k));imgs.forEach((m,j)=>m.classList.toggle('on',j===k));
  gsap.set('#unfold .cols',{opacity:c,y:30*(1-c)});
}});

// shapes: product rises and grows with scroll, details draw in after
chapters.forEach((ch,i)=>{
  ScrollTrigger.create({trigger:ch,start:'top top',end:'bottom bottom',onUpdate(st){
    const p=st.progress,a=clamp(p/.45),b=clamp((p-.45)/.2);
    gsap.set(ch.querySelector('.prod'),{yPercent:-50+40*(1-a),scale:.55+.55*a,rotation:-8*(1-a)});
    gsap.set(ch.querySelector('h2'),{opacity:1-b*.85});
    gsap.set(ch.querySelectorAll('.feat,.stats'),{opacity:b,y:20*(1-b)});
    ch.querySelectorAll('.hot').forEach((h,j)=>gsap.set(h,{opacity:clamp((p-.55-j*.08)/.08)}));
  },onToggle(st){if(st.isActive)bar.querySelectorAll('button').forEach((b,j)=>b.classList.toggle('on',j===i))}});
});
ScrollTrigger.create({trigger:'#works',start:'top 60%',end:'bottom 40%',toggleClass:{targets:'#shapebar',className:'on'}});

// globe: drag to rotate, tap a point to fly there
const PLACES=C.places;
(()=>{
  let inited=false;
  const startGlobe=async()=>{
    if(inited)return;inited=true;
    const el=$('#globe'),svg=d3.select(el);
    const world=await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json').then(r=>r.json());
    const land=topojson.feature(world,world.objects.land);
    const proj=d3.geoOrthographic().rotate([-122,-22]).clipAngle(90),path=d3.geoPath(proj);
    const sphere=svg.append('path').datum({type:'Sphere'}).attr('fill','rgba(255,255,255,.06)').attr('stroke','rgba(255,255,255,.18)');
    const grat=svg.append('path').datum(d3.geoGraticule10()).attr('fill','none').attr('stroke','rgba(255,255,255,.08)');
    const lnd=svg.append('path').datum(land).attr('fill','#5EA38F').attr('stroke','#8DBDAF').attr('stroke-width',.5);
    const arcs=svg.append('g'),pts=svg.append('g');
    let filter='all',active=0;
    const size=()=>{const w=el.clientWidth,h=el.clientHeight;proj.scale(Math.min(w,h)*.46).translate([w*.55,h*.62])};
    function draw(){
      sphere.attr('d',path);grat.attr('d',path);lnd.attr('d',path);
      // one marker per city name (Qingdao/Guangzhou are both make and office)
      const vis=PLACES.filter(p=>filter==='all'||p.f===filter).filter((p,i,a)=>a.findIndex(q=>q.n===p.n)===i),center=proj.invert(proj.translate());
      arcs.selectAll('path').data(vis.filter(p=>p!==PLACES[0])).join('path')
        .attr('d',p=>path({type:'LineString',coordinates:[PLACES[0].c,p.c]})).attr('fill','none').attr('stroke','#fff').attr('stroke-opacity',.45).attr('stroke-dasharray','3 4');
      pts.selectAll('g').data(vis,d=>d.n).join(e=>{const q=e.append('g').style('cursor','pointer').on('click',(ev,d)=>pick(PLACES.indexOf(d)));q.append('circle').attr('class','halo');q.append('circle').attr('class','dot');q.append('text');return q})
        .each(function(d){const [x,y]=proj(d.c),a=PLACES.indexOf(d)===active,s=d3.select(this);
          s.attr('transform',`translate(${x},${y})`).style('display',d3.geoDistance(d.c,center)<Math.PI/2?null:'none');
          s.select('.halo').attr('r',a?18:12).attr('fill','none').attr('stroke',a?'#fff':'#FBEBD8').attr('stroke-dasharray','2 3');
          s.select('.dot').attr('r',5).attr('fill',a?'#fff':'#163A30').attr('stroke','#fff').attr('stroke-width',1.5);
          s.select('text').text(d.n).attr('x',d.o[0]).attr('y',d.o[1]).attr('fill','#fff').attr('font-family','Pretendard Variable').attr('font-size',13)})}
    function pick(i){active=i;const d=PLACES[i];$('#mc-k').textContent=d.k;$('#mc-h').textContent=d.n;$('#mc-p').textContent=d.p;
      const ip=d3.interpolate(proj.rotate(),[-d.c[0]+6,-d.c[1]+10]);d3.transition().duration(900).tween('r',()=>t=>{proj.rotate(ip(t));draw()})}
    svg.call(d3.drag().on('drag',e=>{const r=proj.rotate(),k=70/proj.scale();proj.rotate([r[0]+e.dx*k,Math.max(-60,Math.min(60,r[1]-e.dy*k))]);draw()}));
    $$('#map-tabs button').forEach(b=>b.onclick=()=>{$$('#map-tabs button').forEach(x=>x.classList.remove('on'));b.classList.add('on');filter=b.dataset.f;pick(PLACES.findIndex(p=>filter==='all'||p.f===filter))});
    addEventListener('resize',()=>{size();draw()});size();draw();pick(0);
  };
  const mapSec=$('#map');
  if('IntersectionObserver' in window&&mapSec){
    const mio=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){mio.disconnect();startGlobe()}},{rootMargin:'600px'});
    mio.observe(mapSec);
  }else startGlobe();
})();

// reveals + marquee speed
gsap.utils.toArray('.clients h2,.range h2,.journal h2,.rg2 .rr,.journal a,form').forEach(el=>gsap.from(el,{y:50,opacity:0,duration:1,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 88%'}}));

// footer odometer: CSS px -> metres (96px = 1 inch), stitches at 9 per inch
let travelled=0,last=scrollY;
lenis.on('scroll',()=>{travelled+=Math.abs(scrollY-last);last=scrollY;const inch=travelled/96;
  $('#odo-m').textContent=(inch*.0254).toFixed(1)+' m';$('#odo-s').textContent=Math.round(inch*9).toLocaleString('en-US')+' '+C.footer_unit});
gsap.from('footer .bag',{yPercent:30,rotation:12,ease:'none',scrollTrigger:{trigger:'footer',start:'top bottom',end:'top top',scrub:true}});

// remember a language picked from the menu so the home page stops auto-switching
document.addEventListener('click',e=>{const a=e.target.closest('a[hreflang]');if(a)try{localStorage.setItem('lang',a.hreflang)}catch(_){}});

// form segmented control (mouse + keyboard)
function pickSeg(s){s.parentNode.querySelectorAll('span').forEach(x=>{x.classList.remove('on');x.setAttribute('aria-checked','false')});s.classList.add('on');s.setAttribute('aria-checked','true')}
$$('.seg span').forEach(s=>{s.onclick=()=>pickSeg(s);s.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pickSeg(s)}}});

// contact form -> email (endpoint in content/site.json)
const form=$('#contact form');
const submitBtn=form.querySelector('button[type=submit]'),submitDefault=submitBtn.textContent;
addEventListener('pageshow',()=>{form.querySelectorAll('[data-tmp]').forEach(el=>el.remove());for(const el of form.elements)el.disabled=false;if(!new URLSearchParams(location.search).has('sent'))submitBtn.textContent=submitDefault});
form.addEventListener('submit',async e=>{e.preventDefault();const btn=submitBtn,fd=new FormData(form),att=fd.get('attachment');
  if(att&&att.size>5e6){alert(C.contact.attach_limit);return}if(att&&!att.size)fd.delete('attachment');
  const siteVal=form.querySelector('.seg .on').textContent;
  btn.disabled=true;btn.textContent=C.contact.sending;
  // Primary path: own Cloudflare Worker (D1 permanent backup, honeypot, rate-limit, in-page attachment)
  if(C.contact_api){
    try{
      const wfd=new FormData();
      for(const[k,v]of fd)wfd.append(k==='_honey'?'_gotcha':k,v);
      wfd.set('site',siteVal);wfd.set('lang',document.documentElement.lang||'ko');
      const wr=await fetch(C.contact_api,{method:'POST',headers:{Accept:'application/json'},body:wfd});
      if(wr.status===429){btn.disabled=false;btn.textContent=C.contact.rate_limited;return}
      if(wr.status===413){btn.disabled=false;btn.textContent=submitDefault;alert(C.contact.attach_limit);return}
      const wj=await wr.json().catch(()=>({}));
      if(wr.ok&&wj.ok&&wj.delivered){window.gtag?.('event','generate_lead',{form_type:fd.get('type')||''});btn.textContent=C.contact.sent;form.reset();return}
    }catch(_){}
  }
  // Safety fallback: direct FormSubmit if worker relay could not deliver email
  const lab=el=>el.closest('label').firstChild.textContent.trim(),out=new FormData();
  for(const[k,v]of fd)out.append(k==='attachment'||k[0]==='_'?k:lab(form.elements[k]),v);
  out.set(lab(form.querySelector('.seg')),siteVal);
  out.set('_subject',`[${{ko:'홈페이지 문의',en:'Website Inquiry',ja:'お問い合わせ'}[document.documentElement.lang]}] ${fd.get('company')}`);
  out.set('_replyto',fd.get('email'));out.set('_template','table');out.set('_captcha','false');out.set('_cc','info@amescotes.co.kr');
  // FormSubmit's ajax endpoint drops files, so a form with an image goes as a normal post and comes back with ?sent=1
  if(att&&att.size){out.set('_next',location.origin+location.pathname+'?sent=1#contact');
    for(const el of form.elements)if(el.name&&el.name!=='attachment')el.disabled=true;
    for(const[k,v]of out)if(typeof v==='string')form.insertAdjacentHTML('beforeend','<input type="hidden" data-tmp="1">'),Object.assign(form.lastChild,{name:k,value:v});
    Object.assign(form,{action:C.form_endpoint.replace('/ajax/','/'),method:'post',enctype:'multipart/form-data'});return form.submit()}
  try{const r=await fetch(C.form_endpoint,{method:'POST',headers:{Accept:'application/json'},body:out});const j=await r.json().catch(()=>({}));if(!r.ok||String(j.success)!=='true')throw 0;window.gtag?.('event','generate_lead',{form_type:fd.get('type')||''});btn.textContent=C.contact.sent;form.reset()}
  catch(_){btn.disabled=false;btn.textContent=C.contact.error}});
if(new URLSearchParams(location.search).has('sent')){const btn=submitBtn;btn.disabled=true;btn.textContent=C.contact.sent;window.gtag?.('event','generate_lead',{form_type:'attachment'});history.replaceState(null,'',location.pathname+'#contact')}

// gallery: films play only on screen, filter, lightbox (arrows / keys / swipe)
const gItems=$$('#gg .it');
const gio=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(e.isIntersecting){if(!v.src)v.src=v.dataset.src;v.play().catch(()=>{})}else v.pause()}),{rootMargin:'200px'});
$$('#gg video').forEach(v=>gio.observe(v));
// show a first batch, MORE reveals the next one (desktop 16, mobile 10)
const STEP=()=>innerWidth>820?16:10;let shown=STEP();
function gpaint(){let n=0;gItems.forEach(it=>{const v=!it.classList.contains('hide');it.classList.toggle('cut',v&&++n>shown)});
  const total=gItems.filter(it=>!it.classList.contains('hide')).length;$('#gcount').textContent=Math.min(shown,total)+' / '+total;
  $('.gmore').classList.toggle('done',shown>=total);ScrollTrigger.refresh()}
$('#gmore').onclick=()=>{shown+=STEP();gpaint()};
$$('#gf button').forEach(b=>b.onclick=()=>{$$('#gf button').forEach(x=>x.classList.toggle('on',x===b));gItems.forEach(it=>it.classList.toggle('hide',b.dataset.t!=='all'&&it.dataset.t!==b.dataset.t));shown=STEP();gpaint()});
gpaint();
const lb=$('#lb'),lbm=$('#lbm');let cur=-1;
document.body.appendChild(lb);
let lastFocus=null;
const lbBtns=[...lb.querySelectorAll('button')];
function lbOpen(){if(!lb.classList.contains('on')){lastFocus=document.activeElement;lb.classList.add('on');lenis.stop();lb.querySelector('.x').focus()}}
const gvis=()=>gItems.filter(it=>!it.classList.contains('hide')).map(it=>+it.dataset.i);  // lightbox browses the whole filtered set, not just the revealed batch
function gshow(i){cur=i;const g=G[i];lbm.innerHTML=g.type==='photo'?`<img src="gallery/${g.id}.jpg" alt="AMESCOTES Gallery ${i+1}">`:`<video src="gallery/${g.id}.mp4" autoplay muted loop playsinline controls></video>`;
  const v=gvis();$('#lbn').textContent=(v.indexOf(i)+1)+' / '+v.length;lbOpen()}
// same lightbox for the factory photos under Global (ns = their src list while open)
const nsImgs=$$('.net .ns img');let ns=null;
function nshow(i){ns=nsImgs.map(m=>m.src);cur=i;lbm.innerHTML=`<img src="${ns[i]}" alt="AMESCOTES Factory ${i+1}">`;$('#lbn').textContent=(i+1)+' / '+ns.length;lbOpen()}
nsImgs.forEach((m,i)=>{m.onclick=()=>nshow(i);m.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();nshow(i)}}});
function gstep(d){if(ns)return nshow((cur+d+ns.length)%ns.length);const v=gvis();gshow(v[(v.indexOf(cur)+d+v.length)%v.length])}
function gclose(){lb.classList.remove('on');lbm.innerHTML='';ns=null;lenis.start();lastFocus?.focus?.();lastFocus=null}
gItems.forEach(it=>{it.onclick=()=>gshow(+it.dataset.i);it.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();gshow(+it.dataset.i)}}});
lb.querySelector('.x').onclick=gclose;lb.querySelector('.pv').onclick=()=>gstep(-1);lb.querySelector('.nx').onclick=()=>gstep(1);
lb.onclick=e=>{if(e.target===lb||e.target===lbm)gclose()};
addEventListener('keydown',e=>{if(!lb.classList.contains('on'))return;if(e.key==='Escape')gclose();if(e.key==='ArrowRight')gstep(1);if(e.key==='ArrowLeft')gstep(-1);
  if(e.key==='Tab'){const idx=lbBtns.indexOf(document.activeElement);e.preventDefault();lbBtns[(idx+(e.shiftKey?-1:1)+lbBtns.length)%lbBtns.length].focus()}});
let gsx=0;lb.addEventListener('touchstart',e=>gsx=e.touches[0].clientX,{passive:true});lb.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-gsx;if(Math.abs(dx)>50)gstep(dx<0?1:-1)});

// client rows: auto drift (row 1 → left, row 2 → right); dragging or swiping moves both rows with the finger
(()=>{const box=$('#rows');if(!box)return;const tr=[...box.querySelectorAll('.track')];
  const st=tr.map(t=>({el:t,x:0,dir:+t.dataset.dir,half:()=>t.scrollWidth/2}));
  let drag=false,last=0,vel=0,hover=false;const SPEED=.45;
  const wrap=s=>{const h=s.half();s.x=((s.x%h)+h)%h-h};
  st[1].x=-st[1].half()/2;
  gsap.ticker.add(()=>{const auto=drag?0:(hover?SPEED*.25:SPEED);
    st.forEach(s=>{s.x+= -s.dir*auto+ (drag?0:vel);wrap(s);s.el.style.transform=`translate3d(${s.x}px,0,0)`});vel*=.92});
  box.addEventListener('pointerdown',e=>{drag=true;last=e.clientX;vel=0;box.classList.add('drag');box.setPointerCapture(e.pointerId)});
  box.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-last;last=e.clientX;vel=dx;st.forEach(s=>{s.x+=dx;wrap(s)})});
  const up=()=>{drag=false;box.classList.remove('drag')};box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);
  box.addEventListener('mouseenter',()=>hover=true);box.addEventListener('mouseleave',()=>{hover=false;up()});
})();

// logo colour follows what is behind it: white over photos / dark sections, ink over light ones
let unfoldDark=false;
const DARK=new Set(['hero','story','map','contact','ch2']);
function logoTone(){const y=28;let dark=false;
  for(const el of document.querySelectorAll('#works > .ch, body > section:not(#works), footer')){const r=el.getBoundingClientRect();if(r.top<=y&&r.bottom>y){dark=el.id==='unfold'?unfoldDark:DARK.has(el.id);break}}
  document.querySelector('.logo-fixed').classList.toggle('on-light',!dark)}
lenis.on('scroll',logoTone);addEventListener('load',logoTone);logoTone();

// logo is large on the hero and shrinks into the corner as you scroll; big size scales with screen width
gsap.fromTo('.logo-fixed',{scale:()=>wide()?2.6:1.8},{scale:1,ease:'none',immediateRender:true,
  scrollTrigger:{trigger:'.hero',start:'top top',end:()=>'+='+innerHeight*.45,scrub:.4,invalidateOnRefresh:true}});

if(location.hash&&document.querySelector(location.hash))addEventListener('load',()=>setTimeout(()=>lenis.scrollTo(location.hash,{immediate:true}),300));
// how it's made: tabs + the step in the middle of the screen drives the sticky photo
(()=>{const s=document.getElementById('make');if(!s)return;
const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const li=e.target,b=li.closest('.mb'),i=+li.dataset.i;
b.querySelectorAll('li').forEach((x,j)=>x.classList.toggle('on',j===i));b.querySelectorAll('.mstick img').forEach((x,j)=>x.classList.toggle('on',j===i));
b.querySelector('.mcap').textContent=String(i+1).padStart(2,'0')+' · '+li.dataset.en}),{rootMargin:'-45% 0px -45% 0px'});
s.querySelectorAll('.mb li').forEach(li=>io.observe(li));
s.querySelectorAll('.mtabs button').forEach(bt=>bt.onclick=()=>{s.querySelectorAll('.mtabs button').forEach(x=>x.classList.toggle('on',x===bt));s.querySelectorAll('.mb').forEach(m=>m.classList.toggle('off',m.dataset.k!==bt.dataset.k))})})();
