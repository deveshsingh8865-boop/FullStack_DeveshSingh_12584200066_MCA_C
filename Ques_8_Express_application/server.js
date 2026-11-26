const express = require("express");
const path = require("path");

const app = express();
const port = process.env.PORT || 3000;
const messages = [];

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
    res.render("home", { messageCount: messages.length });
});

app.get("/about", (req, res) => {
    res.render("about");
});

app.get("/contact", (req, res) => {
    res.render("contact", { error: null, success: null, values: {} });
});

app.post("/contact", (req, res) => {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const message = typeof req.body.message === "string" ? req.body.message.trim() : "";

    if (!name || !message) {
        return res.status(400).render("contact", {
            error: "Please enter both your name and a message.",
            success: null,
            values: { name, message }
        });
    }

    if (name.length > 60 || message.length > 500) {
        return res.status(400).render("contact", {
            error: "Name must be 60 characters or fewer and message 500 characters or fewer.",
            success: null,
            values: { name, message }
        });
    }

    messages.unshift({
        name,
        message,
        date: new Date().toLocaleString()
    });

    res.render("contact", {
        error: null,
        success: "Thanks, " + name + "! Your message has been received.",
        values: {}
    });
});

app.get("/greet/:name", (req, res) => {
    res.render("greeting", { name: req.params.name });
});

app.get("/messages", (req, res) => {
    res.render("messages", { messages });
});

app.use((req, res) => {
    res.status(404).render("not-found", { url: req.originalUrl });
});

app.listen(port, () => {
    console.log("Express app listening at http://localhost:" + port);
});
