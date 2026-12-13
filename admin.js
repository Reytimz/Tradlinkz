// ============================================================
// TRADLINKZ — ADMIN LOGIC (FULL & FINAL)
// ============================================================

// Elements - Auth
const loginScreen = document.getElementById('login-screen');
const adminScreen = document.getElementById('admin-screen');
const emailInput = document.getElementById('email-input');
const passwordInput = document.getElementById('password-input');
const loginBtn = document.getElementById('login-btn');
const loginError = document.getElementById('login-error');
const logoutBtn = document.getElementById('logout-btn');

// Elements - Category
const categoryNameInput = document.getElementById('category-name');
const addCategoryBtn = document.getElementById('add-category-btn');
const categoryMessage = document.getElementById('category-message');
const categoryList = document.getElementById('category-list');

// Elements - Subcategory
const subcatNameInput = document.getElementById('subcategory-name');
const subcatCatSelect = document.getElementById('subcategory-category');
const subcatImageInput = document.getElementById('subcategory-image');
const subcatImagePreview = document.getElementById('subcat-image-preview');
const addSubcatBtn = document.getElementById('add-subcategory-btn');
const cancelSubcatEditBtn = document.getElementById('cancel-subcat-edit-btn');
const subcatMessage = document.getElementById('subcategory-message');
const subcatListDiv = document.getElementById('subcategory-list');

// Elements - Product
const productNameInput = document.getElementById('product-name');
const productPriceInput = document.getElementById('product-price');
const productCategorySelect = document.getElementById('product-category');
const productSubcatInput = document.getElementById('product-subcategory');
const productDescInput = document.getElementById('product-description');
const productStockInput = document.getElementById('product-stock');
const productImageInput = document.getElementById('product-image');
const imagePreview = document.getElementById('image-preview');
const addProductBtn = document.getElementById('add-product-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const productMessage = document.getElementById('product-message');
const adminProductList = document.getElementById('admin-product-list');

// Edit Modes
let editingProductId = null;
let editingProductImage = null;
let editingSubcatId = null;
let editingSubcatImage = null;

// ---------- AUTHENTICATION ----------
async function checkAuth() {
    const user = await getCurrentAdmin();
    
    // ONLY allow access if logged in AND email matches
    if (user && user.email === 'tradlinkzinternational@gmail.com') {
        loginScreen.style.display = 'none';
        adminScreen.style.display = 'block';
        await loadAdminData();
    } else if (user) {
        alert("Access Denied. You are not the administrator.");
        window.location.href = '/index.html'; 
    } else {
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
    await populateSubcatDropdown(); // THIS IS THE MISSING FUNCTION
    await renderAdminProducts();
    await renderAdminSubcategories();
}

// ---------- CATEGORIES ----------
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
        await populateSubcatDropdown();
    } else {
        categoryMessage.textContent = result.message;
        categoryMessage.style.color = '#e94560';
    }
});

// ---------- SUBCATEGORIES ----------
async function populateSubcatDropdown() {
    const categories = await getCategories();
    subcatCatSelect.innerHTML = '<option value="">Select Parent Category</option>';
    categories.forEach(cat => {
        subcatCatSelect.innerHTML += `<option value="${cat.id}">${cat.name}</option>`;
    });
}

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

async function renderAdminSubcategories() {
    const categories = await getCategories();
    let allSubcats = [];
    
    for (let cat of categories) {
        const subcats = await getSubcategoriesByCategory(cat.id);
        subcats.forEach(s => {
            s.parentCategoryName = cat.name;
            allSubcats.push(s);
        });
    }

    subcatListDiv.innerHTML = allSubcats.length ? '' : '<p>No subcategories yet.</p>';
    
    allSubcats.forEach(sub => {
        const div = document.createElement('div');
        div.className = 'admin-list-item';
        div.style.display = 'flex';
        div.style.alignItems = 'center';
        div.style.justifyContent = 'space-between';
        div.innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px;">
                <img src="${sub.image || 'https://via.placeholder.com/40?text=No+Img'}" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover;">
                <div>
                    <strong>${sub.name}</strong><br>
                    <small>${sub.parentCategoryName}</small>
                </div>
            </div>
            <button class="edit-subcat-btn" data-id="${sub.id}" style="background-color: #112240; border: 1px solid #E6F1FF; padding: 6px 12px; border-radius: 3px; cursor: pointer; color: white; font-size: 0.8rem;">Edit</button>
        `;
        subcatListDiv.appendChild(div);
    });

    document.querySelectorAll('.edit-subcat-btn').forEach(btn => {
        btn.addEventListener('click', async function() {
            const id = this.getAttribute('data-id');
            const sub = allSubcats.find(s => s.id === id);
            if (!sub) return;

            editingSubcatId = sub.id;
            editingSubcatImage = sub.image;

            subcatNameInput.value = sub.name;
            subcatCatSelect.value = sub.category_id;
            
            if (sub.image) {
                subcatImagePreview.src = sub.image;
                subcatImagePreview.style.display = 'block';
            } else {
                subcatImagePreview.style.display = 'none';
            }

            addSubcatBtn.textContent = 'Update Subcategory';
            addSubcatBtn.style.backgroundColor = '#4ade80';
            cancelSubcatEditBtn.style.display = 'block';
            subcatMessage.textContent = '';
            
            document.querySelector('.admin-card:nth-child(2)').scrollIntoView({ behavior: 'smooth' });
        });
    });
}

cancelSubcatEditBtn.addEventListener('click', function() {
    resetSubcatForm();
});

function resetSubcatForm() {
    editingSubcatId = null;
    editingSubcatImage = null;
    subcatNameInput.value = '';
    subcatImageInput.value = '';
    subcatImagePreview.style.display = 'none';
    addSubcatBtn.textContent = 'Add Subcategory';
    addSubcatBtn.style.backgroundColor = '#e94560';
    cancelSubcatEditBtn.style.display = 'none';
    subcatMessage.textContent = '';
}

addSubcatBtn.addEventListener('click', async function() {
    const name = subcatNameInput.value.trim();
    const catId = subcatCatSelect.value;
    const file = subcatImageInput.files[0];

    if (!name || !catId) {
        subcatMessage.textContent = "Enter name and select a category.";
        subcatMessage.style.color = "#e94560";
        return;
    }

    addSubcatBtn.textContent = "Saving...";
    let result;

    if (editingSubcatId) {
        result = await updateSubcategory(editingSubcatId, {
            name: name, categoryId: catId, imageFile: file, existingImage: editingSubcatImage
        });
    } else {
        result = await addSubcategory({ name, categoryId: catId, imageFile: file });
    }

    if (result.ok) {
        subcatMessage.textContent = editingSubcatId ? "Subcategory updated!" : "Subcategory added!";
        subcatMessage.style.color = "#4ade80";
        resetSubcatForm();
        await renderAdminSubcategories();
    } else {
        subcatMessage.textContent = result.message;
        subcatMessage.style.color = "#e94560";
        addSubcatBtn.textContent = editingSubcatId ? 'Update Subcategory' : 'Add Subcategory';
    }
});

// ---------- PRODUCTS ----------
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
            <br><small>${cat ? cat.name : 'Unknown category'} | Sub: ${p.subcategory || 'None'} | Stock: ${p.stock}</small>
            <div style="margin-top: 10px; display: flex; gap: 10px;">
                <button data-id="${p.id}" class="edit-product-btn" style="background-color: #112240; border: 1px solid #E6F1FF; padding: 6px 12px; border-radius: 3px; cursor: pointer; color: white; font-size: 0.8rem;">Edit</button>
                <button data-id="${p.id}" class="delete-product-btn">Delete</button>
            </div>
        `;
        adminProductList.appendChild(div);
    });
    
    document.querySelectorAll('.delete-product-btn').forEach(function(btn) {
        btn.addEventListener('click', async function() {
            await deleteProduct(btn.getAttribute('data-id'));
            await renderAdminProducts();
        });
    });

    document.querySelectorAll('.edit-product-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
            const productId = btn.getAttribute('data-id');
            startEditProduct(productId);
        });
    });
}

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

async function startEditProduct(productId) {
    const products = await getProducts();
    const product = products.find(p => p.id === productId);
    if (!product) return;

    editingProductId = product.id;
    editingProductImage = product.image;

    productNameInput.value = product.name;
    productPriceInput.value = product.price;
    productCategorySelect.value = product.category_id;
    productSubcatInput.value = product.subcategory || '';
    productDescInput.value = product.description || '';
    productStockInput.value = product.stock;
    
    addProductBtn.textContent = 'Update Product';
    addProductBtn.style.backgroundColor = '#4ade80';
    cancelEditBtn.style.display = 'block';
    productMessage.textContent = '';

    if (product.image) {
        imagePreview.src = product.image;
        imagePreview.style.display = 'block';
    }

    document.querySelector('.admin-card:nth-child(3)').scrollIntoView({ behavior: 'smooth' });
}

cancelEditBtn.addEventListener('click', function() {
    resetProductForm();
});

function resetProductForm() {
    editingProductId = null;
    editingProductImage = null;
    
    productNameInput.value = '';
    productPriceInput.value = '';
    productDescInput.value = '';
    productStockInput.value = '';
    productCategorySelect.value = '';
    productSubcatInput.value = '';
    
    productImageInput.value = '';
    imagePreview.style.display = 'none';
    
    addProductBtn.textContent = 'Add Product';
    addProductBtn.style.backgroundColor = '#e94560';
    cancelEditBtn.style.display = 'none';
    productMessage.textContent = '';
}

addProductBtn.addEventListener('click', async function() {
    const name = productNameInput.value.trim();
    const price = productPriceInput.value;
    const categoryId = productCategorySelect.value;
    const description = productDescInput.value.trim();
    const stock = productStockInput.value;
    const subcategory = productSubcatInput.value.trim();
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
        result = await updateProduct(editingProductId, {
            name: name, price: price, categoryId: categoryId, 
            imageFile: imageFile, existingImage: editingProductImage,
            description: description, stock: stock, subcategory: subcategory
        });
    } else {
        result = await addProduct({
            name: name, price: price, categoryId: categoryId, 
            imageFile: imageFile, description: description, stock: stock, subcategory: subcategory
        });
    }

    if (result.ok) {
        productMessage.textContent = editingProductId ? 'Product updated!' : 'Product added!';
        productMessage.style.color = '#4ade80';
        resetProductForm();
        await renderAdminProducts();
    } else {
        productMessage.textContent = result.message;
        productMessage.style.color = '#e94560';
        addProductBtn.textContent = editingProductId ? 'Update Product' : 'Add Product';
    }
});

// ---------- START ----------
checkAuth();