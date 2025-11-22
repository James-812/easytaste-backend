import express from "express";
import db from "../database.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

function sendError(res, code, msg, detail = "") {
  return res.status(code).json({ error: msg, detail });
}

// Create order (consumer)
router.post("/create", authMiddleware(["consumer"]), (req, res) => {
  const {
    cart,
    addressID,
    paymentMethod,
    paymentInfoID,
    totalAmount,
    deliveryFee,
  } = req.body;

  const consumerID = req.auth.id;
  let restaurantID;

  try {
    const firstItem = Object.values(cart)[0]?.item;
    if (!firstItem || !firstItem.restaurantsID) {
      throw new Error("Missing restaurant ID in cart item");
    }
    restaurantID = firstItem.restaurantsID;

    // Validate all items from same restaurant
    for (const entry of Object.values(cart)) {
      if (
        !entry.item?.restaurantsID ||
        entry.item.restaurantsID !== restaurantID
      ) {
        throw new Error("All items must be from the same restaurant");
      }
      if (!entry.qty || entry.qty < 1) {
        throw new Error("Invalid quantity");
      }
    }
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  // Resolve paymentTypeID
  const resolvePaymentTypeID = (cb) => {
    if (paymentMethod === "cash") {
      db.query(
        "SELECT paymentTypeID FROM payment_types WHERE paymentTypeName = ?",
        ["Cash"],
        (err, rows) => {
          if (err || !rows.length)
            return cb(err || new Error("Cash type not found"));
          cb(null, rows[0].paymentTypeID);
        }
      );
    } else {
      db.query(
        `SELECT paymentTypeID
         FROM payment_infos
         WHERE payment_infosID = ? AND consumerID = ?`,
        [paymentInfoID, consumerID],
        (err, rows) => {
          if (err || !rows.length) return cb(err || new Error("Invalid card"));
          cb(null, rows[0].paymentTypeID);
        }
      );
    }
  };

  resolvePaymentTypeID((err, paymentTypeID) => {
    if (err) return res.status(400).json({ error: err.message });

    db.query(
      `INSERT INTO orders
  (order_consumerID, order_restaurantID, order_addressID,
   order_paymentTypeID, totalAmount, deliveryFee, orderStatus)
 VALUES (?, ?, ?, ?, ?, ?, 'restaurant_pending')`,
      [
        consumerID,
        restaurantID,
        addressID,
        paymentTypeID,
        totalAmount,
        deliveryFee || 0,
      ],
      (err, result) => {
        if (err) return res.status(500).json({ error: err.message });

        const orderID = result.insertId;

        const emitAndRespond = () => {
          const io = req.app.get("io");
          io.to(`restaurant:${restaurantID}`).emit("new_order", { orderID });
          res.json({ success: true, orderID });
        };

        const itemEntries = Object.entries(cart);

        if (itemEntries.length === 0) {
          return emitAndRespond();
        }

        let completed = 0;
        let hasError = false;

        itemEntries.forEach(([menuID, { qty, item, customizations }]) => {
          if (hasError) return;

          db.query(
            `INSERT INTO order_menu_item
               (orderID, menuID, quantity, basePrice)
             VALUES (?, ?, ?, ?)`,
            [orderID, menuID, qty, item.base_price],
            (err, itemRes) => {
              if (err || hasError) {
                hasError = true;
                return res
                  .status(500)
                  .json({ error: "Failed to save order items" });
              }

              const orderMenuItemID = itemRes.insertId;

              if (!customizations) {
                if (++completed === itemEntries.length) emitAndRespond();
                return;
              }

              const ingIDs = Object.values(customizations).flat();

              if (ingIDs.length === 0) {
                if (++completed === itemEntries.length) emitAndRespond();
                return;
              }

              let custDone = 0;
              ingIDs.forEach((ingID) => {
                db.query(
                  "SELECT ingredientPrice FROM menu_ingredient WHERE menusID = ? AND ingredientsID = ?",
                  [menuID, ingID],
                  (err, rows) => {
                    if (err) {
                      hasError = true;
                      return res.status(500).json({ error: err.message });
                    }
                    if (!rows.length) {
                      hasError = true;
                      return res.status(400).json({
                        error: `Ingredient ${ingID} not available for menu ${menuID}`,
                      });
                    }
                    const extraPrice = rows[0].ingredientPrice || 0;
                    db.query(
                      `INSERT INTO order_customizations
                         (orderMenuItemID, ingredientID, extraPrice)
                       VALUES (?, ?, ?)`,
                      [orderMenuItemID, ingID, extraPrice],
                      (err) => {
                        if (err) {
                          hasError = true;
                          return res
                            .status(500)
                            .json({ error: "Failed to save customizations" });
                        }

                        if (++custDone === ingIDs.length) {
                          if (++completed === itemEntries.length)
                            emitAndRespond();
                        }
                      }
                    );
                  }
                );
              });
            }
          );
        });
      }
    );
  });
});

// Get pending orders for restaurant
router.get(
  "/restaurant/:restaurantId/pending",
  authMiddleware(["owner", "biker", "consumer"]),
  (req, res) => {
    const { restaurantId } = req.params;

    if (req.auth.role === "restaurant_owner") {
      db.query(
        `SELECT restaurantsID FROM restaurants WHERE restaurantsID = ? AND restaurantOwnerID = ?`,
        [restaurantId, req.auth.id],
        (err, rows) => {
          if (err) return sendError(res, 500, "DB Error", err.message);
          if (rows.length === 0)
            return sendError(res, 403, "Unauthorized: Not your restaurant");

          fetchPendingOrders();
        }
      );
    } else if (req.auth.role === "owner") {
      fetchPendingOrders();
    } else {
      return sendError(res, 403, "Unauthorized");
    }

    function fetchPendingOrders() {
      db.query(
        `SELECT 
         o.*,
         a.address AS deliveryAddress,
         a.label AS addressLabel,
         a.latitude,
         a.longitude
       FROM orders o
       LEFT JOIN addresses a ON o.order_addressID = a.addressID
       WHERE o.order_restaurantID = ?
         AND o.orderStatus IN ('restaurant_pending', 'preparing')
       ORDER BY o.createdAt DESC`,
        [restaurantId],
        (err, results) => {
          if (err) return sendError(res, 500, "DB Error", err.message);
          res.json(results);
        }
      );
    }
  }
);

// Accept/deny by restaurant
router.post("/restaurant/accept", authMiddleware(["owner"]), (req, res) => {
  if (req.auth.role !== "owner") return sendError(res, 403, "Unauthorized");
  const { orderID, accept } = req.body;
  const newStatus = accept ? "preparing" : "cancelled";

  db.query(
    "SELECT order_consumerID, order_restaurantID FROM orders WHERE orderID = ?",
    [orderID],
    (err, rows) => {
      if (err || !rows.length) return sendError(res, 404, "Order not found");
      const order = rows[0];

      db.query(
        "UPDATE orders SET orderStatus = ? WHERE orderID = ?",
        [newStatus, orderID],
        (err, result) => {
          if (err) return sendError(res, 500, "DB Error", err.message);
          if (result.affectedRows === 0)
            return sendError(res, 400, "Cannot modify order");

          const io = req.app.get("io");
          io.to(`consumer:${order.order_consumerID}`).emit("order_update", {
            orderID,
            status: newStatus,
          });
          if (accept) io.emit("new_delivery_order", { orderID });

          res.json({ success: true });
        }
      );
    }
  );
});

// Get available orders for bikers
router.get("/biker/available", authMiddleware(["biker"]), (req, res) => {
  db.query(
    `SELECT o.*, r.restaurantsName, r.restaurantsAddress as restaurantAddress,
            r.restaurantsLatitude as restaurantLat, r.restaurantsLongitude as restaurantLng,
            a.address as consumerAddress, a.latitude as consumerLat, a.longitude as consumerLng
     FROM orders o
     JOIN restaurants r ON o.order_restaurantID = r.restaurantsID
     JOIN addresses a ON o.order_addressID = a.addressID
     WHERE o.orderStatus = 'ready' AND o.order_bikerID IS NULL`,
    (err, rows) => {
      if (err) return sendError(res, 500, err.message);
      res.json(rows);
    }
  );
});

// Get biker's current orders (accepted but not delivered)
router.get("/biker/my", authMiddleware(["biker"]), (req, res) => {
  const bikerID = req.auth.id;

  db.query(
    `SELECT o.*, r.restaurantsName, r.restaurantsAddress as restaurantAddress,
            r.restaurantsLatitude as restaurantLat, r.restaurantsLongitude as restaurantLng,
            a.address as consumerAddress, a.latitude as consumerLat, a.longitude as consumerLng
     FROM orders o
     JOIN restaurants r ON o.order_restaurantID = r.restaurantsID
     JOIN addresses a ON o.order_addressID = a.addressID
     WHERE o.order_bikerID = ? AND o.orderStatus IN ('biker_pending', 'picked_up')
     ORDER BY o.createdAt DESC`,
    [bikerID],
    (err, rows) => {
      if (err) return sendError(res, 500, err.message);
      res.json(rows);
    }
  );
});

// Accept order by biker - UPDATED WITH BIKE SELECTION
router.post("/biker/accept", authMiddleware(["biker"]), (req, res) => {
  const { orderID, accept, bikeID } = req.body;

  // If deny, just return success (order remains available)
  if (!accept) {
    return res.json({ success: true, message: "Order declined" });
  }

  // Require bike selection
  if (!bikeID) {
    return sendError(res, 400, "Please select a bike");
  }

  const bikerID = req.auth.id;

  // Verify bike belongs to biker (using your existing bikes table)
  db.query(
    "SELECT * FROM bikes WHERE bikesID = ? AND bikersID = ?",
    [bikeID, bikerID],
    (err, bikes) => {
      if (err) return sendError(res, 500, "DB Error", err.message);
      if (bikes.length === 0)
        return sendError(res, 404, "Bike not found or not yours");

      // Get order details
      db.query(
        `SELECT * FROM orders WHERE orderID = ?`,
        [orderID],
        (err, rows) => {
          if (err || !rows.length)
            return sendError(res, 404, "Order not found");
          const order = rows[0];

          if (order.orderStatus !== "ready" || order.order_bikerID)
            return sendError(res, 400, "Order not available");

          // Check if biker has other active deliveries
          db.query(
            `SELECT COUNT(*) as count FROM orders WHERE order_bikerID = ? AND orderStatus IN ('biker_pending', 'picked_up')`,
            [bikerID],
            (err, countRows) => {
              if (err) return sendError(res, 500, "DB Error", err.message);
              if (countRows[0].count > 0)
                return sendError(
                  res,
                  400,
                  "Finish your current delivery first"
                );

              // Update order with both biker and bike
              db.query(
                `UPDATE orders SET order_bikerID = ?, order_bikeID = ?, orderStatus = 'biker_pending' WHERE orderID = ?`,
                [bikerID, bikeID, orderID],
                (err, result) => {
                  if (err || result.affectedRows === 0)
                    return sendError(
                      res,
                      500,
                      err?.message || "Failed to accept order"
                    );

                  const io = req.app.get("io");
                  io.to(`restaurant:${order.order_restaurantID}`).emit(
                    "order_update",
                    { orderID, status: "biker_pending" }
                  );
                  io.to(`consumer:${order.order_consumerID}`).emit(
                    "order_update",
                    {
                      orderID,
                      status: "biker_pending",
                    }
                  );

                  res.json({ success: true });
                }
              );
            }
          );
        }
      );
    }
  );
});

// Update order status
router.post(
  "/update_status",
  authMiddleware(["owner", "biker"]),
  (req, res) => {
    const { orderID, newStatus } = req.body;

    if (!orderID || !newStatus) {
      return sendError(res, 400, "Missing orderID or newStatus");
    }

    // First: Update the status
    db.query(
      "UPDATE orders SET orderStatus = ? WHERE orderID = ?",
      [newStatus, orderID],
      (err, result) => {
        if (err) return sendError(res, 500, "DB Error", err.message);
        if (result.affectedRows === 0) {
          return sendError(res, 404, "Order not found or status unchanged");
        }

        // Fetch the updated order details
        db.query(
          "SELECT order_consumerID, order_bikerID, order_restaurantID FROM orders WHERE orderID = ?",
          [orderID],
          (err, rows) => {
            if (err) {
              console.error("DB Error in SELECT after UPDATE:", err);
              return sendError(
                res,
                500,
                "Database error after update",
                err.message
              );
            }
            if (rows.length === 0) {
              console.log("No order found after update. orderID:", orderID);
              return sendError(res, 404, "Order not found after update");
            }

            const order = rows[0];
            const io = req.app.get("io");

            // Notify consumer
            io.to(`consumer:${order.order_consumerID}`).emit("order_update", {
              orderID,
              status: newStatus,
            });

            // Notify restaurant
            io.to(`restaurant:${order.order_restaurantID}`).emit(
              "order_update",
              {
                orderID,
                status: newStatus,
              }
            );

            // Notify biker if assigned
            if (order.order_bikerID) {
              io.to(`biker:${order.order_bikerID}`).emit("order_update", {
                orderID,
                status: newStatus,
              });
            }

            res.json({ success: true });
          }
        );
      }
    );
  }
);

// Biker location update
router.post(
  "/biker/location",
  authMiddleware(["owner", "biker", "consumer"]),
  (req, res) => {
    const { orderID, lat, lng } = req.body;

    if (!orderID || !lat || !lng) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Get order details to find the consumer
    db.query(
      "SELECT order_consumerID FROM orders WHERE orderID = ?",
      [orderID],
      (err, rows) => {
        if (err) {
          console.error("DB Error:", err);
          return res.status(500).json({ error: "Database error" });
        }

        if (rows.length === 0) {
          return res.status(404).json({ error: "Order not found" });
        }

        const consumerID = rows[0].order_consumerID;
        const io = req.app.get("io");

        // Emit to consumer's room
        io.to(`consumer:${consumerID}`).emit("biker_location", {
          orderID,
          lat,
          lng,
          timestamp: new Date().toISOString(),
        });

        // Also emit to order-specific room (if consumers join this)
        io.to(`order:${orderID}`).emit("biker_location", {
          orderID,
          lat,
          lng,
          timestamp: new Date().toISOString(),
        });

        console.log(
          `Biker location emitted for order ${orderID} to consumer ${consumerID}`
        );
        res.json({ success: true });
      }
    );
  }
);

// Get order details (for consumer)
router.get(
  "/:orderID",
  authMiddleware(["owner", "biker", "consumer"]),
  (req, res) => {
    const { orderID } = req.params;
    const consumerID = req.auth.id;

    db.query(
      `SELECT 
       o.*,
       a.latitude, a.longitude, a.address, a.label,
       r.restaurantsName, r.restaurantsLatitude, r.restaurantsLongitude,
       b.bikersName, b.bikersPhone, b.bikerProfile
     FROM orders o
     LEFT JOIN addresses a ON o.order_addressID = a.addressID
     LEFT JOIN restaurants r ON o.order_restaurantID = r.restaurantsID
     LEFT JOIN bikers b ON o.order_bikerID = b.bikersID
     WHERE o.orderID = ? AND o.order_consumerID = ?`,
      [orderID, consumerID],
      (err, orderRows) => {
        if (err) return sendError(res, 500, "DB error", err.message);
        if (orderRows.length === 0)
          return sendError(res, 404, "Order not found");

        const order = orderRows[0];

        // Add full URL for biker profile if exists
        if (order.bikerProfile) {
          order.bikerProfile = `http://localhost:8800/bikerProfile/${order.bikerProfile}`;
        }

        db.query(
          `SELECT 
           omi.orderMenuItemID,
           omi.menuID,
           omi.quantity,
           omi.basePrice,
           m.menusName,
           m.base_price AS menuBasePrice
         FROM order_menu_item omi
         JOIN menus m ON omi.menuID = m.menusID
         WHERE omi.orderID = ?`,
          [orderID],
          (err, itemRows) => {
            if (err) return sendError(res, 500, "DB error", err.message);

            const totalItems = itemRows.length;
            if (totalItems === 0) {
              order.items = [];
              return res.json(order);
            }

            let completed = 0;
            const items = [];

            itemRows.forEach((row) => {
              const item = {
                orderMenuItemID: row.orderMenuItemID,
                menuID: row.menuID,
                menusName: row.menusName,
                quantity: row.quantity,
                basePrice: row.basePrice,
                menuBasePrice: row.base_price,
                customizations: [],
              };

              db.query(
                `SELECT 
                 oc.ingredientID,
                 oc.extraPrice,
                 i.ingredientsName
               FROM order_customizations oc
               JOIN ingredients i ON oc.ingredientID = i.ingredientsID
               WHERE oc.orderMenuItemID = ?`,
                [row.orderMenuItemID],
                (err, custRows) => {
                  if (err) {
                    item.customizations = [];
                  } else {
                    item.customizations = custRows;
                  }

                  items.push(item);
                  completed++;

                  if (completed === totalItems) {
                    order.items = items;
                    res.json(order);
                  }
                }
              );
            });
          }
        );
      }
    );
  }
);
// Get restaurant order history
router.get(
  "/restaurant/:restaurantId/history",
  authMiddleware(["owner"]),
  (req, res) => {
    const { restaurantId } = req.params;

    db.query(
      `SELECT restaurantsID FROM restaurants WHERE restaurantsID = ? AND restaurantOwnerID = ?`,
      [restaurantId, req.auth.id],
      (err, rows) => {
        if (err) return sendError(res, 500, "DB Error", err.message);
        if (!rows.length)
          return sendError(res, 403, "Unauthorized: Not your restaurant");

        db.query(
          `SELECT 
             o.*,
             a.address AS deliveryAddress,
             a.label   AS addressLabel,
             a.latitude,
             a.longitude
           FROM orders o
           LEFT JOIN addresses a ON o.order_addressID = a.addressID
           WHERE o.order_restaurantID = ?
           AND o.orderStatus NOT IN ('restaurant_pending','preparing')
           ORDER BY o.createdAt DESC`,
          [restaurantId],
          (err, results) => {
            if (err) return sendError(res, 500, "DB Error", err.message);
            res.json(results);
          }
        );
      }
    );
  }
);

// Get order details for biker
router.get("/biker/details/:orderID", authMiddleware(["biker"]), (req, res) => {
  const { orderID } = req.params;
  const bikerID = req.auth.id;

  db.query(
    `SELECT o.*, a.latitude, a.longitude, a.address, a.label, 
            r.restaurantsName, r.restaurantsLatitude, r.restaurantsLongitude
     FROM orders o
     LEFT JOIN addresses a ON o.order_addressID = a.addressID
     LEFT JOIN restaurants r ON o.order_restaurantID = r.restaurantsID
     WHERE o.orderID = ? AND (o.order_bikerID = ? OR (o.order_bikerID IS NULL AND o.orderStatus = 'ready'))`,
    [orderID, bikerID],
    (err, orderRows) => {
      if (err || !orderRows.length)
        return sendError(res, 404, "Order not found");
      const order = orderRows[0];

      db.query(
        `SELECT omi.orderMenuItemID, omi.menuID, omi.quantity, omi.basePrice,
                m.menusName, m.base_price AS menuBasePrice
         FROM order_menu_item omi JOIN menus m ON omi.menuID = m.menusID
         WHERE omi.orderID = ?`,
        [orderID],
        (err, itemRows) => {
          if (err) return sendError(res, 500, err.message);
          if (itemRows.length === 0) {
            order.items = [];
            return res.json(order);
          }

          const items = [];
          let completed = 0;
          itemRows.forEach((row) => {
            const item = { ...row, customizations: [] };
            db.query(
              `SELECT oc.ingredientID, oc.extraPrice, i.ingredientsName
               FROM order_customizations oc JOIN ingredients i ON oc.ingredientID = i.ingredientsID
               WHERE oc.orderMenuItemID = ?`,
              [row.orderMenuItemID],
              (err, custRows) => {
                item.customizations = custRows || [];
                items.push(item);
                if (++completed === itemRows.length) {
                  order.items = items;
                  res.json(order);
                }
              }
            );
          });
        }
      );
    }
  );
});

// Get biker's delivery history
router.get("/biker/history", authMiddleware(["biker"]), (req, res) => {
  db.query(
    `SELECT o.*, r.restaurantsName, r.restaurantsAddress as restaurantAddress,
            a.address as consumerAddress
     FROM orders o
     JOIN restaurants r ON o.order_restaurantID = r.restaurantsID
     JOIN addresses a ON o.order_addressID = a.addressID
     WHERE o.order_bikerID = ? AND o.orderStatus = 'delivered'
     ORDER BY o.updatedAt DESC`,
    [req.auth.id],
    (err, rows) => {
      if (err) return sendError(res, 500, err.message);
      res.json(rows);
    }
  );
});

// Get order details for restaurant owner
router.get("/restaurant/:orderID", authMiddleware(["owner"]), (req, res) => {
  const { orderID } = req.params;
  const ownerID = req.auth.id;

  // Verify the order belongs to one of the owner's restaurants
  db.query(
    `SELECT o.*,
              a.latitude, a.longitude, a.address, a.label AS addressLabel,
              r.restaurantsName
         FROM orders o
         JOIN restaurants r ON o.order_restaurantID = r.restaurantsID
         LEFT JOIN addresses a ON o.order_addressID = a.addressID
        WHERE o.orderID = ?
          AND r.restaurantOwnerID = ?`,
    [orderID, ownerID],
    (err, orderRows) => {
      if (err) return sendError(res, 500, "DB error", err.message);
      if (orderRows.length === 0)
        return sendError(res, 404, "Order not found or not yours");

      const order = orderRows[0];

      // Fetch items
      db.query(
        `SELECT 
             omi.orderMenuItemID,
             omi.menuID,
             omi.quantity,
             omi.basePrice,
             m.menusName
           FROM order_menu_item omi
           JOIN menus m ON omi.menuID = m.menusID
           WHERE omi.orderID = ?`,
        [orderID],
        (err, itemRows) => {
          if (err) return sendError(res, 500, "DB error", err.message);

          if (itemRows.length === 0) {
            order.items = [];
            return res.json(order);
          }

          let completed = 0;
          const items = [];

          itemRows.forEach((row) => {
            const item = {
              orderMenuItemID: row.orderMenuItemID,
              menuID: row.menuID,
              menusName: row.menusName,
              quantity: row.quantity,
              basePrice: row.basePrice,
              customizations: [],
            };

            db.query(
              `SELECT oc.ingredientID, oc.extraPrice, i.ingredientsName
                 FROM order_customizations oc
                 JOIN ingredients i ON oc.ingredientID = i.ingredientsID
                 WHERE oc.orderMenuItemID = ?`,
              [row.orderMenuItemID],
              (err, custRows) => {
                item.customizations = custRows || [];
                items.push(item);

                if (++completed === itemRows.length) {
                  order.items = items;
                  res.json(order);
                }
              }
            );
          });
        }
      );
    }
  );
});

// Get consumer order history
router.get("/consumer/history", authMiddleware(["consumer"]), (req, res) => {
  const consumerID = req.auth.id;

  db.query(
    `SELECT 
       o.orderID,
       o.order_consumerID,
       o.order_restaurantID,
       o.order_addressID,
       o.orderStatus,
       o.totalAmount,
       o.deliveryFee,
       o.createdAt,
       o.updatedAt,
       r.restaurantsName,
       r.restaurantsImage,
       a.address,
       a.label,
       a.latitude,
       a.longitude
     FROM orders o
     LEFT JOIN restaurants r ON o.order_restaurantID = r.restaurantsID
     LEFT JOIN addresses a ON o.order_addressID = a.addressID
     WHERE o.order_consumerID = ?
     ORDER BY o.createdAt DESC`,
    [consumerID],
    (err, rows) => {
      if (err) return sendError(res, 500, "DB Error", err.message);
      res.json(rows);
    }
  );
});

export default router;
