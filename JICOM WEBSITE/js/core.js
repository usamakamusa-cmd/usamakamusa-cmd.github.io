/**
 * Jinja Comprehensive Secondary School – Core JS
 * Shared across all pages
 */
'use strict';

/* ═══════════════════════════════════════
   SCHOOL CONSTANTS
═══════════════════════════════════════ */
const SCHOOL = {
  name:'Jinja Comprehensive Secondary School',
  shortName:'JCSS',
  motto:'Strive to Greater Heights',
  established:'22nd February 2016',
  estYear:2016,
  email:'jinjacomprehensive@gmail.com',
  phones:['+256 757 078 010','+256 702 719 104','+256 770 491 428'],
  pobox:'P.O.Box 901261, Jinja (U) Mafubira',
  bankName:'Bank of Africa',
  bankAccount:'01682050003',
  campuses:{
    main:{name:'Main Campus',address:'Kyamagwa Road, 200m from Jinja-Kamuli Road, Behind Mafubira Health Centre III',phone:'+256 757 078 010'},
    green:{name:'Green Campus',address:'Near Mafubira Primary School (Lower Primary), Mafubira',phone:'+256 702 719 104'}
  },
  social:{
    whatsapp:'https://wa.me/256757078010',
    facebook:'https://facebook.com/jinjacss',
    instagram:'https://instagram.com/jinjacss',
    tiktok:'https://www.tiktok.com/@jinjacomprehensivethesch',
    twitter:'https://twitter.com/jinjacss',
    youtube:'https://youtube.com/@jinjacss'
  }
};

/* ═══════════════════════════════════════
   MOCK AUTH USERS
═══════════════════════════════════════ */
const MOCK_USERS = [
  {id:'STU001',role:'student',campus:'Main Campus',username:'John Mukasa',password:'STU001',fullName:'John Mukasa',class:'S4A',avatar:'🎓'},
  {id:'STU002',role:'student',campus:'Green Campus',username:'Grace Nakato',password:'STU002',fullName:'Grace Nakato',class:'S3B',avatar:'🎓'},
  {id:'TCH001',role:'teacher',campus:'Main Campus',username:'ssemakula',password:'Teach@2024!',fullName:'Mr. Ronald Ssemakula',subject:'Mathematics',avatar:'📚'},
  {id:'TCH002',role:'teacher',campus:'Green Campus',username:'namutebi',password:'Teach@2024!',fullName:'Ms. Judith Namutebi',subject:'Biology',avatar:'📚'},
  {id:'ADM001',role:'admin',campus:'Both',username:'admin',password:'Admin@JCSS#2024',fullName:'Administrator',avatar:'⚙️'}
];

/* ═══════════════════════════════════════
   AUTH
═══════════════════════════════════════ */
const Auth = {
  KEY:'jcss_sess',
  login(u,p,role){
    const user=MOCK_USERS.find(x=>x.username.toLowerCase()===u.toLowerCase()&&x.password===p&&x.role===role);
    if(!user)return{success:false,msg:'Invalid credentials. Please try again.'};
    const sess={...user,loginTime:Date.now(),expiresAt:Date.now()+7200000};
    sessionStorage.setItem(this.KEY,JSON.stringify(sess));
    return{success:true,user:sess};
  },
  logout(){sessionStorage.removeItem(this.KEY);window.location.href='login.html';},
  getSession(){
    const d=sessionStorage.getItem(this.KEY);
    if(!d)return null;
    const s=JSON.parse(d);
    if(Date.now()>s.expiresAt){this.logout();return null;}
    return s;
  },
  requireAuth(roles){
    const s=this.getSession();
    if(!s){sessionStorage.setItem('jcss_redir',location.pathname);location.href='login.html';return null;}
    if(roles&&!roles.includes(s.role)){location.href='index.html';return null;}
    return s;
  },
  isLoggedIn(){return!!this.getSession();}
};

/* ═══════════════════════════════════════
   API HELPERS
═══════════════════════════════════════ */
function storageKey(table){return `jcss_table_${table}`;}
function getLocalTable(table){
  try{return JSON.parse(localStorage.getItem(storageKey(table))||'[]')||[];}catch{return [];} 
}
function saveLocalTable(table,data){localStorage.setItem(storageKey(table),JSON.stringify(data));}
function createLocalRecord(table,record){
  const rows=getLocalTable(table);
  const id=record.id||`${table.toUpperCase().slice(0,3)}_${Date.now()}_${Math.floor(Math.random()*900+100)}`;
  const item={...record,id,created_at:record.created_at||Date.now()};
  rows.push(item); saveLocalTable(table,rows); return item;
}
function updateLocalRecord(table,id,changes){
  const rows=getLocalTable(table);
  const index=rows.findIndex(r=>r.id===id);
  if(index===-1) throw new Error('Record not found');
  rows[index]={...rows[index],...changes};
  saveLocalTable(table,rows);
  return rows[index];
}
function deleteLocalRecord(table,id){
  const rows=getLocalTable(table).filter(r=>r.id!==id);
  saveLocalTable(table,rows);
}
function applyLocalQuery(rows,params){
  let result=[...rows];
  if(params.sort){
    const desc=params.sort.startsWith('-');
    const field=params.sort.replace(/^-/, '');
    result.sort((a,b)=>{
      const va=a[field]||0;
      const vb=b[field]||0;
      if(va<vb) return desc?1:-1;
      if(va>vb) return desc?-1:1;
      return 0;
    });
  }
  Object.entries(params).forEach(([key,val])=>{
    if(!val||key==='sort'||key==='limit') return;
    const compare=String(val).toLowerCase();
    result=result.filter(item=>String(item[key]||'').toLowerCase().includes(compare));
  });
  if(params.limit) result=result.slice(0,Number(params.limit));
  return result;
}
function localFallback(table,params={}){
  const rows=getLocalTable(table);
  const data=applyLocalQuery(rows,params);
  return {data,total:data.length};
}

const API={
  async get(t,p={}){
    const q=new URLSearchParams(p).toString();
    try{
      const r=await fetch(`tables/${t}${q?'?'+q:''}`);
      if(r.ok){
        const payload = await r.json();
        if(Array.isArray(payload)) return {data: payload, total: payload.length};
        return payload;
      }
    }catch(e){}
    return localFallback(t,p);
  },
  async post(t,d){
    try{
      const r=await fetch(`tables/${t}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});
      if(r.ok){
        const payload = await r.json();
        return payload && payload.data ? payload : payload;
      }
    }catch(e){}
    return createLocalRecord(t,d);
  },
  async patch(t,id,d){
    try{
      const r=await fetch(`tables/${t}/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});
      if(r.ok){
        const payload = await r.json();
        return payload && payload.data ? payload : payload;
      }
    }catch(e){}
    return updateLocalRecord(t,id,d);
  },
  async del(t,id){
    try{
      const r=await fetch(`tables/${t}/${id}`,{method:'DELETE'});
      if(r.ok) return;
    }catch(e){}
    deleteLocalRecord(t,id);
  }
};

/* ═══════════════════════════════════════
   TOAST
═══════════════════════════════════════ */
function toast(msg,type='info',dur=3200){
  let area=document.querySelector('.toast-area');
  if(!area){area=document.createElement('div');area.className='toast-area';document.body.appendChild(area);}
  const icons={info:'ℹ️',success:'✅',error:'❌',warning:'⚠️'};
  const el=document.createElement('div');
  el.className=`toast toast--${type}`;
  el.innerHTML=`<span>${icons[type]||'ℹ️'}</span><span>${msg}</span>`;
  area.appendChild(el);
  setTimeout(()=>{el.style.opacity='0';el.style.transform='translateY(10px)';el.style.transition='all .3s ease';setTimeout(()=>el.remove(),300);},dur);
}

/* ═══════════════════════════════════════
   NAVBAR
═══════════════════════════════════════ */
const NAV_PAGES=[
  {href:'index.html',label:'Home',key:'home'},
  {href:'about.html',label:'About Us',key:'about'},
  {href:'services.html',label:'Services',key:'services'},
  {href:'join.html',label:'Join Us',key:'join'},
  {href:'fees.html',label:'Fees',key:'fees'},
  {href:'testimonials.html',label:'Testimonials',key:'testimonials'},
  {href:'contact.html',label:'Contact',key:'contact'},
];

function buildNavbar(active=''){
  const sess=Auth.getSession();
  const links=NAV_PAGES.map(p=>`<a href="${p.href}" class="${active===p.key?'active':''}">${p.label}</a>`).join('');
  const mlinks=NAV_PAGES.map(p=>`<a href="${p.href}" class="${active===p.key?'active':''}">${p.label}</a>`).join('');
  let authBtn=sess
    ?`<a href="${sess.role==='admin'?'admin.html':sess.role==='teacher'?'teacher.html':'student.html'}" class="btn btn-sm btn-primary">My Dashboard</a>
       <button class="btn btn-sm" style="background:#FFE0E0;color:var(--red);" onclick="Auth.logout()">Logout</button>`
    :`<a href="login.html" class="btn btn-sm btn-primary">🔑 Login</a>`;

  const html=`
  <nav class="navbar" id="mainNav">
    <div class="navbar__inner">
      <a href="index.html" class="navbar__brand">
        <div class="navbar__logo">
          <img src="assets/logo.jpg" alt="JCSS Logo" onerror="this.onerror=null;this.src='assets/logo.svg';">
        </div>
        <div class="navbar__name">
          <strong>Jinja Comprehensive</strong>
          <span>Secondary School</span>
        </div>
      </a>
      <div class="navbar__links">${links}</div>
      <div class="navbar__actions">
        ${authBtn}
        <button class="navbar__hamburger" id="hamburgerBtn" onclick="toggleMobile()" aria-label="Menu">
          <span></span><span></span><span></span>
        </button>
      </div>
    </div>
  </nav>
  <div class="mobile-nav" id="mobileNav">
    ${mlinks}
    <div class="mobile-nav-divider"></div>
    ${sess
      ?`<a href="${sess.role==='admin'?'admin.html':sess.role==='teacher'?'teacher.html':'student.html'}">📊 My Dashboard</a>
         <a href="#" onclick="Auth.logout()">🚪 Logout</a>`
      :`<a href="login.html">🔑 Login to Portal</a>`}
  </div>`;

  const mount=document.getElementById('navMount');
  if(mount)mount.innerHTML=html;

  // Scroll behaviour
  window.addEventListener('scroll',()=>{
    const nav=document.getElementById('mainNav');
    if(nav)nav.classList.toggle('scrolled',window.scrollY>40);
  });
}

function toggleMobile(){
  const m=document.getElementById('mobileNav');
  const b=document.getElementById('hamburgerBtn');
  if(m){m.classList.toggle('open');b&&b.classList.toggle('open');}
}

/* ═══════════════════════════════════════
   FOOTER
═══════════════════════════════════════ */
function buildFooter(){
  const html=`
  <footer class="footer">
    <div class="container">
      <div class="footer__grid">
        <div>
          <div class="footer__brand-logo">
            <div class="footer__logo-circle">
              <img src="assets/logo.jpg" alt="JCSS" onerror="this.onerror=null;this.src='assets/logo.svg';">
            </div>
            <div>
              <div class="footer__school-name">Jinja Comprehensive<br>Secondary School</div>
              <div class="footer__motto">"${SCHOOL.motto}"</div>
            </div>
          </div>
          <p class="footer__desc">Quality secondary education for Jinja and Eastern Uganda, serving S1–S6 students with arts and sciences.</p>
        </div>
        <div>
          <div class="footer__col-title">Quick Links</div>
          <nav class="footer__links">
            <a href="index.html">Home</a>
            <a href="about.html">About Us</a>
            <a href="services.html">Services</a>
            <a href="join.html">Join Us</a>
            <a href="fees.html">Fees Structure</a>
            <a href="testimonials.html">Testimonials</a>
            <a href="contact.html">Contact</a>
          </nav>
        </div>
        <div>
          <div class="footer__col-title">Social Media</div>
          <div class="footer__channels">
            <a href="${SCHOOL.social.whatsapp}" target="_blank" title="WhatsApp"> WhatsApp</a>
            <a href="${SCHOOL.social.facebook}" target="_blank" title="Facebook">Facebook</a>
            <a href="${SCHOOL.social.instagram}" target="_blank" title="Instagram">Instagram</a>
            <a href="${SCHOOL.social.tiktok}" target="_blank" title="TikTok">TikTok</a>
            <a href="${SCHOOL.social.twitter}" target="_blank" title="X / Twitter"> X</a>
            <a href="${SCHOOL.social.youtube}" target="_blank" title="YouTube">YouTube</a>
          </div>
        </div>
        <div>
          <div class="footer__col-title">Our School</div>
          <nav class="footer__links">
            <a href="about.html#history">History</a>
            <a href="about.html#leadership">Leadership</a>
            <a href="about.html#values">Core Values</a>
            <a href="join.html#terms">Term Dates</a>
            <a href="contact.html#faq">FAQ</a>
          </nav>
        </div>
      </div>
      <div class="footer__bottom">
        <span>© 2026–2030 Jinja Comprehensive Secondary School. All Rights Reserved.</span>
        <span>Est. 22 Feb 2016 · <em>${SCHOOL.motto}</em> · <a href="https://www.uneb.ac.ug" target="_blank">UNEB</a></span>
      </div>
    </div>
  </footer>`;
  const m=document.getElementById('footerMount');
  if(m)m.innerHTML=html;
}

/* ═══════════════════════════════════════
   HELPERS
═══════════════════════════════════════ */
function fmtDate(d){return new Date(d).toLocaleDateString('en-UG',{day:'numeric',month:'short',year:'numeric'});}
function sanitize(v){return String(v).trim().replace(/<[^>]*>/g,'').slice(0,2000);}
function debounce(fn,ms){let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>fn(...a),ms);};}

/* ═══════════════════════════════════════
   COUNT-UP ANIMATION
═══════════════════════════════════════ */
function countUp(el,target,dur=2000,suffix=''){
  const start=performance.now();
  const from=parseInt(el.dataset.from||0);
  function step(now){
    const p=Math.min((now-start)/dur,1);
    const ease=1-Math.pow(1-p,3);
    el.textContent=Math.round(from+(target-from)*ease).toLocaleString()+suffix;
    if(p<1)requestAnimationFrame(step);
    else el.textContent=target.toLocaleString()+suffix;
  }
  requestAnimationFrame(step);
}

function initCounters(){
  const obs=new IntersectionObserver(entries=>{
    entries.forEach(e=>{
      if(e.isIntersecting&&!e.target.dataset.counted){
        e.target.dataset.counted='1';
        const target=parseInt(e.target.dataset.target||0);
        const suffix=e.target.dataset.suffix||'';
        countUp(e.target,target,2000,suffix);
      }
    });
  },{threshold:.3});
  document.querySelectorAll('[data-target]').forEach(el=>obs.observe(el));
}

/* ═══════════════════════════════════════
   AUTO-INCREMENT STUDENT COUNTER
   Increments every 30 seconds to simulate growth
═══════════════════════════════════════ */
function initAutoIncrement(){
  const base6={key:'jcss_s6',base:340};
  const base4={key:'jcss_s4',base:680};

  function getOrInit(key,base){
    let v=parseInt(localStorage.getItem(key)||0);
    if(!v){v=base;localStorage.setItem(key,v);}
    return v;
  }

  let s6Count=getOrInit(base6.key,base6.base);
  let s4Count=getOrInit(base4.key,base4.base);

  // Slowly increment over time
  const lastTick=parseInt(localStorage.getItem('jcss_last_tick')||0);
  const now=Date.now();
  const minsSince=Math.floor((now-lastTick)/60000);
  if(minsSince>0&&lastTick>0){
    s6Count+=Math.min(minsSince,5);
    s4Count+=Math.min(minsSince*2,10);
    localStorage.setItem(base6.key,s6Count);
    localStorage.setItem(base4.key,s4Count);
  }
  localStorage.setItem('jcss_last_tick',now);

  // Update DOM elements
  const el6=document.getElementById('counterS6');
  const el4=document.getElementById('counterS4');
  if(el6){el6.dataset.target=s6Count;el6.dataset.from=s6Count-20;}
  if(el4){el4.dataset.target=s4Count;el4.dataset.from=s4Count-40;}

  // Live tick every 30s
  setInterval(()=>{
    s6Count++;s4Count+=2;
    localStorage.setItem(base6.key,s6Count);
    localStorage.setItem(base4.key,s4Count);
    if(el6)el6.textContent=s6Count.toLocaleString()+'+';
    if(el4)el4.textContent=s4Count.toLocaleString()+'+';
  },30000);
}

/* ═══════════════════════════════════════
   IMAGE SLIDER / PARALLAX
═══════════════════════════════════════ */
function initHeroSlider(slides){
  if(!slides||!slides.length)return;
  let cur=0;
  const els=document.querySelectorAll('.hero__bg-slide');
  if(!els.length)return;
  function show(i){
    els.forEach(e=>e.classList.remove('active'));
    if(els[i])els[i].classList.add('active');
  }
  show(0);
  setInterval(()=>{cur=(cur+1)%els.length;show(cur);},5000);
}

/* ═══════════════════════════════════════
   FAQ
═══════════════════════════════════════ */
function initFAQ(){
  document.querySelectorAll('.faq-item').forEach(item=>{
    const q=item.querySelector('.faq-q');
    const a=item.querySelector('.faq-a');
    if(!q||!a)return;
    q.style.cursor='pointer';
    q.setAttribute('aria-expanded','false');
    a.setAttribute('aria-hidden','true');
    q.addEventListener('click',()=>{
      const isOpen = !q.classList.contains('open');
      q.classList.toggle('open', isOpen);
      a.classList.toggle('open', isOpen);
      q.setAttribute('aria-expanded', String(isOpen));
      a.setAttribute('aria-hidden', String(!isOpen));
    });
  });
}

/* ═══════════════════════════════════════
   SCROLL TOP
═══════════════════════════════════════ */
function initScrollTop(){
  const btn=document.querySelector('.scroll-top');
  if(!btn)return;
  window.addEventListener('scroll',()=>btn.classList.toggle('vis',window.scrollY>400));
  btn.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
}

/* ═══════════════════════════════════════
   MOVING IMAGE BACKGROUND (JS-driven)
═══════════════════════════════════════ */
function initParallax(){
  window.addEventListener('scroll',()=>{
    const y=window.scrollY;
    document.querySelectorAll('.parallax-bg').forEach(el=>{
      el.style.backgroundPositionY=`${y*0.3}px`;
    });
  });
}

/* ═══════════════════════════════════════
   CLOSE MODAL ON OVERLAY CLICK
═══════════════════════════════════════ */
function closeModal(id){document.getElementById(id)?.classList.remove('open');}

/* ═══════════════════════════════════════
   DOM READY
═══════════════════════════════════════ */
document.addEventListener('DOMContentLoaded',()=>{
  initScrollTop();
  initFAQ();
  initCounters();
  initAutoIncrement();
  initParallax();
  // Close mobile on outside click
  document.addEventListener('click',e=>{
    const nav=document.getElementById('mobileNav');
    const main=document.getElementById('mainNav');
    if(nav&&nav.classList.contains('open')&&!main?.contains(e.target)&&!nav.contains(e.target)){
      nav.classList.remove('open');
      document.getElementById('hamburgerBtn')?.classList.remove('open');
    }
  });
});
