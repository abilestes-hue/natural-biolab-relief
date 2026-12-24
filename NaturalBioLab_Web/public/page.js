const $=s=>document.querySelector(s);
const menu=$('#menu'), nav=$('nav');
function setNav(open){
  menu.setAttribute('aria-expanded',String(open));
  nav.classList.toggle('open',open);
}
menu.onclick=()=>setNav(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))setNav(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape' && nav.classList.contains('open')){setNav(false);menu.focus()}});
const topics=[
['Morning sinus pressure','Wake up with heavy cheeks and a stuffy nose? Start with a warm washcloth and a bowl of plain water.',['How to check the temperature before applying heat','Where to place the cloth and when to remove it','Which warning signs call for medical care'],'0 0','Warm water and folded washcloths'],
['A stiff neck or lower back','After a long day at a desk, even settling into bed can feel uncomfortable. Learn where gentle warmth fits into an evening routine.',['A warm towel for everyday muscle tension','Comfortable positioning for a stiff lower back','When new swelling or numbness means skipping heat'],'100% 0','A linen pouch of rice and a folded kitchen towel'],
['Bloating after meals','If your stomach feels full and tight after dinner, a few simple choices may make the next part of your evening more comfortable.',['How to measure fresh ginger for a mild infusion','A gentle after-dinner walking routine','What to skip if you have reflux or take blood thinners'],'0 100%','A glass of ginger tea and freshly sliced ginger'],
['Restless nights','Give yourself a short transition between scrolling on your phone and trying to fall asleep.',['A small caffeine-free evening drink','How to pair a quiet moment with relaxed breathing','When to finish your drink if reflux keeps you awake'],'100% 100%','A warm drink, soft blanket and open book'],
['Tender or puffy joints','A cool cloth may soothe mild discomfort after activity. A hot, red or suddenly swollen joint needs prompt medical assessment.',['How to prepare a cool compress without direct ice','When to pause and check your skin','How to spot changes that need medical attention'],'0 0','Clean cloths beside a bowl of water']
];
const tabs=[...document.querySelectorAll('[role=tab]')];
function chapter(n){
  const [title,desc,items,pos,alt]=topics[n];
  tabs.forEach((t,i)=>{t.setAttribute('aria-selected',String(i===n));t.tabIndex=i===n?0:-1});
  $('#chapter').setAttribute('aria-labelledby',tabs[n].id);
  $('.photo').style.setProperty('--pos',pos);
  $('.photo').setAttribute('aria-label',alt);
  $('.chaptertext h3').textContent=title;
  $('.chaptertext p').textContent=desc;
  document.querySelectorAll('.chaptertext li').forEach((el,i)=>el.textContent=items[i]);
}
tabs.forEach((t,i)=>{
  t.onclick=()=>chapter(i);
  t.onkeydown=e=>{
    const n={ArrowRight:(i+1)%5,ArrowLeft:(i+4)%5,Home:0,End:4}[e.key];
    if(n==null)return;
    e.preventDefault();chapter(n);tabs[n].focus();
  };
});
chapter(0);

const modal=$('dialog');
let paypalRendered=false;
function initPayPal(){
  if(paypalRendered || !window.paypal || !$('#paypal-button-container')) return;
  paypalRendered=true;
  const statusEl=$('#paypal-status');
  window.paypal.Buttons({
    style:{layout:'vertical',color:'gold',shape:'rect',label:'paypal',tagline:false},
    async createOrder(){
      statusEl.textContent='';
      const r=await fetch('/api/paypal/create-order',{method:'POST'});
      const d=await r.json();
      if(!r.ok || !d.id) throw new Error(d.error || 'Could not start PayPal checkout');
      return d.id;
    },
    async onApprove(data){
      statusEl.textContent='Confirming payment...';
      const r=await fetch('/api/paypal/capture-order',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({orderID:data.orderID})
      });
      const d=await r.json();
      if(!r.ok || d.status!=='COMPLETED'){
        statusEl.textContent=d.error || 'Payment could not be verified.';
        return;
      }
      $('#paypal-checkout-wrap').hidden=true;
      $('#paypal-order-id').textContent=d.orderID;
      if(d.downloadUrl){
        const dl=$('#paypal-download-btn');
        dl.href=d.downloadUrl;
        dl.hidden=false;
      }else{
        $('#paypal-fallback-msg').hidden=false;
      }
      $('#paypal-success').hidden=false;
    },
    onError(err){
      statusEl.textContent='Checkout interrupted. Please try again or use another card.';
    }
  }).render('#paypal-button-container');
}

if(modal){
  document.querySelectorAll('button.buy').forEach(b=>b.onclick=()=>{
    if($('#copy')) $('#copy').textContent='Copy message';
    modal.showModal();
    initPayPal();
  });
  $('#close').onclick=()=>modal.close();
  modal.addEventListener('click',e=>{
    if(e.target!==modal)return;
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)modal.close();
  });
  if($('#copy')){
    $('#copy').onclick=async()=>{
      try{await navigator.clipboard.writeText($('#request').textContent);$('#copy').textContent='Message copied'}
      catch{
        const range=document.createRange();range.selectNodeContents($('#request'));getSelection().removeAllRanges();getSelection().addRange(range);
        $('#copy').textContent='Select Copy on your device';
      }
    };
  }
}

const {current:cfg,mediaInfo,preview}=JSON.parse($('#page-content').textContent)
const add=(parent,tag,text,cls)=>{
  const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;parent.append(el);return el
}
function showMedia(target,id,label){
  if(!id)return
  target.replaceChildren()
  const video=mediaInfo[id]?.startsWith('video/')
  const el=add(target,video?'video':'img')
  if(video){el.playsInline=true;el.controls=true;el.preload='metadata';el.setAttribute('aria-label',label)}
  else{el.alt=label;el.loading='lazy'}
  el.src='/media/'+id
}
if(preview){
  document.body.classList.add('drafting')
  const info=add(document.body,'aside','Pratinjau draf · Belum diterbitkan','draft-label')
  const back=add(info,'a','Editor');back.href='/edit'
}
$('h1').replaceChildren(cfg.title,document.createElement('br'))
add($('h1'),'span',cfg.headline)
$('.subtitle').textContent=cfg.subtitle
$('.pitch .checks').replaceChildren()
cfg.bullets.filter(Boolean).forEach(b=>add($('.pitch .checks'),'li',b))
if(cfg.heroFile){
  $('.hero-art').classList.add('custom')
  showMedia($('.hero-art'),cfg.heroFile,cfg.headline)
}
$('#story h2').textContent=cfg.feature
$('#narrative').textContent=cfg.story
if(cfg.storyFile)showMedia($('#story-media'),cfg.storyFile,cfg.feature)
$('figcaption').textContent=cfg.storyCaption||(cfg.storyFile?'':'Artist’s illustration')
const rated=cfg.reviews.filter(r=>r.rating)
function stars(el,n){
  el.textContent='★★★★★'
  el.style.setProperty('--amount',n*20+'%')
  el.setAttribute('aria-label',n+' out of 5 stars')
  el.removeAttribute('aria-hidden')
  el.classList.add('rated')
}
if(rated.length){
  const avg=rated.reduce((n,r)=>n+r.rating,0)/rated.length
  stars($('.reviews-link .stars'),+avg.toFixed(1))
  $('#featured-count').textContent=rated.length===1?'Featured review':'Featured reviews'
  $('.featured-score').hidden=false
  $('.reviews-link').setAttribute('aria-label','3,600 ratings. '+avg.toFixed(1)+' out of 5 from '+rated.length+' '+$('#featured-count').textContent.toLowerCase()+'. Read reviews.')
}
for(const r of cfg.reviews){
  const story=r.type==='story'
  const box=add($(story?'#experiences':'#quotes'),'article','',story?'experience':'quote')
  if(r.file)showMedia(add(box,'div','','clip'),r.file,r.name+' — reader story')
  const content=add(box,'div','','words')
  if(r.rating)stars(add(content,'div','','stars'),r.rating)
  if(story){
    add(content,'h3',r.name)
    add(content,'strong','Before the playbook');add(content,'p',r.before)
    add(content,'strong','What changed');add(content,'p',r.after)
  }
  if(r.quote)add(content,'blockquote','“'+r.quote+'”')
  if(!story)add(content,'strong',r.name)
}
if($('#quotes').children.length){
  const q=document.createElement('h3');q.textContent='Reader testimonials';q.className='quote-title';$('#quotes').before(q)
}
if(cfg.reviews.length)$('#invite p').textContent='These are individual experiences. Your results may differ.'
else $('#reviews h2').textContent='How did your routine go?'
