"use strict";
const $=(s,r=document)=>r.querySelector(s);
const el=(t,p={},...k)=>{const e=document.createElement(t);for(const[a,v]of Object.entries(p)){if(a==="on")for(const[ev,f]of Object.entries(v))e.addEventListener(ev,f);else if(a==="cls")e.className=v;else e.setAttribute(a,v)}k.flat().forEach(c=>e.append(c));return e};
async function api(u,o={}){let r;try{r=await fetch(u,{credentials:"same-origin",headers:{"Content-Type":"application/json"},...o,body:o.body!==undefined?JSON.stringify(o.body):undefined})}
 catch{throw new Error("Нет связи с сервером. Откройте сайт по адресу сервера, а не как файл.")}
 const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Ошибка "+r.status);return d}
const rub=n=>n?Number(n).toLocaleString("ru-RU")+" ₽":"Бесплатно";
const fd=s=>new Date(String(s).replace(" ","T")+"Z").toLocaleDateString("ru-RU",{day:"numeric",month:"long"});
const toast=t=>{const e=$("#toast");e.textContent=t;e.style.display="block";clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display="none",2800)};
const V='viewBox="0 0 32 32"';
const ICONS={
1:`<svg ${V}><circle cx="11" cy="27" r="3" fill="#4a4f5c"/><circle cx="24" cy="27" r="3" fill="#4a4f5c"/><path d="M12 12h15a9 9 0 0 1-9 9h-6z" fill="#d9534f"/><path d="M4 6h4l4 15h13" stroke="#b03a36" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`,
2:`<svg ${V}><path d="M3 16 16 4l13 12z" fill="#c8542a"/><rect x="6" y="16" width="20" height="12" fill="#f2c45a"/><rect x="13" y="20" width="6" height="8" fill="#8b5a2b"/><rect x="8" y="18" width="4" height="4" fill="#7ec8e3"/><rect x="20" y="18" width="4" height="4" fill="#7ec8e3"/></svg>`,
3:`<svg ${V}><path d="M2 21l3-8c.6-1.700 2-3 4-3h14c2 0 3.400 1.300 4 3l3 8v5H2z" fill="#3b8fd0"/><path d="M8 13h16l2 5H6z" fill="#cfe9f7"/><circle cx="9" cy="25" r="3.500" fill="#33384a"/><circle cx="23" cy="25" r="3.500" fill="#33384a"/></svg>`,
4:`<svg ${V}><path d="M11 10V7a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v3" stroke="#5a3a24" stroke-width="2.600" fill="none"/><rect x="3" y="10" width="26" height="17" rx="2.500" fill="#8b5a3c"/><rect x="3" y="16" width="26" height="2.500" fill="#5a3a24"/><rect x="14" y="14.500" width="4" height="5.500" rx="1" fill="#f2c45a"/></svg>`,
5:`<svg ${V}><ellipse cx="7.500" cy="13" rx="3" ry="4" fill="#f0a830"/><ellipse cx="14" cy="8" rx="3" ry="4.200" fill="#f0a830"/><ellipse cx="22" cy="8" rx="3" ry="4.200" fill="#f0a830"/><ellipse cx="28" cy="14" rx="2.800" ry="4" fill="#f0a830"/><path d="M17 15c5 0 9 6 9 10 0 3-3 3-5 2-2-1-3-1-4-1s-2 0-4 1c-2 1-5 1-5-2 0-4 4-10 9-10z" fill="#e8962a"/></svg>`,
6:`<svg ${V}><rect x="6" y="6" width="20" height="14" rx="5" fill="#3d9a5b"/><rect x="2" y="14" width="8" height="13" rx="4" fill="#2f7d48"/><rect x="22" y="14" width="8" height="13" rx="4" fill="#2f7d48"/><rect x="8" y="17" width="16" height="10" rx="2" fill="#4cb86b"/><rect x="7" y="27" width="3" height="3" fill="#6b4a2b"/><rect x="22" y="27" width="3" height="3" fill="#6b4a2b"/></svg>`,
7:`<svg ${V}><rect x="8" y="2" width="16" height="28" rx="3.500" fill="#5b6575"/><rect x="10" y="6" width="12" height="19" rx="1" fill="#8fd0e8"/><rect x="11.500" y="8" width="4" height="4" rx="1" fill="#4a90d9"/><rect x="16.500" y="8" width="4" height="4" rx="1" fill="#f2c45a"/><rect x="11.500" y="13.500" width="4" height="4" rx="1" fill="#e8863a"/><rect x="16.500" y="13.500" width="4" height="4" rx="1" fill="#5cb85c"/><circle cx="16" cy="28" r="1" fill="#aab"/></svg>`,
8:`<svg ${V}><circle cx="12" cy="12" r="9" fill="#e8863a"/><path d="M6 20l-2 6 7-3z" fill="#e8863a"/><circle cx="21" cy="19" r="9" fill="#4a90d9"/><path d="M27 27l3 4-7-2z" fill="#4a90d9"/><text x="21" y="23.500" font-size="12" font-weight="700" text-anchor="middle" fill="#fff" font-family="Arial">?</text></svg>`,
9:`<svg ${V}><path d="M5 5h6l1 14 14 4c2.500.7 3.500 2 3.500 4v2H6z" fill="#c0392b"/><path d="M5 5h6l.4 5H5z" fill="#d9534f"/><rect x="5" y="27" width="24" height="2.500" fill="#8e2b21"/></svg>`,
10:`<svg ${V}><path d="M22 3l3 3-9 9" stroke="#6b4a2b" stroke-width="2.600" stroke-linecap="round" fill="none"/><path d="M26 2l4 4-3 1-2-2z" fill="#444"/><circle cx="11" cy="21" r="8" fill="#c0392b"/><circle cx="8" cy="18" r="5" fill="#d9534f"/><circle cx="12" cy="22" r="2.500" fill="#3a2418"/></svg>`,
11:`<svg ${V}><circle cx="16" cy="16" r="11" fill="none" stroke="#fff" stroke-width="7"/><circle cx="16" cy="16" r="11" fill="none" stroke="#d9534f" stroke-width="7" stroke-dasharray="8.600 8.600"/><circle cx="16" cy="16" r="14.500" fill="none" stroke="#c8c8c8" stroke-width="1"/></svg>`,
12:`<svg ${V}><path d="M5 15a11 11 0 0 1 19-6" stroke="#2f80ed" stroke-width="3.200" fill="none" stroke-linecap="round"/><path d="M26 3v9h-9z" fill="#2f80ed"/><path d="M27 17a11 11 0 0 1-19 6" stroke="#2f80ed" stroke-width="3.200" fill="none" stroke-linecap="round"/><path d="M6 29v-9h9z" fill="#2f80ed"/></svg>`};
const icon=id=>{const s=el("span",{cls:"ci"});s.innerHTML=ICONS[id]||ICONS[8];return s};
/* общий каркас страницы */
let ME=null;
function mountChrome(onSearch){
 const p=location.pathname.replace(/\/$/,"")||"/",cab=p.startsWith("/cabinet");
 document.body.insertAdjacentHTML("afterbegin",`<div class="warn" id="warn">⚠ Страница открыта как файл. Запустите сервер и откройте сайт по его адресу.</div><div class="toast" id="toast"></div>
 <div class="top"><div class="wrap"><nav><a href="/" class="${p==="/"||p==="/index"?"on":""}">Главная</a><a href="/#ads">Объявления</a><a href="/cabinet" class="${cab?"on":""}">Личный кабинет</a><a href="/#how">Вопросы</a><a href="#contacts">Контакты</a></nav>
 <div class="soc"><a href="#" aria-label="VK">ВК</a><a href="#" aria-label="Facebook">f</a><a href="#" aria-label="Twitter">t</a><a href="#" aria-label="OK">ок</a><a href="#" aria-label="YouTube">▶</a></div></div></div>
 <header class="hd"><div class="wrap"><a class="logo" href="/">LeBoutique</a><div class="hr">
 <a class="cab" href="/cabinet"><svg viewBox="0 0 16 16"><circle cx="8" cy="5" r="3.500"/><path d="M1.500 15c0-4 3-6 6.500-6s6.500 2 6.500 6z"/></svg><span><b>Личный кабинет</b><small id="cabS">Вход и регистрация</small></span></a>
 <input class="sm" id="qTop" placeholder="Найти объявление" aria-label="Поиск"><button class="btn add" id="addBtn"><span class="pl">＋</span><span class="t">Добавить объявление</span></button></div></div></header>`);
 document.body.insertAdjacentHTML("beforeend",`<div class="ov" id="ov"><div class="md"><button class="x" id="cl" aria-label="Закрыть">×</button><div id="mb"></div></div></div>`);
 if(location.protocol==="file:")$("#warn").style.display="block";
 $("#cl").onclick=closeM;$("#ov").addEventListener("click",e=>{if(e.target.id==="ov")closeM()});
 const q=$("#qTop");
 if(onSearch)q.addEventListener("input",e=>onSearch(e.target.value));
 else q.addEventListener("keydown",e=>{if(e.key==="Enter"&&q.value.trim())location.href="/?q="+encodeURIComponent(q.value.trim())});
 $("#addBtn").onclick=()=>ME?adForm():(location.href="/cabinet?next=add");
}
function openM(...c){$("#mb").replaceChildren(...c);$("#ov").classList.add("on")}
function closeM(){$("#ov").classList.remove("on")}
async function loadMe(){try{ME=await api("/api/me")}catch{ME=null}const s=$("#cabS");if(s)s.textContent=ME?ME.name:"Вход и регистрация";return ME}
/* форма объявления (создание и редактирование) */
function resize(file){return new Promise((ok,no)=>{const img=new Image();img.onload=()=>{const k=Math.min(1,720/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext("2d").drawImage(img,0,0,c.width,c.height);ok(c.toDataURL("image/jpeg",.75))};img.onerror=()=>no(new Error("Не удалось прочитать изображение"));img.src=URL.createObjectURL(file)})}
async function adForm(ad,done){
 const cats=await api("/api/categories");let photo;const msg=el("div",{cls:"msg"});
 const F={t:el("input",{placeholder:"Например: Велосипед горный",maxlength:80,value:ad?ad.title:""}),c:el("select",{},...cats.map(c=>el("option",{value:c.id},c.name))),
  p:el("input",{type:"number",min:0,placeholder:"0 — бесплатно",value:ad?ad.price_rub:""}),ci:el("input",{placeholder:"Иркутск",value:ad?ad.city:"Иркутск",maxlength:40}),
  d:el("textarea",{placeholder:"Состояние, комплектация, условия",maxlength:2000})};
 F.d.value=ad?ad.description:"";if(ad)F.c.value=ad.category_id;
 const prev=el("img",{cls:"bigimg",alt:"",style:ad&&ad.photo?"":"display:none"});if(ad&&ad.photo)prev.src=ad.photo;
 const fl=el("input",{type:"file",accept:"image/*",on:{change:async e=>{if(!e.target.files[0])return;try{photo=await resize(e.target.files[0]);prev.src=photo;prev.style.display="block"}catch(x){msg.textContent=x.message}}}});
 const rm=ad&&ad.photo?el("button",{cls:"btn ghost",type:"button",on:{click:()=>{photo=null;prev.style.display="none";rm.style.display="none"}}},"Убрать фото"):"";
 openM(el("h3",{},ad?"Редактирование объявления":"Новое объявление"),el("label",{cls:"l"},"Заголовок"),F.t,el("label",{cls:"l"},"Категория"),F.c,el("label",{cls:"l"},"Цена, ₽"),F.p,el("label",{cls:"l"},"Город"),F.ci,el("label",{cls:"l"},"Описание"),F.d,el("label",{cls:"l"},"Фото"),fl,prev,rm,el("br"),el("br"),
  el("button",{cls:"btn lg",style:"width:100%;justify-content:center",on:{click:async e=>{const b=e.currentTarget;b.disabled=true;try{
   const body={title:F.t.value,category:F.c.value,price:F.p.value||0,city:F.ci.value,description:F.d.value};if(photo!==undefined)body.photo=photo;
   if(ad)await api("/api/ads/"+ad.id,{method:"PUT",body});else await api("/api/ads",{method:"POST",body});
   closeM();toast(ad?"Изменения сохранены":"Объявление опубликовано");done?done():location.href="/cabinet?tab=ads"}catch(x){msg.textContent=x.message;b.disabled=false}}}},ad?"Сохранить":"Опубликовать"),msg)}
