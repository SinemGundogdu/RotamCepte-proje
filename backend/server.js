const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

/* ================= DATABASE ================= */
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "12345678", 
  database: "rotamceptemi_db",
});

db.connect((err) => {
  if (err) {
    console.error("❌ DB bağlantı hatası:", err);
    return;
  }
  console.log("✅ MySQL başarıyla bağlandı");
});

/* ================= HELPER & LOGGING ================= */
const addLog = (userId, action, details) => {
  const uId = userId ? userId : null;
  const sql = "INSERT INTO logs (user_id, action, details) VALUES (?, ?, ?)";
  
  db.query(sql, [uId, action, details], (err) => {
    if (err) {
      console.error("Log kaydı sırasında hata:", err);
    } else {
      console.log(`📝 LOG EKLENDİ: [${action}] -> ${details}`);
    }
  });
};

function staticDescription(category, name) {
  return `${name}, ${category} kategorisinde öne çıkan ve ziyaretçilerin mutlaka görmesini önerdiğimiz keyifli bir duraktır.`;
}

/* ================= ANALİZ & İSTATİSTİK (YENİ EKLENENLER) ================= */

// 1. Kullanıcının Hareket Loglarını Getir (Profil Analizi İçin)
app.get("/api/logs/:userId", (req, res) => {
  const { userId } = req.params;
  const sql = "SELECT * FROM logs WHERE user_id = ? ORDER BY created_at DESC";
  db.query(sql, [userId], (err, rows) => {
    if (err) return res.status(500).json([]);
    res.json(rows);
  });
});

// 2. En Çok Favorilenen Mekanı Getir (Topluluk Trendi İçin)
app.get("/api/global-stats/top-place", (req, res) => {
  const sql = `
    SELECT p.name, COUNT(f.id) as fav_count 
    FROM favorites f 
    JOIN places p ON p.id = f.place_id 
    GROUP BY p.id 
    ORDER BY fav_count DESC 
    LIMIT 1`;
  db.query(sql, (err, rows) => {
    if (err || rows.length === 0) return res.json({ name: "Kral Kaya Mezarları" });
    res.json(rows[0]);
  });
});

/* ================= AUTH ================= */
app.post("/api/register", (req, res) => {
  const { username, password, full_name } = req.body;
  if (!username || !password) return res.status(400).json({ success: false });

  db.query(
    "INSERT INTO users (username, password, full_name) VALUES (?, ?, ?)",
    [username, password, full_name],
    (err, result) => { 
      if (err) return res.status(500).json({ success: false });
      addLog(result.insertId, "KAYIT", `${username} aramıza katıldı!`);
      res.json({ success: true });
    }
  );
});

app.post("/api/login", (req, res) => {
  const { username, password } = req.body;
  db.query(
    "SELECT id, username, full_name FROM users WHERE username=? AND password=?",
    [username, password],
    (err, rows) => {
      if (err || rows.length === 0) return res.status(401).json({ success: false });
      addLog(rows[0].id, "GIRIS", `${rows[0].username} giriş yaptı.`);
      res.json({ success: true, user: rows[0] });
    }
  );
});

app.post("/api/logout", (req, res) => {
  const { user_id } = req.body;
  if (user_id) addLog(user_id, "CIKIS", `Kullanıcı çıkış yaptı.`);
  res.json({ success: true });
});

/* ================= CITIES & ROUTE ================= */
app.get("/api/cities", (req, res) => {
  db.query("SELECT * FROM cities ORDER BY name ASC", (err, rows) => {
    if (err) return res.status(500).json(err);
    res.json(rows);
  });
});

app.post("/api/route", async (req, res) => {
  const { fromCityId, toCityId, user_id } = req.body;
  const [cities] = await db.promise().query("SELECT * FROM cities WHERE id IN (?, ?)", [fromCityId, toCityId]);
  const from = cities.find((c) => c.id === fromCityId);
  const to = cities.find((c) => c.id === toCityId);

  // 🌤️ AKILLI HAVA DURUMU SİMÜLASYONU
  const weatherOptions = ["Güneşli", "Parçalı Bulutlu", "Bulutlu", "Hafif Yağmurlu"];
  const weatherIcons = ["☀️", "⛅", "☁️", "🌦️"];
  const randomIndex = Math.floor(Math.random() * weatherOptions.length);

  if (from && to) addLog(user_id, "ROTA_OLUSTUR", `${from.name} -> ${to.name}`);

  res.json({
    from, to,
    distance: Math.floor(Math.random() * 600 + 100),
    transport: {
      bus: `${Math.floor(Math.random() * 500 + 300)} TL`,
      train: `${Math.floor(Math.random() * 400 + 250)} TL`,
      car: `${Math.floor(Math.random() * 600 + 450)} TL`,
    },
    // 🔥 YENİ: Hava durumu objesini ekliyoruz
    weather: {
      temp: Math.floor(Math.random() * 15 + 5),
      status: weatherOptions[randomIndex],
      icon: weatherIcons[randomIndex]
    }
  });
});

/* ================= PLACES & FAVORITES ================= */
app.post("/api/places-by-cities", async (req, res) => {
  let { cityIds, type } = req.body;
  if (!Array.isArray(cityIds) || cityIds.length === 0) return res.json([]);
  const placeholders = cityIds.map(() => "?").join(",");
  let params = [...cityIds.map(Number)];
  let typeFilter = "";
  if (type && type !== "Hepsi") {
    typeFilter = "AND p.category = ?";
    params.push(type);
  }
  const [rows] = await db.promise().query(
    `SELECT p.*, c.name AS city_name FROM places p JOIN cities c ON c.id = p.city_id WHERE p.city_id IN (${placeholders}) ${typeFilter} ORDER BY p.name ASC`,
    params
  );
  res.json(rows);
});

app.get("/api/favorites/:userId", async (req, res) => {
  const { userId } = req.params;
  const { filterCityIds } = req.query; 
  try {
    let sql = `SELECT p.id, p.name, p.category, p.price, p.image_url, c.name AS city_name, c.id AS city_id 
               FROM favorites f JOIN places p ON p.id = f.place_id JOIN cities c ON c.id = p.city_id WHERE f.user_id = ?`;
    let params = [userId];
    if (filterCityIds) {
      const ids = filterCityIds.split(',').map(id => Number(id.trim())).filter(id => !isNaN(id));
      if (ids.length > 0) {
        sql += ` AND p.city_id IN (${ids.map(() => '?').join(',')})`;
        params.push(...ids);
      }
    }
    const [rows] = await db.promise().query(sql + " ORDER BY c.name, p.name", params);
    res.json(rows);
  } catch (err) { res.status(500).json({ message: "Hata" }); }
});

app.post("/api/favorites", (req, res) => {
  const { user_id, place_id } = req.body;
  db.query("SELECT id FROM favorites WHERE user_id = ? AND place_id = ?", [user_id, place_id], (err, rows) => {
    if (rows.length > 0) return res.json({ success: false, message: "Zaten favori" });
    db.query("INSERT INTO favorites (user_id, place_id) VALUES (?, ?)", [user_id, place_id], (err2) => {
      if (!err2) addLog(user_id, "FAVORI_EKLE", `Yer ID: ${place_id}`);
      res.json({ success: !err2 });
    });
  });
});

app.delete("/api/favorites", (req, res) => {
  const { user_id, place_id } = req.body;
  db.query("DELETE FROM favorites WHERE user_id = ? AND place_id = ?", [user_id, place_id], (err) => {
    if (!err) addLog(user_id, "FAVORI_SIL", `Yer ID: ${place_id}`);
    res.json({ success: !err });
  });
});

/* ================= TRAVEL MATES ================= */
app.get("/api/travel-mates", (req, res) => {
  const { from, to } = req.query; 
  let sql = `SELECT t.*, u.full_name, c1.name as from_name, c2.name as to_name 
             FROM travel_mates t JOIN users u ON u.id = t.user_id 
             JOIN cities c1 ON c1.id = t.from_city_id JOIN cities c2 ON c2.id = t.to_city_id`;
  let params = [];
  if (from && to) {
    sql += " WHERE t.from_city_id = ? AND t.to_city_id = ?";
    params.push(from, to);
  }
  db.query(sql + " ORDER BY t.travel_date ASC", params, (err, rows) => {
    if (err) return res.status(500).json([]);
    res.json(rows);
  });
});

app.post("/api/travel-mates/:id/view", (req, res) => {
  const { id } = req.params;
  const sql = "UPDATE travel_mates SET view_count = view_count + 1 WHERE id = ?";
  db.query(sql, [id], (err) => {
    if (err) return res.status(500).json({ success: false });
    res.json({ success: true });
  });
});

app.post("/api/travel-mates", (req, res) => {
  const { user_id, from_city_id, to_city_id, travel_date, message, contact_info } = req.body;
  const sql = "INSERT INTO travel_mates (user_id, from_city_id, to_city_id, travel_date, message, contact_info) VALUES (?, ?, ?, ?, ?, ?)";
  db.query(sql, [user_id, from_city_id, to_city_id, travel_date, message, contact_info], (err) => {
    if (!err) addLog(user_id, "ILAN_AC", "Yeni ilan oluşturuldu.");
    res.json({ success: !err });
  });
});

app.delete("/api/travel-mates/:id", (req, res) => {
  db.query("DELETE FROM travel_mates WHERE id = ?", [req.params.id], (err) => res.json({ success: !err }));
});

/* ================= SUGGESTIONS & REVIEWS ================= */
app.post("/api/place-suggestion", (req, res) => {
  const { user_id, city_id, name, category, description } = req.body;
  const sql = "INSERT INTO user_place_suggestions (user_id, city_id, name, category, description) VALUES (?, ?, ?, ?, ?)";
  db.query(sql, [user_id, city_id, name, category, description], (err) => {
    if (!err) addLog(user_id, "ONERI_GONDER", name);
    res.json({ success: !err });
  });
});

app.get("/api/my-suggestions/:userId", (req, res) => {
  const sql = `SELECT s.*, c.name AS city_name FROM user_place_suggestions s JOIN cities c ON c.id = s.city_id WHERE s.user_id = ? ORDER BY s.created_at DESC`;
  db.query(sql, [req.params.userId], (err, rows) => res.json(rows || []));
});

app.delete("/api/suggestion/:id", (req, res) => {
  db.query("DELETE FROM user_place_suggestions WHERE id = ?", [req.params.id], (err) => res.json({ success: !err }));
});

app.post("/api/reviews", (req, res) => {
  const { user_id, place_id, rating, comment } = req.body;
  const sql = "INSERT INTO place_reviews (user_id, place_id, rating, comment) VALUES (?, ?, ?, ?)";
  db.query(sql, [user_id, place_id, rating, comment], (err) => {
    if (!err) addLog(user_id, "YORUM_YAP", `Yer: ${place_id}`);
    res.json({ success: !err });
  });
});

app.get("/api/reviews/:placeId", (req, res) => {
  const sql = "SELECT r.*, u.full_name FROM place_reviews r JOIN users u ON u.id = r.user_id WHERE r.place_id = ? ORDER BY r.created_at DESC";
  db.query(sql, [req.params.placeId], (err, rows) => res.json(rows || []));
});

/* ================= SERVER ================= */
app.listen(5001, () => {
  console.log("🚀 Backend http://localhost:5001 çalışıyor");
});