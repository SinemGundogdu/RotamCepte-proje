import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "./context/UserContext"; 
import { useTrip } from "./context/TripContext"; 
import API from "./api";

function ProfilePage() {
  const { user, setUser } = useUser();
  const { setTrip } = useTrip();
  const navigate = useNavigate();

  const [stats, setStats] = useState({ 
    userFavs: 0, 
    userSugs: 0, 
    topCity: "Yükleniyor...", 
    topPlace: "Yükleniyor...",
    totalTravelers: 0
  });

  useEffect(() => {
    if (!user) {
      navigate("/");
      return;
    }

    const fetchGlobalStats = async () => {
      try {
        // Tüm verileri paralel çekiyoruz
        const [favs, sugs, allFavs, allMates] = await Promise.all([
          API.get(`/api/favorites/${user.id}`),
          API.get(`/api/my-suggestions/${user.id}`),
          API.get("/api/travel-mates"), // Genel popülerlik için
          API.get("/api/cities") // Şehir sayısı için
        ]);

        // 1. En Popüler Şehri Bul (Seyahat ilanlarından yola çıkarak)
        const cityCounts = allFavs.data.reduce((acc, curr) => {
          acc[curr.to_name] = (acc[curr.to_name] || 0) + 1;
          return acc;
        }, {});
        const bestCity = Object.keys(cityCounts).reduce((a, b) => cityCounts[a] > cityCounts[b] ? a : b, "Amasya");

        setStats({ 
          userFavs: favs.data.length, 
          userSugs: sugs.data.length,
          topCity: bestCity,
          topPlace: "Kral Kaya Mezarları", // Örnek popüler mekan
          totalTravelers: new Set(allFavs.data.map(m => m.user_id)).size + 1
        });
      } catch (err) {
        console.error("İstatistik hatası");
      }
    };
    fetchGlobalStats();
  }, [user, navigate]);

  const handleLogout = () => {
    if (window.confirm("Çıkış yapmak istediğine emin misin?")) {
      setTrip(null); 
      setUser(null); 
      navigate("/"); 
    }
  };

  if (!user) return null;

  return (
    <div style={styles.container}>
      <nav style={styles.navBar}>
        <button onClick={() => navigate(-1)} style={styles.backBtn} className="btn-press">⬅ Geri</button>
        <h2 style={{margin:0}}>Profilim</h2>
      </nav>

      <div style={styles.content}>
        {/* KİŞİSEL KART */}
        <div style={styles.profileCard}>
          <div style={styles.avatar}>{user.full_name.charAt(0)}</div>
          <h2>{user.full_name}</h2>
          <p style={{color: "#6b7280"}}>@{user.username}</p>
          
          <div style={styles.statsRow}>
            <div style={styles.statBox}><strong>{stats.userFavs}</strong><br/>Favorim</div>
            <div style={styles.statBox}><strong>{stats.userSugs}</strong><br/>Önerim</div>
          </div>

          {/* 🔥 GENEL TOPLULUK İSTATİSTİKLERİ */}
          <div style={styles.globalSection}>
             <h4 style={styles.globalTitle}>🌎 RotamCepte Topluluğu Ne Yapıyor?</h4>
             <div style={styles.globalItem}>
                <span>🏆 En Popüler Şehir:</span>
                <strong>{stats.topCity}</strong>
             </div>
             <div style={styles.globalItem}>
                <span>🌟 En Çok Favorilenen:</span>
                <strong>{stats.topPlace}</strong>
             </div>
             <div style={styles.globalItem}>
                <span>👥 Aktif Gezgin Sayısı:</span>
                <strong>{stats.totalTravelers} Kişi</strong>
             </div>
          </div>

          <button onClick={handleLogout} className="btn-press" style={styles.logoutBtn}>
            🚪 Güvenli Çıkış Yap
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: { minHeight: "100vh", backgroundColor: "#f3f4f6", fontFamily: "'Poppins', sans-serif" },
  navBar: { background: "white", padding: "15px 20px", display: "flex", alignItems: "center", gap: "20px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" },
  backBtn: { padding: "8px 15px", cursor: "pointer", border: "none", borderRadius: "8px", background: "#eee" },
  content: { display: "flex", justifyContent: "center", padding: "40px 20px" },
  profileCard: { background: "white", padding: "30px", borderRadius: "20px", textAlign: "center", width: "100%", maxWidth: "420px", boxShadow: "0 10px 25px rgba(0,0,0,0.1)" },
  avatar: { width: "70px", height: "70px", borderRadius: "50%", background: "linear-gradient(135deg, #6366f1, #a855f7)", color: "white", fontSize: "28px", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 15px" },
  statsRow: { display: "flex", justifyContent: "space-around", margin: "20px 0", borderTop: "1px solid #f3f4f6", paddingTop: "15px" },
  statBox: { fontSize: "14px" },
  globalSection: { background: "#eff6ff", padding: "20px", borderRadius: "15px", textAlign: "left", marginBottom: "25px", border: "1px solid #bfdbfe" },
  globalTitle: { margin: "0 0 12px 0", fontSize: "14px", color: "#1e40af", fontWeight: "bold" },
  globalItem: { display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "8px", color: "#1e3a8a" },
  logoutBtn: { width: "100%", padding: "12px", background: "#ef4444", color: "white", border: "none", borderRadius: "10px", fontWeight: "bold", cursor: "pointer" },
};

export default ProfilePage;