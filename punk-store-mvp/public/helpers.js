
async function api(path, options={}){
  const res = await fetch(path, { 
    headers: { 'Content-Type': 'application/json', ...(options.headers||{}) },
    credentials: 'include',
    ...options
  });
  if (!res.ok) {
    let msg = 'Request failed';
    try { const j = await res.json(); msg = j.error || JSON.stringify(j); } catch {}
    throw new Error(msg);
  }
  try { return await res.json(); } catch { return {}; }
}

function money(paise){
  return '₹' + (paise/100).toFixed(2);
}

function setBrand(){
  document.querySelectorAll('.brand-name').forEach(el => el.textContent = (window.PUNK_CONFIG?.brandName || 'Punk Store'));
}
document.addEventListener('DOMContentLoaded', setBrand);
