(() => {
const form=document.querySelector("#loginForm"),msg=document.querySelector("#loginMessage");
if(window.ppSetupError){msg.textContent=window.ppSetupError;return;}
const db=window.ppSupabase;
form.addEventListener("submit",async e=>{e.preventDefault();msg.textContent="Signing in…";msg.classList.remove("error");const f=new FormData(form);const {error}=await db.auth.signInWithPassword({email:f.get("email"),password:f.get("password")});if(error){msg.textContent=error.message;msg.classList.add("error");return;}location.href="index.html";});
})();