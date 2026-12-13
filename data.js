// ============================================================
// TRADLINKZ — SUPABASE DATA LAYER (PATH B)
// ============================================================

// PASTE YOUR SUPABASE URL AND PUBLISHABLE KEY HERE
const SUPABASE_URL = 'https://rmbqppdhubyufvhkbizl.supabase.co';
const SUPABASE_KEY = 'sb_publishable_jg4u3uuEGihuMYiJxz1nDA_bmjeecrd';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// ---------- READ ----------
async function getCategories() {
    const { data, error } = await supabaseClient.from('categories').select('*').order('created_at', { ascending: true });
    if (error) { console.error(error); return []; }
    return data;
}

async function getProducts() {
    const { data, error } = await supabaseClient.from('products').select('*').order('created_at', { ascending: false });
    if (error) { console.error(error); return []; }
    return data;
}

async function getProductsByCategory(categoryId) {
    const { data, error } = await supabaseClient.from('products').select('*').eq('category_id', categoryId);
    if (error) { console.error(error); return []; }
    return data;
}

// ---------- WRITE (Categories) ----------
async function addCategory(name) {
    const { data, error } = await supabaseClient.from('categories').insert([{ name: name }]).select();
    if (error) { return { ok: false, message: error.message }; }
    return { ok: true, category: data[0] };
}

// ---------- WRITE (Products) ----------
async function addProduct(productData) {
    let imageUrl = null;
    
    if (productData.imageFile) {
        const fileExt = productData.imageFile.name.split('.').pop();
        const fileName = `${Date.now()}.${fileExt}`;
        
        const { data: uploadData, error: uploadError } = await supabaseClient.storage
            .from('product-images')
            .upload(fileName, productData.imageFile);

        if (uploadError) {
            return { ok: false, message: 'Image upload failed: ' + uploadError.message };
        }

        const { data: urlData } = supabaseClient.storage
            .from('product-images')
            .getPublicUrl(fileName);
            
        imageUrl = urlData.publicUrl;
    }

    const { data, error } = await supabaseClient.from('products').insert([{
        name: productData.name,
        price: productData.price,
        category_id: productData.categoryId,
        image: imageUrl,
        description: productData.description,
        stock: productData.stock,
        subcategory: productData.subcategory
    }]).select();

    if (error) { return { ok: false, message: error.message }; }
    return { ok: true, product: data[0] };
}
// ---------- UPDATE EXISTING PRODUCT ----------
async function updateProduct(productId, productData) {
    let imageUrl = productData.existingImage; // Keep the old image by default

    // If the admin uploaded a NEW image, upload it first
    if (productData.imageFile) {
        const fileExt = productData.imageFile.name.split('.').pop();
        const fileName = `${Date.now()}.${fileExt}`;
        
        const { data: uploadData, error: uploadError } = await supabaseClient.storage
            .from('product-images')
            .upload(fileName, productData.imageFile);

        if (uploadError) {
            return { ok: false, message: 'Image upload failed: ' + uploadError.message };
        }

        const { data: urlData } = supabaseClient.storage
            .from('product-images')
            .getPublicUrl(fileName);
            
        imageUrl = urlData.publicUrl;
    }

    // Update the database record
    const { data, error } = await supabaseClient.from('products').update({
        name: productData.name,
        price: productData.price,
        category_id: productData.categoryId,
        image: imageUrl,
        description: productData.description,
        stock: productData.stock,
        subcategory: productData.subcategory
    }).eq('id', productId).select();

    if (error) { return { ok: false, message: error.message }; }
    return { ok: true, product: data[0] };
}

async function deleteProduct(productId) {
    const { error } = await supabaseClient.from('products').delete().eq('id', productId);
    if (error) console.error(error);
}

// ---------- AUTHENTICATION (Admin) ----------
async function adminLogin(email, password) {
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, message: error.message };
    return { ok: true, user: data.user };
}

async function adminLogout() {
    await supabaseClient.auth.signOut();
}

async function getCurrentAdmin() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    return session ? session.user : null;
}
// ---------- SUBCATEGORY OPERATIONS ----------
async function addSubcategory(subcatData) {
    let imageUrl = null;
    
    // 1. Upload Image if provided
    if (subcatData.imageFile) {
        const fileExt = subcatData.imageFile.name.split('.').pop();
        const fileName = `subcat_${Date.now()}.${fileExt}`;
        
        const { data: uploadData, error: uploadError } = await supabaseClient.storage
            .from('product-images') // Reusing your existing bucket
            .upload(fileName, subcatData.imageFile);

        if (uploadError) return { ok: false, message: 'Image upload failed: ' + uploadError.message };

        const { data: urlData } = supabaseClient.storage
            .from('product-images')
            .getPublicUrl(fileName);
        imageUrl = urlData.publicUrl;
    }

    // 2. Save to Database
    const { data, error } = await supabaseClient.from('subcategories').insert([{
        name: subcatData.name,
        category_id: subcatData.categoryId,
        image: imageUrl
    }]).select();

    if (error) return { ok: false, message: error.message };
    return { ok: true, subcategory: data[0] };
}

async function getSubcategoriesByCategory(categoryId) {
    const { data, error } = await supabaseClient.from('subcategories')
        .select('*')
        .eq('category_id', categoryId)
        .order('created_at', { ascending: true });
    if (error) return [];
    return data;
}
async function updateSubcategory(subcatId, subcatData) {
    let imageUrl = subcatData.existingImage; 

    if (subcatData.imageFile) {
        const fileExt = subcatData.imageFile.name.split('.').pop();
        const fileName = `subcat_${Date.now()}.${fileExt}`;
        
        const { data: uploadData, error: uploadError } = await supabaseClient.storage
            .from('product-images')
            .upload(fileName, subcatData.imageFile);

        if (uploadError) return { ok: false, message: 'Image upload failed: ' + uploadError.message };

        const { data: urlData } = supabaseClient.storage
            .from('product-images')
            .getPublicUrl(fileName);
        imageUrl = urlData.publicUrl;
    }

    const { data, error } = await supabaseClient.from('subcategories').update({
        name: subcatData.name,
        category_id: subcatData.categoryId,
        image: imageUrl
    }).eq('id', subcatId).select();

    if (error) return { ok: false, message: error.message };
    return { ok: true, subcategory: data[0] };
}
// ---------- RATING OPERATIONS ----------
async function getProductRating(productId) {
    const { data, error } = await supabaseClient.from('ratings').select('rating, user_email').eq('product_id', productId);
    if (error || data.length === 0) return { average: 0, count: 0, userRating: null };
    
    let sum = 0;
    let userRating = null;
    
    // Check if current user already rated
    const { data: { session } } = await supabaseClient.auth.getSession();
    const currentUserEmail = session ? session.user.email : null;

    data.forEach(r => {
        sum += r.rating;
        if (currentUserEmail && r.user_email === currentUserEmail) {
            userRating = r.rating;
        }
    });

    return {
        average: (sum / data.length).toFixed(1),
        count: data.length,
        userRating: userRating
    };
}

async function submitRating(productId, rating) {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) return { ok: false, message: "Please log in to rate." };

    const userEmail = session.user.email;

    // Upsert (insert if new, update if they already rated)
    const { error } = await supabaseClient.from('ratings').upsert({
        product_id: productId,
        user_email: userEmail,
        rating: rating
    }, { onConflict: 'product_id, user_email' });

    if (error) return { ok: false, message: error.message };
    return { ok: true };
}