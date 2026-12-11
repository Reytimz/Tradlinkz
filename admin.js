// ============================================================
// TRADLINKZ — ADMIN LOGIC (SECURED)
// ============================================================

const loginScreen = document.getElementById('login-screen');
const adminScreen = document.getElementById('admin-screen');
const emailInput = document.getElementById('email-input');
const passwordInput = document.getElementById('password-input');
const loginBtn = document.getElementById('login-btn');
const loginError = document.getElementById('login-error');
const logoutBtn = document.getElementById('logout-btn');

const categoryNameInput = document.getElementById('category-name');
const addCategoryBtn = document.getElementById('add-category-btn');
const categoryMessage = document.getElementById('category-message');
const categoryList = document.getElementById('category-list');

const productNameInput = document.getElementById('product-name');
const productPriceInput = document.getElementById('product-price');
const productCategorySelect = document.getElementById('product-category');
const productDescInput = document.getElementById('product-description');
const productStockInput = document.getElementById('product-stock');
const productImageInput = document.getElementById('product-image');
const imagePreview = document.getElementById('image-preview');
const addProductBtn = document.getElementById('add-product-btn');
const productMessage = document.getElementById('product-message');
const adminProductList = document.getElementById('admin-product-list');
const productSubcategoryInput = document.getElementById('product-subcategory');

// ---------- AUTHENTICATION ----------
async function checkAuth() {
    const user = await getCurrentAdmin();
    
    // THE SECURITY CHECK: Only allow the specific admin email
    if (user && user.email === 'tradlinkzinternational@gmail.com') {
        loginScreen.style.display = 'none';
        adminScreen.style.display = 'block';
        await loadAdminData();
    } else if (user) {
        // Logged in, but NOT the admin
        alert("Access Denied. You are not the administrator.");
        window.location.href = 'index.html'; 
    } else {
        // Not logged in at all
        loginScreen.style.display = 'block';
        adminScreen.style.display = 'none';
    }
}

loginBtn.addEventListener('click', async function() {
    loginBtn.textContent = 'Logging in...';
    const result = await adminLogin(emailInput.value, passwordInput.value);
    loginBtn.textContent = 'Enter';
    
    if (result.ok) {
        loginError.style.display = 'none';
        await checkAuth(); 
    } else {
        loginError.textContent = result.message;
        loginError.style.display = 'block';
    }
});

logoutBtn.addEventListener('click', async function() {
    await adminLogout();
    await checkAuth();
});

// ---------- LOAD DATA ----------
async function loadAdminData() {
    await renderCategoryList();
    await populateCategoryDropdown();
    await renderAdminProducts();
}

async function renderCategoryList() {
    const categories = await getCategories();
    categoryList.innerHTML = '';
    if (categories.length === 0) {
        categoryList.innerHTML = '<p>No categories yet.</p>';
        return;
    }
    categories.forEach(function(cat) {
        const div = document.createElement('div');
        div.className = 'admin-list-item';
        div.textContent = cat.name;
        categoryList.appendChild(div);
    });
}

async function populateCategoryDropdown() {
    const categories = await getCategories();
    productCategorySelect.innerHTML = '<option value="">Select category</option>';
    categories.forEach(function(cat) {
        const opt = document.createElement('option');
        opt.value = cat.id;
        opt.textContent = cat.name;
        productCategorySelect.appendChild(opt);
    });
}

async function renderAdminProducts() {
    const products = await getProducts();
    const categories = await getCategories();
    adminProductList.innerHTML = '';
    if (products.length === 0) {
        adminProductList.innerHTML = '<p>No products yet.</p>';
        return;
    }
    products.forEach(function(p) {
        const cat = categories.find(function(c) { return c.id === p.category_id; });
        const div = document.createElement('div');
        div.className = 'admin-list-item';
        div.innerHTML = `
            <strong>${p.name}</strong> — ₦${Number(p.price).toLocaleString()}
            <br><small>${cat ? cat.name : 'Unknown category'} | Stock: ${p.stock}</small>
            <br><button data-id="${p.id}" class="delete-product-btn">Delete</button>
        `;
        adminProductList.appendChild(div);
    });
    
    document.querySelectorAll('.delete-product-btn').forEach(function(btn) {
        btn.addEventListener('click', async function() {
            await deleteProduct(btn.getAttribute('data-id'));
            await renderAdminProducts();
        });
    });
}

// ---------- ADD CATEGORY ----------
addCategoryBtn.addEventListener('click', async function() {
    const name = categoryNameInput.value.trim();
    if (name === '') {
        categoryMessage.textContent = 'Enter a category name.';
        categoryMessage.style.color = '#e94560';
        return;
    }
    
    addCategoryBtn.textContent = 'Adding...';
    const result = await addCategory(name);
    addCategoryBtn.textContent = 'Add Category';
    
    if (result.ok) {
        categoryMessage.textContent = 'Category added.';
        categoryMessage.style.color = '#4ade80';
        categoryNameInput.value = '';
        await renderCategoryList();
        await populateCategoryDropdown();
    } else {
        categoryMessage.textContent = result.message;
        categoryMessage.style.color = '#e94560';
    }
});

// ---------- IMAGE PREVIEW ----------
productImageInput.addEventListener('change', function() {
    const file = productImageInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        imagePreview.src = e.target.result;
        imagePreview.style.display = 'block';
    };
    reader.readAsDataURL(file);
});

// ---------- ADD PRODUCT ----------
addProductBtn.addEventListener('click', async function() {
    const name = productNameInput.value.trim();
    const price = productPriceInput.value;
    const categoryId = productCategorySelect.value;
    const description = productDescInput.value.trim();
    const stock = productStockInput.value;
    const imageFile = productImageInput.files[0]; 
    const subcategory = productSubcategoryInput.value = '';

    if (name === '' || price === '' || categoryId === '' || stock === '') {
        productMessage.textContent = 'Fill name, price, category and stock.';
        productMessage.style.color = '#e94560';
        return;
    }

    addProductBtn.textContent = 'Uploading...';
    productMessage.textContent = '';

    const result = await addProduct({
        name: name,
        price: price,
        categoryId: categoryId,
        imageFile: imageFile, 
        description: description,
        stock: stock
    });

    addProductBtn.textContent = 'Add Product';

    if (result.ok) {
        productMessage.textContent = 'Product added.';
        productMessage.style.color = '#4ade80';
        productNameInput.value = '';
        productPriceInput.value = '';
        productDescInput.value = '';
        productStockInput.value = '';
        productCategorySelect.value = '';
        productImageInput.value = '';
        imagePreview.style.display = 'none';
        await renderAdminProducts();
    } else {
        productMessage.textContent = result.message;
        productMessage.style.color = '#e94560';
    }
});

// ---------- START ----------
checkAuth();