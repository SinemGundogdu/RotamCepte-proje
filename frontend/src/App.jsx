import React, { useState } from "react";
import API from "./api";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

import MapApp from "./MapApp";
import ResultsPage from "./ResultsPage";
import FavoritesPage from "./FavoritesPage";
import MySuggestionsPage from "./MySuggestionsPage";
import TravelMatesPage from "./TravelMatesPage"; 
import ProfilePage from "./ProfilePage";

import { UserProvider, useUser } from "./context/UserContext";
import { TripProvider } from "./context/TripContext";

/* ================= LOGIN & REGISTER COMPONENT ================= */
// Giriş ekranını ayrı bir bileşen olarak dışarı aldım ki Router içinde yönetebilelim.
function AuthScreen() {
  const { setUser } = useUser();
  const [activeTab, setActiveTab] = useState("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post("/api/login", { username, password });
      if (res.data.success) {
        setUser(res.data.user);
      } else {
        alert("Giriş başarısız! Kullanıcı adı veya şifre yanlış.");
      }
    } catch {
      alert("Sunucuyla bağlantı kurulamadı.");
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post("/api/register", {
        username,
        password,
        full_name: fullName,
      });
      if (res.data.success) {
        alert("Kayıt başarılı! Şimdi giriş yapabilirsiniz.");
        setActiveTab("login");
        setUsername(""); 
        setPassword("");
      }
    } catch {
      alert("Kayıt başarısız.");
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <span style={{ fontSize: "40px" }}>🌍</span>
          <h1 style={styles.title}>RotamCepte</h1>
        </div>

        <div style={styles.tabs}>
          <button 
            style={activeTab === "login" ? styles.activeTab : styles.tab} 
            onClick={() => setActiveTab("login")}
          >
            Giriş Yap
          </button>
          <button 
            style={activeTab === "register" ? styles.activeTab : styles.tab} 
            onClick={() => setActiveTab("register")}
          >
            Üye Ol
          </button>
        </div>

        <form onSubmit={activeTab === "register" ? handleRegister : handleLogin} style={styles.form}>
          {activeTab === "register" && (
            <input
              placeholder="Ad Soyad"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              style={styles.input}
            />
          )}
          <input
            placeholder="Kullanıcı Adı"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            style={styles.input}
          />
          <input
            type="password"
            placeholder="Şifre"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={styles.input}
          />
          <button type="submit" style={styles.submitBtn}>
            {activeTab === "register" ? "Kayıt Ol" : "Giriş Yap"}
          </button>
        </form>
      </div>
    </div>
  );
}

/* ================= APP CONTENT ================= */
function AppContent() {
  const { user } = useUser();

  return (
    <Router>
      <Routes>
        {/* Kullanıcı yoksa her zaman AuthScreen (Login/Register) gösterilir */}
        {!user ? (
          <Route path="*" element={<AuthScreen />} />
        ) : (
          <>
            {/* Kullanıcı varsa rotalar aktif olur */}
            <Route path="/" element={<MapApp />} />
            <Route path="/results" element={<ResultsPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/my-suggestions" element={<MySuggestionsPage />} />
            <Route path="/travel-mates" element={<TravelMatesPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            {/* Belirlenmemiş bir rotaya gidilirse ana sayfaya yönlendir */}
            <Route path="*" element={<Navigate to="/" />} />
          </>
        )}
      </Routes>
    </Router>
  );
}

/* ================= PROVIDERS ================= */
export default function App() {
  return (
    <UserProvider>
      <TripProvider>
        <AppContent />
      </TripProvider>
    </UserProvider>
  );
}

/* ================= CSS STYLES (AYNEN KORUNDU) ================= */
const styles = {
  container: {
    height: "100vh", width: "100vw", display: "flex", justifyContent: "center", alignItems: "center",
    background: "linear-gradient(135deg, #1e3c72, #2a5298)", margin: 0, padding: 0, position: "fixed", top: 0, left: 0
  },
  card: { background: "white", padding: "40px", borderRadius: "20px", boxShadow: "0 15px 35px rgba(0,0,0,0.3)", width: "100%", maxWidth: "400px", textAlign: "center" },
  header: { marginBottom: "30px", display: "flex", alignItems: "center", justifyContent: "center", gap: "10px" },
  title: { margin: 0, color: "#1e3a8a", fontSize: "28px", fontWeight: "bold", fontFamily: "'Poppins', sans-serif" },
  tabs: { display: "flex", marginBottom: "25px", borderBottom: "2px solid #e5e7eb" },
  tab: { flex: 1, padding: "10px", background: "none", border: "none", borderBottom: "2px solid transparent", fontSize: "16px", fontWeight: "500", color: "#6b7280", cursor: "pointer", transition: "all 0.3s" },
  activeTab: { flex: 1, padding: "10px", background: "none", border: "none", borderBottom: "2px solid #2563eb", fontSize: "16px", fontWeight: "bold", color: "#2563eb", cursor: "pointer" },
  form: { display: "flex", flexDirection: "column", gap: "15px" },
  input: { padding: "14px 15px", borderRadius: "10px", border: "1px solid #d1d5db", fontSize: "15px", outline: "none", transition: "border 0.3s", backgroundColor: "#f9fafb" },
  submitBtn: { padding: "15px", borderRadius: "10px", border: "none", background: "linear-gradient(90deg, #2563eb, #1e40af)", color: "white", fontSize: "16px", fontWeight: "bold", cursor: "pointer", boxShadow: "0 4px 10px rgba(37, 99, 235, 0.3)", transition: "transform 0.2s", marginTop: "10px" }
};