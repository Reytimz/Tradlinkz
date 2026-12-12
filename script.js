// ============================================================
// TRADLINKZ — STOREFRONT LOGIC
// ============================================================

let cart = JSON.parse(localStorage.getItem('tradlinkz-cart')) || [];

const homeView = document.getElementById('home-view');
const homeProductList = document.getElementById('home-product-list');
const categoryView = document.getElementById('category-view');
const productView = document.getElementById('product-view');
const categoryGrid = document.getElementById('category-grid');
const productList = document.getElementById('product-list');
const currentCategoryTitle = document.getElementById('current-category-title');

const menuBtn = document.getElementById('menu-btn');
const brandLogo = document.getElementById('brand-logo');
const backToCategoriesBtn = document.getElementById('back-to-categories');
const searchInput = document.getElementById('search-input');
const cartCount = document.getElementById('cart-count');

const logoutBtn = document.getElementById('logout-btn');
const navLoginBtn = document.getElementById('nav-login-btn');

// ---------- 1. AUTH STATUS ----------
async function checkUserStatus() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (session) {
        if(logoutBtn) logoutBtn.style.display = 'block';
        if(navLoginBtn) navLoginBtn.style.display = 'none';
    } else {
        if(logoutBtn) logoutBtn.style.display = 'none';
        if(navLoginBtn) navLoginBtn.style.display = 'block';
    }
}
checkUserStatus();

if (logoutBtn) {
    logoutBtn.addEventListener('click', async function() {
        await supabaseClient.auth.signOut();
        window.location.reload(); 
    });
}

if (navLoginBtn) {
    navLoginBtn.addEventListener('click', function() {
        window.location.href = 'login.html';
    });
}

// ---------- 2. NAVIGATION ----------
function showHome() {
    homeView.style.display = 'block';
    categoryView.style.display = 'none';
    productView.style.display = 'none';
    searchInput.value = '';
    loadHomepageProducts();
}

menuBtn.addEventListener('click', function() {
    if (categoryView.style.display === 'block') {
        showHome();
    } else {
        homeView.style.display = 'none';
        productView.style.display = 'none';
        categoryView.style.display = 'block';
        searchInput.value = '';
    }
});

brandLogo.addEventListener('click', showHome);

backToCategoriesBtn.addEventListener('click', function() {
    productView.style.display = 'none';
    if(searchInput.value !== '') {
        showHome(); 
    } else {
        categoryView.style.display = 'block';
    }
});

// ---------- 3. RANDOMIZATION ----------
function shuffleArray(array) {
    return array.sort(() => Math.random() - 0.5);
}

// ---------- 4. LOAD PRODUCTS ----------
async function loadHomepageProducts() {
    homeProductList.innerHTML = '<p>Loading...</p>';
    const allProducts = await getProducts();
    if (allProducts.length === 0) {
        homeProductList.innerHTML = '<p>No products available yet.</p>';
        return;
    }
    const randomProducts = shuffleArray(allProducts).slice(0, 10); 
    homeProductList.innerHTML = '';
    randomProducts.forEach(p => homeProductList.appendChild(createProductCard(p)));
}

async function loadCategories() {
    const categories = await getCategories();
    categoryGrid.innerHTML = '';
    categories.forEach(cat => {
        const card = document.createElement('div');
        card.className = 'category-card';
        card.innerHTML = `<h3>${cat.name}</h3>`;
        card.addEventListener('click', () => openCategory(cat.id, cat.name));
        categoryGrid.appendChild(card);
    });
}

// ---------- 6. OPEN CATEGORY & BUILD SUBCATEGORIES ----------
async function openCategory(categoryId, categoryName) {
    homeView.style.display = 'none';
    categoryView.style.display = 'none';
    productView.style.display = 'block';
    currentCategoryTitle.textContent = categoryName;
    
    productList.innerHTML = '<p>Loading products...</p>';
    const products = await getProductsByCategory(categoryId);
    const subcatContainer = document.getElementById('subcategory-container');
    subcatContainer.innerHTML = ''; // Clear old subcategories
    
    if (products.length === 0) {
        productList.innerHTML = '<p>No products in this category yet.</p>';
        return;
    }

    // 1. Find all unique subcategories in this category (ignoring empty ones)
    const subcategories = [...new Set(products.map(p => p.subcategory).filter(sub => sub))];
    
    // 2. If subcategories exist, build the horizontal scroll bar
    if (subcategories.length > 0) {
        // Build the "All" Pill
        const allPill = document.createElement('div');
        allPill.className = 'subcat-pill active';
        // Use the image of the first product as the "All" cover
        allPill.innerHTML = `
            <img src="${products[0].image || 'https://via.placeholder.com/65'}" class="subcat-img">
            <span class="subcat-name">All</span>
        `;
        allPill.onclick = () => filterProductsBySubcat('All', products, allPill);
        subcatContainer.appendChild(allPill);

        // Build the specific Subcategory Pills
        subcategories.forEach(sub => {
            // Find the first product in this subcategory to use as its cover image
            const repProduct = products.find(p => p.subcategory === sub);
            
            const pill = document.createElement('div');
            pill.className = 'subcat-pill';
            pill.innerHTML = `
                <img src="${repProduct.image || 'https://via.placeholder.com/65'}" class="subcat-img">
                <span class="subcat-name">${sub}</span>
            `;
            pill.onclick = () => filterProductsBySubcat(sub, products, pill);
            subcatContainer.appendChild(pill);
        });
    } else {
        // If no subcategories are set, just show all products
        productList.innerHTML = '';
        shuffleArray(products).forEach(p => productList.appendChild(createProductCard(p)));
    }

    // 3. Render all products initially
    productList.innerHTML = '';
    shuffleArray(products).forEach(p => productList.appendChild(createProductCard(p)));
    window.scrollTo(0, 0);
}

// ---------- 7. FILTER PRODUCTS WHEN SUBCATEGORY IS CLICKED ----------
function filterProductsBySubcat(subcatName, allCategoryProducts, clickedPill) {
    // 1. Update the styling (remove active from all, add to clicked)
    document.querySelectorAll('.subcat-pill').forEach(p => p.classList.remove('active'));
    clickedPill.classList.add('active');

    // 2. Filter the products
    let filtered = allCategoryProducts;
    if (subcatName !== 'All') {
        filtered = allCategoryProducts.filter(p => p.subcategory === subcatName);
    }

    // 3. Re-render the grid
    productList.innerHTML = '';
    shuffleArray(filtered).forEach(p => productList.appendChild(createProductCard(p)));
}

// 4. The Filter Logic
function filterProductsBySubcat(subcatName, allCategoryProducts, clickedPill) {
    // Update the active styling on pills
    document.querySelectorAll('.subcat-pill').forEach(p => p.classList.remove('active'));
    clickedPill.classList.add('active');

    // Filter products
    let filtered = allCategoryProducts;
    if (subcatName !== 'All') {
        filtered = allCategoryProducts.filter(p => p.subcategory === subcatName);
    }

    // Re-render
    productList.innerHTML = '';
    shuffleArray(filtered).forEach(p => productList.appendChild(createProductCard(p)));
}

// ---------- 5. SEARCH ----------
searchInput.addEventListener('input', async function() {
    const query = searchInput.value.toLowerCase().trim();
    if (query === '') { showHome(); return; }

    homeView.style.display = 'none';
    categoryView.style.display = 'none';
    productView.style.display = 'block';
    currentCategoryTitle.textContent = 'Search Results';
    productList.innerHTML = '<p>Searching...</p>';

    const allProducts = await getProducts();
    const filtered = allProducts.filter(p => p.name.toLowerCase().includes(query));

    if (filtered.length === 0) { productList.innerHTML = '<p>No products found.</p>'; return; }

    productList.innerHTML = '';
    shuffleArray(filtered).forEach(p => productList.appendChild(createProductCard(p)));
});

// ---------- 6. PRODUCT CARD CREATOR ----------
function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';
    const imgSrc = product.image ? product.image : 'https://via.placeholder.com/150?text=No+Image';
    
    // Wrap the image and title in an <a> tag linking to product.html
    card.innerHTML = `
        <a href="product.html?id=${product.id}" style="text-decoration: none; color: inherit; display: block;">
            <img src="${imgSrc}" alt="${product.name}" class="product-img">
            <h3>${product.name}</h3>
        </a>
        <p class="price">₦${Number(product.price).toLocaleString()}</p>
        <p class="stock">Stock: ${product.stock}</p>
        <button onclick="addToCart('${product.id}')">Add to Cart</button>
    `;
    return card;
}

// ---------- 7. ADD TO CART ----------
async function addToCart(productId) {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) {
        alert("Please log in to add items to your cart.");
        window.location.href = 'login.html';
        return; 
    }

    const allProducts = await getProducts();
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;

    const existing = cart.find(item => item.id === productId);
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({
            id: product.id, name: product.name, price: Number(product.price), image: product.image, quantity: 1
        });
    }
    
    saveCart();
    updateCartCount();
}

// ---------- 8. UPDATE HEADER COUNT ONLY ----------
function updateCartCount() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.textContent = 'Cart: ' + totalItems;
}

function saveCart() {
    localStorage.setItem('tradlinkz-cart', JSON.stringify(cart));
}

// ---------- START ----------
loadHomepageProducts();
loadCategories();
updateCartCount();