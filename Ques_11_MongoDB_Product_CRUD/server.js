require("dotenv").config();

const express = require("express");
const methodOverride = require("method-override");
const mongoose = require("mongoose");
const path = require("path");

const app = express();
const port = process.env.PORT || 3005;
const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/ques11_products";

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Product name is required."],
            trim: true,
            maxlength: [100, "Product name must be 100 characters or fewer."]
        },
        price: {
            type: Number,
            required: [true, "Product price is required."],
            min: [0, "Price cannot be negative."]
        },
        description: {
            type: String,
            required: [true, "Product description is required."],
            trim: true,
            maxlength: [1000, "Description must be 1,000 characters or fewer."]
        }
    },
    { timestamps: true }
);

const Product = mongoose.model("Product", productSchema);

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));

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

function renderNotFound(res) {
    return res.status(404).render("not-found", {
        message: "That product does not exist."
    });
}

app.get("/", (req, res) => {
    res.redirect("/products");
});

app.get("/products", async (req, res) => {
    const products = await Product.find().sort({ createdAt: -1 }).lean();
    res.render("products/index", { products });
});

app.get("/products/new", (req, res) => {
    res.render("products/new", {
        values: { name: "", price: "", description: "" },
        error: null
    });
});

app.post("/products", async (req, res) => {
    const values = getFormValues(req.body);
    const error = validateProduct(values);

    if (error) {
        return res.status(400).render("products/new", { values, error });
    }

    const product = new Product({
        name: values.name,
        price: Number(values.price),
        description: values.description
    });
    await product.save();

    res.redirect(303, "/products");
});

app.get("/products/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return renderNotFound(res);
    }

    const product = await Product.findById(req.params.id).lean();
    if (!product) {
        return renderNotFound(res);
    }

    res.render("products/show", { product });
});

app.get("/products/:id/edit", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return renderNotFound(res);
    }

    const product = await Product.findById(req.params.id).lean();
    if (!product) {
        return renderNotFound(res);
    }

    res.render("products/edit", { product, error: null });
});

app.put("/products/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return renderNotFound(res);
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
        return renderNotFound(res);
    }

    const values = getFormValues(req.body);
    const error = validateProduct(values);
    if (error) {
        return res.status(400).render("products/edit", {
            product: { ...product.toObject(), ...values },
            error
        });
    }

    product.name = values.name;
    product.price = Number(values.price);
    product.description = values.description;
    await product.save();

    res.redirect(303, "/products/" + product._id);
});

app.delete("/products/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return renderNotFound(res);
    }

    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
        return renderNotFound(res);
    }

    res.redirect(303, "/products");
});

app.use((req, res) => {
    res.status(404).render("not-found", {
        message: "The requested page does not exist."
    });
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    console.error(error);
    if (error.name === "ValidationError") {
        return res.status(400).render("error", {
            message: "The product data is invalid. Check the values and try again."
        });
    }

    res.status(500).render("error", {
        message: "An unexpected server error occurred. Please try again."
    });
});

mongoose.connect(mongoUri)
    .then(() => {
        app.listen(port, () => {
            console.log("MongoDB connected. Product app listening at http://localhost:" + port);
        });
    })
    .catch(error => {
        console.error("Could not connect to MongoDB:", error.message);
        process.exitCode = 1;
    });
