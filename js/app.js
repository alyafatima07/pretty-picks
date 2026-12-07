(() => {
const $=s=>document.querySelector(s);
const money=n=>window.ppMoney?window.ppMoney(n):"Rs. "+n;
const esc=s=>window.ppEsc?window.ppEsc(s):String(s??"");
let db=null, products=[], categories=[], cart=JSON.parse(localStorage.getItem("prettyPicksCart")||"[]"), filter="All";
function setupNotice(){const m=window.ppSetupError;if(m){$("#productGrid").innerHTML=`<div class="empty-state">${esc(m)}<br><br>Open README.md and follow the Supabase setup steps.</div>`;}}
async function loadProducts(){
 if(!db){setupNotice();return;}
 const {data,error}=await db.from("products").select("id,name,category,description,price,image_url,featured").eq("is_active",true).order("featured",{ascending:false}).order("created_at",{ascending:false});
 if(error){$("#productGrid").innerHTML=`<p class="empty-state">Could not load products: ${esc(error.message)}</p>`;return;}
 products=data||[];await loadCategories();renderFilters();renderProducts();
}
async function loadCategories(){
 const {data,error}=await db.from("categories").select("name").order("name",{ascending:true});
 categories=error?[]:(data||[]).map(x=>x.name);
 if(!categories.length)categories=[...new Set(products.map(p=>p.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
}
function renderFilters(){const el=$("#filters");if(!el)return;const names=["All",...categories];el.innerHTML=names.map(n=>`<button class="filter ${filter===n?"active":""}" data-filter="${esc(n)}">${n==="All"?"All picks":esc(n)}</button>`).join("");}
function renderProducts(){const list=products.filter(p=>filter==="All"||p.category===filter);$("#productGrid").innerHTML=list.length?list.map(p=>`<article class="product-card"><div class="product-visual">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy">`:`<div class="product-placeholder">${p.category==="Nails"?"✿":"✧"}</div>`}<span class="product-tag">${esc(p.category.toUpperCase())}</span></div><div class="product-info"><h3>${esc(p.name)}</h3><span class="product-price">${money(p.price)}</span><p>${esc(p.description||"A pretty pick, chosen for you.")}</p><button class="add-button" data-add="${p.id}">ADD TO BAG +</button></div></article>`).join(""):'<p class="empty-state">No picks in this category just yet.</p>';}
function saveCart(){localStorage.setItem("prettyPicksCart",JSON.stringify(cart));renderCart();}
function renderCart(){const count=cart.reduce((a,x)=>a+x.qty,0),total=cart.reduce((a,x)=>a+x.price*x.qty,0);$("#cartCount").textContent=count;$("#drawerCount").textContent=`(${count})`;$("#cartTotal").textContent=money(total);$("#cartItems").innerHTML=cart.length?cart.map(x=>`<div class="cart-line"><div><strong>${esc(x.name)}</strong><small>${money(x.price)} each</small><button class="remove-item" data-remove="${x.id}">Remove</button></div><div class="qty-controls"><button data-qty="${x.id}" data-delta="-1">−</button><span>${x.qty}</span><button data-qty="${x.id}" data-delta="1">+</button></div></div>`).join(""):'<p class="empty-cart">Your bag is waiting for something pretty ♡</p>';}
function openCart(){$("#cartDrawer").classList.add("open");$("#cartOverlay").classList.add("show");}
function closeCart(){$("#cartDrawer").classList.remove("open");$("#cartOverlay").classList.remove("show");}
$("#productGrid").addEventListener("click",e=>{const b=e.target.closest("[data-add]");if(!b)return;const p=products.find(x=>String(x.id)===b.dataset.add);if(!p)return;const old=cart.find(x=>String(x.id)===String(p.id));if(old)old.qty++;else cart.push({id:p.id,name:p.name,price:Number(p.price),qty:1});saveCart();openCart();});
$("#filters").addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(!b)return;filter=b.dataset.filter;renderFilters();renderProducts();});
$("#cartItems").addEventListener("click",e=>{const q=e.target.closest("[data-qty]"),r=e.target.closest("[data-remove]");if(q){const x=cart.find(i=>String(i.id)===q.dataset.qty);if(x)x.qty=Math.max(0,x.qty+Number(q.dataset.delta));cart=cart.filter(i=>i.qty>0);saveCart();}if(r){cart=cart.filter(i=>String(i.id)!==r.dataset.remove);saveCart();}});
$("#openCart").onclick=openCart;$("#closeCart").onclick=closeCart;$("#cartOverlay").onclick=closeCart;
$("#checkoutBtn").onclick=()=>{if(!cart.length)return;closeCart();$("#checkoutModal").classList.add("show");};
$("#closeCheckout").onclick=()=>$("#checkoutModal").classList.remove("show");
$("#checkoutModal").addEventListener("click",e=>{if(e.target.id==="checkoutModal")$("#checkoutModal").classList.remove("show");});
$("#checkoutForm").addEventListener("submit",async e=>{e.preventDefault();const msg=$("#checkoutMessage");if(!db){msg.textContent=window.ppSetupError||"Database is not configured.";msg.classList.add("error");return;}const f=new FormData(e.target),data=Object.fromEntries(f.entries());msg.textContent="Placing your order…";msg.classList.remove("error");
 const ids=cart.map(x=>x.id);const {data:current,error:fetchErr}=await db.from("products").select("id,name,price").in("id",ids).eq("is_active",true);
 if(fetchErr||!current?.length){msg.textContent="Could not verify products. Please try again.";msg.classList.add("error");return;}
 const map=new Map(current.map(p=>[String(p.id),p]));let total=0;const items=[];
 for(const c of cart){const p=map.get(String(c.id));if(!p)continue;const qty=Math.max(1,Math.min(20,Number(c.qty)||1));items.push({id:p.id,name:p.name,price:Number(p.price),qty});total+=Number(p.price)*qty;}
 if(!items.length){msg.textContent="Your bag is empty or products are unavailable.";msg.classList.add("error");return;}
 const {data:{session}}=await db.auth.getSession();if(!session){msg.textContent="Please sign in or create an account before checkout.";msg.classList.add("error");setTimeout(()=>location.href="auth.html",900);return;}
 const {error}=await db.from("orders").insert({user_id:session.user.id,customer_name:data.name,email:session.user.email||data.email,phone:data.phone,address:data.address,items,total,status:"Pending"});
 if(error){msg.textContent="Order could not be saved: "+error.message;msg.classList.add("error");return;}
 msg.textContent="Your order has been placed! We will contact you soon.";cart=[];saveCart();e.target.reset();setTimeout(()=>$("#checkoutModal").classList.remove("show"),2500);
});
$("#contactForm").addEventListener("submit",async e=>{e.preventDefault();const msg=$("#contactMessage");if(!db){msg.textContent=window.ppSetupError||"Database is not configured.";msg.classList.add("error");return;}const f=new FormData(e.target),d=Object.fromEntries(f.entries());msg.textContent="Sending…";msg.classList.remove("error");const {error}=await db.from("contact_messages").insert({name:d.name,email:d.email,subject:d.subject,message:d.message});if(error){msg.textContent="Message could not be sent. "+error.message;msg.classList.add("error");}else{msg.textContent="Thanks! Your message has been sent.";e.target.reset();}});
$("#menuToggle").onclick=()=>$("#mainNav").classList.toggle("open");document.querySelectorAll("#mainNav a").forEach(a=>a.addEventListener("click",()=>$("#mainNav").classList.remove("open")));
$("#year").textContent=new Date().getFullYear();renderCart();
if(!window.ppSetupError)db=window.ppSupabase;loadProducts();
if(db){db.auth.getSession().then(({data:{session}})=>{const a=document.querySelector("#accountNav");if(a&&session){a.textContent="My account";a.href="account.html";}});}
})();