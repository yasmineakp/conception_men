/* =========================================
   STREET FOOD — CLIENT SCRIPT (menu1.js)
   ========================================= */

class StreetFoodClient {
  constructor() {
    this.plats = [];
    this.panier = JSON.parse(localStorage.getItem('sf_panier')) || [];
    this.orderType = 'onsite';
    this.selectedTable = '';
    this.deliveryZones = {};
    this.currentCategory = 'all';
    this.init();
  }

  init() {
    this.loadPlats();
    this.loadZones();
    this.buildTableOptions();
    this.setTodayDate();
    this.bindEvents();
    this.renderDishes();
    this.renderCart();
    this.updateBadge();
    this.updateInfoBar();
    this.startSync();
  }

  loadPlats() {
    const saved = localStorage.getItem('sf_plats');
    if (saved) {
      this.plats = JSON.parse(saved);
    } else {
      this.plats = [
        {id:1,nom:"Big Burger Classique",prix:450000,category:"burgers",description:"Bœuf 200g, cheddar fondu, salade, tomate",image:"https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400",tags:["Premium"],disponible:true},
        {id:2,nom:"Double Smash Burger",prix:550000,category:"burgers",description:"Double steak smashé, sauce maison",image:"https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=400",tags:["Best-seller"],disponible:true},
        {id:3,nom:"Pizza Margherita",prix:600000,category:"pizzas",description:"Tomate, mozzarella, basilic frais",image:"https://images.unsplash.com/photo-1574071318508-1cdbab80d174?w=400",tags:["Végé"],disponible:true},
        {id:4,nom:"Pizza 4 Fromages",prix:700000,category:"pizzas",description:"Mozzarella, gorgonzola, parmesan, ricotta",image:"https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400",tags:["Spécial"],disponible:true},
        {id:5,nom:"Spaghetti Bolognaise",prix:500000,category:"pates",description:"Sauce bolognaise maison mijotée 4h",image:"https://images.unsplash.com/photo-1621996346565-e3dbc353d2e5?w=400",tags:["Classique"],disponible:true},
        {id:6,nom:"Salade César",prix:350000,category:"salades",description:"Laitue romaine, parmesan, croûtons maison",image:"https://images.unsplash.com/photo-1551248429-40975aa4de74?w=400",tags:["Léger"],disponible:true},
        {id:7,nom:"Fondant au Chocolat",prix:250000,category:"desserts",description:"Cœur coulant, crème vanille",image:"https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400",tags:["Gourmand"],disponible:true},
        {id:8,nom:"Jus d'Ananas Frais",prix:150000,category:"boissons",description:"100% naturel, pressé minute",image:"https://images.unsplash.com/photo-1490914327627-9fe8d52f4d90?w=400",tags:["Frais"],disponible:true},
        {id:9,nom:"Coca-Cola",prix:100000,category:"boissons",description:"33cl bien frais",image:"https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400",tags:[],disponible:true}
      ];
      localStorage.setItem('sf_plats', JSON.stringify(this.plats));
    }
  }

  loadZones() {
    const saved = localStorage.getItem('sf_zones');
    if (saved) {
      this.deliveryZones = JSON.parse(saved);
    } else {
      this.deliveryZones = {
        "Plateau": 500,
        "Cocody": 1000,
        "Yopougon": 2000,
        "Abobo": 2500,
        "Adjamé": 1500
      };
    }
  }

  buildTableOptions() {
    [document.getElementById('tableNumber'), document.getElementById('modalTable')].forEach(sel => {
      if (!sel) return;
      sel.innerHTML = '<option value="">— Choisir une table —</option>';
      for (let i = 1; i <= 30; i++) {
        const opt = document.createElement('option');
        const num = String(i).padStart(2, '0');
        opt.value = `table-${num}`;
        opt.textContent = `Table ${num}`;
        sel.appendChild(opt);
      }
    });
  }

  setTodayDate() {
    const el = document.getElementById('resDate');
    if (el) {
      const today = new Date().toISOString().split('T')[0];
      el.value = today; el.min = today;
    }
  }

  bindEvents() {
    // Nav tabs
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.addEventListener('click', e => this.switchTab(e.currentTarget.dataset.tab));
    });

    // Cart toggle → go to panier tab
    document.getElementById('cartToggle')?.addEventListener('click', () => this.switchTab('panier'));

    // Categories
    document.querySelectorAll('.cat-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        this.currentCategory = e.currentTarget.dataset.category;
        this.renderDishes();
      });
    });

    // Search
    document.getElementById('searchInput')?.addEventListener('input', e => {
      this.renderDishes(this.currentCategory, e.target.value);
    });

    // Add to cart (delegation)
    document.addEventListener('click', e => {
      const btn = e.target.closest('.add-btn');
      if (btn && btn.dataset.id) {
        if (btn.classList.contains('rupture')) return;
        this.addToCart(parseInt(btn.dataset.id));
      }
    });

    // Order type buttons (panier tab)
    document.querySelectorAll('.type-btn[data-type]').forEach(btn => {
      btn.addEventListener('click', e => {
        const type = e.currentTarget.dataset.type;
        this.setOrderType(type);
        // sync buttons
        document.querySelectorAll('.type-btn[data-type]').forEach(b => b.classList.toggle('active', b.dataset.type === type));
      });
    });

    // Delivery city input
    document.getElementById('delVille')?.addEventListener('input', e => {
      this.checkDeliveryZone(e.target.value);
    });

    // Submit order
    document.getElementById('submitOrderBtn')?.addEventListener('click', () => this.submitOrder());

    // Reservation form
    document.getElementById('reservationForm')?.addEventListener('submit', e => {
      e.preventDefault(); this.submitReservation();
    });

    // Info bar change
    document.getElementById('changeInfoBtn')?.addEventListener('click', () => this.openModal());

    // Modal close
    document.getElementById('closeModalBtn')?.addEventListener('click', () => this.closeModal());
    document.getElementById('saveModalBtn')?.addEventListener('click', () => this.saveModal());

    // Modal overlay click
    document.getElementById('changeModal')?.addEventListener('click', e => {
      if (e.target === document.getElementById('changeModal')) this.closeModal();
    });

    // Modal type btns
    document.querySelectorAll('[data-modal-type]').forEach(btn => {
      btn.addEventListener('click', e => {
        const type = e.currentTarget.dataset.modalType;
        document.querySelectorAll('[data-modal-type]').forEach(b => b.classList.toggle('active', b.dataset.modalType === type));
        document.getElementById('modalOnsiteBlock').style.display = type === 'onsite' ? '' : 'none';
        document.getElementById('modalDeliveryBlock').style.display = type === 'delivery' ? '' : 'none';
      });
    });
  }

  switchTab(name) {
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.nav-tab').forEach(b => b.classList.remove('active'));
    document.getElementById(name + 'Tab')?.classList.add('active');
    document.querySelector(`[data-tab="${name}"]`)?.classList.add('active');
    if (name === 'panier') this.renderCart();
  }

  setOrderType(type) {
    this.orderType = type;
    document.getElementById('onsiteBlock').style.display = type === 'onsite' ? '' : 'none';
    document.getElementById('deliveryBlock').style.display = type === 'delivery' ? '' : 'none';
    const feeRow = document.getElementById('deliveryFeeRow');
    if (feeRow) feeRow.style.display = type === 'delivery' ? '' : 'none';
    this.updateTotals();
  }

  checkDeliveryZone(val) {
    const info = document.getElementById('deliveryZoneInfo');
    if (!info) return;
    if (!val.trim()) { info.style.display = 'none'; return; }

    const key = Object.keys(this.deliveryZones).find(z => z.toLowerCase().includes(val.toLowerCase().trim()));
    if (key) {
      const fee = this.deliveryZones[key];
      info.className = 'zone-info';
      info.textContent = `✅ Livraison disponible — Frais : ${this.fmt(fee * 100)}`;
      info.style.display = '';
      this._deliveryFee = fee * 100;
    } else if (val.length >= 2) {
      info.className = 'zone-info invalid';
      info.textContent = `❌ Livraison non disponible pour "${val}" — contactez-nous.`;
      info.style.display = '';
      this._deliveryFee = null;
    }
    this.updateTotals();
  }

  renderDishes(category = this.currentCategory, search = '') {
    const grid = document.getElementById('dishesGrid');
    if (!grid) return;

    const search_q = document.getElementById('searchInput')?.value || search;
    let list = this.plats.filter(p =>
      (category === 'all' || p.category === category) &&
      p.nom.toLowerCase().includes(search_q.toLowerCase())
    );

    if (!list.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:var(--muted);padding:3rem">
        <i class="fas fa-search" style="font-size:2rem;display:block;margin-bottom:1rem;opacity:.3"></i>
        Aucun plat trouvé
      </div>`;
      return;
    }

    grid.innerHTML = list.map(p => `
      <div class="dish-card">
        ${p.image ? `<img src="${p.image}" alt="${p.nom}" class="dish-img" loading="lazy">` 
                  : `<div class="dish-img-placeholder">${this.catEmoji(p.category)}</div>`}
        <div class="dish-body">
          <div class="dish-name">${p.nom}</div>
          <div class="dish-desc">${p.description || ''}</div>
          ${p.tags?.length ? `<div class="dish-tags">${p.tags.map(t=>`<span class="dish-tag">${t}</span>`).join('')}</div>` : ''}
          <div class="dish-footer">
            <span class="dish-price">${this.fmt(p.prix)}</span>
            <button class="add-btn ${!p.disponible?'rupture':''}" data-id="${p.id}" 
              title="${p.disponible?'Ajouter':'Rupture de stock'}">
              ${p.disponible ? '<i class="fas fa-plus"></i>' : '<i class="fas fa-ban"></i>'}
            </button>
          </div>
        </div>
      </div>
    `).join('');
  }

  addToCart(id) {
    const plat = this.plats.find(p => p.id === id);
    if (!plat || !plat.disponible) return;
    const ex = this.panier.find(i => i.id === id);
    if (ex) ex.quantite++;
    else this.panier.push({ id: plat.id, nom: plat.nom, prix: plat.prix, image: plat.image, quantite: 1 });
    this.saveCart();
    this.toast(`✅ ${plat.nom} ajouté !`);
    this.renderCart();
    this.animateBadge();
  }

  renderCart() {
    const container = document.getElementById('cartItems');
    const footer = document.getElementById('cartFooter');
    if (!container) return;

    if (!this.panier.length) {
      container.innerHTML = `<div class="cart-empty"><i class="fas fa-shopping-bag"></i>Votre panier est vide</div>`;
      if (footer) footer.style.display = 'none';
      return;
    }

    container.innerHTML = this.panier.map(item => `
      <div class="cart-item">
        ${item.image ? `<img src="${item.image}" class="cart-item-img">` : ''}
        <div class="cart-item-info">
          <div class="cart-item-name">${item.nom}</div>
          <div class="cart-item-price">${this.fmt(item.prix * item.quantite)}</div>
        </div>
        <div class="qty-controls">
          <button class="qty-btn" onclick="app.updateQty(${item.id}, -1)">−</button>
          <span class="qty-num">${item.quantite}</span>
          <button class="qty-btn" onclick="app.updateQty(${item.id}, 1)">+</button>
        </div>
        <button class="remove-btn" onclick="app.updateQty(${item.id}, -999)">
          <i class="fas fa-trash-alt"></i>
        </button>
      </div>
    `).join('');

    if (footer) footer.style.display = '';
    this.updateTotals();
    this.updateBadge();
  }

  updateTotals() {
    const sub = this.panier.reduce((s, i) => s + i.prix * i.quantite, 0);
    const fee = (this.orderType === 'delivery' && this._deliveryFee) ? this._deliveryFee : 0;
    const grand = sub + fee;

    const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setEl('subtotalAmt', this.fmt(sub));
    setEl('deliveryFeeAmt', this.fmt(fee));
    setEl('grandTotalAmt', this.fmt(grand));

    const feeRow = document.getElementById('deliveryFeeRow');
    if (feeRow) feeRow.style.display = this.orderType === 'delivery' ? '' : 'none';
  }

  updateQty(id, change) {
    if (change === -999) {
      this.panier = this.panier.filter(i => i.id !== id);
    } else {
      const item = this.panier.find(i => i.id === id);
      if (!item) return;
      item.quantite += change;
      if (item.quantite <= 0) this.panier = this.panier.filter(i => i.id !== id);
    }
    this.saveCart();
    this.renderCart();
  }

  saveCart() {
    localStorage.setItem('sf_panier', JSON.stringify(this.panier));
    this.updateBadge();
  }

  updateBadge() {
    const count = this.panier.reduce((s, i) => s + i.quantite, 0);
    const el = document.getElementById('cartBadge');
    if (el) el.textContent = count;
  }

  animateBadge() {
    const btn = document.getElementById('cartToggle');
    btn?.classList.remove('bounce');
    void btn?.offsetWidth;
    btn?.style.setProperty('animation', 'none');
    setTimeout(() => btn?.style.removeProperty('animation'), 10);
  }

  submitOrder() {
    if (!this.panier.length) return this.toast('❌ Le panier est vide', 'error');

    // Validate
    if (this.orderType === 'onsite') {
      const table = document.getElementById('tableNumber')?.value;
      if (!table) return this.toast('❌ Veuillez choisir une table', 'error');
      this.selectedTable = table;
    } else {
      const ville = document.getElementById('delVille')?.value?.trim();
      const nom = document.getElementById('delNom')?.value?.trim();
      const tel = document.getElementById('delTel')?.value?.trim();
      const adresse = document.getElementById('delAdresse')?.value?.trim();
      if (!nom || !ville || !tel || !adresse) return this.toast('❌ Remplissez tous les champs livraison', 'error');

      // Check zone validity
      const key = Object.keys(this.deliveryZones).find(z => z.toLowerCase().includes(ville.toLowerCase()));
      if (!key) return this.toast('❌ Zone de livraison non disponible', 'error');
    }

    const sub = this.panier.reduce((s, i) => s + i.prix * i.quantite, 0);
    const fee = (this.orderType === 'delivery' && this._deliveryFee) ? this._deliveryFee : 0;

    const order = {
      id: Date.now(),
      items: [...this.panier],
      total: sub,
      fraisLivraison: fee,
      totalFinal: sub + fee,
      type: this.orderType,
      table: this.orderType === 'onsite' ? document.getElementById('tableNumber')?.value : null,
      orderRef: document.getElementById('orderRef')?.value || null,
      deliveryInfo: this.orderType === 'delivery' ? {
        nom: document.getElementById('delNom')?.value,
        prenom: document.getElementById('delPrenom')?.value,
        ville: document.getElementById('delVille')?.value,
        adresse: document.getElementById('delAdresse')?.value,
        tel: document.getElementById('delTel')?.value,
      } : null,
      instructions: document.getElementById('specialInstructions')?.value || '',
      timestamp: new Date().toISOString(),
      status: 'pending'
    };

    // Save to shared storage
    const existing = JSON.parse(localStorage.getItem('sf_commandes') || '[]');
    existing.unshift(order);
    localStorage.setItem('sf_commandes', JSON.stringify(existing));

    // Also save to legacy key for compatibility
    localStorage.setItem('nacreatsCommandes', JSON.stringify(existing));

    this.toast(`🚀 Commande #${String(order.id).slice(-6)} envoyée !`, 'success');
    this.panier = [];
    this.saveCart();
    this.renderCart();
    this.updateInfoBar();

    setTimeout(() => this.switchTab('menu'), 1800);
  }

  submitReservation() {
    const nom = document.getElementById('resNom')?.value;
    const prenom = document.getElementById('resPrenom')?.value;
    const date = document.getElementById('resDate')?.value;
    const heure = document.getElementById('resHeure')?.value;
    const personnes = document.getElementById('resPersonnes')?.value;
    const tel = document.getElementById('resTel')?.value;
    const notes = document.getElementById('resNotes')?.value;

    const res = { id: Date.now(), nom, prenom, date, heure, personnes, tel, notes, timestamp: new Date().toISOString(), status: 'pending' };
    const existing = JSON.parse(localStorage.getItem('sf_reservations') || '[]');
    existing.unshift(res);
    localStorage.setItem('sf_reservations', JSON.stringify(existing));
    localStorage.setItem('nacreatsReservations', JSON.stringify(existing));

    this.toast('📅 Réservation confirmée ! À bientôt 🎉');
    document.getElementById('reservationForm')?.reset();
    this.setTodayDate();
  }

  updateInfoBar() {
    const el = document.getElementById('infoBarText');
    if (!el) return;
    if (this.orderType === 'onsite' && this.selectedTable) {
      el.textContent = `🪑 ${this.selectedTable.replace('table-', 'Table ')} — Sur place`;
    } else if (this.orderType === 'delivery') {
      el.textContent = `🚴 Mode livraison`;
    } else {
      el.textContent = `📍 Choisissez votre table ou mode de commande`;
    }
  }

  openModal() {
    document.getElementById('changeModal').style.display = 'flex';
  }
  closeModal() {
    document.getElementById('changeModal').style.display = 'none';
  }
  saveModal() {
    const type = document.querySelector('[data-modal-type].active')?.dataset?.modalType || 'onsite';
    this.orderType = type;
    this.setOrderType(type);
    document.querySelectorAll('.type-btn[data-type]').forEach(b => b.classList.toggle('active', b.dataset.type === type));

    if (type === 'onsite') {
      const table = document.getElementById('modalTable')?.value;
      if (table) {
        this.selectedTable = table;
        const sel = document.getElementById('tableNumber');
        if (sel) sel.value = table;
      }
    } else {
      const ville = document.getElementById('modalVille')?.value;
      if (ville) {
        const inp = document.getElementById('delVille');
        if (inp) { inp.value = ville; this.checkDeliveryZone(ville); }
      }
    }
    this.updateInfoBar();
    this.closeModal();
    this.toast('✅ Informations mises à jour', 'info');
  }

  startSync() {
    setInterval(() => {
      const saved = localStorage.getItem('sf_plats');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (JSON.stringify(parsed) !== JSON.stringify(this.plats)) {
          this.plats = parsed;
          this.renderDishes();
        }
      }
      // Also sync zones
      const zones = localStorage.getItem('sf_zones');
      if (zones) this.deliveryZones = JSON.parse(zones);
    }, 3000);
  }

  catEmoji(cat) {
    const map = { burgers:'🍔', pizzas:'🍕', pates:'🍝', salades:'🥗', desserts:'🍰', boissons:'🥤' };
    return map[cat] || '🍽️';
  }

  fmt(cents) {
    return new Intl.NumberFormat('fr-FR').format(Math.round(cents / 100)) + ' FCFA';
  }

  toast(msg, type = 'success') {
    const c = document.getElementById('toastContainer');
    if (!c) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.3s'; }, 2800);
    setTimeout(() => el.remove(), 3200);
  }
}

const app = new StreetFoodClient();
window.app = app;