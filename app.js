// Simple SPA state with localStorage persistence
const storage = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }
};

const state = {
  currentUser: null,
  users: storage.get('users', []),
  rooms: storage.get('rooms', []),
  bookings: storage.get('bookings', []),
  reviews: storage.get('reviews', []),
  feedback: storage.get('feedback', []),
  complaints: storage.get('complaints', []),
  metrics: storage.get('metrics', { logins: [], payments: [], usersCount: 0 }),
  favorites: storage.get('favorites', {}),
  notifications: storage.get('notifications', [])
};

// Seed demo admin and rooms if not present
function seed() {
  if (!state.users.find(u => u.role === 'admin')) {
    state.users.push({ id: crypto.randomUUID(), username: 'admin', email: 'admin@example.com', password: 'admin123', role: 'admin' });
  }
  if (state.rooms.length === 0) {
    const sample = [
      ['Sea View Single', 'Mumbai', 'Single', 2200, 1, 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=400&h=300&fit=crop&auto=format', 'A cozy room with a stunning view of the Arabian Sea. Perfect for solo travelers seeking peace and inspiration.', ['WiFi', 'AC', 'Sea View']],
      ['City Center Double', 'Pune', 'Double', 2800, 2, 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=400&h=300&fit=crop&auto=format', 'Located in the heart of Pune, this room offers comfort and convenience for couples or business travelers.', ['WiFi', 'AC', 'TV', 'Parking']],
      ['Luxury Suite', 'Mumbai', 'Suite', 6500, 3, 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=400&h=300&fit=crop&auto=format', 'Experience ultimate luxury in our spacious suite, featuring a separate living area and premium amenities.', ['WiFi', 'AC', 'Mini Bar', 'Bathtub', 'Room Service']],
      ['Hill View Room', 'Nashik', 'Single', 1800, 1, 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=400&h=300&fit=crop&auto=format', 'Wake up to serene hill views in this peaceful room. An ideal getaway from the city hustle.', ['WiFi', 'Balcony', 'Parking']],
      ['Business Double', 'Nagpur', 'Double', 2500, 2, 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=400&h=300&fit=crop&auto=format', 'Designed for the modern professional, this room includes a dedicated workspace and high-speed internet.', ['WiFi', 'AC', 'Work Desk']],
      ['Royal Suite', 'Aurangabad', 'Suite', 5400, 3, 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=400&h=300&fit=crop&auto=format', 'Live like royalty in our grand suite, adorned with elegant decor and offering top-of-the-line services.', ['WiFi', 'AC', 'Room Service', 'Pool Access']]
    ];
    sample.forEach(([title, city, type, price, capacity, image, desc, amenities]) => {
      state.rooms.push({ id: crypto.randomUUID(), title, city, type, price, capacity, image, desc, amenities, createdAt: Date.now() });
    });
  }
  persist();
}

function persist() {
  storage.set('users', state.users);
  storage.set('rooms', state.rooms);
  storage.set('bookings', state.bookings);
  storage.set('reviews', state.reviews);
  storage.set('feedback', state.feedback);
  storage.set('complaints', state.complaints);
  storage.set('metrics', state.metrics);
  storage.set('favorites', state.favorites);
  storage.set('notifications', state.notifications);
}

// View handling
const views = {
  auth: document.getElementById('view-auth'),
  userInfo: document.getElementById('view-user-info'),
  booking: document.getElementById('view-booking'),
  admin: document.getElementById('view-admin')
};

function show(viewName) {
  Object.values(views).forEach(v => v.classList.add('hidden'));
  views[viewName].classList.remove('hidden');
}

// Tabs
document.querySelectorAll('.tab-button').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-button').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

// Gear menu & Notifications Panel
const gearButton = document.getElementById('gearButton');
const gearMenu = document.getElementById('gearMenu');
const notifButton = document.getElementById('notifButton');
const notifPanel = document.getElementById('notifPanel');
const notifList = document.getElementById('notifList');

gearButton.addEventListener('click', () => gearMenu.classList.toggle('hidden'));
notifButton?.addEventListener('click', () => {
  renderNotifications();
  notifPanel.classList.toggle('hidden');
});
document.addEventListener('click', (e) => {
  if (!gearMenu.contains(e.target) && e.target !== gearButton) gearMenu.classList.add('hidden');
  if (notifPanel && !notifPanel.contains(e.target) && e.target !== notifButton) notifPanel.classList.add('hidden');
});

// Gear menu actions
gearMenu.addEventListener('click', (e) => {
  const action = e.target.dataset.action;
  if (!action) return;
  if (action === 'logout') { 
    state.currentUser = null; 
    persist(); 
    updateCoinDisplay(); // Ensure coins are hidden on logout
    show('auth'); 
  }
  else if (action === 'theme') { document.documentElement.classList.toggle('theme-light'); }
  else if (action === 'profile') { openProfileModal(); }
  else if (action === 'settings') { openSettingsModal(); }
  else if (action === 'feedback') { openFeedbackModal(); }
  else if (action === 'complaint') { openComplaintModal(); }
});

// Auth
document.getElementById('loginForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const id = document.getElementById('loginIdentifier').value.trim().toLowerCase();
  const pass = document.getElementById('loginPassword').value;
  const isAdmin = document.getElementById('isAdminLogin').checked;
  const user = state.users.find(u => (u.email?.toLowerCase() === id || u.username?.toLowerCase() === id) && u.password === pass && (isAdmin ? u.role === 'admin' : true));
  if (!user) { return toast('Invalid credentials'); }
  state.currentUser = user;
  addLoginMetric();
  persist();
  pushNotif('Logged in successfully');
  
  // Update coins immediately upon login
  updateCoinDisplay();

  if (user.role === 'admin') { renderAdmin(); show('admin'); }
  else { show(user.profileCompleted ? 'booking' : 'userInfo'); }
});

document.getElementById('googleLogin').addEventListener('click', () => {
  const user = { id: crypto.randomUUID(), username: `google_user_${Math.floor(Math.random()*1000)}`, email: `user${Math.floor(Math.random()*10000)}@gmail.com`, password: null, role: 'user', profileCompleted: false };
  state.users.push(user);
  state.currentUser = user;
  state.metrics.usersCount += 1;
  addLoginMetric();
  persist();
  pushNotif('Signed in with Google');
  updateCoinDisplay(); // Show coins for google user
  show('userInfo');
});

document.getElementById('forgotPassword').addEventListener('click', () => {
  openModal('Reset password', `<div class="form-grid"><label>Email</label><input type="email" id="resetEmail" placeholder="name@example.com"/><button class="btn primary" id="resetBtn">Send reset link</button></div>`);
  document.getElementById('resetBtn').addEventListener('click', () => { toast('If the email exists, a reset link has been sent.'); closeModal(); });
});

document.getElementById('signupForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const username = document.getElementById('signupUsername').value.trim();
  const email = document.getElementById('signupEmail').value.trim().toLowerCase();
  const password = document.getElementById('signupPassword').value;
  if (state.users.some(u => u.email === email)) { return toast('Email already registered'); }
  const user = { id: crypto.randomUUID(), username, email, password, role: 'user', profileCompleted: false };
  state.users.push(user);
  state.currentUser = user;
  state.metrics.usersCount += 1;
  persist();
  pushNotif('Account created');
  updateCoinDisplay(); // Show coins
  show('userInfo');
});

// User info
document.getElementById('userInfoForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const profile = { name: document.getElementById('infoName').value.trim(), phone: document.getElementById('infoPhone').value.trim(), address: document.getElementById('infoAddress').value.trim(), city: document.getElementById('infoCity').value.trim(), stateName: document.getElementById('infoState').value.trim(), zip: document.getElementById('infoZip').value.trim() };
  const idx = state.users.findIndex(u => u.id === state.currentUser.id);
  state.users[idx].profile = profile;
  state.users[idx].profileCompleted = true;
  state.currentUser = state.users[idx];
  persist();
  renderBooking();
  show('booking');
});

// Booking filters and list
['filterSearch', 'filterCity','filterType','filterMin','filterMax','filterCheckIn','filterCheckOut','filterGuests','filterSort'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('input', renderRooms);
});
document.getElementById('searchButton').addEventListener('click', renderRooms);

// HELPER: Display Coins
function updateCoinDisplay() {
  const el = document.getElementById('coinBalance');
  if (!el) return;
  // ONLY show if we have a current user AND their role is 'user'
  if (state.currentUser && state.currentUser.role === 'user') {
    el.classList.remove('hidden');
    const points = state.currentUser.points || 0;
    // Update the text inside the span
    el.innerHTML = `<span style="font-size: 1.2rem;">🪙</span><span>${points} Coins</span>`;
  } else {
    // If Admin, or Not Logged In -> Hide it
    el.classList.add('hidden');
  }
}

function renderBooking() {
  renderRooms();
  renderMyBookings();
  renderFavorites();
  updateCoinDisplay();
}

function isRoomAvailable(roomId, checkIn, checkOut) {
    if (!checkIn || !checkOut) return true;
    const start = new Date(checkIn).getTime();
    const end = new Date(checkOut).getTime();
    if (start >= end) return false;

    const bookingsForRoom = state.bookings.filter(b => b.roomId === roomId && b.status !== 'cancelled');
    for (const booking of bookingsForRoom) {
        const bookingStart = new Date(booking.checkIn).getTime();
        const bookingEnd = new Date(booking.checkOut).getTime();
        if (start < bookingEnd && end > bookingStart) {
            return false;
        }
    }
    return true;
}

function roomMatchesFilters(room) {
  const searchTerm = document.getElementById('filterSearch').value.toLowerCase();
  const city = document.getElementById('filterCity').value;
  const type = document.getElementById('filterType').value;
  const min = parseInt(document.getElementById('filterMin').value || '0', 10);
  const max = parseInt(document.getElementById('filterMax').value || '9999999', 10);
  const guests = parseInt(document.getElementById('filterGuests')?.value || '1', 10);

  const matchesSearch = !searchTerm || room.title.toLowerCase().includes(searchTerm) || room.desc.toLowerCase().includes(searchTerm);
  return matchesSearch && (!city || room.city === city) && (!type || room.type === type) && room.price >= min && room.price <= max && (!room.capacity || guests <= room.capacity);
}

function getAverageRating(roomId) {
    const roomReviews = state.reviews.filter(r => r.roomId === roomId);
    if (roomReviews.length === 0) return { avg: '—', count: 0 };
    const sum = roomReviews.reduce((acc, r) => acc + r.rating, 0);
    return {
        avg: (sum / roomReviews.length).toFixed(1),
        count: roomReviews.length
    };
}

function renderRooms() {
  const grid = document.getElementById('roomsGrid');
  grid.innerHTML = '';
  let rooms = state.rooms.filter(roomMatchesFilters);
  const sort = document.getElementById('filterSort')?.value;
  if (sort === 'price-asc') rooms.sort((a,b)=>a.price-b.price);
  if (sort === 'price-desc') rooms.sort((a,b)=>b.price-a.price);
  if (sort === 'rating-desc') rooms.sort((a, b) => getAverageRating(b.id).avg - getAverageRating(a.id).avg);
  if (sort === 'newest') rooms.sort((a,b)=> (b.createdAt||0) - (a.createdAt||0));

  if (rooms.length === 0) { grid.innerHTML = '<div class="muted">No rooms found with selected filters.</div>'; return; }

  const checkIn = document.getElementById('filterCheckIn').value;
  const checkOut = document.getElementById('filterCheckOut').value;
  const favSet = new Set(state.favorites[state.currentUser?.id] || []);

  rooms.forEach(room => {
    const { avg, count } = getAverageRating(room.id);
    const available = isRoomAvailable(room.id, checkIn, checkOut);
    const div = document.createElement('div');
    div.className = 'card';
    div.innerHTML = `
      <img src="${room.image}" alt="${room.title}" class="room-image" onerror="this.style.display='none';">
      <h4>${room.title}</h4>
      <div class="muted">${room.city} · ${room.type} · ${room.capacity ? `${room.capacity} guests` : ''}</div>
      <div class="price">₹${room.price} / night</div>
      <div class="muted">Rating: ${avg} (${count} reviews)</div>
      ${!available ? '<div class="danger" style="font-weight:600;">Not available for selected dates</div>' : ''}
      <div class="form-actions">
        <button class="btn" data-details>Details</button>
        <button class="btn primary" data-book ${!available ? 'disabled' : ''}>Book Now</button>
        <button class="btn" data-fav>${favSet.has(room.id) ? '★ Favorited' : '☆ Favorite'}</button>
      </div>
    `;
    div.addEventListener('mousemove', (e) => {
      const r = div.getBoundingClientRect(); const x = e.clientX - r.left; const y = e.clientY - r.top;
      const rx = ((y / r.height) - 0.5) * -8; const ry = ((x / r.width) - 0.5) * 8;
      div.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(6px)`;
    });
    div.addEventListener('mouseleave', () => { div.style.transform = ''; });

    div.querySelector('[data-book]').addEventListener('click', () => openPaymentModal(room));
    div.querySelector('[data-details]').addEventListener('click', () => openRoomDetailsModal(room));
    div.querySelector('[data-fav]').addEventListener('click', (btnEvt) => toggleFavorite(room.id, btnEvt.target));
    grid.appendChild(div);
  });
}

function openRoomDetailsModal(room) {
    const checkIn = document.getElementById('filterCheckIn').value;
    const checkOut = document.getElementById('filterCheckOut').value;
    const available = isRoomAvailable(room.id, checkIn, checkOut);
    const { avg, count } = getAverageRating(room.id);
    const amenitiesHTML = (room.amenities || []).map(a => `<li>${a}</li>`).join('');
    const reviews = state.reviews.filter(r => r.roomId === room.id);
    const reviewsHTML = reviews.length > 0
        ? reviews.map(review => {
            const user = state.users.find(u => u.id === review.userId);
            return `<div class="list-item">
                <div><strong>${user?.username || 'Anonymous'}</strong> · <span class="muted">${'★'.repeat(review.rating)}${'☆'.repeat(5-review.rating)}</span></div>
                <div>${review.text}</div>
            </div>`;
        }).join('')
        : '<div class="muted">No reviews yet.</div>';

    openModal(`Details: ${room.title}`, `
        <img src="${room.image}" alt="${room.title}" class="details-image"/>
        <h4>${room.title} - ${room.city}</h4>
        <div class="price">₹${room.price} / night · ${room.capacity} Guests</div>
        <p>${room.desc}</p>
        <div><strong>Amenities:</strong> <ul class="amenities">${amenitiesHTML}</ul></div>
        <hr/>
        <div><strong>Reviews (${count})</strong> <button class="btn" id="rateRoomBtn" style="float: right;">Rate & Review</button></div>
        <div class="reviews-list">${reviewsHTML}</div>
        <hr/>
        <div class="form-actions">
          <button class="btn primary" id="bookFromModal" ${!available ? 'disabled' : ''}>Book Now</button>
        </div>
        ${!available ? '<div class="danger" style="font-weight:600; text-align: right;">Not available for selected dates</div>' : ''}
    `);

    document.getElementById('rateRoomBtn').addEventListener('click', () => { closeModal(); openRatingModal(room); });
    document.getElementById('bookFromModal').addEventListener('click', () => { closeModal(); openPaymentModal(room); });
}


function toggleFavorite(roomId, btnEl) {
  const uid = state.currentUser?.id; if (!uid) return;
  const set = new Set(state.favorites[uid] || []);
  if (set.has(roomId)) set.delete(roomId); else set.add(roomId);
  state.favorites[uid] = Array.from(set);
  persist();
  btnEl.textContent = set.has(roomId) ? '★ Favorited' : '☆ Favorite';
  renderFavorites();
}

function renderFavorites() {
  const list = document.getElementById('favoritesList'); if (!list) return;
  list.innerHTML = '';
  const ids = new Set(state.favorites[state.currentUser?.id] || []);
  if (ids.size === 0) { list.innerHTML = '<div class="muted">No favorites yet.</div>'; return; }
  Array.from(ids).forEach(id => {
    const room = state.rooms.find(r=>r.id===id); if (!room) return;
    const item = document.createElement('div');
    item.className = 'list-item';
    item.innerHTML = `<div><strong>${room.title}</strong> · ${room.city}</div>
      <div>₹${room.price} · ${room.capacity||''} guests</div>
      <div class="form-actions"><button class="btn primary" data-book>Book</button><button class="btn danger" data-unfav>Remove</button></div>`;
    item.querySelector('[data-book]').addEventListener('click', () => openPaymentModal(room));
    item.querySelector('[data-unfav]').addEventListener('click', () => { toggleFavorite(room.id, { textContent: '' }); });
    list.appendChild(item);
  });
}

function renderMyBookings() {
  const list = document.getElementById('bookingsList');
  list.innerHTML = '';
  const my = state.bookings.filter(b => b.userId === state.currentUser?.id);
  if (my.length === 0) { list.innerHTML = '<div class="muted">No bookings yet.</div>'; return; }
  my.forEach(b => {
    const room = state.rooms.find(r => r.id === b.roomId);
    const item = document.createElement('div');
    item.className = 'list-item';
    item.innerHTML = `
      <div><strong>${room?.title || 'Room'}</strong> · <span class="muted">${room?.city} · ${room?.type}</span></div>
      <div>Booked: <strong>${b.checkIn} to ${b.checkOut}</strong></div>
      <div>Paid: <strong>₹${b.amount}</strong> · <span class="muted">${new Date(b.createdAt).toLocaleString()}</span></div>
      <div class="form-actions">
        <button class="btn" data-receipt>View Receipt</button>
        <button class="btn danger" data-cancel ${b.status === 'cancelled' ? 'disabled' : ''}>${b.status === 'cancelled' ? 'Cancelled' : 'Cancel Booking'}</button>
      </div>
    `;
    item.querySelector('[data-receipt]').addEventListener('click', () => openReceiptModal(b));
    const cancelBtn = item.querySelector('[data-cancel]');
    if (cancelBtn && b.status !== 'cancelled') {
      cancelBtn.addEventListener('click', () => cancelBooking(b.id));
    }
    list.appendChild(item);
  });
}

// === PAYMENTS & LOYALTY LOGIC (UPDATED WITH DATE EDITOR) ===
function openPaymentModal(room) {
  // 1. Get initial dates from filters (or default to today & tomorrow)
  let checkInVal = document.getElementById('filterCheckIn').value;
  let checkOutVal = document.getElementById('filterCheckOut').value;

  if (!checkInVal) checkInVal = new Date().toISOString().split('T')[0];
  if (!checkOutVal) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      checkOutVal = tomorrow.toISOString().split('T')[0];
  }

  // Helper to calculate cost based on dates
  function calculateCost(start, end) {
      const s = new Date(start);
      const e = new Date(end);
      if (s >= e) return { valid: false, nights: 0, total: 0 };
      
      const diffTime = Math.abs(e - s);
      const nights = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
      return { valid: true, nights: nights, total: room.price * nights };
  }

  // Initial Calculation
  let { nights, total, valid } = calculateCost(checkInVal, checkOutVal);
  const userPoints = state.currentUser.points || 0;

  openModal('Payment & Loyalty', `
    <div class="form-grid">
      <div class="card" style="display:flex; gap:10px; align-items:center;">
         <img src="${room.image}" style="width:60px; height:60px; object-fit:cover; border-radius:8px;">
         <div>
           <h4 style="margin:0">${room.title}</h4>
           <div id="priceBreakdown" class="price">₹${room.price} x ${nights} nights = ₹${total}</div>
         </div>
      </div>
      
      <div class="form-grid two-col">
        <div><label>Check-in</label><input type="date" id="payCheckIn" value="${checkInVal}"/></div>
        <div><label>Check-out</label><input type="date" id="payCheckOut" value="${checkOutVal}"/></div>
      </div>
      
      <div style="background: rgba(255,215,0,0.1); padding: 10px; border-radius: 8px; border: 1px solid rgba(255,215,0,0.3);">
        <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="color: #ffd700; font-weight:600;">💎 Wallet: ${userPoints} Coins</span>
            ${userPoints > 0 ? `<label class="switch" style="transform:scale(0.8)"><input type="checkbox" id="usePoints"><span class="slider"></span></label>` : ''}
        </div>
        <div id="discountMsg" class="hidden" style="color: #34d399; font-size: 13px;"></div>
      </div>

      <hr/>
      <div><label>Pay with</label><select id="payMethod"><option value="qr">Online Scanner (UPI/QR)</option><option value="card">Credit/Debit Card</option></select></div>
      <div id="payContent"></div>
      
      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:10px;">
        <div style="font-size:18px; font-weight:bold;">Total: ₹<span id="finalAmount">${total}</span></div>
        <button class="btn primary" id="payNow">Pay & Book</button>
      </div>
    </div>
  `);

  // --- LOGIC TO HANDLE UPDATES ---
  const inEl = document.getElementById('payCheckIn');
  const outEl = document.getElementById('payCheckOut');
  const breakdownEl = document.getElementById('priceBreakdown');
  const finalEl = document.getElementById('finalAmount');
  const usePointsCheckbox = document.getElementById('usePoints');
  const discountMsg = document.getElementById('discountMsg');
  const payBtn = document.getElementById('payNow');
  
  // Render Payment Method (QR or Card)
  const payContent = document.getElementById('payContent');
  const methodEl = document.getElementById('payMethod');
  function renderPayContent() {
    payContent.innerHTML = methodEl.value === 'qr'
      ? `<div class="card" style="text-align:center">Scan QR to pay<br/><img alt="QR" src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=HOTEL-${room.id}-${Date.now()}"/></div>`
      : `<div class="form-grid"><label>Card Number</label><input placeholder="1234..."/><div class="form-grid two-col"><div><label>Expiry</label><input placeholder="MM/YY"/></div><div><label>CVV</label><input placeholder="123"/></div></div><label>Name</label><input placeholder="Full Name"/></div>`;
  }
  methodEl.addEventListener('change', renderPayContent);
  renderPayContent();

  // Function to Recalculate Totals when dates/checkbox change
  function updateTotals() {
      const calc = calculateCost(inEl.value, outEl.value);
      
      if (!calc.valid) {
          breakdownEl.textContent = "Invalid Dates (Check-out must be after Check-in)";
          finalEl.textContent = "---";
          payBtn.disabled = true;
          return;
      }
      payBtn.disabled = false;

      let currentTotal = calc.total;
      let pointsToUse = 0;
      let maxDiscount = Math.min(userPoints, currentTotal * 0.5); // Max 50% discount

      // Update Top Text
      breakdownEl.textContent = `₹${room.price} x ${calc.nights} nights = ₹${calc.total}`;

      // Calculate Discount if Checkbox is checked
      if (usePointsCheckbox && usePointsCheckbox.checked) {
          currentTotal = currentTotal - maxDiscount;
          pointsToUse = maxDiscount;
          discountMsg.textContent = `Using points for ₹${maxDiscount} off!`;
          discountMsg.classList.remove('hidden');
      } else {
          if(discountMsg) discountMsg.classList.add('hidden');
      }

      finalEl.textContent = currentTotal;
  }

  // Add Event Listeners so math updates instantly
  inEl.addEventListener('change', updateTotals);
  outEl.addEventListener('change', updateTotals);
  if (usePointsCheckbox) usePointsCheckbox.addEventListener('change', updateTotals);


  // --- PAY BUTTON CLICK ---
  payBtn.addEventListener('click', () => {
    const finalCheckIn = inEl.value;
    const finalCheckOut = outEl.value;

    // Validation
    if (!finalCheckIn || !finalCheckOut) { toast('Please select dates.'); return; }
    if (!isRoomAvailable(room.id, finalCheckIn, finalCheckOut)) { toast('Room not available for these dates.'); return; }

    const calc = calculateCost(finalCheckIn, finalCheckOut);
    let finalTotal = calc.total;
    let pointsUsed = 0;
    
    if (usePointsCheckbox && usePointsCheckbox.checked) {
        const maxDiscount = Math.min(userPoints, finalTotal * 0.5);
        finalTotal -= maxDiscount;
        pointsUsed = maxDiscount;
    }

    const pointsEarned = Math.floor(finalTotal * 0.1); // 10% cashback

    // Update User Wallet
    const userIdx = state.users.findIndex(u => u.id === state.currentUser.id);
    state.users[userIdx].points = (state.users[userIdx].points || 0) - pointsUsed + pointsEarned;
    state.currentUser = state.users[userIdx]; 

    // Create Booking
    const booking = { 
        id: crypto.randomUUID(), 
        userId: state.currentUser.id, 
        roomId: room.id, 
        amount: finalTotal, 
        checkIn: finalCheckIn, 
        checkOut: finalCheckOut, 
        createdAt: Date.now(), 
        status: 'booked',
        pointsEarned: pointsEarned,
        pointsUsed: pointsUsed
    };

    state.bookings.push(booking);
    state.metrics.payments.push({ ts: Date.now(), amount: finalTotal });
    
    persist();
    closeModal();
    renderBooking(); 
    pushNotif(`Booked! Earned ${pointsEarned} Coins 💎`);
    toast(`Booked! Wallet Balance: ${state.currentUser.points}`);
    
    if (state.currentUser.role === 'admin') renderAdmin();
  });
}

function cancelBooking(bookingId) {
  const idx = state.bookings.findIndex(b => b.id === bookingId);
  if (idx === -1) return;

  const booking = state.bookings[idx];
  state.bookings[idx].status = 'cancelled';

  // --- COIN REVERSAL LOGIC ---
  const userIdx = state.users.findIndex(u => u.id === state.currentUser.id);
  if (userIdx !== -1) {
      let currentPoints = state.users[userIdx].points || 0;
      
      const earned = booking.pointsEarned || 0;
      currentPoints = currentPoints - earned;

      const used = booking.pointsUsed || 0;
      currentPoints = currentPoints + used;

      if (currentPoints < 0) currentPoints = 0;

      state.users[userIdx].points = currentPoints;
      state.currentUser = state.users[userIdx];
      
      toast(`Refunding... Removed ${earned} earned coins.`);
  }

  persist();
  renderMyBookings();
  updateCoinDisplay(); 
  pushNotif('Booking cancelled. Points adjusted.');
}

function openReceiptModal(b) {
  const room = state.rooms.find(r => r.id === b.roomId);
  openModal('Payment Receipt', `
    <div class="list-item">
      <div><strong>${room?.title}</strong> · ${room?.city}</div>
      <div>Booked from <strong>${b.checkIn}</strong> to <strong>${b.checkOut}</strong></div>
      <div>Amount: <strong>₹${b.amount}</strong></div>
      <div>Status: <strong>${b.status}</strong></div>
      <div>Date: ${new Date(b.createdAt).toLocaleString()}</div>
      <button class="btn" onclick="window.print()">Print</button>
    </div>
  `);
}

function openRatingModal(room) {
  openModal('Rate and Review this room', `
    <label>Your Rating</label>
    <div class="rating" id="ratingStars"></div>
    <label>Your Review</label>
    <textarea id="reviewText" rows="3" placeholder="Share your experience..."></textarea>
    <button class="btn primary" id="submitRating" disabled>Submit</button>
  `);
  const hasBooked = state.bookings.some(b => b.userId === state.currentUser?.id && b.roomId === room.id && b.status !== 'cancelled');
  if (!hasBooked) {
    document.getElementById('modalBody').insertAdjacentHTML('afterbegin', '<div class="muted">You can review a room only after booking it.</div>');
  }
  const stars = document.getElementById('ratingStars');
  let currentRating = 0;
  for (let i = 1; i <= 5; i++) {
    const s = document.createElement('span'); s.className = 'star'; s.textContent = '★';
    s.addEventListener('click', () => {
      currentRating = i;
      Array.from(stars.children).forEach((c, idx) => c.classList.toggle('active', idx < i));
      document.getElementById('submitRating').disabled = currentRating === 0;
    });
    stars.appendChild(s);
  }
  document.getElementById('submitRating').addEventListener('click', () => {
    if (!hasBooked) { toast('Please book this room before submitting a review.'); return; }
    const text = document.getElementById('reviewText').value.trim();
    if (!text) { toast('Please write a review.'); return; }

    const newReview = { id: crypto.randomUUID(), userId: state.currentUser.id, roomId: room.id, rating: currentRating, text, ts: Date.now() };
    state.reviews.push(newReview);
    persist();
    closeModal();
    renderRooms();
    toast('Thanks for your review!');
  });
}

// Admin
function renderAdmin() {
  const list = document.getElementById('adminRooms');
  list.innerHTML = '';
  state.rooms.forEach(room => {
    const item = document.createElement('div'); item.className = 'list-item';
    item.innerHTML = `<div><strong>${room.title}</strong> · ${room.city}</div><div>₹${room.price} · ${room.capacity || 1} guests</div><div class="form-actions"><button class="btn" data-edit>Edit</button><button class="btn danger" data-remove>Remove</button></div>`;
    item.querySelector('[data-remove]')?.addEventListener('click', () => { state.rooms = state.rooms.filter(r => r.id !== room.id); persist(); renderAdmin(); });
    item.querySelector('[data-edit]')?.addEventListener('click', () => openEditRoomModal(room));
    list.appendChild(item);
  });
  updateStats();
  drawBookingsChart();
  drawPaymentsChart();
  renderAdminFeedback();
  renderAdminComplaints();
  renderAdminUsers();
  document.getElementById('exportCsvBtn')?.addEventListener('click', exportBookingsCsv);
  hookAdminNotifForm();
  
  // ENSURE COINS ARE HIDDEN FOR ADMIN
  updateCoinDisplay();
}
document.getElementById('createRoomForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const title = document.getElementById('roomTitle').value.trim();
  const city = document.getElementById('roomCity').value.trim();
  const type = document.getElementById('roomType').value;
  const price = parseInt(document.getElementById('roomPrice').value, 10);
  const capacity = parseInt(document.getElementById('roomCapacity').value || '1', 10);
  const desc = document.getElementById('roomDesc').value;
  const image = document.getElementById('roomImage')?.value || '';
  state.rooms.push({ id: crypto.randomUUID(), title, city, type, price, capacity, image, desc, amenities: ['WiFi', 'AC'], createdAt: Date.now() });
  persist();
  e.target.reset();
  renderAdmin();
  toast('Room added');
});

function openEditRoomModal(room) {
  openModal('Edit Room', `
    <div class="form-grid">
      <label>Title</label><input id="editTitle" value="${room.title}"/>
      <div class="form-grid two-col">
        <div><label>City</label><input id="editCity" value="${room.city}"/></div>
        <div><label>Type</label><select id="editType"><option ${room.type==='Single'?'selected':''}>Single</option><option ${room.type==='Double'?'selected':''}>Double</option><option ${room.type==='Suite'?'selected':''}>Suite</option></select></div>
      </div>
      <label>Price</label><input id="editPrice" type="number" value="${room.price}"/>
      <label>Capacity</label><input id="editCapacity" type="number" value="${room.capacity||1}"/>
      <label>Image URL</label><input id="editImage" type="url" value="${room.image||''}" placeholder="https://..."/>
      <label>Description</label><textarea id="editDesc">${room.desc||''}</textarea>
      <button class="btn primary" id="saveRoom">Save</button>
    </div>
  `);
  document.getElementById('saveRoom').addEventListener('click', () => {
    room.title = document.getElementById('editTitle').value.trim();
    room.city = document.getElementById('editCity').value.trim();
    room.type = document.getElementById('editType').value;
    room.price = parseInt(document.getElementById('editPrice').value, 10);
    room.capacity = parseInt(document.getElementById('editCapacity').value || '1', 10);
    room.image = document.getElementById('editImage').value.trim();
    room.desc = document.getElementById('editDesc').value;
    persist(); closeModal(); renderAdmin();
  });
}

function openFeedbackModal() {
  openModal('Send Feedback', `
    <label>How was your experience?</label>
    <textarea id="feedbackText" rows="4" placeholder="We'd love to hear your thoughts..."></textarea>
    <button class="btn primary" id="submitFeedback">Send Feedback</button>
  `);
  document.getElementById('submitFeedback').addEventListener('click', () => {
    const text = document.getElementById('feedbackText').value.trim();
    if (!text) return toast('Please enter some text');
    state.feedback.push({ id: crypto.randomUUID(), userId: state.currentUser.id, text, ts: Date.now() });
    persist();
    closeModal();
    toast('Thank you for your feedback!');
  });
}

function openComplaintModal() {
  openModal('Raise a Complaint', `
    <label>Describe the issue</label>
    <textarea id="complaintText" rows="4" placeholder="What went wrong?"></textarea>
    <button class="btn danger" id="submitComplaint">Submit Complaint</button>
  `);
  document.getElementById('submitComplaint').addEventListener('click', () => {
    const text = document.getElementById('complaintText').value.trim();
    if (!text) return toast('Please enter details');
    state.complaints.push({ id: crypto.randomUUID(), userId: state.currentUser.id, text, status: 'open', ts: Date.now() });
    persist();
    closeModal();
    toast('Complaint submitted. We will look into it.');
  });
}

function renderAdminFeedback() {
    const list = document.getElementById('adminFeedback');
    list.innerHTML = state.feedback.length ? '' : '<div class="muted">No feedback yet.</div>';
    state.feedback.forEach(f => {
        const u = state.users.find(u => u.id === f.userId);
        list.innerHTML += `<div class="list-item"><div><strong>${u?.username||'User'}</strong>: ${f.text}</div><div class="muted">${new Date(f.ts).toLocaleDateString()}</div></div>`;
    });
}

function renderAdminComplaints() {
    const list = document.getElementById('adminComplaints');
    list.innerHTML = state.complaints.length ? '' : '<div class="muted">No complaints.</div>';
    state.complaints.forEach(c => {
        const u = state.users.find(u => u.id === c.userId);
        list.innerHTML += `<div class="list-item">
            <div><strong>${u?.username||'User'}</strong>: ${c.text}</div>
            <div class="muted">Status: ${c.status}</div>
        </div>`;
    });
}

function openReplyModal(kind, record) { /* Placeholder for future logic */ }
function renderAdminUsers() { 
    const list = document.getElementById('adminUsers');
    list.innerHTML = state.users.length ? '' : '<div class="muted">No users.</div>';
    state.users.forEach(u => {
        list.innerHTML += `<div class="list-item">
            <div><strong>${u.username}</strong> (${u.role})</div>
            <div class="muted">${u.email}</div>
        </div>`;
    });
}
function addLoginMetric() { state.metrics.logins.push(Date.now()); }

function updateStats() {
    document.getElementById('statLogins').textContent = state.metrics.logins.length.toString();
    const booked = state.bookings.filter(b => b.status === 'booked');
    document.getElementById('statBookings').textContent = booked.length.toString();
    const revenue = state.metrics.payments.reduce((s, p) => s + (p.amount || 0), 0);
    document.getElementById('statRevenue').textContent = `₹${revenue}`;
    document.getElementById('statUsers').textContent = (state.metrics.usersCount || state.users.filter(u => u.role === 'user').length).toString();
}

function drawBookingsChart() {
  const canvas = document.getElementById('bookingsChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const width = canvas.width = canvas.clientWidth;
  const height = canvas.height = canvas.clientHeight;
  ctx.clearRect(0,0,width,height);
  const now = Date.now();
  const day = 24*60*60*1000;
  const points = Array(30).fill(0);
  state.bookings.forEach(b => {
    const daysAgo = Math.floor((now - b.createdAt) / day);
    if (daysAgo < 30) points[29 - daysAgo]++;
  });

  const max = Math.max(1, ...points);
  const stepX = width / (points.length - 1);
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim();
  ctx.lineWidth = 2;
  ctx.beginPath();
  points.forEach((p, i) => {
    const x = i * stepX;
    const y = height - (p / max) * (height - 10) - 5;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, 'rgba(91,140,255,0.35)');
  grad.addColorStop(1, 'rgba(91,140,255,0.0)');
  ctx.lineTo(width, height); ctx.lineTo(0, height); ctx.closePath();
  ctx.fillStyle = grad; ctx.fill();
}

function drawPaymentsChart() {
  const canvas = document.getElementById('paymentsChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const width = canvas.width = canvas.clientWidth;
  const height = canvas.height = canvas.clientHeight;
  ctx.clearRect(0,0,width,height);
  const now = Date.now();
  const day = 24*60*60*1000;
  const points = Array(30).fill(0);

  state.metrics.payments.forEach(p => {
    const daysAgo = Math.floor((now - p.ts) / day);
    if (daysAgo < 30) {
      points[29 - daysAgo] += p.amount;
    }
  });

  const max = Math.max(1, ...points);
  const stepX = width / (points.length - 1);
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
  ctx.lineWidth = 2;
  ctx.beginPath();
  points.forEach((p, i) => {
    const x = i * stepX;
    const y = height - (p / max) * (height - 10) - 5;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, 'rgba(34, 211, 238, 0.35)');
  grad.addColorStop(1, 'rgba(34, 211, 238, 0.0)');
  ctx.lineTo(width, height); ctx.lineTo(0, height); ctx.closePath();
  ctx.fillStyle = grad; ctx.fill();
}

function exportBookingsCsv() { /* ... */ }
function openProfileModal() { /* ... */ }
function openSettingsModal() { /* ... */ }
const modal = document.getElementById('modal'); const modalBody = document.getElementById('modalBody'); const modalTitle = document.getElementById('modalTitle');
document.getElementById('modalClose').addEventListener('click', closeModal); modal.querySelector('.modal-backdrop').addEventListener('click', closeModal);
function openModal(title, bodyHtml) { modalTitle.textContent = title; modalBody.innerHTML = bodyHtml; modal.classList.remove('hidden'); }
function closeModal() { modal.classList.add('hidden'); modalBody.innerHTML = ''; }
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }
function pushNotif(text) { state.notifications.unshift({ id: crypto.randomUUID(), text, ts: Date.now(), read: false }); persist(); if (!notifPanel?.classList.contains('hidden')) renderNotifications(); }
function renderNotifications() { /* ... */ }
function hookAdminNotifForm() { /* ... */ }

// Init
seed();
if (state.currentUser) {
  // Ensure coins are correctly displayed/hidden on reload based on role
  updateCoinDisplay();
  
  if (state.currentUser.role === 'admin') { renderAdmin(); show('admin'); }
  else {
      if (state.currentUser.profileCompleted) { renderBooking(); show('booking'); }
      else { show('userInfo'); }
  }
} else {
    // Not logged in? Make sure coins are hidden
    updateCoinDisplay();
    show('auth');
}

const orbs = document.querySelectorAll('.orb');
if (orbs.length) { document.addEventListener('mousemove', (e) => { const rx = (e.clientX / window.innerWidth) - 0.5; const ry = (e.clientY / window.innerHeight) - 0.5; orbs.forEach((o, i) => { const depth = (i + 1) * 14; o.style.transform = `translate3d(${rx * depth}px, ${ry * depth}px, 0)`; }); }); }

const origSet = persist;
persist = function patchedPersist() {
  storage.set('users', state.users);
  storage.set('rooms', state.rooms);
  storage.set('bookings', state.bookings);
  storage.set('reviews', state.reviews);
  storage.set('feedback', state.feedback);
  storage.set('complaints', state.complaints);
  storage.set('metrics', state.metrics);
  storage.set('favorites', state.favorites);
  storage.set('notifications', state.notifications);
  storage.set('lastUserId', state.currentUser?.id || null);
};

// --- SMART CHATBOT LOGIC (AI-LIKE) ---
const chatWidget = document.getElementById('chatWidget');
const chatToggle = document.getElementById('chatToggle');
const closeChat = document.getElementById('closeChat');
const chatInput = document.getElementById('chatInput');
const sendChat = document.getElementById('sendChat');
const chatMsgs = document.getElementById('chatMessages');

if (chatToggle) {
    chatToggle.addEventListener('click', () => {
        chatWidget.classList.remove('hidden');
        // If chat is empty, send a welcome message
        if (chatMsgs.children.length === 0) {
            setTimeout(() => addMsg(`Hello ${state.currentUser?.profile?.name || 'there'}! 👋\nI can help you with:\n1. Check my coins/balance\n2. My bookings\n3. Room prices\n4. Cancellation policy`, 'bot'), 500);
        }
    });
    
    closeChat.addEventListener('click', () => chatWidget.classList.add('hidden'));

    function addMsg(text, sender) {
      const div = document.createElement('div');
      div.className = `msg ${sender}`;
      // Allow new lines in messages
      div.innerText = text; 
      chatMsgs.appendChild(div);
      chatMsgs.scrollTop = chatMsgs.scrollHeight;
    }

    // This function acts as the "Brain" of the bot
    function generateSmartResponse(text) {
        const lower = text.toLowerCase();
        const user = state.currentUser;

        // 1. GREETINGS
        if (lower.match(/hi|hello|hey/)) {
            return `Hi ${user?.profile?.name || 'Guest'}! How can I help you book a hotel today?`;
        }

        // 2. COINS / LOYALTY CHECK (Real Data)
        if (lower.includes('coin') || lower.includes('points') || lower.includes('balance') || lower.includes('wallet')) {
            if (!user) return "Please login to check your coin balance.";
            return `💎 You currently have **${user.points || 0} Coins** in your wallet.\nYou can use them to get discounts on checkout!`;
        }

        // 3. BOOKING STATUS (Real Data)
        if (lower.includes('my booking') || lower.includes('status') || lower.includes('reservation')) {
            if (!user) return "Please login to see your bookings.";
            
            const myBookings = state.bookings.filter(b => b.userId === user.id && b.status === 'booked');
            if (myBookings.length === 0) return "You don't have any active bookings right now.";
            
            // Get details of the first upcoming booking
            const lastBook = myBookings[myBookings.length - 1]; 
            const room = state.rooms.find(r => r.id === lastBook.roomId);
            return `You have ${myBookings.length} active booking(s).\nMost recent: ${room?.title} in ${room?.city}.\nCheck-in: ${lastBook.checkIn}.`;
        }

        // 4. PRICES (Real Data)
        if (lower.includes('price') || lower.includes('cost') || lower.includes('rate')) {
            // Find lowest and highest price from actual rooms
            const prices = state.rooms.map(r => r.price);
            const min = Math.min(...prices);
            const max = Math.max(...prices);
            return `We have rooms starting from ₹${min} up to ₹${max} per night.`;
        }

        // 5. CANCELLATION / REFUND
        if (lower.includes('cancel') || lower.includes('refund')) {
            return "You can cancel any booking from the 'My Bookings' section.\n\n✅ If you cancel, your earned coins will be removed, and any coins you used will be refunded to your wallet.";
        }

        // 6. LOCATION / CITIES (Real Data)
        if (lower.includes('where') || lower.includes('location') || lower.includes('city') || lower.includes('cities')) {
            // Get unique cities from room list
            const cities = [...new Set(state.rooms.map(r => r.city))].join(', ');
            return `We currently have hotels available in: ${cities}.`;
        }

        // 7. CONTACT / SUPPORT
        if (lower.includes('call') || lower.includes('contact') || lower.includes('phone') || lower.includes('email')) {
            return "📞 Support: +91-999-888-7777\n📧 Email: support@hotelbooking.com\nWe are available 24/7!";
        }

        // 8. LOGIN HELP
        if (lower.includes('login') || lower.includes('sign up')) {
            return "You can login or sign up using the tabs on the home screen. We also support Google Login!";
        }

        // DEFAULT FALLBACK
        return "I'm not sure about that. Try asking about 'coins', 'bookings', 'prices', or 'cancellation'.";
    }

    sendChat.addEventListener('click', () => {
      const text = chatInput.value.trim();
      if (!text) return;
      
      // 1. Show User Message
      addMsg(text, 'user');
      chatInput.value = '';

      // 2. Simulate "Thinking" delay (makes it feel like AI)
      const typingDiv = document.createElement('div');
      typingDiv.className = 'msg bot';
      typingDiv.innerText = '...';
      chatMsgs.appendChild(typingDiv);
      chatMsgs.scrollTop = chatMsgs.scrollHeight;

      setTimeout(() => {
          // Remove typing indicator
          typingDiv.remove();
          
          // Generate Smart Response
          const reply = generateSmartResponse(text);
          addMsg(reply, 'bot');
      }, 800); // 0.8 second delay
    });

    chatInput.addEventListener('keypress', (e) => { if(e.key === 'Enter') sendChat.click(); });
}