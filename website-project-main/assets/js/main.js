// ==================== SMOOTH SCROLLING ====================
document.querySelectorAll('nav a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {

    const targetId = this.getAttribute('href');
    const target = document.querySelector(targetId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  });
});

// ==================== GAME DATA (with working image placeholders) ====================
let gamesData = [];

async function fetchGamesData() {
  try {
    const response = await fetch('api_products.php?action=get_all');
    const result = await response.json();
    if (result.status === 'success') {
      gamesData = result.data.map(item => ({
        id: item.product_id,
        name: item.name,
        price: parseFloat(item.price),
        category: item.category,
        caption: item.description,
        img: item.image_url.startsWith('http') ? item.image_url : `images/${item.image_url}`, // Use image path if local
        popular: 80 + Math.floor(Math.random() * 20) // Random popularity between 80 and 100
      }));
    }
  } catch (err) {
    console.error("Failed to fetch games:", err);
  }
}

let cart = JSON.parse(localStorage.getItem('cart')) || [];

// ==================== TOAST FUNCTION ====================
function showToast(message, icon = "fa-check-circle") {
  const existingToast = document.querySelector('.toast-notification');
  if (existingToast) existingToast.remove();

  const toast = document.createElement('div');
  toast.className = 'toast-notification';
  toast.innerHTML = `<i class="fas ${icon}"></i> ${message}`;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 2500);
}

// ==================== RENDER SHOP GRID ====================
function renderShop(filterCategory = "all", sortBy = "default") {
  let filtered = [...gamesData];
  if (filterCategory !== "all") {
    filtered = filtered.filter(game => game.category === filterCategory);
  }
  // Sort
  if (sortBy === "price-asc") filtered.sort((a, b) => a.price - b.price);
  else if (sortBy === "price-desc") filtered.sort((a, b) => b.price - a.price);
  else if (sortBy === "popular") filtered.sort((a, b) => b.popular - a.popular);

  const container = document.getElementById("shop-grid");
  if (!container) return;

  container.innerHTML = filtered.map(game => `
    <div class="game-card" data-category="${game.category}">
      <img src="${game.img}" alt="${game.name}" style="width:100%; height:180px; object-fit:cover; background: var(--navy);">
      <div class="game-info">
        <h3>${game.name}</h3>
        <div class="game-price">$${game.price}</div>
        <div class="game-caption">${game.caption}</div>
        <button class="add-to-cart" data-id="${game.id}">Add to Cart</button>
      </div>
    </div>
  `).join('');

  // attach events
  document.querySelectorAll('.add-to-cart').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = parseInt(btn.dataset.id);
      addToCart(id);
    });
  });
}

// ==================== RENDER TOP SELLING (on home) ====================
function renderTopSelling() {
  const topContainer = document.getElementById("top-grid");
  if (!topContainer) return;

  // take top 3 by popularity
  const top3 = [...gamesData].sort((a, b) => b.popular - a.popular).slice(0, 3);
  topContainer.innerHTML = top3.map(game => `
    <div class="game-card">
      <img src="${game.img}" alt="${game.name}" style="width:100%; height:180px; object-fit:cover;">
      <div class="game-info">
        <h3>${game.name}</h3>
        <div class="game-price">$${game.price}</div>
        <div class="game-caption">${game.caption}</div>
        <button class="add-to-cart" data-id="${game.id}">Add to Cart</button>
      </div>
    </div>
  `).join('');

  document.querySelectorAll('#top-grid .add-to-cart').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = parseInt(btn.dataset.id);
      addToCart(id);
    });
  });
}

// ==================== ADD TO CART with toast & slide hint ====================
function addToCart(gameId) {
  const game = gamesData.find(g => g.id === gameId);
  if (!game) return;
  const existing = cart.find(item => item.id === gameId);
  if (existing) {
    existing.quantity += 1;
    showToast(`${game.name} quantity increased to ${existing.quantity}`, "fa-plus-circle");
  } else {
    cart.push({ ...game, quantity: 1 });
    showToast(`${game.name} added to cart!`, "fa-cart-plus");
  }
  saveCart();
  updateCartUI();
  // Optional: highlight cart icon
  const cartLink = document.querySelector('nav a[href="#cart"]');
  if (cartLink) {
    cartLink.style.animation = "pulseBorder 0.5s";
    setTimeout(() => cartLink.style.animation = "", 500);
  }
}

function saveCart() {
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartCount();
}

function updateCartCount() {
  const countSpan = document.getElementById('cart-count');
  if (countSpan) {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    countSpan.textContent = totalItems;
  }
}

function updateCartUI() {
  const tbody = document.getElementById('cart-items');
  const totalSpan = document.getElementById('cart-total-value');
  if (!tbody) return;

  if (cart.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4">Your cart is empty</td></tr>';
    totalSpan.textContent = '0.00';
    return;
  }

  let total = 0;
  tbody.innerHTML = cart.map(item => {
    const itemTotal = item.price * item.quantity;
    total += itemTotal;
    return `
      <tr>
        <td>${item.name}</td>
        <td>$${item.price}</td>
        <td><input type="number" min="1" value="${item.quantity}" data-id="${item.id}" class="cart-qty" style="width:60px"></td>
        <td>$${itemTotal.toFixed(2)}</td>
        <td><button class="remove-item" data-id="${item.id}"><i class="fas fa-trash"></i></button></td>
      </tr>
    `;
  }).join('');
  totalSpan.textContent = total.toFixed(2);

  // attach events
  document.querySelectorAll('.cart-qty').forEach(input => {
    input.addEventListener('change', (e) => {
      const id = parseInt(input.dataset.id);
      let newQty = parseInt(input.value);
      if (isNaN(newQty) || newQty < 1) newQty = 1;
      const item = cart.find(i => i.id === id);
      if (item) item.quantity = newQty;
      saveCart();
      updateCartUI();
    });
  });
  document.querySelectorAll('.remove-item').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = parseInt(btn.dataset.id);
      cart = cart.filter(i => i.id !== id);
      saveCart();
      updateCartUI();
      showToast("Item removed", "fa-trash");
    });
  });
}

// ==================== FILTER & SORT LOGIC ====================
let currentCategory = "all";
let currentSort = "default";

function applyFiltersAndRender() {
  renderShop(currentCategory, currentSort);
}

// ==================== VIDEO TUTORIAL POPUP ====================
function setupVideoTutorial() {
  const videoThumb = document.querySelector('.video-thumb');
  if (videoThumb) {
    videoThumb.addEventListener('click', () => {
      // Simple alert - you can replace with actual video modal
      alert("Video tutorial would play here. (Embed YouTube or Lottie animation)");
    });
  }
}

// ==================== LOGIN/REGISTER HANDLING ====================
function setupLogin() {
  const authForm = document.querySelector('#auth-form');
  const toggleLink = document.querySelector('#auth-toggle-link');

  let isLogin = true;

  if (toggleLink) {
    toggleLink.addEventListener('click', (e) => {
      e.preventDefault();
      isLogin = !isLogin;

      const authTitle = document.querySelector('#auth-title');
      const authBtn = document.querySelector('#auth-btn');
      const toggleText = document.querySelector('#auth-toggle-text');
      const usernameInput = document.querySelector('#demo-username');
      const confirmInput = document.querySelector('#demo-password-confirm');

      if (isLogin) {
        authTitle.textContent = '🔐 Login';
        usernameInput.style.display = 'none';
        confirmInput.style.display = 'none';
        usernameInput.removeAttribute('required');
        confirmInput.removeAttribute('required');
        authBtn.textContent = 'Login';
        toggleLink.textContent = 'Create account';
        toggleText.textContent = 'New user? ';
      } else {
        authTitle.textContent = '📝 Register';
        usernameInput.style.display = 'block';
        confirmInput.style.display = 'block';
        usernameInput.setAttribute('required', 'required');
        confirmInput.setAttribute('required', 'required');
        authBtn.textContent = 'Register';
        toggleLink.textContent = 'Login';
        toggleText.textContent = 'Already have an account? ';
      }
    });
  }

  if (authForm) {
    authForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const email = document.getElementById('demo-email').value.trim();
      const password = document.getElementById('demo-password').value.trim();

      if (!isLogin) {
        const username = document.getElementById('demo-username').value.trim();
        const confirm = document.getElementById('demo-password-confirm').value.trim();

        if (password !== confirm) {
          showToast('Passwords do not match', 'fa-exclamation-triangle');
          return;
        }

        try {
          const response = await fetch('register.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `username=${encodeURIComponent(username)}&email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}&password_confirm=${encodeURIComponent(confirm)}`
          });
          const result = await response.json();
          if (result.status === 'success') {
            showToast(result.message, 'fa-check-circle');
            toggleLink.click(); // switch back to login UI
          } else {
            showToast(result.message, 'fa-exclamation-triangle');
          }
        } catch (err) {
          showToast('Registration failed', 'fa-exclamation-triangle');
        }
      } else {
        // Login logic
        try {
          const response = await fetch('login.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`
          });
          const result = await response.json();
          if (result.status === 'success') {
            showToast(result.message, 'fa-check-circle');
            setTimeout(() => window.location.reload(), 1000);
          } else {
            showToast(result.message, 'fa-exclamation-triangle');
          }
        } catch (error) {
          showToast('Login failed.', 'fa-exclamation-triangle');
        }
      }
    });
  }
}

// ==================== DOM CONTENT LOADED ====================
document.addEventListener('DOMContentLoaded', async () => {
  // Fetch games from backend first
  await fetchGamesData();

  // Render all dynamic content
  renderTopSelling();
  renderShop("all", "default");
  updateCartUI();
  updateCartCount();

  // Filter dropdown
  const catFilter = document.getElementById('category-filter');
  if (catFilter) {
    catFilter.addEventListener('change', (e) => {
      currentCategory = e.target.value;
      applyFiltersAndRender();
      // highlight category buttons
      document.querySelectorAll('.cat-btn').forEach(btn => {
        if (btn.dataset.cat === currentCategory) btn.classList.add('active');
        else btn.classList.remove('active');
      });
    });
  }

  // Sort dropdown
  const sortSelect = document.getElementById('sort-select');
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      currentSort = e.target.value;
      applyFiltersAndRender();
    });
  }

  // Category buttons
  document.querySelectorAll('.cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.cat;
      currentCategory = cat;
      if (catFilter) catFilter.value = cat;
      applyFiltersAndRender();
      document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // Checkout button
  const checkoutBtn = document.getElementById('checkout-btn');
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', async () => {
      if (cart.length === 0) {
        showToast("Cart is empty", "fa-exclamation-triangle");
      } else {
        checkoutBtn.disabled = true;
        checkoutBtn.textContent = 'Processing...';

        let successCount = 0;
        let authError = false;

        for (const item of cart) {
          try {
            const response = await fetch('api_cart.php', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
              },
              body: `action=add_to_library&product_id=${item.id}&price=${item.price}`
            });
            const result = await response.json();

            if (response.status === 401) {
              authError = true;
              break;
            }

            if (result.status === 'success') {
              successCount++;
            }
          } catch (error) {
            console.error('Checkout error:', error);
          }
        }

        checkoutBtn.disabled = false;
        checkoutBtn.textContent = 'Proceed to Payment';

        if (authError) {
          showToast('Please login to checkout', 'fa-user-lock');
          const loginSection = document.getElementById('login');
          if (loginSection) loginSection.scrollIntoView({ behavior: 'smooth' });
        } else if (successCount > 0) {
          showToast('Payment successful! Games added to your library.', 'fa-check-circle');
          // Clear cart
          cart = [];
          saveCart();
          updateCartUI();
        } else {
          showToast('Checkout failed. Please try again.', 'fa-exclamation-triangle');
        }
      }
    });
  }

  // Video tutorial
  setupVideoTutorial();
  // Login demo
  setupLogin();
});