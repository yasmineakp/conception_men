/* =========================================
   STREET FOOD — DASHBOARD VENDEUR (dashboard.js)
   ========================================= */

class StreetFoodDashboard {
  constructor() {
    this.commandes = [];
    this.reservations = [];
    this.plats = [];
    this.zones = {};
    this.periode = 'today';
    this.currentSub = 'all';
    this.charts = {};
    this.prevOrderCount = 0;
    this.init();
  }

  init() {
    this.loadData();
    this.bindEvents();
    this.startClock();
    this.renderAll();
    this.startLive();
  }

  /* ───── DATA ───── */
  loadData() {
    // Use unified keys, fallback to legacy
    const c = localStorage.getItem('sf_commandes') || localStorage.getItem('nacreatsCommandes');
    const r = localStorage.getItem('sf_reservations') || localStorage.getItem('nacreatsReservations');
    const p = localStorage.getItem('sf_plats') || localStorage.getItem('nacreatsPlats');
    const z = localStorage.getItem('sf_zones');

    this.commandes = c ? JSON.parse(c) : [];
    this.reservations = r ? JSON.parse(r) : [];
    this.plats = p ? JSON.parse(p) : this.defaultPlats();
    this.zones = z ? JSON.parse(z) : { "Plateau": 500, "Cocody": 1000, "Yopougon": 2000 };
  }

  defaultPlats() {
    return [
      {id:1,nom:"Big Burger Classique",prix:450000,category:"burgers",image:"https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400",disponible:true},
      {id:2,nom:"Pizza Margherita",prix:600000,category:"pizzas",image:"https://images.unsplash.com/photo-1574071318508-1cdbab80d174?w=400",disponible:true},
      {id:3,nom:"Jus d'Ananas",prix:150000,category:"boissons",image:"https://images.unsplash.com/photo-1490914327627-9fe8d52f4d90?w=400",disponible:true}
    ];
  }

  save() {
    localStorage.setItem('sf_commandes', JSON.stringify(this.commandes));
    localStorage.setItem('nacreatsCommandes', JSON.stringify(this.commandes));
    localStorage.setItem('sf_reservations', JSON.stringify(this.reservations));
    localStorage.setItem('nacreatsReservations', JSON.stringify(this.reservations));
    localStorage.setItem('sf_plats', JSON.stringify(this.plats));
    localStorage.setItem('nacreatsPlats', JSON.stringify(this.plats));
    localStorage.setItem('sf_zones', JSON.stringify(this.zones));
  }

  /* ───── BIND EVENTS ───── */
  bindEvents() {
    // Sidebar nav
    document.querySelectorAll('.nav-item[data-tab]').forEach(btn => {
      btn.addEventListener('click', e => this.switchTab(e.currentTarget.dataset.tab));
    });

    // Sub-tabs (commandes)
    document.querySelectorAll('.sub-tab[data-sub]').forEach(btn => {
      btn.addEventListener('click', e => {
        document.querySelectorAll('.sub-tab').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        this.currentSub = e.currentTarget.dataset.sub;
        this.renderOrders();
      });
    });

    // Period selector
    document.querySelectorAll('.period-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        this.periode = e.currentTarget.dataset.period;
        this.renderStats();
      });
    });

    // Refresh
    document.getElementById('refreshBtn')?.addEventListener('click', () => {
      this.loadData(); this.renderAll(); this.toast('🔄 Mis à jour');
    });

    // Add plat form
    document.getElementById('addPlatForm')?.addEventListener('submit', e => {
      e.preventDefault(); this.addPlat();
    });

    // Add zone
    document.getElementById('addZoneBtn')?.addEventListener('click', () => this.addZone());

    // Export orders
    document.getElementById('exportOrdersBtn')?.addEventListener('click', () => this.exportOrders());

    // Export stats
    document.getElementById('exportStatsBtn')?.addEventListener('click', () => this.exportStats());

    // Order actions (delegation)
    document.addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      const id = parseInt(btn.dataset.id);
      if (action === 'status') this.updateStatus(id, btn.dataset.status);
      if (action === 'toggle-dispo') this.toggleDispo(id);
      if (action === 'delete-plat') this.deletePlat(id);
      if (action === 'remove-zone') this.removeZone(btn.dataset.zone);
      if (action === 'confirm-res') this.confirmReservation(id);
      if (action === 'reject-res') this.rejectReservation(id);
    });

    // Mobile menu
    document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
    });
  }

  /* ───── CLOCK ───── */
  startClock() {
    const update = () => {
      const el = document.getElementById('realTime');
      if (el) el.textContent = new Date().toLocaleTimeString('fr-FR', {hour:'2-digit',minute:'2-digit',second:'2-digit'});
    };
    update();
    setInterval(update, 1000);
  }

  /* ───── TABS ───── */
  switchTab(name) {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    document.querySelector(`[data-tab="${name}"]`)?.classList.add('active');
    document.getElementById(name + 'Panel')?.classList.add('active');
    if (name === 'stats') this.renderStats();
    if (name === 'gestion') this.renderPlats();
    if (name === 'livraison') this.renderZones();
  }

  /* ───── KPI ───── */
  updateKPI() {
    const live = this.commandes.filter(c => !['servi','livree'].includes(c.status || 'pending')).length;
    const activeTables = new Set(
      this.commandes.filter(c => c.type === 'onsite' && !['servi'].includes(c.status)).map(c => c.table)
    ).size;
    const deliveries = this.commandes.filter(c => c.type === 'delivery').length;

    const today = this.commandes.filter(c => new Date(c.timestamp).toDateString() === new Date().toDateString());
    const caToday = today.reduce((s, c) => s + (c.totalFinal || c.total || 0), 0);

    document.getElementById('kpiLive').textContent = live;
    document.getElementById('kpiCA').textContent = this.fmt(caToday);
    document.getElementById('kpiTables').textContent = `${activeTables}/30`;
    document.getElementById('kpiDeliveries').textContent = deliveries;
    document.getElementById('liveOrdersBadge').textContent = live;
    document.getElementById('mobileBadge').textContent = live;
  }

  /* ───── ORDERS ───── */
  renderOrders() {
    let list;
    if (this.currentSub === 'reservation') {
      document.getElementById('ordersList').style.display = 'none';
      document.getElementById('reservationsList').style.display = '';
      this.renderReservations();
      return;
    }
    document.getElementById('ordersList').style.display = '';
    document.getElementById('reservationsList').style.display = 'none';

    if (this.currentSub === 'all') {
      list = [...this.commandes];
    } else if (this.currentSub === 'surplace') {
      list = this.commandes.filter(c => c.type === 'onsite');
    } else if (this.currentSub === 'livraison') {
      list = this.commandes.filter(c => c.type === 'delivery');
    }
    list = list.sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp));

    const counts = {
      all: this.commandes.length,
      surplace: this.commandes.filter(c=>c.type==='onsite').length,
      livraison: this.commandes.filter(c=>c.type==='delivery').length,
      reservation: this.reservations.length
    };
    document.getElementById('subAll').textContent = counts.all;
    document.getElementById('subSurplace').textContent = counts.surplace;
    document.getElementById('subLivraison').textContent = counts.livraison;
    document.getElementById('subReservation').textContent = counts.reservation;

    const board = document.getElementById('ordersList');
    if (!list.length) {
      board.innerHTML = `<div class="empty-state"><i class="fas fa-receipt"></i>Aucune commande</div>`;
      return;
    }

    board.innerHTML = list.map(cmd => {
      const status = cmd.status || 'pending';
      const finalStatus = cmd.type === 'onsite' ? 'servi' : 'livree';
      const statusLabel = { pending:'Nouveau', preparation:'En prépa', pret:'Prêt', servi:'Servi', livree:'Livrée' };
      return `
        <div class="order-card ${status}" data-order-id="${cmd.id}">
          <div class="order-head">
            <span class="order-num">#${String(cmd.id).slice(-6)}</span>
            <span class="order-time">${this.timeAgo(cmd.timestamp)}</span>
            <span class="order-type-badge ${cmd.type}">${cmd.type === 'onsite' ? '🪑 Sur place' : '🚴 Livraison'}</span>
            ${cmd.table ? `<span class="order-table-badge">${cmd.table}</span>` : ''}
            ${cmd.orderRef ? `<span class="order-table-badge">Réf: ${cmd.orderRef}</span>` : ''}
          </div>
          <div class="order-body">
            ${cmd.deliveryInfo ? `
              <div class="delivery-info-row">
                <strong>${cmd.deliveryInfo.nom || ''} ${cmd.deliveryInfo.prenom || ''}</strong> —
                📍 ${cmd.deliveryInfo.ville || ''}, ${cmd.deliveryInfo.adresse || ''}
                📞 ${cmd.deliveryInfo.tel || ''}
              </div>` : ''}
            <div class="order-items-row">
              ${(cmd.items||[]).map(it => `<span class="order-item-chip"><b>${it.quantite}x</b> ${it.nom}</span>`).join('')}
            </div>
            ${cmd.instructions ? `<div style="font-size:.82rem;color:var(--muted2);margin-top:.3rem">💬 ${cmd.instructions}</div>` : ''}
          </div>
          <div class="order-foot">
            <span class="order-total">${this.fmt(cmd.totalFinal || cmd.total || 0)}</span>
            <div class="status-actions">
              <button class="status-btn ${status==='pending'?'active-status':''}" data-action="status" data-id="${cmd.id}" data-status="pending">Nouveau</button>
              <button class="status-btn ${status==='preparation'?'active-status':''}" data-action="status" data-id="${cmd.id}" data-status="preparation">Prépa</button>
              <button class="status-btn ${status==='pret'?'active-status':''}" data-action="status" data-id="${cmd.id}" data-status="pret">Prêt</button>
              <button class="status-btn ${['servi','livree'].includes(status)?'done':''}" data-action="status" data-id="${cmd.id}" data-status="${finalStatus}">
                ${cmd.type === 'onsite' ? '✅ Servi' : '✅ Livrée'}
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  updateStatus(id, status) {
    const cmd = this.commandes.find(c => c.id === id);
    if (!cmd) return;
    cmd.status = status;
    cmd.updatedAt = new Date().toISOString();
    this.save();
    this.renderOrders();
    this.updateKPI();
    this.playSound();
    this.toast(`#${String(id).slice(-6)} → ${status}`, 'info');
  }

  renderReservations() {
    const list = document.getElementById('reservationsList');
    if (!this.reservations.length) {
      list.innerHTML = `<div class="empty-state"><i class="fas fa-calendar"></i>Aucune réservation</div>`;
      return;
    }
    list.innerHTML = this.reservations.map(r => `
      <div class="res-card">
        <div class="res-info">
          <div class="res-name">${r.nom} ${r.prenom}</div>
          <div class="res-details">📅 ${r.date} à ${r.heure} — 👥 ${r.personnes} personnes — 📞 ${r.tel}</div>
          ${r.notes ? `<div class="res-details">💬 ${r.notes}</div>` : ''}
        </div>
        <div class="res-status-btns">
          <button class="res-btn confirm" data-action="confirm-res" data-id="${r.id}">✅ Confirmer</button>
          <button class="res-btn reject" data-action="reject-res" data-id="${r.id}">❌ Refuser</button>
        </div>
      </div>
    `).join('');
  }

  confirmReservation(id) {
    this.toast('✅ Réservation confirmée !');
    this.reservations = this.reservations.filter(r => r.id !== id);
    this.save();
    this.renderReservations();
  }

  rejectReservation(id) {
    this.reservations = this.reservations.filter(r => r.id !== id);
    this.save();
    this.renderReservations();
    this.toast('❌ Réservation refusée', 'error');
  }

  /* ───── STATS ───── */
  renderStats() {
    const filtered = this.filterByPeriod(this.commandes, this.periode);
    const labels = { today:"Aujourd'hui", yesterday:"Hier", '7days':"7 jours", '30days':"30 jours", year:"Cette année" };
    document.getElementById('statPeriodLabel').textContent = labels[this.periode] || this.periode;
    document.getElementById('statTotalOrders').textContent = filtered.length;

    this.renderCAChart(filtered);
    this.renderRushChart(filtered);
    this.renderDishChart(filtered);
    this.renderTypeChart(filtered);
    this.updateTopCards(filtered);
  }

  filterByPeriod(list, period) {
    const now = new Date();
    return list.filter(c => {
      const d = new Date(c.timestamp);
      const diff = (now - d) / 86400000;
      switch(period) {
        case 'today': return d.toDateString() === now.toDateString();
        case 'yesterday': return diff >= 1 && diff < 2;
        case '7days': return diff <= 7;
        case '30days': return diff <= 30;
        case 'year': return diff <= 365;
        default: return true;
      }
    });
  }

  getChartColors() {
    return {
      fire: 'rgba(255,107,43,0.8)',
      fireBg: 'rgba(255,107,43,0.15)',
      amber: 'rgba(251,191,36,0.8)',
      green: 'rgba(34,197,94,0.8)',
      blue: 'rgba(59,130,246,0.8)',
      grid: 'rgba(255,255,255,0.05)',
      text: 'rgba(255,255,255,0.5)'
    };
  }

  destroyChart(id) {
    if (this.charts[id]) { this.charts[id].destroy(); delete this.charts[id]; }
  }

  renderCAChart(filtered) {
    this.destroyChart('ca');
    const ctx = document.getElementById('caChart');
    if (!ctx) return;
    const c = this.getChartColors();

    // Group by day or hour
    const grouped = {};
    filtered.forEach(cmd => {
      const d = new Date(cmd.timestamp);
      const key = this.periode === 'today' ? `${d.getHours()}h` : d.toLocaleDateString('fr-FR', {month:'short',day:'numeric'});
      grouped[key] = (grouped[key] || 0) + (cmd.totalFinal || cmd.total || 0) / 100;
    });
    const labels = Object.keys(grouped).slice(-12);
    const data = labels.map(k => grouped[k]);

    this.charts.ca = new Chart(ctx, {
      type:'bar',
      data: {
        labels,
        datasets:[{ label:'CA (FCFA)', data, backgroundColor:c.fireBg, borderColor:c.fire, borderWidth:2, borderRadius:6 }]
      },
      options: this.chartOpts('CA (FCFA)')
    });
  }

  renderRushChart(filtered) {
    this.destroyChart('rush');
    const ctx = document.getElementById('rushChart');
    if (!ctx) return;
    const c = this.getChartColors();
    const hours = {};
    for (let i = 0; i < 24; i++) hours[i+'h'] = 0;
    filtered.forEach(cmd => { const h = new Date(cmd.timestamp).getHours(); hours[h+'h']++; });
    const labels = Object.keys(hours);
    const data = Object.values(hours);
    this.charts.rush = new Chart(ctx, {
      type:'line',
      data: { labels, datasets:[{ label:'Commandes', data, fill:true, backgroundColor:'rgba(251,191,36,0.1)', borderColor:c.amber, tension:0.4, pointRadius:2 }] },
      options: this.chartOpts('Commandes / heure')
    });
  }

  renderDishChart(filtered) {
    this.destroyChart('dish');
    const ctx = document.getElementById('dishChart');
    if (!ctx) return;
    const c = this.getChartColors();
    const counts = {};
    filtered.forEach(cmd => {
      (cmd.items||[]).forEach(it => { counts[it.nom] = (counts[it.nom]||0) + it.quantite; });
    });
    const sorted = Object.entries(counts).sort(([,a],[,b])=>b-a).slice(0,8);
    const labels = sorted.map(([k])=>k.length>15?k.slice(0,15)+'…':k);
    const data = sorted.map(([,v])=>v);
    this.charts.dish = new Chart(ctx, {
      type:'bar',
      data:{ labels, datasets:[{ label:'Quantité', data, backgroundColor:[c.fire,c.amber,c.green,c.blue,c.fire,c.amber,c.green,c.blue], borderRadius:6 }] },
      options: { ...this.chartOpts('Quantité'), indexAxis:'y' }
    });
  }

  renderTypeChart(filtered) {
    this.destroyChart('type');
    const ctx = document.getElementById('typeChart');
    if (!ctx) return;
    const c = this.getChartColors();
    const onsite = filtered.filter(cmd=>cmd.type==='onsite').length;
    const delivery = filtered.filter(cmd=>cmd.type==='delivery').length;
    this.charts.type = new Chart(ctx, {
      type:'doughnut',
      data:{ labels:['Sur place','Livraison'], datasets:[{ data:[onsite,delivery], backgroundColor:[c.green,c.blue], borderWidth:0 }] },
      options:{
        plugins:{ legend:{ labels:{ color:this.getChartColors().text }}},
        cutout:'65%'
      }
    });
  }

  chartOpts(label) {
    const c = this.getChartColors();
    return {
      responsive:true,
      plugins:{
        legend:{ display:false },
        tooltip:{ backgroundColor:'rgba(20,20,20,0.9)', titleColor:'#fff', bodyColor:'rgba(255,255,255,0.7)', borderColor:c.grid, borderWidth:1 }
      },
      scales:{
        x:{ grid:{ color:c.grid }, ticks:{ color:c.text, maxTicksLimit:8 }},
        y:{ grid:{ color:c.grid }, ticks:{ color:c.text }}
      }
    };
  }

  updateTopCards(filtered) {
    const counts = {};
    filtered.forEach(cmd => {
      (cmd.items||[]).forEach(it => { counts[it.nom] = (counts[it.nom]||0) + it.quantite; });
    });
    const topDish = Object.entries(counts).sort(([,a],[,b])=>b-a)[0];
    document.getElementById('topDishName').textContent = topDish ? topDish[0] : '—';
    document.getElementById('topDishCount').textContent = topDish ? `${topDish[1]} commandé(s)` : '';

    const hours = {};
    filtered.forEach(cmd => { const h = new Date(cmd.timestamp).getHours(); hours[h] = (hours[h]||0)+1; });
    const topH = Object.entries(hours).sort(([,a],[,b])=>b-a)[0];
    document.getElementById('topHour').textContent = topH ? `${topH[0]}h00` : '—';
    document.getElementById('topHourCount').textContent = topH ? `${topH[1]} commandes` : '';
  }

  /* ───── GESTION PLATS ───── */
  renderPlats() {
    const wrap = document.getElementById('platsGestion');
    if (!wrap) return;
    if (!this.plats.length) {
      wrap.innerHTML = `<div class="empty-state"><i class="fas fa-box-open"></i>Aucun plat</div>`;
      return;
    }
    wrap.innerHTML = this.plats.map(p => `
      <div class="plat-row">
        ${p.image ? `<img src="${p.image}" alt="${p.nom}" onerror="this.style.display='none'">` : ''}
        <div class="plat-row-info">
          <div class="plat-row-name">${p.nom}</div>
          <div class="plat-row-price">${this.fmt(p.prix)}</div>
          <div class="plat-row-cat">${this.catLabel(p.category)}</div>
        </div>
        <div class="plat-row-actions">
          <span class="${p.disponible ? 'badge-dispo' : 'badge-rupture'}">${p.disponible ? '✅ Dispo' : '❌ Rupture'}</span>
          <button class="toggle-dispo-btn" data-action="toggle-dispo" data-id="${p.id}">
            ${p.disponible ? 'Rupture' : 'Remettre'}
          </button>
          <button class="delete-plat-btn" data-action="delete-plat" data-id="${p.id}"><i class="fas fa-trash"></i></button>
        </div>
      </div>
    `).join('');
  }

  addPlat() {
    const nom = document.getElementById('newNom')?.value.trim();
    const prix = parseFloat(document.getElementById('newPrix')?.value) * 100;
    if (!nom || !prix) return this.toast('❌ Nom et prix requis', 'error');
    const plat = {
      id: Date.now(),
      nom,
      prix,
      category: document.getElementById('newCat')?.value || 'burgers',
      image: document.getElementById('newImg')?.value || '',
      description: document.getElementById('newDesc')?.value || '',
      tags: (document.getElementById('newTags')?.value || '').split(',').map(t=>t.trim()).filter(Boolean),
      disponible: true
    };
    this.plats.push(plat);
    this.save();
    document.getElementById('addPlatForm').reset();
    this.renderPlats();
    this.toast(`✅ ${nom} ajouté !`);
  }

  toggleDispo(id) {
    const plat = this.plats.find(p => p.id === id);
    if (!plat) return;
    plat.disponible = !plat.disponible;
    this.save();
    this.renderPlats();
    this.toast(plat.disponible ? '✅ Disponible' : '⚠️ Rupture', plat.disponible ? 'success' : 'error');
  }

  deletePlat(id) {
    this.plats = this.plats.filter(p => p.id !== id);
    this.save();
    this.renderPlats();
    this.toast('🗑️ Plat supprimé');
  }

  /* ───── ZONES ───── */
  renderZones() {
    const table = document.getElementById('zonesTable');
    if (!table) return;
    const entries = Object.entries(this.zones);
    if (!entries.length) {
      table.innerHTML = `<div style="padding:2rem;text-align:center;color:var(--muted)">Aucune zone configurée</div>`;
      return;
    }
    table.innerHTML = entries.map(([name, price]) => `
      <div class="zone-row">
        <span class="zone-name">📍 ${name}</span>
        <span class="zone-price">${this.fmt(price * 100)}</span>
        <button class="remove-zone-btn" data-action="remove-zone" data-zone="${name}">Supprimer</button>
      </div>
    `).join('');
  }

  addZone() {
    const name = document.getElementById('newZoneName')?.value.trim();
    const price = parseInt(document.getElementById('newZonePrice')?.value);
    if (!name || !price) return this.toast('❌ Nom et prix requis', 'error');
    if (this.zones[name]) return this.toast('⚠️ Zone déjà existante', 'error');
    this.zones[name] = price;
    this.save();
    document.getElementById('newZoneName').value = '';
    document.getElementById('newZonePrice').value = '';
    this.renderZones();
    this.toast(`✅ Zone "${name}" ajoutée`);
  }

  removeZone(name) {
    delete this.zones[name];
    this.save();
    this.renderZones();
    this.toast(`🗑️ Zone "${name}" supprimée`);
  }

  /* ───── EXPORTS ───── */
  exportOrders() {
    const rows = [['ID','Type','Table','Client','Ville','Items','Total','Frais livraison','Status','Date']];
    this.commandes.forEach(c => {
      rows.push([
        '#' + String(c.id).slice(-6),
        c.type === 'onsite' ? 'Sur place' : 'Livraison',
        c.table || '',
        c.deliveryInfo ? `${c.deliveryInfo.nom} ${c.deliveryInfo.prenom}` : '',
        c.deliveryInfo?.ville || '',
        (c.items||[]).map(i=>`${i.quantite}x ${i.nom}`).join('; '),
        Math.round((c.total||0)/100),
        Math.round((c.fraisLivraison||0)/100),
        c.status || 'pending',
        new Date(c.timestamp).toLocaleString('fr-FR')
      ]);
    });
    this.downloadCSV(rows, 'commandes.csv');
    this.toast('📊 Export commandes OK');
  }

  exportStats() {
    const filtered = this.filterByPeriod(this.commandes, this.periode);
    const rows = [['Date','Total (FCFA)','Type','Items']];
    filtered.forEach(c => {
      rows.push([
        new Date(c.timestamp).toLocaleString('fr-FR'),
        Math.round((c.totalFinal||c.total||0)/100),
        c.type,
        (c.items||[]).map(i=>`${i.quantite}x ${i.nom}`).join('; ')
      ]);
    });
    this.downloadCSV(rows, 'statistiques.csv');
    this.toast('📊 Export stats OK');
  }

  downloadCSV(rows, filename) {
    const csv = rows.map(r => r.map(cell => `"${String(cell).replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob(['\uFEFF'+csv], {type:'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

  /* ───── NOTIFICATIONS ───── */
  checkNewOrders() {
    const count = this.commandes.filter(c => c.status === 'pending').length;
    if (count > this.prevOrderCount) {
      const newCount = count - this.prevOrderCount;
      this.toast(`🔔 ${newCount} nouvelle(s) commande(s) !`, 'new-order');
      this.playSound();
      const navBtn = document.querySelector('[data-tab="commandes"]');
      navBtn?.classList.add('has-new');
      setTimeout(() => navBtn?.classList.remove('has-new'), 5000);
    }
    this.prevOrderCount = count;
  }

  playSound() {
    const on = document.getElementById('soundToggle')?.checked;
    if (!on) return;
    try { document.getElementById('orderSound')?.play(); } catch(e) {}
  }

  /* ───── LIVE UPDATE ───── */
  startLive() {
    setInterval(() => {
      this.loadData();
      this.updateKPI();
      const panel = document.querySelector('.tab-panel.active')?.id;
      if (panel === 'commandesPanel') this.renderOrders();
      this.checkNewOrders();
    }, 2000);
  }

  /* ───── RENDER ALL ───── */
  renderAll() {
    this.updateKPI();
    this.renderOrders();
  }

  /* ───── HELPERS ───── */
  fmt(cents) {
    return new Intl.NumberFormat('fr-FR').format(Math.round((cents||0)/100)) + ' F';
  }

  timeAgo(ts) {
    const d = new Date(ts);
    const diff = (Date.now() - d) / 60000;
    if (diff < 1) return 'À l\'instant';
    if (diff < 60) return `Il y a ${Math.floor(diff)} min`;
    return d.toLocaleTimeString('fr-FR', {hour:'2-digit',minute:'2-digit'});
  }

  catLabel(cat) {
    const map = { burgers:'🍔 Burgers', pizzas:'🍕 Pizzas', pates:'🍝 Pâtes', salades:'🥗 Salades', desserts:'🍰 Desserts', boissons:'🥤 Boissons' };
    return map[cat] || cat;
  }

  toast(msg, type = 'success') {
    const c = document.getElementById('toastContainer');
    if (!c) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => { el.style.opacity='0'; el.style.transition='opacity 0.3s'; }, 2800);
    setTimeout(() => el.remove(), 3200);
  }
}

const dashboard = new StreetFoodDashboard();
window.dashboard = dashboard;