const express = require("express");
const path = require("path");

const app = express();
const port = process.env.PORT || 3004;
let products = [
    { id: 1, name: "Wireless Headphones", price: 59.99, rating: 4.7 },
    { id: 2, name: "Desk Lamp", price: 24.5, rating: 4.3 },
    { id: 3, name: "Travel Mug", price: 18, rating: 4.5 }
];
let nextId = 4;

app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/products", (req, res) => {
    res.json(products);
});

app.get("/api/products/:id", (req, res) => {
    const product = products.find(item => item.id === Number(req.params.id));
    if (!product) {
        return res.status(404).json({ error: "Product not found." });
    }

    res.json(product);
});

app.post("/api/products", (req, res) => {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const price = req.body.price;
    const rating = req.body.rating;

    if (!name || name.length > 100) {
        return res.status(400).json({
            error: "Product name is required and must be 100 characters or fewer."
        });
    }

    if (price === undefined || price === null || price === "" ||
        !Number.isFinite(Number(price)) || Number(price) < 0) {
        return res.status(400).json({
            error: "Price must be a valid number greater than or equal to zero."
        });
    }

    if (rating === undefined || rating === null || rating === "" ||
        !Number.isFinite(Number(rating)) || Number(rating) < 1 || Number(rating) > 5) {
        return res.status(400).json({
            error: "Rating must be a number from 1 to 5."
        });
    }

    const product = {
        id: nextId++,
        name,
        price: Number(price),
        rating: Number(rating)
    };

    products.push(product);
    res.status(201).json(product);
});

app.use("/api", (req, res) => {
    res.status(404).json({ error: "API route not found." });
});

app.use((req, res) => {
    res.status(404).send("Page not found.");
});

app.listen(port, () => {
    console.log("Product API running at http://localhost:" + port);
});
