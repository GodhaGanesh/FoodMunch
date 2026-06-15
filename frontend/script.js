// ---------------- GLOBAL ----------------
let cart = JSON.parse(localStorage.getItem("cart")) || [];
let selectedItem = {};

// ---------------- SAVE ----------------
function saveCart() {
    localStorage.setItem("cart", JSON.stringify(cart));
}

// ---------------- CART COUNT ----------------
function updateCartCount() {
    const el = document.getElementById("cartCount");
    if (el) el.innerText = cart.length;
}
updateCartCount();

// ---------------- MODAL OPEN ----------------
function openModal(name, price, img) {
    selectedItem = { name, price, img };

    document.getElementById("modal").style.display = "block";
    document.getElementById("modalName").innerText = name;
    document.getElementById("modalPrice").innerText = "₹" + price;
    document.getElementById("modalImg").src = img;
}

// ---------------- CLOSE MODAL ----------------
function closeModal() {
    document.getElementById("modal").style.display = "none";
}

// ---------------- ADD ITEM ----------------
function addItem() {
    let qty = document.getElementById("qty").value;

    for (let i = 0; i < qty; i++) {
        cart.push(selectedItem);
    }

    saveCart();
    updateCartCount();

    alert("Added to cart!");
    closeModal();
}

// ---------------- CART PAGE ----------------
const container = document.getElementById("cartItems");

if (container) {
    let total = 0;

    if (cart.length === 0) {
        container.innerHTML = "<h3>Your cart is empty 😢</h3>";
    } else {
        cart.forEach((item, index) => {
            total += item.price;

            container.innerHTML += `
                <div class="food-card">
                    <img src="${item.img}" width="80">
                    <div>
                        <h3>${item.name}</h3>
                        <p>₹${item.price}</p>
                        <button onclick="removeItem(${index})">Remove</button>
                    </div>
                </div>
            `;
        });
    }

    document.getElementById("total").innerText = "Total: ₹" + total;
}

// ---------------- REMOVE ----------------
function removeItem(index) {
    cart.splice(index, 1);
    saveCart();
    location.reload();
}

// ---------------- ORDER ----------------
async function placeOrder() {
    const email = localStorage.getItem("userEmail");

    if (!email) {
        alert("Login required!");
        window.location.href = "login.html";
        return;
    }

    const res = await fetch("http://localhost:5000/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, items: cart })
    });

    let data;
    try {
        data = await res.json();
    } catch (e) {
        data = { message: await res.text() };
    }

    document.getElementById("status").innerText = data.message || 'Order placed';

    cart = [];
    saveCart();

    setTimeout(() => {
        const id = data.orderId ? ('?orderId=' + data.orderId) : '';
        window.location.href = "order.html" + id;
    }, 2000);
}

// ---------------- DYNAMIC MEALS (Spoonacular via backend) ----------------
async function fetchMeals() {
    try {
        const res = await fetch('/api/spoonacular/recipes?q=&number=8');
        const data = await res.json();
        const meals = data.results || [];
        const container = document.getElementById('dynamicMeals');
        if (!container) return;

        meals.slice(0, 8).forEach(meal => {
            const price = Math.floor(Math.random() * 250) + 120; // random price

            const col = document.createElement('div');
            col.className = 'col-12 col-md-6 col-lg-3';

            const card = document.createElement('div');
            card.className = 'menu-item-card shadow p-3 mb-3 glow';

            const img = document.createElement('img');
            img.src = meal.image;
            img.className = 'menu-item-image w-100';
            img.alt = meal.title || meal.name || 'dish';

            const title = document.createElement('h5');
            title.innerText = meal.title || meal.name || 'Dish';

            const link = document.createElement('a');
            link.className = 'menu-item-link';
            link.innerText = 'Add';

            card.appendChild(img);
            card.appendChild(title);
            card.appendChild(link);

            card.addEventListener('click', () => openModal(meal.title || meal.name, price, meal.image));

            col.appendChild(card);
            container.appendChild(col);
        });
    } catch (e) {
        console.error('Failed to load meals', e);
    }
}

// Trigger fetching on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fetchMeals);
} else {
    fetchMeals();
}
