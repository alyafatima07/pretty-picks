// Shared Supabase client and small helpers.
(() => {
  const missing = !window.SUPABASE_URL || window.SUPABASE_URL.includes("YOUR_SUPABASE") ||
                  !window.SUPABASE_ANON_KEY || window.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE");
  if (missing) {
    window.ppSetupError = "Add your Supabase Project URL and anon/public key in config.js first.";
    return;
  }
  window.ppSupabase = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
  window.ppMoney = n => "Rs. " + Number(n || 0).toLocaleString("en-PK", {maximumFractionDigits:0});
  window.ppEsc = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
})();