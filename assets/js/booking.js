(() => {
  const el = id => document.getElementById('bk-' + id);
  const branch = el('branch'), doctor = el('doctor'), month = el('month'), time = el('time');
  const status = el('status'), calendar = el('calendar'), submit = el('submit');
  let slots = [], selected = '', busy = false;
  const date = s => new Date(s + 'T12:00:00');
  const format = (s, opts) => date(s).toLocaleDateString('ru-RU', opts);
  const unique = arr => [...new Set(arr)];
  const current = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Vladivostok'}).format(new Date()).slice(0,7);
  function matches() {
    return slots.filter(s => s.branch === branch.value && (!doctor.value || s.doctor === doctor.value));
  }
  function render() {
    const key = month.value, available = matches();
    const days = new Date(+key.slice(0,4), +key.slice(5), 0).getDate();
    calendar.replaceChildren();
    for (const day of ['Пн','Вт','Ср','Чт','Пт','Сб','Вс']) {
      const span = document.createElement('span'); span.textContent = day; calendar.append(span);
    }
    for (let i=0; i<(date(key+'-01').getDay()+6)%7; i++) calendar.append(document.createElement('span'));
    for (let i=1; i<=days; i++) {
      const d = key+'-'+String(i).padStart(2,'0'), btn = document.createElement('button');
      btn.type='button'; btn.textContent=i; btn.disabled=!available.some(s=>s.start.startsWith(d));
      btn.setAttribute('aria-label',format(d,{dateStyle:'long'})); btn.setAttribute('aria-pressed',String(d===selected));
      btn.onclick=()=>{selected=d;status.textContent='Выберите время приёма.';render();time.focus();}; calendar.append(btn);
    }
    time.replaceChildren(new Option('Выберите время',''));
    available.filter(s=>s.start.slice(0,10)===selected).forEach(s=>time.add(new Option(s.start.slice(11)+' · '+s.doctor,s.id)));
    time.disabled=time.length<2; submit.disabled=true;
  }
  function months() {
    const keys=unique(matches().map(s=>s.start.slice(0,7))).sort();
    month.replaceChildren(...(keys.length?keys:[current]).map(k=>new Option(format(k+'-01',{month:'long',year:'numeric'}),k)));
    selected='';render();
    status.textContent=keys.length?'Выберите выделенную дату.':'Свободные интервалы не опубликованы. Можно уточнить время по телефону.';
  }
  function doctors() {
    doctor.replaceChildren(new Option('Любой специалист',''),...unique(slots.filter(s=>s.branch===branch.value).map(s=>s.doctor)).sort().map(n=>new Option(n,n)));
    months();
  }
  async function load(initial=false) {
    try {
      if(location.protocol==='file:') throw Error();
      const res=await fetch('api/slots',{cache:'no-store'}); if(!res.ok) throw Error();
      slots=await res.json(); if(!Array.isArray(slots)) throw Error();
      if(initial && slots.length && !slots.some(s=>s.branch===branch.value)) branch.value=slots[0].branch;
      doctors();
    } catch { slots=[];doctors();status.textContent='Онлайн-расписание недоступно. Позвоните: 8 (4236) 60-48-48.'; }
  }
  branch.onchange=doctors;doctor.onchange=months;month.onchange=()=>{selected='';render();};
  time.onchange=()=>{submit.disabled=!time.value || busy;};
  document.getElementById('booking-form').onsubmit=async e=>{
    e.preventDefault(); const slot=slots.find(s=>String(s.id)===time.value);
    const phone='+'+el('phone').value.replace(/\D/g,'').replace(/^8/,'7');
    if(busy||!slot)return;
    if(!/^\+7\d{10}$/.test(phone)){status.textContent='Введите номер телефона полностью.';el('phone').focus();return;}
    busy=true;submit.disabled=true;status.textContent='Сохраняем запись…';
    try {
      const res=await fetch('api/book',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slot:slot.id,name:el('name').value.trim(),phone,consent:el('agree').checked})});
      if(res.status===409){await load();status.textContent='Это время уже занято. Выберите другой интервал.';return;}
      const result=await res.json();if(!res.ok||!result.booked)throw Error(result.error||'Запись не подтверждена.');
      e.target.reset();await load();status.textContent=`Вы записаны: ${format(slot.start.slice(0,10),{dateStyle:'long'})}, ${slot.start.slice(11)}. ${slot.doctor}, ${slot.branch}.`;
    } catch(err){status.textContent=err.message==='Failed to fetch'?'Связь прервалась. Уточните статус записи по телефону.':err.message;}
    finally{busy=false;submit.disabled=!time.value;}
  };
  doctors();status.textContent='Загружаем расписание…';load(true);
})();
