async function fetchJSON(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function listAvailable() {
  const params = new URLSearchParams({ start_date: new Date().toISOString(), end_date: new Date(Date.now()+86400000).toISOString() });
  const cars = await fetchJSON(`/api/cars/available?${params}`);
  const list = document.getElementById('cars');
  list.innerHTML = '';
  cars.forEach((c) => {
    const li = document.createElement('li');
    li.textContent = `${c.make} ${c.model} ${c.year} - $${c.daily_rate}/day`;
    list.appendChild(li);
  });
}

document.addEventListener('DOMContentLoaded', listAvailable);
