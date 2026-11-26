require("dotenv").config();

const crypto = require("crypto");
const express = require("express");
const session = require("express-session");
const methodOverride = require("method-override");
const mongoose = require("mongoose");
const path = require("path");
const Stripe = require("stripe");

const app = express();
const port = process.env.PORT || 3006;
const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/ques12_ecommerce";
const appUrl = (process.env.APP_URL || "http://localhost:" + port).replace(/\/+$/, "");
const stripeSecretKey = process.env.STRIPE_SECRET_KEY || "";
const stripe = stripeSecretKey.startsWith("sk_test_")
    ? new Stripe(stripeSecretKey)
    : null;

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },
        price: {
            type: Number,
            required: true,
            min: 0
        },
        description: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000
        }
    },
    { timestamps: true }
);

const orderItemSchema = new mongoose.Schema(
    {
        productId: { type: mongoose.Schema.Types.ObjectId, required: true },
        name: { type: String, required: true },
        unitPrice: { type: Number, required: true, min: 0 },
        quantity: { type: Number, required: true, min: 1 }
    },
    { _id: false }
);

const orderSchema = new mongoose.Schema(
    {
        items: { type: [orderItemSchema], required: true },
        total: { type: Number, required: true, min: 0 },
        paymentStatus: {
            type: String,
            enum: ["pending", "paid", "failed"],
            default: "pending"
        },
        stripeSessionId: { type: String, unique: true, sparse: true },
        paidAt: Date
    },
    { timestamps: true }
);

const Product = mongoose.model("Product", productSchema);
const Order = mongoose.model("Order", orderSchema);

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.post(
    "/webhooks/stripe",
    express.raw({ type: "application/json" }),
    async (req, res) => {
        if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
            return res.status(503).send("Stripe webhook is not configured.");
        }

        let event;
        try {
            event = stripe.webhooks.constructEvent(
                req.body,
                req.headers["stripe-signature"],
                process.env.STRIPE_WEBHOOK_SECRET
            );
        } catch (error) {
            return res.status(400).send("Invalid Stripe webhook signature.");
        }

        if (
            event.type === "checkout.session.completed" ||
            event.type === "checkout.session.async_payment_succeeded"
        ) {
            const order = await markOrderPaid(event.data.object);
            if (!order) {
                return res.status(500).send("Order is not ready for fulfillment.");
            }
        } else if (event.type === "checkout.session.async_payment_failed") {
            await markOrderFailed(event.data.object);
        }

        res.json({ received: true });
    }
);

app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));
app.use(session({
    name: "ques12.sid",
    secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex"),
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 2 * 60 * 60 * 1000
    }
}));

function isSeller(req) {
    return req.session.seller === true;
}

function requireSeller(req, res, next) {
    if (!isSeller(req)) {
        return res.redirect("/seller/login");
    }

    next();
}

function safeEqual(first, second) {
    const firstBuffer = Buffer.from(first);
    const secondBuffer = Buffer.from(second);
    return firstBuffer.length === secondBuffer.length &&
        crypto.timingSafeEqual(firstBuffer, secondBuffer);
}

function getProductValues(body) {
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

async function loadCart(req) {
    const cart = req.session.cart || {};
    const ids = Object.keys(cart);
    if (ids.length === 0) {
        return { items: [], total: 0 };
    }

    const products = await Product.find({ _id: { $in: ids } }).lean();
    const productMap = new Map(products.map(product => [product._id.toString(), product]));
    const items = [];

    for (const [id, quantity] of Object.entries(cart)) {
        const product = productMap.get(id);
        if (product && Number.isInteger(quantity) && quantity > 0) {
            items.push({
                product,
                quantity,
                subtotal: product.price * quantity
            });
        } else {
            delete cart[id];
        }
    }

    req.session.cart = cart;
    return {
        items,
        total: items.reduce((sum, item) => sum + item.subtotal, 0)
    };
}

async function markOrderPaid(stripeSession) {
    const orderId = stripeSession.metadata && stripeSession.metadata.orderId;
    if (
        stripeSession.payment_status !== "paid" ||
        !mongoose.isValidObjectId(orderId)
    ) {
        return null;
    }

    let order = await Order.findOneAndUpdate(
        {
            _id: orderId,
            stripeSessionId: stripeSession.id,
            paymentStatus: { $ne: "paid" }
        },
        { $set: { paymentStatus: "paid", paidAt: new Date() } },
        { new: true }
    );

    if (!order) {
        order = await Order.findOne({
            _id: orderId,
            stripeSessionId: stripeSession.id,
            paymentStatus: "paid"
        });
    }

    return order;
}

async function markOrderFailed(stripeSession) {
    await Order.updateOne(
        {
            stripeSessionId: stripeSession.id,
            paymentStatus: "pending"
        },
        { $set: { paymentStatus: "failed" } }
    );
}

app.get("/", async (req, res) => {
    const products = await Product.find().sort({ createdAt: -1 }).lean();
    const cartCount = Object.values(req.session.cart || {})
        .reduce((total, quantity) => total + quantity, 0);

    res.render("store", { products, cartCount });
});

app.post("/cart/add/:productId", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.productId)) {
        return res.status(404).render("message", {
            title: "Product not found",
            message: "That product does not exist.",
            link: "/",
            linkText: "Continue shopping"
        });
    }

    const product = await Product.findById(req.params.productId).select("_id");
    if (!product) {
        return res.status(404).render("message", {
            title: "Product not found",
            message: "That product does not exist.",
            link: "/",
            linkText: "Continue shopping"
        });
    }

    req.session.cart = req.session.cart || {};
    const id = product._id.toString();
    req.session.cart[id] = Math.min((req.session.cart[id] || 0) + 1, 20);
    res.redirect("/cart");
});

app.get("/cart", async (req, res) => {
    const cart = await loadCart(req);
    res.render("cart", {
        ...cart,
        stripeEnabled: Boolean(stripe),
        notice: req.query.cancelled
            ? "Checkout was cancelled. Your cart is still here."
            : null,
        error: null
    });
});

app.post("/cart/update/:productId", async (req, res) => {
    const id = req.params.productId;
    const quantity = Number(req.body.quantity);
    const product = mongoose.isValidObjectId(id)
        ? await Product.findById(id).select("_id")
        : null;

    if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        const cart = await loadCart(req);
        return res.status(400).render("cart", {
            ...cart,
            stripeEnabled: Boolean(stripe),
            notice: null,
            error: "Choose a quantity between 1 and 20 for an available product."
        });
    }

    req.session.cart = req.session.cart || {};
    req.session.cart[product._id.toString()] = quantity;
    res.redirect("/cart");
});

app.post("/cart/remove/:productId", (req, res) => {
    if (req.session.cart) {
        delete req.session.cart[req.params.productId];
    }
    res.redirect("/cart");
});

app.post("/checkout", async (req, res, next) => {
    if (!stripe) {
        const cart = await loadCart(req);
        return res.status(503).render("cart", {
            ...cart,
            stripeEnabled: false,
            notice: null,
            error: "Stripe test mode is not configured. Add a valid STRIPE_SECRET_KEY starting with sk_test_ to your .env file."
        });
    }

    const cart = await loadCart(req);
    if (cart.items.length === 0) {
        return res.redirect("/cart");
    }

    const order = new Order({
        items: cart.items.map(item => ({
            productId: item.product._id,
            name: item.product.name,
            unitPrice: item.product.price,
            quantity: item.quantity
        })),
        total: cart.total,
        paymentStatus: "pending"
    });
    await order.save();

    try {
        const checkoutSession = await stripe.checkout.sessions.create({
            mode: "payment",
            line_items: cart.items.map(item => ({
                quantity: item.quantity,
                price_data: {
                    currency: "usd",
                    unit_amount: Math.round(item.product.price * 100),
                    product_data: { name: item.product.name }
                }
            })),
            metadata: { orderId: order._id.toString() },
            client_reference_id: order._id.toString(),
            success_url: appUrl + "/checkout/success?session_id={CHECKOUT_SESSION_ID}",
            cancel_url: appUrl + "/cart?cancelled=1"
        });

        order.stripeSessionId = checkoutSession.id;
        await order.save();
        return res.redirect(303, checkoutSession.url);
    } catch (error) {
        if (!order.stripeSessionId) {
            await Order.deleteOne({ _id: order._id });
        }
        return next(error);
    }
});

app.get("/checkout/success", async (req, res) => {
    if (!stripe || typeof req.query.session_id !== "string") {
        return res.status(400).render("message", {
            title: "Payment could not be verified",
            message: "The checkout session is missing or Stripe test mode is not configured.",
            link: "/cart",
            linkText: "Return to cart"
        });
    }

    const stripeSession = await stripe.checkout.sessions.retrieve(req.query.session_id);
    const order = await markOrderPaid(stripeSession);
    if (!order) {
        return res.status(402).render("message", {
            title: "Payment not completed",
            message: "The payment has not been confirmed. You can try checkout again.",
            link: "/cart",
            linkText: "Return to cart"
        });
    }

    req.session.cart = {};
    req.session.orderIds = req.session.orderIds || [];
    if (!req.session.orderIds.includes(order._id.toString())) {
        req.session.orderIds.push(order._id.toString());
    }

    res.render("checkout-success", { order });
});

app.get("/orders", async (req, res) => {
    const orderIds = (req.session.orderIds || [])
        .filter(id => mongoose.isValidObjectId(id));
    const orders = orderIds.length
        ? await Order.find({
            _id: { $in: orderIds },
            paymentStatus: "paid"
        }).sort({ paidAt: -1 }).lean()
        : [];

    res.render("orders", { orders });
});

app.get("/seller/login", (req, res) => {
    if (isSeller(req)) {
        return res.redirect("/seller/products");
    }

    res.render("seller/login", { error: null });
});

app.post("/seller/login", async (req, res) => {
    const configuredUsername = process.env.SELLER_USERNAME || "";
    const configuredPassword = process.env.SELLER_PASSWORD || "";
    const username = typeof req.body.username === "string" ? req.body.username : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!configuredUsername || !configuredPassword) {
        return res.status(503).render("seller/login", {
            error: "Set SELLER_USERNAME and SELLER_PASSWORD in your .env file first."
        });
    }

    if (
        !safeEqual(username, configuredUsername) ||
        !safeEqual(password, configuredPassword)
    ) {
        return res.status(401).render("seller/login", {
            error: "The username or password is incorrect."
        });
    }

    await new Promise((resolve, reject) => {
        req.session.regenerate(error => error ? reject(error) : resolve());
    });
    req.session.seller = true;
    res.redirect("/seller/products");
});

app.post("/seller/logout", requireSeller, (req, res, next) => {
    req.session.destroy(error => {
        if (error) {
            return next(error);
        }

        res.clearCookie("ques12.sid");
        res.redirect("/");
    });
});

app.get("/seller/products", requireSeller, async (req, res) => {
    const products = await Product.find().sort({ createdAt: -1 }).lean();
    res.render("seller/products", { products });
});

app.get("/seller/products/new", requireSeller, (req, res) => {
    res.render("seller/product-form", {
        product: { name: "", price: "", description: "" },
        error: null,
        isEditing: false
    });
});

app.post("/seller/products", requireSeller, async (req, res) => {
    const values = getProductValues(req.body);
    const error = validateProduct(values);
    if (error) {
        return res.status(400).render("seller/product-form", {
            product: values,
            error,
            isEditing: false
        });
    }

    await Product.create({
        name: values.name,
        price: Number(values.price),
        description: values.description
    });
    res.redirect(303, "/seller/products");
});

app.get("/seller/products/:id/edit", requireSeller, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(404).render("message", {
            title: "Product not found",
            message: "That product does not exist.",
            link: "/seller/products",
            linkText: "Back to seller panel"
        });
    }

    const product = await Product.findById(req.params.id).lean();
    if (!product) {
        return res.status(404).render("message", {
            title: "Product not found",
            message: "That product does not exist.",
            link: "/seller/products",
            linkText: "Back to seller panel"
        });
    }

    res.render("seller/product-form", { product, error: null, isEditing: true });
});

app.put("/seller/products/:id", requireSeller, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(404).render("message", {
            title: "Product not found",
            message: "That product does not exist.",
            link: "/seller/products",
            linkText: "Back to seller panel"
        });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
        return res.status(404).render("message", {
            title: "Product not found",
            message: "That product does not exist.",
            link: "/seller/products",
            linkText: "Back to seller panel"
        });
    }

    const values = getProductValues(req.body);
    const error = validateProduct(values);
    if (error) {
        return res.status(400).render("seller/product-form", {
            product: { ...product.toObject(), ...values },
            error,
            isEditing: true
        });
    }

    product.name = values.name;
    product.price = Number(values.price);
    product.description = values.description;
    await product.save();
    res.redirect(303, "/seller/products");
});

app.delete("/seller/products/:id", requireSeller, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(404).render("message", {
            title: "Product not found",
            message: "That product does not exist.",
            link: "/seller/products",
            linkText: "Back to seller panel"
        });
    }

    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
        return res.status(404).render("message", {
            title: "Product not found",
            message: "That product does not exist.",
            link: "/seller/products",
            linkText: "Back to seller panel"
        });
    }

    res.redirect(303, "/seller/products");
});

app.use((req, res) => {
    res.status(404).render("message", {
        title: "Page not found",
        message: "The requested page does not exist.",
        link: "/",
        linkText: "Back to shop"
    });
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    console.error(error);
    res.status(500).render("message", {
        title: "Something went wrong",
        message: "The request could not be completed. Check the server logs and try again.",
        link: req.path.startsWith("/seller") ? "/seller/products" : "/",
        linkText: "Continue"
    });
});

mongoose.connect(mongoUri)
    .then(() => {
        app.listen(port, () => {
            console.log("MongoDB connected. Ecommerce app listening at http://localhost:" + port);
            if (!stripe) {
                console.warn("Stripe test checkout is disabled. Configure STRIPE_SECRET_KEY in .env.");
            }
        });
    })
    .catch(error => {
        console.error("Could not connect to MongoDB:", error.message);
        process.exitCode = 1;
    });
