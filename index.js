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

import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

import { config } from "dotenv"; // <-- Add this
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

app.use("/api/admins", adminRoutes);
app.use("/api/menu_categories", menuCategoriesRoutes);
app.use("/api/ingredient_categories", ingredientCategoriesRoutes);
app.use("/api/paymentType", payTypeRoutes);
app.use("/api/ratingType", ratingTypeRoutes);
app.use("/api/consumers", consumerRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/restaurantOwner", resOwnerRoutes);
app.use("/api/restaurant", restaurantRoutes);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Internal Server Error" });
});

app.listen(8800, (req, res) => {
  console.log("Server up");
});
