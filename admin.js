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
// EDIT MODE STATE
let editingProductId = null;
let editingProductImage = null;

const cancelEditBtn = document.getElementById('cancel-edit-btn');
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
    
    // NEW: Load the parent categories into the subcategory form
    if(typeof populateSubcatDropdown === 'function') {
        await populateSubcatDropdown();
    }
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
            <div style="margin-top: 10px; display: flex; gap: 10px;">
                <button data-id="${p.id}" class="edit-product-btn" style="background-color: #112240; border: 1px solid #E6F1FF; padding: 6px 12px; border-radius: 3px; cursor: pointer; color: white; font-size: 0.8rem;">Edit</button>
                <button data-id="${p.id}" class="delete-product-btn">Delete</button>
            </div>
        `;
        adminProductList.appendChild(div);
    });
    
    document.querySelectorAll('.delete-product-btn').forEach(function(btn) {
          // Wire up Edit buttons
    document.querySelectorAll('.edit-product-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
            const productId = btn.getAttribute('data-id');
            startEditProduct(productId);
        });
    });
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

// ---------- ADD / UPDATE PRODUCT ----------
addProductBtn.addEventListener('click', async function() {
    const name = productNameInput.value.trim();
    const price = productPriceInput.value;
    const categoryId = productCategorySelect.value;
    const description = productDescInput.value.trim();
    const stock = productStockInput.value;
    const subcategory = document.getElementById('product-subcategory') ? document.getElementById('product-subcategory').value.trim() : '';
    const imageFile = productImageInput.files[0]; 

    if (name === '' || price === '' || categoryId === '' || stock === '') {
        productMessage.textContent = 'Fill name, price, category and stock.';
        productMessage.style.color = '#e94560';
        return;
    }

    addProductBtn.textContent = 'Saving...';
    productMessage.textContent = '';

    let result;

    if (editingProductId) {
        // UPDATE MODE
        result = await updateProduct(editingProductId, {
            name: name, price: price, categoryId: categoryId, 
            imageFile: imageFile, existingImage: editingProductImage,
            description: description, stock: stock, subcategory: subcategory
        });
    } else {
        // ADD MODE
        result = await addProduct({
            name: name, price: price, categoryId: categoryId, 
            imageFile: imageFile, description: description, stock: stock, subcategory: subcategory
        });
    }

    if (result.ok) {
        productMessage.textContent = editingProductId ? 'Product updated!' : 'Product added!';
        productMessage.style.color = '#4ade80';
        resetForm();
        await renderAdminProducts();
    } else {
        productMessage.textContent = result.message;
        productMessage.style.color = '#e94560';
        addProductBtn.textContent = editingProductId ? 'Update Product' : 'Add Product';
    }
});

async function startEditProduct(productId) {
    const products = await getProducts();
    const product = products.find(p => p.id === productId);
    if (!product) return;

    // Set edit mode
    editingProductId = product.id;
    editingProductImage = product.image;

    // Fill the form (Including Subcategory!)
    productNameInput.value = product.name;
    productPriceInput.value = product.price;
    productCategorySelect.value = product.category_id;
    productDescInput.value = product.description || '';
    productStockInput.value = product.stock;
    
    // THIS IS THE FIX: Load the subcategory into the input box
    const subcatInput = document.getElementById('product-subcategory');
    if (subcatInput) {
        subcatInput.value = product.subcategory || '';
    }

    // Update UI
    addProductBtn.textContent = 'Update Product';
    addProductBtn.style.backgroundColor = '#4ade80'; // Green
    cancelEditBtn.style.display = 'block';
    productMessage.textContent = '';

    // Show current image preview
    if (product.image) {
        imagePreview.src = product.image;
        imagePreview.style.display = 'block';
    }

    // Scroll to the form
    document.querySelector('.admin-card:nth-child(2)').scrollIntoView({ behavior: 'smooth' });
}

// Cancel Edit
cancelEditBtn.addEventListener('click', function() {
    resetForm();
});

function resetForm() {
    editingProductId = null;
    editingProductImage = null;
    
    productNameInput.value = '';
    productPriceInput.value = '';
    productDescInput.value = '';
    productStockInput.value = '';
    productCategorySelect.value = '';
    
    // Clear subcategory input
    const subcatInput = document.getElementById('product-subcategory');
    if (subcatInput) subcatInput.value = '';
    
    productImageInput.value = '';
    imagePreview.style.display = 'none';
    
    addProductBtn.textContent = 'Add Product';
    addProductBtn.style.backgroundColor = '#e94560'; // Pink
    cancelEditBtn.style.display = 'none';
    productMessage.textContent = '';
}
// ---------- SUBCATEGORY ADMIN LOGIC ----------
const subcatNameInput = document.getElementById('subcategory-name');
const subcatCatSelect = document.getElementById('subcategory-category');
const subcatImageInput = document.getElementById('subcategory-image');
const subcatImagePreview = document.getElementById('subcat-image-preview');
const addSubcatBtn = document.getElementById('add-subcategory-btn');
const subcatMessage = document.getElementById('subcategory-message');

// Preview subcat image
subcatImageInput.addEventListener('change', function() {
    const file = this.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            subcatImagePreview.src = e.target.result;
            subcatImagePreview.style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
});

// Populate the subcategory parent category dropdown
async function populateSubcatDropdown() {
    const categories = await getCategories();
    subcatCatSelect.innerHTML = '<option value="">Select Parent Category</option>';
    categories.forEach(cat => {
        subcatCatSelect.innerHTML += `<option value="${cat.id}">${cat.name}</option>`;
    });
}
populateSubcatDropdown(); // Call this when page loads

// Handle Add Subcategory
addSubcatBtn.addEventListener('click', async function() {
    const name = subcatNameInput.value.trim();
    const catId = subcatCatSelect.value;
    const file = subcatImageInput.files[0];

    if (!name || !catId) {
        subcatMessage.textContent = "Enter name and select a category.";
        subcatMessage.style.color = "#e94560";
        return;
    }

    addSubcatBtn.textContent = "Uploading...";
    const result = await addSubcategory({ name, categoryId: catId, imageFile: file });
    addSubcatBtn.textContent = "Add Subcategory";

    if (result.ok) {
        subcatMessage.textContent = "Subcategory added!";
        subcatMessage.style.color = "#4ade80";
        subcatNameInput.value = '';
        subcatImageInput.value = '';
        subcatImagePreview.style.display = 'none';
        // Refresh the product form dropdown
        if(typeof populateProductSubcatDropdown === 'function') populateProductSubcatDropdown();
    } else {
        subcatMessage.textContent = result.message;
        subcatMessage.style.color = "#e94560";
    }
});
// ---------- START ----------
checkAuth();