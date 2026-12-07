(() => {
const $=s=>document.querySelector(s),money=n=>window.ppMoney?window.ppMoney(n):"Rs. "+n,esc=s=>window.ppEsc?window.ppEsc(s):String(s??"");
let db=null,categories=[];
async function guard(){if(window.ppSetupError){alert(window.ppSetupError);location.href="login.html";return false;}db=window.ppSupabase;const {data:{session}}=await db.auth.getSession();if(!session){location.href="login.html";return false;}const {data,error}=await db.from("admin_users").select("user_id").eq("user_id",session.user.id).maybeSingle();if(error||!data){await db.auth.signOut();alert("This account is not authorised as a store administrator.");location.href="login.html";return false;}return true;}
function table(h,rows){return rows.length?`<table><thead><tr>${h.map(x=>`<th>${x}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`:'<div class="dash-empty">Nothing here just yet.</div>';}
async function overview(){const [{data:p},{data:o},{data:m}]=await Promise.all([db.from("products").select("id",{count:"exact"}).eq("is_active",true),db.from("orders").select("*").order("created_at",{ascending:false}).limit(8),db.from("contact_messages").select("*").order("created_at",{ascending:false}).limit(8)]);const {count:pc}=await db.from("products").select("*",{count:"exact",head:true}).eq("is_active",true);const {count:oc}=await db.from("orders").select("*",{count:"exact",head:true});const {count:mc}=await db.from("contact_messages").select("*",{count:"exact",head:true}).eq("status","New");$("#statProducts").textContent=pc||0;$("#statOrders").textContent=oc||0;$("#statMessages").textContent=mc||0;$("#statRevenue").textContent=money((o||[]).filter(x=>x.status!=="Cancelled").reduce((a,x)=>a+Number(x.total),0));$("#recentOrders").innerHTML=table(["ORDER","CUSTOMER","TOTAL","STATUS"],(o||[]).map(x=>`<tr><td>#${x.id}</td><td>${esc(x.customer_name)}</td><td>${money(x.total)}</td><td>${esc(x.status)}</td></tr>`));$("#recentMessages").innerHTML=table(["FROM","EMAIL","MESSAGE","STATUS"],(m||[]).map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(x.email)}</td><td class="table-message">${esc(x.message)}</td><td>${esc(x.status)}</td></tr>`));}
async function products(){await loadCategories();const {data,error}=await db.from("products").select("*").eq("is_active",true).order("created_at",{ascending:false});if(error){$("#productsTable").textContent=error.message;return;}$("#productsTable").innerHTML=table(["PRODUCT","CATEGORY","PRICE","FEATURED","ACTIONS"],data.map(p=>`<tr><td class="product-name-cell">${esc(p.name)}</td><td>${esc(p.category)}</td><td>${money(p.price)}</td><td>${p.featured?"Yes":"—"}</td><td><button class="table-action" data-edit="${p.id}">Edit</button><button class="table-action" data-delete="${p.id}">Remove</button></td></tr>`));}
async function orders(){const {data,error}=await db.from("orders").select("*").order("created_at",{ascending:false});if(error){$("#ordersTable").textContent=error.message;return;}$("#ordersTable").innerHTML=table(["ORDER","CUSTOMER","CONTACT","ITEMS","TOTAL","STATUS"],data.map(o=>`<tr><td>#${o.id}<br><small>${new Date(o.created_at).toLocaleString()}</small></td><td>${esc(o.customer_name)}<br>${esc(o.address)}</td><td>${esc(o.email)}<br>${esc(o.phone)}</td><td>${(o.items||[]).map(i=>esc(i.name)+" × "+i.qty).join("<br>")}</td><td>${money(o.total)}</td><td><select class="status-select" data-order-status="${o.id}">${["Pending","Confirmed","Shipped","Completed","Cancelled"].map(s=>`<option ${o.status===s?"selected":""}>${s}</option>`).join("")}</select></td></tr>`));}
async function messages(){const {data,error}=await db.from("contact_messages").select("*").order("created_at",{ascending:false});if(error){$("#messagesTable").textContent=error.message;return;}$("#messagesTable").innerHTML=table(["FROM","SUBJECT / MESSAGE","DATE","STATUS"],data.map(m=>`<tr><td><b>${esc(m.name)}</b><br>${esc(m.email)}</td><td><b>${esc(m.subject)}</b><br><span class="table-message">${esc(m.message)}</span></td><td>${new Date(m.created_at).toLocaleString()}</td><td><select class="status-select" data-message-status="${m.id}">${["New","Read","Replied"].map(s=>`<option ${m.status===s?"selected":""}>${s}</option>`).join("")}</select></td></tr>`));}
async function loadCategories(){
 const {data,error}=await db.from("categories").select("id,name").order("name",{ascending:true});
 if(error){console.error("Category load:",error.message);categories=[];}else{categories=data||[];}
 const select=$("#productCategory");if(select){const current=select.value;select.innerHTML='<option value="">Choose a category</option>'+categories.map(c=>`<option value="${esc(c.name)}">${esc(c.name)}</option>`).join("");if(current&&categories.some(c=>c.name===current))select.value=current;}
 return categories;
}
async function renderCategories(){
 await loadCategories();const rows=[];
 for(const c of categories){const {count}=await db.from("products").select("id",{count:"exact",head:true}).eq("category",c.name).eq("is_active",true);
 rows.push(`<tr><td>${esc(c.name)}</td><td>${count||0}</td><td><button class="table-action" data-category-edit="${c.id}">Rename</button><button class="table-action" data-category-delete="${c.id}" data-category-name="${esc(c.name)}">Remove</button></td></tr>`);}
 $("#categoriesTable").innerHTML=table(["CATEGORY","PRODUCTS","ACTIONS"],rows);
}
$("#categoryForm").addEventListener("submit",async e=>{e.preventDefault();const input=e.target.elements.name,msg=$("#categoryMessage"),name=input.value.trim();if(!name)return;msg.textContent="Adding category…";msg.classList.remove("error");const {error}=await db.from("categories").insert({name});if(error){msg.textContent=error.code==="23505"?"This category already exists.":error.message;msg.classList.add("error");return;}input.value="";msg.textContent="Category added successfully.";await renderCategories();await loadCategories();});
$("#categoriesTable").addEventListener("click",async e=>{
 const edit=e.target.closest("[data-category-edit]"),del=e.target.closest("[data-category-delete]");
 if(edit){const c=categories.find(x=>String(x.id)===edit.dataset.categoryEdit);if(!c)return;const name=prompt("Enter the new category name:",c.name);if(!name||!name.trim())return;const {error}=await db.from("categories").update({name:name.trim()}).eq("id",c.id);if(error){alert(error.message);return;}const {error:productsError}=await db.from("products").update({category:name.trim()}).eq("category",c.name);if(productsError){alert("Category renamed, but product categories could not be updated: "+productsError.message);}await renderCategories();await loadCategories();}
 if(del){const name=del.dataset.categoryName;const {count,error:countError}=await db.from("products").select("id",{count:"exact",head:true}).eq("category",name).eq("is_active",true);if(countError){alert(countError.message);return;}if(count){alert(`This category has ${count} product(s). Move those products to another category before deleting it.`);return;}if(!confirm(`Delete category “${name}”?`))return;const {error}=await db.from("categories").delete().eq("id",del.dataset.categoryDelete);if(error)alert(error.message);else renderCategories();}
});
const tabs=["overview","products","categories","orders","messages"];
function showTab(t){tabs.forEach(x=>$("#tab-"+x).classList.toggle("active",x===t));document.querySelectorAll(".side-link[data-tab]").forEach(b=>b.classList.toggle("active",b.dataset.tab===t));$("#dashTitle").textContent=t[0].toUpperCase()+t.slice(1);if(t==="overview")overview();if(t==="products")products();if(t==="categories")renderCategories();if(t==="orders")orders();if(t==="messages")messages();}
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>showTab(b.dataset.tab));document.querySelectorAll("[data-goto]").forEach(b=>b.onclick=()=>showTab(b.dataset.goto));
function setImagePreview(url){const wrap=$("#imagePreviewWrap"),img=$("#imagePreview");if(url){img.src=url;wrap.hidden=false;}else{img.removeAttribute("src");wrap.hidden=true;}}
async function openProduct(p={}){await loadCategories();const f=$("#productForm");f.reset();f.elements.id.value=p.id||"";f.elements.name.value=p.name||"";f.elements.category.value=p.category||categories[0]?.name||"";f.elements.description.value=p.description||"";f.elements.price.value=p.price||"";f.elements.image_url.value=p.image_url||"";f.elements.product_image.value="";setImagePreview(p.image_url||"");f.elements.featured.checked=!!p.featured;$("#productModalTitle").textContent=p.id?"Edit product":"Add product";$("#productMessage").textContent="";$("#productModal").classList.add("show");}
$("#addProduct").onclick=()=>openProduct();
$("#productForm").elements.product_image.addEventListener("change",e=>{const file=e.target.files[0];if(!file){return;}if(!file.type.startsWith("image/")){alert("Please choose an image file.");e.target.value="";return;}if(file.size>5*1024*1024){alert("Image must be 5 MB or smaller.");e.target.value="";return;}setImagePreview(URL.createObjectURL(file));});
$("#removeImage").onclick=()=>{$("#productForm").elements.product_image.value="";$("#productForm").elements.image_url.value="";setImagePreview("");};$("#closeProduct").onclick=()=>$("#productModal").classList.remove("show");$("#productModal").addEventListener("click",e=>{if(e.target.id==="productModal")$("#productModal").classList.remove("show");});
$("#productsTable").addEventListener("click",async e=>{const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");if(edit){const {data}=await db.from("products").select("*").eq("id",edit.dataset.edit).single();openProduct(data);}if(del&&confirm("Remove this product from the shop?")){const {error}=await db.from("products").update({is_active:false}).eq("id",del.dataset.delete);if(error)alert(error.message);else{products();overview();}}});
$("#productForm").addEventListener("submit",async e=>{
 e.preventDefault();const f=e.target,saveBtn=f.querySelector('button[type="submit"],button:not([type])');
 const msg=$("#productMessage"),id=f.elements.id.value,file=f.elements.product_image.files[0];
 msg.textContent="Saving product…";msg.classList.remove("error");if(saveBtn)saveBtn.disabled=true;
 try{
  let imageUrl=f.elements.image_url.value||"";
  if(file){
   const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"");
   const path=`${crypto.randomUUID()}.${ext||"jpg"}`;
   const {error:uploadError}=await db.storage.from("product-images").upload(path,file,{contentType:file.type,upsert:false});
   if(uploadError)throw uploadError;
   const {data:publicData}=db.storage.from("product-images").getPublicUrl(path);
   imageUrl=publicData.publicUrl;
  }
  const d={name:f.elements.name.value.trim(),category:f.elements.category.value,description:f.elements.description.value.trim(),price:Number(f.elements.price.value),image_url:imageUrl,featured:f.elements.featured.checked,is_active:true};
  const result=id?await db.from("products").update(d).eq("id",id):await db.from("products").insert(d);
  if(result.error)throw result.error;
  $("#productModal").classList.remove("show");products();overview();
 }catch(err){msg.textContent=err.message||"Could not save product.";msg.classList.add("error");}
 finally{if(saveBtn)saveBtn.disabled=false;}
});
$("#ordersTable").addEventListener("change",async e=>{const x=e.target.closest("[data-order-status]");if(x){const {error}=await db.from("orders").update({status:x.value}).eq("id",x.dataset.orderStatus);if(error)alert(error.message);overview();}});
$("#messagesTable").addEventListener("change",async e=>{const x=e.target.closest("[data-message-status]");if(x){const {error}=await db.from("contact_messages").update({status:x.value}).eq("id",x.dataset.messageStatus);if(error)alert(error.message);overview();}});
$("#logoutBtn").onclick=async()=>{await db.auth.signOut();location.href="login.html";};
guard().then(ok=>{if(ok)overview();});
})();