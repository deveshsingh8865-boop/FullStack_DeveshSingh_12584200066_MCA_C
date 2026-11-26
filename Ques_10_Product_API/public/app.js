const productForm = document.getElementById("productForm");
const productList = document.getElementById("productList");
const productCount = document.getElementById("productCount");
const loadMessage = document.getElementById("loadMessage");
const formMessage = document.getElementById("formMessage");
const submitButton = document.getElementById("submitButton");
const refreshButton = document.getElementById("refreshButton");

function showFormMessage(message, type) {
    formMessage.textContent = message;
    formMessage.className = "message " + type;
}

function createDetail(label, value) {
    const row = document.createElement("div");
    row.className = "detail-row";

    const term = document.createElement("dt");
    term.textContent = label;

    const description = document.createElement("dd");
    description.textContent = value;

    row.append(term, description);
    return row;
}

function renderProducts(products) {
    productList.replaceChildren();

    products.forEach(product => {
        const card = document.createElement("article");
        card.className = "product-card";

        const heading = document.createElement("div");
        heading.className = "product-heading";

        const name = document.createElement("h3");
        name.textContent = product.name;

        const rating = document.createElement("span");
        rating.className = "rating";
        rating.textContent = product.rating + " / 5 ★";

        heading.append(name, rating);

        const details = document.createElement("dl");
        details.append(
            createDetail("Product ID", String(product.id)),
            createDetail("Price", "$" + Number(product.price).toFixed(2)),
            createDetail("Rating", product.rating + " out of 5")
        );

        card.append(heading, details);
        productList.appendChild(card);
    });

    productCount.textContent = "(" + products.length + ")";
    productList.setAttribute("aria-busy", "false");
}

async function loadProducts() {
    loadMessage.textContent = "Loading products...";
    loadMessage.className = "load-message";
    productList.setAttribute("aria-busy", "true");
    refreshButton.disabled = true;

    try {
        const response = await fetch("/api/products");
        const products = await response.json();

        if (!response.ok) {
            throw new Error(products.error || "Could not load products.");
        }

        if (!Array.isArray(products)) {
            throw new Error("The API returned an invalid product list.");
        }

        renderProducts(products);
        loadMessage.textContent = products.length
            ? ""
            : "No products yet. Use the form to add one.";
    } catch (error) {
        productList.replaceChildren();
        productCount.textContent = "";
        productList.setAttribute("aria-busy", "false");
        loadMessage.textContent = error.message;
        loadMessage.className = "load-message error";
    } finally {
        refreshButton.disabled = false;
    }
}

productForm.addEventListener("submit", async event => {
    event.preventDefault();
    showFormMessage("", "");
    submitButton.disabled = true;
    submitButton.textContent = "Adding...";

    const formData = new FormData(productForm);
    const newProduct = {
        name: formData.get("name").trim(),
        price: Number(formData.get("price")),
        rating: Number(formData.get("rating"))
    };

    try {
        const response = await fetch("/api/products", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(newProduct)
        });
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not add the product.");
        }

        productForm.reset();
        showFormMessage("Product added successfully.", "success");
        await loadProducts();
    } catch (error) {
        showFormMessage(error.message, "error");
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Add product";
    }
});

refreshButton.addEventListener("click", loadProducts);
loadProducts();
