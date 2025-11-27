import Express from "express";
export const app = Express();
import adminRoutes from "./routers/admin.js";
import consumerRoutes from "./routers/consumer.js";
import menuCategoriesRoutes from "./routers/menuCategories.js";
import ingredientCategoriesRoutes from "./routers/ingredientCategories.js";
import payTypeRoutes from "./routers/paymentType.js";
import ratingTypeRoutes from "./routers/ratingType.js";
import authRoutes from "./routers/login.js";
import resOwnerRoutes from "./routers/restaurantOwner.js";
import restaurantRoutes from "./routers/restaurant.js";
import menuRoutes from "./routers/menu.js";
import ingredientRoutes from "./routers/ingredient.js";
import addressRoutes from "./routers/address.js";
import bikerRoutes from "./routers/biker.js";
import orderRoutes from "./routers/order.js";
import paymentRoutes from "./routers/payment.js";
import ratingRoutes from "./routers/rating.js";
import bankInfoRoutes from "./routers/bankInfo.js";
import commissionRoutes from "./routers/commission.js";
import { seedAdmin } from "./controllers/seedAdmin.js";
import qs from "qs";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

import { Server } from "socket.io";
import http from "http";

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
});

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  // Join rooms based on user type (e.g., consumer:1, restaurant:2)
  socket.on("join", ({ userId, role }) => {
    socket.join(`${role}:${userId}`);
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

app.set("io", io);

import { config } from "dotenv";
config();

app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

//middlewares

app.use(cors({ origin: "*" }));
app.use(Express.json());

app.use(Express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  if (req.headers["content-type"]?.includes("multipart/form-data")) {
    // Re-parse the body using qs which supports nested arrays/objects
    const parsed = qs.parse(req.body, { allowDots: true, arrayLimit: 100 });
    req.body = parsed;
  }
  next();
});

app.use(
  "/adminProfile",
  Express.static(path.join(__dirname + "/public/adminProfile"))
);

app.use(
  "/consumerProfile",
  Express.static(path.join(__dirname + "/public/consumerProfile"))
);

app.use(
  "/restaurantImage",
  Express.static(path.join(__dirname + "/public/restaurantImage"))
);

app.use(
  "/resOwnerProfile",
  Express.static(path.join(__dirname + "/public/resOwnerProfile"))
);

app.use(
  "/menuImage",
  Express.static(path.join(__dirname + "/public/menuImage"))
);

app.use(
  "/bikerProfile",
  Express.static(path.join(__dirname + "/public/bikerProfile"))
);

app.use("/api/admins", adminRoutes);
app.use("/api/menu_categories", menuCategoriesRoutes);
app.use("/api/ingredient_categories", ingredientCategoriesRoutes);
app.use("/api/paymentType", payTypeRoutes);
app.use("/api/ratingType", ratingTypeRoutes);
app.use("/api/consumers", consumerRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/restaurantOwner", resOwnerRoutes);
app.use("/api/restaurant", restaurantRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/ingredient", ingredientRoutes);
app.use("/api/address", addressRoutes);
app.use("/api/biker", bikerRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/rating", ratingRoutes);
app.use("/api/bankInfo", bankInfoRoutes);
app.use("/api/commission", commissionRoutes);
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Internal Server Error" });
});

server.listen(8800, () => {
  console.log("Server up");
  seedAdmin();
});
