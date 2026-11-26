const express = require("express");
const methodOverride = require("method-override");
const path = require("path");

const app = express();
const port = process.env.PORT || 3003;
let products = [
    {
        id: 1,
        name: "Wireless Headphones",
        price: 59.99,
        description: "Comfortable over-ear headphones with clear sound."
    },
    {
        id: 2,
        name: "Desk Lamp",
        price: 24.5,
        description: "Adjustable LED lamp for a home or office desk."
    },
    {
        id: 3,
        name: "Travel Mug",
        price: 18,
        description: "Reusable insulated mug for hot and cold drinks."
    }
];
let nextId = 4;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));

function getProduct(id) {
    return products.find(product => product.id === Number(id));
}

function getFormValues(body) {
    return {
        name: typeof body.name === "string" ? body.name.trim() : "",
        price: typeof body.price === "string" ? body.price.trim() : "",
        description: typeof body.description === "string" ? body.description.trim() : ""
    };
}

function validateProduct(values) {
    if (!values.name || !values.price || !values.description) {
        return "Enter a product name, price, and description.";
    }

    if (values.name.length > 100 || values.description.length > 1000) {
        return "Name must be 100 characters or fewer and description 1,000 characters or fewer.";
    }

    const price = Number(values.price);
    if (!Number.isFinite(price) || price < 0) {
        return "Price must be a valid number greater than or equal to zero.";
    }

    return null;
}

app.get("/", (req, res) => {
    res.redirect("/products");
});

app.get("/products", (req, res) => {
    res.render("products/index", { products });
});

app.get("/products/new", (req, res) => {
    res.render("products/new", {
        values: { name: "", price: "", description: "" },
        error: null
    });
});

app.post("/products", (req, res) => {
    const values = getFormValues(req.body);
    const error = validateProduct(values);

    if (error) {
        return res.status(400).render("products/new", { values, error });
    }

    products.push({
        id: nextId++,
        name: values.name,
        price: Number(values.price),
        description: values.description
    });

    res.redirect(303, "/products");
});

app.get("/products/:id", (req, res) => {
    const product = getProduct(req.params.id);
    if (!product) {
        return res.status(404).render("not-found", {
            message: "That product does not exist."
        });
    }

    res.render("products/show", { product });
});

app.get("/products/:id/edit", (req, res) => {
    const product = getProduct(req.params.id);
    if (!product) {
        return res.status(404).render("not-found", {
            message: "That product does not exist."
        });
    }

    res.render("products/edit", { product, error: null });
});

app.put("/products/:id", (req, res) => {
    const product = getProduct(req.params.id);
    if (!product) {
        return res.status(404).render("not-found", {
            message: "That product does not exist."
        });
    }

    const values = getFormValues(req.body);
    const error = validateProduct(values);
    if (error) {
        return res.status(400).render("products/edit", {
            product: { ...product, ...values },
            error
        });
    }

    product.name = values.name;
    product.price = Number(values.price);
    product.description = values.description;

    res.redirect(303, "/products/" + product.id);
});

app.delete("/products/:id", (req, res) => {
    const product = getProduct(req.params.id);
    if (!product) {
        return res.status(404).render("not-found", {
            message: "That product does not exist."
        });
    }

    products = products.filter(item => item.id !== product.id);
    res.redirect(303, "/products");
});

app.use((req, res) => {
    res.status(404).render("not-found", {
        message: "The requested page does not exist."
    });
});

app.listen(port, () => {
    console.log("Product CRUD app listening at http://localhost:" + port);
});
