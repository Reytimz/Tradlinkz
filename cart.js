let cart = JSON.parse(localStorage.getItem('tradlinkz-cart')) || [];

const cartItemsDiv = document.getElementById('cart-items');
const cartSubtotal = document.getElementById('cart-subtotal');
const deliveryFeeDisplay = document.getElementById('delivery-fee');
const cartTotal = document.getElementById('cart-total');

// SET YOUR DELIVERY FEE HERE
const DELIVERY_FEE = 4000; 

function saveCart() {
    localStorage.setItem('tradlinkz-cart', JSON.stringify(cart));
}

// ---------- 1. RENDER CART ----------
function renderCart() {
    if (cart.length === 0) {
        cartItemsDiv.innerHTML = '<p>Your cart is empty.</p>';
        cartSubtotal.textContent = '₦0';
        deliveryFeeDisplay.textContent = '₦0';
        cartTotal.textContent = '₦0';
        return;
    }

    cartItemsDiv.innerHTML = '';
    let subtotal = 0;
    
    cart.forEach(function(item) {
        const itemTotal = item.price * item.quantity;
        subtotal += itemTotal;
        
        const div = document.createElement('div');
        div.className = 'cart-item';
        const imgSrc = (item.image && item.image !== "") ? item.image : 'https://via.placeholder.com/50?text=No+Img';
        
        div.innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px; flex: 1;">
                <img src="${imgSrc}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 5px;">
                <div>
                    <span style="display: block; font-size: 0.95rem; margin-bottom: 5px;">${item.name}</span>
                    <div class="qty-controls">
                        <button class="qty-btn" onclick="changeQuantity('${item.id}', -1)">−</button>
                        <span class="qty-number">${item.quantity}</span>
                        <button class="qty-btn" onclick="changeQuantity('${item.id}', 1)">+</button>
                    </div>
                </div>
            </div>
            <span style="font-weight: bold;">₦${itemTotal.toLocaleString()}</span>
        `;
        cartItemsDiv.appendChild(div);
    });
    
    const grandTotal = subtotal + DELIVERY_FEE;

    cartSubtotal.textContent = '₦' + subtotal.toLocaleString();
    deliveryFeeDisplay.textContent = '₦' + DELIVERY_FEE.toLocaleString();
    cartTotal.textContent = '₦' + grandTotal.toLocaleString();
}

// ---------- 2. CHANGE QUANTITY ----------
function changeQuantity(productId, amount) {
    const itemIndex = cart.findIndex(item => item.id === productId);
    if (itemIndex > -1) {
        cart[itemIndex].quantity += amount;
        if (cart[itemIndex].quantity <= 0) {
            cart.splice(itemIndex, 1);
        }
        saveCart();
        renderCart();
    }
}

// ---------- 3. BUILD MESSAGE HELPER ----------
function buildOrderMessage() {
    if (cart.length === 0) {
        alert("Your cart is empty.");
        return null;
    }

    const address = document.getElementById('delivery-address').value.trim();
    const phone = document.getElementById('phone-number').value.trim();

    if (!address || !phone) {
        alert("Please enter your delivery address AND phone number before checking out.");
        return null;
    }

    let subtotal = 0;
    let message = "Hello Tradlinkz! I would like to place an order:\n\n";

    cart.forEach(function(item) {
        const itemTotal = item.price * item.quantity;
        subtotal += itemTotal;
        message += `- ${item.name} (x${item.quantity}): ₦${itemTotal.toLocaleString()}\n`;
    });

    const grandTotal = subtotal + DELIVERY_FEE;

    message += `\n*Subtotal: ₦${subtotal.toLocaleString()}*`;
    message += `\nDelivery Fee: ₦${DELIVERY_FEE.toLocaleString()}`;
    message += `\n*GRAND TOTAL: ₦${grandTotal.toLocaleString()}*`;
    
    message += `\n\n*Customer Details:*`;
    message += `\nPhone: ${phone}`;
    message += `\nAddress: ${address}`;

    return message;
}

// Function to clear cart after successful order generation
function clearCart() {
    cart = [];
    saveCart();
    renderCart();
    document.getElementById('delivery-address').value = '';
    document.getElementById('phone-number').value = '';
}

// ---------- 4. WHATSAPP CHECKOUT ----------
document.getElementById('checkout-btn').addEventListener('click', async function() {
    const message = buildOrderMessage();
    if (!message) return;

    const { data: { session } } = await supabaseClient.auth.getSession();
    const userEmail = session ? session.user.email : 'Guest';
    const finalMessage = message + `\nEmail: ${userEmail}`;

    // ⚠️ REPLACE WITH YOUR WHATSAPP NUMBER
    const MY_WHATSAPP_NUMBER = "2348143625565"; 
    
    const encoded = encodeURIComponent(finalMessage);
    window.open(`https://wa.me/${MY_WHATSAPP_NUMBER}?text=${encoded}`, '_blank');
    clearCart();
});

// ---------- 5. EMAIL CHECKOUT ----------
document.getElementById('email-btn').addEventListener('click', function() {
    const message = buildOrderMessage();
    if (!message) return;

    // ⚠️ REPLACE WITH YOUR EMAIL
    const MY_EMAIL = "tradlinkzinternational@gmail.com"; 
    
    const subject = encodeURIComponent("New Order from Tradlinkz Website");
    const body = encodeURIComponent(message);
    window.location.href = `mailto:${MY_EMAIL}?subject=${subject}&body=${body}`;
    clearCart();
});

// ---------- 6. TELEGRAM CHECKOUT ----------
document.getElementById('telegram-btn').addEventListener('click', async function() {
    const message = buildOrderMessage();
    if (!message) return;

    const { data: { session } } = await supabaseClient.auth.getSession();
    const userEmail = session ? session.user.email : 'Guest';
    const finalMessage = message + `\nEmail: ${userEmail}`;

    // ⚠️ REPLACE WITH YOUR TELEGRAM USERNAME (no @ symbol)
    const MY_TELEGRAM_USERNAME = "tradlinkztg"; 
    
    const encoded = encodeURIComponent(finalMessage);
    window.open(`https://t.me/${MY_TELEGRAM_USERNAME}?text=${encoded}`, '_blank');
    clearCart();
});

// ---------- 7. SMS CHECKOUT ----------
document.getElementById('sms-btn').addEventListener('click', function() {
    const message = buildOrderMessage();
    if (!message) return;

    // ⚠️ REPLACE WITH YOUR PHONE NUMBER (with the + sign)
    const MY_PHONE = "+2348143625565"; 
    
    const encoded = encodeURIComponent(message);
    window.location.href = `sms:${MY_PHONE}?body=${encoded}`;
    clearCart();
});

// ---------- START ----------
renderCart();