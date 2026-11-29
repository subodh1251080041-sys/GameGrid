const state = {
    token: localStorage.getItem('gg_token') || '',
    user: null,
    games: [],
    cart: JSON.parse(localStorage.getItem('gg_cart') || '[]'),
    selectedGenre: 'ALL',
    authMode: 'login'
};

const fmtInr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

async function api(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (state.token) headers['X-Session-Token'] = state.token;
    const res = await fetch(path, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
}

function toast(msg, type = 'success') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    document.getElementById('toastContainer').appendChild(el);
    setTimeout(() => el.remove(), 3500);
}

async function init() {
    await checkHealth();
    await loadCoupons();
    if (state.token) {
        try {
            const data = await api('/api/me');
            state.user = data.user;
        } catch {
            state.token = '';
            localStorage.removeItem('gg_token');
        }
    }
    syncHeader();
    await loadGames();
}

async function checkHealth() {
    const pill = document.getElementById('dbStatus');
    try {
        const h = await api('/api/health');
        pill.className = 'db-pill';
        pill.innerHTML = `<span class="dot"></span> MongoDB (${h.database})`;
    } catch {
        pill.className = 'db-pill offline';
        pill.innerHTML = `<span class="dot"></span> MongoDB Offline`;
    }
}

async function loadCoupons() {
    try {
        const data = await api('/api/coupons');
        const strip = document.getElementById('couponStrip');
        strip.innerHTML = (data.coupons || []).map(c =>
            `<div class="coupon-tag">${c.couponCode}: ${c.discountPercentage}% OFF (Min ${fmtInr(c.minimumPurchaseAmount)})</div>`
        ).join('');
    } catch {}
}

async function loadGames() {
    const q = document.getElementById('searchInput').value.trim();
    const sortVal = document.getElementById('sortSelect').value;
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (state.selectedGenre !== 'ALL') params.set('genre', state.selectedGenre);
    if (sortVal === 'onSale') params.set('onSale', 'true');
    else if (sortVal) params.set('sort', sortVal);

    try {
        const data = await api(`/api/games?${params.toString()}`);
        state.games = data.games || [];
        renderStoreGrid();
        renderLibraryGrid();
        renderWishlistGrid();
    } catch (e) {
        toast(e.message, 'error');
    }
}

function selectGenre(genre) {
    state.selectedGenre = genre;
    document.querySelectorAll('#genreChips .chip').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.genre === genre);
    });
    loadGames();
}

function ownsGame(gameId) {
    return state.user && Array.isArray(state.user.ownedGames) && state.user.ownedGames.includes(gameId);
}

function wishlisted(gameId) {
    return state.user && Array.isArray(state.user.wishlist) && state.user.wishlist.includes(gameId);
}

function renderStoreGrid() {
    const grid = document.getElementById('gameGrid');
    if (!state.games.length) {
        grid.innerHTML = `<div class="card muted">No games match your filters.</div>`;
        return;
    }
    grid.innerHTML = state.games.map(g => {
        const owned = ownsGame(g.gameId);
        const wish = wishlisted(g.gameId);
        const inCart = state.cart.includes(g.gameId);
        return `
        <article class="game-card">
            <div>
                <div class="card-top">
                    <span class="edition-pill ${g.editionType}">${g.displayType}</span>
                    ${g.discountPercentage > 0 ? `<span class="discount-badge">${g.discountPercentage}% OFF</span>` : ''}
                </div>
                <h3 class="game-title">${escapeHtml(g.title)}</h3>
                <div class="game-meta">${g.genre} &bull; ${escapeHtml(g.publisher)} &bull; ${g.sizeGb} GB</div>
                <div class="game-desc">${escapeHtml(g.detailsSummary)}</div>
            </div>
            <div>
                <div class="price-row">
                    <div>
                        <span class="price-final">${fmtInr(g.finalPrice)}</span>
                        ${g.discountPercentage > 0 ? `<span class="price-base">${fmtInr(g.basePrice)}</span>` : ''}
                    </div>
                    <span class="rating-pill">${Number(g.rating).toFixed(1)} &#9733;</span>
                </div>
                <div class="card-actions" style="margin-top:12px">
                    ${owned
                        ? `<button class="btn btn-success" onclick="launchGame('${escapeHtml(g.title)}')">In Library &bull; Play</button>`
                        : `<button class="btn btn-primary" onclick="buyNow('${g.gameId}')">Buy Now</button>
                           <button class="btn btn-ghost" onclick="toggleCart('${g.gameId}')">${inCart ? 'In Cart' : '+ Cart'}</button>`
                    }
                    <button class="btn btn-ghost btn-sm" onclick="openGameDetails('${g.gameId}')" title="Details & Reviews">Info</button>
                    <button class="btn btn-ghost btn-sm" onclick="toggleWishlist('${g.gameId}')" title="Wishlist">${wish ? '&#9829;' : '&#9825;'}</button>
                </div>
            </div>
        </article>`;
    }).join('');
}

function renderLibraryGrid() {
    const grid = document.getElementById('libraryGrid');
    if (!state.user || state.user.role !== 'CUSTOMER') {
        grid.innerHTML = `<div class="card muted">Sign in as a customer to view your owned game library.</div>`;
        return;
    }
    const ownedIds = state.user.ownedGames || [];
    const ownedGames = state.games.filter(g => ownedIds.includes(g.gameId));
    if (!ownedGames.length) {
        grid.innerHTML = `<div class="card muted">Your library is empty. Purchase a game from the Storefront!</div>`;
        return;
    }
    grid.innerHTML = ownedGames.map(g => `
        <article class="game-card">
            <div>
                <span class="edition-pill ${g.editionType}">${g.displayType}</span>
                <h3 class="game-title">${escapeHtml(g.title)}</h3>
                <div class="game-meta">${g.genre} &bull; ${g.sizeGb} GB &bull; Ready to Play</div>
            </div>
            <div class="card-actions">
                <button class="btn btn-success" onclick="launchGame('${escapeHtml(g.title)}')">Launch Game</button>
                <button class="btn btn-ghost" onclick="openGameDetails('${g.gameId}')">Write Review</button>
            </div>
        </article>
    `).join('');
}

function renderWishlistGrid() {
    const grid = document.getElementById('wishlistGrid');
    if (!state.user || state.user.role !== 'CUSTOMER') {
        grid.innerHTML = `<div class="card muted">Sign in as a customer to view your wishlist.</div>`;
        return;
    }
    const ids = state.user.wishlist || [];
    const games = state.games.filter(g => ids.includes(g.gameId));
    if (!games.length) {
        grid.innerHTML = `<div class="card muted">Your wishlist is empty.</div>`;
        return;
    }
    grid.innerHTML = games.map(g => `
        <article class="game-card">
            <div>
                <span class="edition-pill ${g.editionType}">${g.displayType}</span>
                <h3 class="game-title">${escapeHtml(g.title)}</h3>
                <div class="price-row" style="margin-top:10px">
                    <span class="price-final">${fmtInr(g.finalPrice)}</span>
                    <span class="rating-pill">${Number(g.rating).toFixed(1)} &#9733;</span>
                </div>
            </div>
            <div class="card-actions">
                <button class="btn btn-primary" onclick="buyNow('${g.gameId}')">Buy Now</button>
                <button class="btn btn-ghost" onclick="toggleWishlist('${g.gameId}')">Remove</button>
            </div>
        </article>
    `).join('');
}

async function loadOrdersTab() {
    const kpis = document.getElementById('spendKpis');
    const body = document.getElementById('ordersBody');
    if (!state.user) {
        kpis.innerHTML = '';
        body.innerHTML = `<tr><td colspan="7" class="muted">Sign in to view your total spends and order receipts.</td></tr>`;
        return;
    }
    try {
        const data = await api('/api/orders');
        const orders = data.orders || [];
        const totalSpent = orders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
        const totalSavings = orders.reduce((s, o) => s + Number(o.discountAmount || 0), 0);
        kpis.innerHTML = `
            <div class="kpi-card"><div class="kpi-label">Total Amount Spent</div><div class="kpi-val green">${fmtInr(totalSpent)}</div></div>
            <div class="kpi-card"><div class="kpi-label">Total Promo Savings</div><div class="kpi-val">${fmtInr(totalSavings)}</div></div>
            <div class="kpi-card"><div class="kpi-label">Completed Orders</div><div class="kpi-val">${orders.length}</div></div>
            <div class="kpi-card"><div class="kpi-label">Wallet Balance</div><div class="kpi-val green">${fmtInr(state.user.walletBalance || 0)}</div></div>
        `;
        if (!orders.length) {
            body.innerHTML = `<tr><td colspan="7" class="muted">No orders recorded yet.</td></tr>`;
            return;
        }
        body.innerHTML = orders.map(o => `
            <tr>
                <td><code>${escapeHtml(o.orderId)}</code></td>
                <td>${escapeHtml(o.transactionDate)}</td>
                <td>${(o.gameTitles || []).map(escapeHtml).join(', ')}</td>
                <td>${o.couponCode ? `<code>${escapeHtml(o.couponCode)}</code>` : '-'}</td>
                <td>${fmtInr(o.discountAmount)}</td>
                <td><strong>${fmtInr(o.totalAmount)}</strong></td>
                <td>${escapeHtml(o.paymentMethod)}</td>
            </tr>
        `).join('');
    } catch (e) {
        toast(e.message, 'error');
    }
}

async function loadAdminTab() {
    if (!state.user || state.user.role !== 'ADMIN') return;
    try {
        const data = await api('/api/admin/analytics');
        document.getElementById('adminKpis').innerHTML = `
            <div class="kpi-card"><div class="kpi-label">Gross Revenue</div><div class="kpi-val green">${fmtInr(data.totalRevenue)}</div></div>
            <div class="kpi-card"><div class="kpi-label">Total Orders</div><div class="kpi-val">${data.totalOrders}</div></div>
            <div class="kpi-card"><div class="kpi-label">Games Sold</div><div class="kpi-val">${data.totalGamesSold}</div></div>
            <div class="kpi-card"><div class="kpi-label">Avg Order Value</div><div class="kpi-val">${fmtInr(data.averageOrderValue)}</div></div>
        `;
        document.getElementById('adminCouponsList').innerHTML = (data.coupons || []).map(c => `
            <div class="mini-item">
                <span><strong>${c.couponCode}</strong> &mdash; ${c.discountPercentage}% OFF (Min ${fmtInr(c.minimumPurchaseAmount)})</span>
                <span class="badge">${c.active ? 'ACTIVE' : 'OFF'}</span>
            </div>
        `).join('');
        document.getElementById('adminGamesBody').innerHTML = state.games.map(g => `
            <tr>
                <td><code>${g.gameId}</code></td>
                <td>${escapeHtml(g.title)}</td>
                <td>${g.displayType}</td>
                <td>${fmtInr(g.basePrice)}</td>
                <td>${g.discountPercentage}%</td>
                <td><strong>${fmtInr(g.finalPrice)}</strong></td>
                <td>
                    <button class="btn btn-ghost btn-sm" onclick="adminUpdateDiscount('${g.gameId}', ${g.discountPercentage})">Edit %</button>
                    <button class="btn btn-danger btn-sm" onclick="adminDeleteGame('${g.gameId}')">Delete</button>
                </td>
            </tr>
        `).join('');
    } catch (e) {
        toast(e.message, 'error');
    }
}

async function adminAddGame(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = Object.fromEntries(fd.entries());
    try {
        await api('/api/admin/games', { method: 'POST', body: JSON.stringify(payload) });
        toast(`Published ${payload.title} to MongoDB!`);
        e.target.reset();
        await loadGames();
        await loadAdminTab();
    } catch (err) {
        toast(err.message, 'error');
    }
}

async function adminUpdateDiscount(gameId, current) {
    const val = prompt(`Enter new discount percentage (0-90) for ${gameId}:`, current);
    if (val === null) return;
    try {
        await api(`/api/admin/games/${gameId}/discount`, {
            method: 'PUT',
            body: JSON.stringify({ discountPercentage: Number(val) })
        });
        toast(`Discount updated for ${gameId}`);
        await loadGames();
        await loadAdminTab();
    } catch (err) {
        toast(err.message, 'error');
    }
}

async function adminDeleteGame(gameId) {
    if (!confirm(`Delete game ${gameId} from MongoDB?`)) return;
    try {
        await api(`/api/admin/games/${gameId}`, { method: 'DELETE' });
        toast(`Removed ${gameId}`);
        await loadGames();
        await loadAdminTab();
    } catch (err) {
        toast(err.message, 'error');
    }
}

async function adminSaveCoupon(e) {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    payload.active = true;
    try {
        await api('/api/admin/coupons', { method: 'POST', body: JSON.stringify(payload) });
        toast(`Coupon ${payload.couponCode.toUpperCase()} saved!`);
        e.target.reset();
        await loadCoupons();
        await loadAdminTab();
    } catch (err) {
        toast(err.message, 'error');
    }
}

function switchTab(tab) {
    document.querySelectorAll('.nav-tabs .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${tab}`));
    if (tab === 'orders') loadOrdersTab();
    if (tab === 'admin') loadAdminTab();
}

function syncHeader() {
    const authBtn = document.getElementById('authBtn');
    const userMenu = document.getElementById('userMenu');
    const walletBtn = document.getElementById('walletBtn');
    const adminBtn = document.getElementById('adminTabBtn');

    document.getElementById('cartBadge').textContent = state.cart.length;

    if (state.user) {
        authBtn.classList.add('hidden');
        userMenu.classList.remove('hidden');
        document.getElementById('userNameChip').textContent = `${state.user.username} (${state.user.role})`;
        if (state.user.role === 'CUSTOMER') {
            walletBtn.classList.remove('hidden');
            document.getElementById('walletAmount').textContent = fmtInr(state.user.walletBalance);
            document.getElementById('modalWalletBal').textContent = fmtInr(state.user.walletBalance);
            document.getElementById('libBadge').textContent = (state.user.ownedGames || []).length;
            document.getElementById('wishBadge').textContent = (state.user.wishlist || []).length;
            adminBtn.classList.add('hidden');
        } else {
            walletBtn.classList.add('hidden');
            adminBtn.classList.remove('hidden');
        }
    } else {
        authBtn.classList.remove('hidden');
        userMenu.classList.add('hidden');
        walletBtn.classList.add('hidden');
        adminBtn.classList.add('hidden');
        document.getElementById('libBadge').textContent = '0';
        document.getElementById('wishBadge').textContent = '0';
    }
}

function openAuthModal() { document.getElementById('authModal').classList.remove('hidden'); }
function openWalletModal() {
    document.getElementById('modalWalletBal').textContent = fmtInr(state.user?.walletBalance || 0);
    document.getElementById('walletModal').classList.remove('hidden');
}
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

function setAuthMode(mode) {
    state.authMode = mode;
    document.getElementById('loginModeBtn').classList.toggle('active', mode === 'login');
    document.getElementById('registerModeBtn').classList.toggle('active', mode === 'register');
    document.getElementById('authEmail').classList.toggle('hidden', mode === 'login');
    document.getElementById('authDeposit').classList.toggle('hidden', mode === 'login');
    document.getElementById('authModalTitle').textContent = mode === 'login' ? 'Sign In to Game Grid' : 'Create Gamer Account';
    document.getElementById('authSubmitBtn').textContent = mode === 'login' ? 'Sign In' : 'Register & Sign In';
}

async function quickLogin(username, password) {
    try {
        const data = await api('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });
        state.token = data.token;
        state.user = data.user;
        localStorage.setItem('gg_token', state.token);
        closeModal('authModal');
        syncHeader();
        renderStoreGrid();
        renderLibraryGrid();
        renderWishlistGrid();
        toast(`Welcome, ${state.user.username}!`);
    } catch (e) {
        toast(e.message, 'error');
    }
}

async function submitAuth(e) {
    e.preventDefault();
    const username = document.getElementById('authUsername').value.trim();
    const password = document.getElementById('authPassword').value;
    if (state.authMode === 'login') {
        await quickLogin(username, password);
    } else {
        const email = document.getElementById('authEmail').value.trim();
        const initialDeposit = Number(document.getElementById('authDeposit').value || 0);
        try {
            const data = await api('/api/auth/register', {
                method: 'POST',
                body: JSON.stringify({ username, email, password, initialDeposit })
            });
            state.token = data.token;
            state.user = data.user;
            localStorage.setItem('gg_token', state.token);
            closeModal('authModal');
            syncHeader();
            renderStoreGrid();
            renderLibraryGrid();
            toast(`Account created! Welcome, ${state.user.username}!`);
        } catch (err) {
            toast(err.message, 'error');
        }
    }
}

async function logout() {
    try { await api('/api/auth/logout', { method: 'POST' }); } catch {}
    state.token = '';
    state.user = null;
    localStorage.removeItem('gg_token');
    syncHeader();
    renderStoreGrid();
    renderLibraryGrid();
    renderWishlistGrid();
    switchTab('store');
    toast('Logged out');
}

function toggleCart(gameId) {
    if (state.cart.includes(gameId)) {
        state.cart = state.cart.filter(id => id !== gameId);
        toast('Removed from cart');
    } else {
        state.cart.push(gameId);
        toast('Added to cart');
    }
    localStorage.setItem('gg_cart', JSON.stringify(state.cart));
    syncHeader();
    renderStoreGrid();
}

function buyNow(gameId) {
    if (!state.user) {
        openAuthModal();
        toast('Please sign in to purchase games', 'error');
        return;
    }
    if (!state.cart.includes(gameId)) {
        state.cart = [gameId];
        localStorage.setItem('gg_cart', JSON.stringify(state.cart));
        syncHeader();
        renderStoreGrid();
    }
    openCartModal();
}

function openCartModal() {
    const container = document.getElementById('cartItemsContainer');
    const checkoutSec = document.getElementById('checkoutSection');
    const items = state.games.filter(g => state.cart.includes(g.gameId));
    if (!items.length) {
        container.innerHTML = `<p class="muted">Your cart is empty. Add games from the storefront!</p>`;
        checkoutSec.classList.add('hidden');
    } else {
        const subtotal = items.reduce((s, g) => s + Number(g.finalPrice), 0);
        container.innerHTML = items.map(g => `
            <div class="mini-item">
                <span><strong>${escapeHtml(g.title)}</strong> (${g.displayType})</span>
                <span>
                    <strong>${fmtInr(g.finalPrice)}</strong>
                    <button class="btn btn-danger btn-sm" style="margin-left:8px" onclick="toggleCart('${g.gameId}'); openCartModal();">Remove</button>
                </span>
            </div>
        `).join('');
        document.getElementById('cartSubtotal').textContent = fmtInr(subtotal);
        checkoutSec.classList.remove('hidden');
    }
    document.getElementById('cartModal').classList.remove('hidden');
}

function togglePaymentFields() {
    const m = document.getElementById('paymentMethodSelect').value;
    document.getElementById('cardFields').classList.toggle('hidden', m !== 'CARD');
    document.getElementById('upiFields').classList.toggle('hidden', m !== 'UPI');
}

async function submitCheckout() {
    if (!state.user) {
        openAuthModal();
        return;
    }
    const payload = {
        gameIds: state.cart,
        couponCode: document.getElementById('checkoutCoupon').value.trim(),
        paymentMethod: document.getElementById('paymentMethodSelect').value,
        cardNumber: document.getElementById('cardNumber').value.trim(),
        cardExpiry: document.getElementById('cardExpiry').value.trim(),
        upiId: document.getElementById('upiId').value.trim()
    };
    try {
        const data = await api('/api/checkout', { method: 'POST', body: JSON.stringify(payload) });
        state.user = data.user;
        state.cart = [];
        localStorage.setItem('gg_cart', '[]');
        syncHeader();
        renderStoreGrid();
        renderLibraryGrid();
        renderWishlistGrid();
        const o = data.order;
        document.getElementById('checkoutSection').classList.add('hidden');
        document.getElementById('cartItemsContainer').innerHTML = `
            <div class="receipt-box">
                <h4 style="margin:0 0 8px;color:var(--emerald)">Purchase Confirmed! Receipt #${o.orderId}</h4>
                <div><strong>Games:</strong> ${(o.gameTitles || []).map(escapeHtml).join(', ')}</div>
                <div><strong>Subtotal:</strong> ${fmtInr(o.subtotal)}</div>
                <div><strong>Discount:</strong> -${fmtInr(o.discountAmount)}</div>
                <div><strong>Total Paid:</strong> <strong>${fmtInr(o.totalAmount)}</strong> (${escapeHtml(o.paymentMethod)})</div>
                <div class="muted" style="margin-top:6px">Saved to MongoDB orders &amp; your library!</div>
            </div>
        `;
        toast('Purchase complete! Added to your library.');
    } catch (e) {
        toast(e.message, 'error');
    }
}

async function depositFunds(amount) {
    try {
        const data = await api('/api/wallet/deposit', {
            method: 'POST',
            body: JSON.stringify({ amount })
        });
        state.user = data.user;
        syncHeader();
        toast(`Added ${fmtInr(amount)} to your wallet!`);
    } catch (e) {
        toast(e.message, 'error');
    }
}

function depositCustom(e) {
    e.preventDefault();
    const amt = Number(document.getElementById('customDepositInput').value);
    depositFunds(amt);
    e.target.reset();
}

async function toggleWishlist(gameId) {
    if (!state.user) {
        openAuthModal();
        return;
    }
    try {
        const data = await api('/api/wishlist/toggle', {
            method: 'POST',
            body: JSON.stringify({ gameId })
        });
        state.user = data.user;
        syncHeader();
        renderStoreGrid();
        renderWishlistGrid();
        toast(data.added ? 'Added to wishlist' : 'Removed from wishlist');
    } catch (e) {
        toast(e.message, 'error');
    }
}

async function openGameDetails(gameId) {
    const g = state.games.find(x => x.gameId === gameId);
    if (!g) return;
    document.getElementById('gameModalTitle').textContent = g.title;
    let reviewsHtml = '<div class="muted">Loading reviews...</div>';
    try {
        const data = await api(`/api/games/${gameId}/reviews`);
        const reviews = data.reviews || [];
        reviewsHtml = reviews.length
            ? reviews.map(r => `<div class="review-item"><strong>${escapeHtml(r.username)}</strong> &bull; <span style="color:#fbbf24">${r.rating}&#9733;</span><div style="margin-top:4px">${escapeHtml(r.reviewText)}</div></div>`).join('')
            : '<div class="muted">No reviews yet.</div>';
    } catch {}

    const canReview = ownsGame(gameId);
    document.getElementById('gameModalBody').innerHTML = `
        <div class="game-meta">${g.displayType} &bull; ${g.genre} &bull; ${escapeHtml(g.publisher)} &bull; ${g.releaseYear} &bull; ${g.sizeGb} GB</div>
        <p>${escapeHtml(g.detailsSummary)}</p>
        <div class="price-row">
            <span class="price-final">${fmtInr(g.finalPrice)}</span>
            <span class="rating-pill">${Number(g.rating).toFixed(1)} &#9733;</span>
        </div>
        <h4 style="margin:18px 0 6px">Community Reviews</h4>
        ${reviewsHtml}
        ${canReview ? `
        <form class="stack-form" style="margin-top:14px" onsubmit="submitReview(event, '${gameId}')">
            <div class="form-row">
                <select class="input select-sm" id="reviewRating">
                    <option value="5">5 Stars</option>
                    <option value="4">4 Stars</option>
                    <option value="3">3 Stars</option>
                    <option value="2">2 Stars</option>
                    <option value="1">1 Star</option>
                </select>
                <input class="input" id="reviewText" placeholder="Write your verified review..." required />
                <button class="btn btn-primary" type="submit">Post</button>
            </div>
        </form>` : ''}
    `;
    document.getElementById('gameModal').classList.remove('hidden');
}

async function submitReview(e, gameId) {
    e.preventDefault();
    const rating = Number(document.getElementById('reviewRating').value);
    const comment = document.getElementById('reviewText').value.trim();
    try {
        await api('/api/reviews', {
            method: 'POST',
            body: JSON.stringify({ gameId, rating, comment })
        });
        toast('Review saved to MongoDB!');
        await loadGames();
        await openGameDetails(gameId);
    } catch (err) {
        toast(err.message, 'error');
    }
}

function launchGame(title) {
    toast(`Launching ${title}... Cloud saves synced!`);
}

function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

init();
