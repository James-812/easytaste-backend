import db from "../database.js";
import bcrypt from "bcrypt";

export const seedAdmin = async () => {
  try {
    // Check if any admin already exists
    const checkQuery = "SELECT COUNT(*) as count FROM admins";

    db.query(checkQuery, async (err, result) => {
      if (err) {
        console.error("Error checking admins:", err);
        return;
      }

      // Only seed if no admins exist
      if (result[0].count === 0) {
        console.log("No admins found. Seeding default admin...");

        const insertQuery = `INSERT INTO admins 
          (\`adminFirstName\`, \`adminLastName\`, \`adminEmail\`, \`adminPhone\`, 
           \`adminPassword\`, \`adminPosition\`, \`adminNRCNo\`, \`adminAddress\`, \`adminProfile\`) 
          VALUES (?)`;

        // Hash the default password
        const defaultPassword = "123Admin!@#";
        const hashedPassword = await bcrypt.hash(defaultPassword, 10);

        const values = [
          "Admin",
          "User",
          "admin@easytaste.com",
          "09123456789",
          hashedPassword,
          "Super Admin",
          "1234567949334",
          "Chiang Mai",
          "user.png",
        ];

        db.query(insertQuery, [values], (err, data) => {
          if (err) {
            console.error("Error seeding admin:", err);
            return;
          }
          console.log("✅ Default admin seeded successfully!");
          console.log("📧 Email: admin@easytaste.com");
          console.log("🔑 Password: 123Admin!@#");
          console.log(
            "⚠️  Please change the default password after first login!"
          );
        });
      } else {
        console.log("Admins already exist. Skipping seed.");
      }
    });
  } catch (error) {
    console.error("Error in seedAdmin:", error);
  }
};
