import mysql from "mysql";

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Victorjames123",
  database: "easytaste_db",
});

db.connect((err) => {
  if (err) throw err;
  else console.log("db connected");
});

export default db;
