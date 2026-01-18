import React, { useEffect, useState } from "react";
import API from "./api";
import { useUser } from "./context/UserContext";
import { useNavigate } from "react-router-dom";

function TravelMatesPage() {
  const { user } = useUser();
  const navigate = useNavigate();

  // State
  const [mates, setMates] = useState([]);
  const [cities, setCities] = useState([]);
  
  // Hangi kartın numarası açık?
  const [visibleContactId, setVisibleContactId] = useState(null);

  // Form State
  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [date, setDate] = useState("");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");

  // Filtre State
  const [searchFrom, setSearchFrom] = useState("");
  const [searchTo, setSearchTo] = useState("");

  useEffect(() => {
    API.get("/api/cities").then((res) => setCities(res.data));
    fetchAds();
  }, []);

  const fetchAds = async () => {
    let url = "/api/travel-mates";
    if (searchFrom && searchTo) {
      url += `?from=${searchFrom}&to=${searchTo}`;
    }
    try {
      const res = await API.get(url);
      setMates(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handlePostAd = async (e) => {
    e.preventDefault();
    if (!user) return alert("İlan vermek için giriş yapmalısın!");
    
    try {
      await API.post("/api/travel-mates", {
        user_id: user.id,
        from_city_id: fromId,
        to_city_id: toId,
        travel_date: date,
        message: message,
        contact_info: contact
      });
      alert("İlanın oluşturuldu! 🎉");
      setMessage("");
      setContact("");
      fetchAds();
    } catch (err) {
      alert("Bir hata oluştu.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("İlanını silmek istiyor musun?")) return;
    try {
      await API.delete(`/api/travel-mates/${id}`);
      setMates(mates.filter((m) => m.id !== id));
    } catch (err) {
      alert("Silinemedi.");
    }
  };

  // 🔥 SAYACI ARTIRARAK NUMARA AÇMA
  const toggleContact = async (id) => {
    if (visibleContactId !== id) {
      try {
        // Backend sayacını artır
        await API.post(`/api/travel-mates/${id}/view`);
        // Local state'i güncelle ki anlık artsın
        setMates(prev => prev.map(m => 
          m.id === id ? { ...m, view_count: (m.view_count || 0) + 1 } : m
        ));
      } catch (err) {
        console.error("Sayaç artırılamadı");
      }
      setVisibleContactId(id);
    } else {
      setVisibleContactId(null);
    }
  };

  return (
    <div style={styles.container}>
      
      {/* 1. ÜST NAVİGASYON */}
      <nav style={styles.navBar}>
        <button onClick={() => navigate(-1)} className="btn-press" style={styles.navBtn}>⬅ Geri</button>
        <button onClick={() => navigate("/")} className="btn-press" style={styles.navBtnOutline}>🗺️ Harita</button>
      </nav>

      <div style={styles.content}>
        <h2 style={styles.pageTitle}>🚗 Yol Arkadaşı Bul</h2>
        <p style={styles.subtitle}>Rotanı paylaş, yol masraflarını bölüş ve yeni insanlarla tanış!</p>

        {/* 2. ARAMA KUTUSU */}
        <div style={styles.searchBox}>
          <h4 style={{marginTop: 0, marginBottom: 15, color: "#1e3a8a"}}>🔍 Rota Ara</h4>
          <div style={styles.searchRow}>
            <select value={searchFrom} onChange={(e) => setSearchFrom(e.target.value)} style={styles.input}>
              <option value="">Nereden?</option>
              {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={searchTo} onChange={(e) => setSearchTo(e.target.value)} style={styles.input}>
              <option value="">Nereye?</option>
              {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button onClick={fetchAds} className="btn-press" style={styles.searchBtn}>Ara</button>
            <button onClick={() => { setSearchFrom(""); setSearchTo(""); fetchAds(); }} className="btn-press" style={styles.clearBtn}>Temizle</button>
          </div>
        </div>

        <div style={styles.layoutGrid}>
          
          {/* 3. İLAN LİSTESİ (BİLET TASARIMI) */}
          <div style={styles.listSection}>
            <h3 style={styles.sectionTitle}>🎫 Güncel İlanlar</h3>
            {mates.length === 0 ? (
              <div style={styles.emptyState}>
                <span style={{fontSize: "40px"}}>🛣️</span>
                <p>Henüz ilan yok. İlk ilanı sen ver!</p>
              </div>
            ) : (
              mates.map((m) => (
                <div key={m.id} style={styles.ticketCard}>
                  <div style={styles.ticketMain}>
                    <div style={styles.routeHeader}>
                      <span style={styles.cityText}>{m.from_name}</span>
                      <span style={styles.arrow}>➝</span>
                      <span style={styles.cityText}>{m.to_name}</span>
                    </div>
                    <div style={styles.ticketInfo}>
                      <span>📅 {new Date(m.travel_date).toLocaleDateString("tr-TR")}</span>
                      <span>👤 <b>{m.full_name}</b></span>
                      <span style={{color: "#8b5cf6", fontWeight: "600"}}>👁️ {m.view_count || 0}</span>
                    </div>
                    <p style={styles.userMessage}>"{m.message}"</p>
                    
                    <div style={{ marginTop: 15 }}>
                      {visibleContactId === m.id ? (
                        <div style={styles.visibleContact}>
                          📞 {m.contact_info}
                        </div>
                      ) : (
                        <button onClick={() => toggleContact(m.id)} className="btn-press" style={styles.showContactBtn}>
                          🔒 İletişim Bilgisini Göster
                        </button>
                      )}
                    </div>
                  </div>

                  {user && user.id === m.user_id && (
                    <div style={styles.ticketStub}>
                      <button onClick={() => handleDelete(m.id)} className="btn-press" style={styles.deleteBtn}>🗑️</button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* 4. YENİ İLAN FORMU */}
          {user && (
            <div style={styles.formCard}>
              <h3 style={{marginTop: 0, color: "#1e3a8a"}}>➕ Yeni İlan</h3>
              <p style={{fontSize: 12, color: '#ef4444', marginBottom: 15}}>İletişim bilgileriniz diğer kullanıcılarla paylaşılacaktır.</p>
              <form onSubmit={handlePostAd} style={styles.form}>
                <select required value={fromId} onChange={(e) => setFromId(e.target.value)} style={styles.input}>
                  <option value="">Nereden?</option>
                  {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select required value={toId} onChange={(e) => setToId(e.target.value)} style={styles.input}>
                  <option value="">Nereye?</option>
                  {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} style={styles.input} />
                <input placeholder="Kısa bir not (Örn: Benzin ortaklığı)" required value={message} onChange={(e) => setMessage(e.target.value)} style={styles.input} />
                <input placeholder="İletişim (Instagram, Tel vb.)" required value={contact} onChange={(e) => setContact(e.target.value)} style={styles.input} />
                
                <button type="submit" className="btn-press" style={styles.submitBtn}>İlanı Yayınla</button>
              </form>
            </div>
          )}
        </div>
      </div>

      <style>{`
        .btn-press { transition: transform 0.1s; cursor: pointer; }
        .btn-press:active { transform: scale(0.95); opacity: 0.9; }
      `}</style>
    </div>
  );
}

const styles = {
  container: { minHeight: "100vh", backgroundColor: "#f3f4f6", fontFamily: "'Poppins', sans-serif" },
  navBar: { padding: "15px 20px", background: "white", display: "flex", gap: "10px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)" },
  navBtn: { padding: "8px 16px", background: "#3b82f6", color: "white", border: "none", borderRadius: "20px", fontWeight: "600" },
  navBtnOutline: { padding: "8px 16px", background: "white", border: "1px solid #d1d5db", borderRadius: "20px", fontWeight: "600", color: "#374151" },
  content: { maxWidth: "1100px", margin: "0 auto", padding: "30px 20px" },
  pageTitle: { color: "#1f2937", margin: "0 0 5px 0", fontSize: "26px" },
  subtitle: { color: "#6b7280", marginBottom: "30px" },
  searchBox: { background: "white", padding: "20px", borderRadius: "15px", boxShadow: "0 4px 6px rgba(0,0,0,0.05)", marginBottom: "30px" },
  searchRow: { display: "flex", gap: "10px", flexWrap: "wrap" },
  layoutGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))", gap: "30px", alignItems: "start" },
  ticketCard: { background: "white", borderRadius: "15px", overflow: "hidden", display: "flex", boxShadow: "0 4px 10px rgba(0,0,0,0.05)", marginBottom: "15px", border: "1px solid #e5e7eb" },
  ticketMain: { flex: 1, padding: "20px", borderRight: "2px dashed #f3f4f6" },
  routeHeader: { display: "flex", alignItems: "center", gap: "10px", fontSize: "18px", fontWeight: "bold", color: "#1e3a8a", marginBottom: "10px" },
  arrow: { color: "#8b5cf6" },
  ticketInfo: { fontSize: "13px", color: "#6b7280", display: "flex", gap: "15px", marginBottom: "12px" },
  userMessage: { fontStyle: "italic", background: "#f9fafb", padding: "10px", borderRadius: "8px", color: "#4b5563", fontSize: "14px" },
  showContactBtn: { background: "#8e44ad", color: "white", border: "none", padding: "8px 15px", borderRadius: "8px", fontWeight: "600", fontSize: "13px" },
  visibleContact: { background: "#ecfdf5", color: "#059669", padding: "8px 15px", borderRadius: "8px", fontWeight: "bold", border: "1px solid #10b981", display: "inline-block" },
  ticketStub: { width: "60px", background: "#fdf2f2", display: "flex", alignItems: "center", justifyContent: "center" },
  deleteBtn: { background: "none", border: "none", fontSize: "20px", cursor: "pointer" },
  formCard: { background: "white", padding: "25px", borderRadius: "15px", boxShadow: "0 4px 6px rgba(0,0,0,0.05)", border: "2px solid #3b82f6" },
  form: { display: "flex", flexDirection: "column", gap: "12px" },
  input: { padding: "12px", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "14px", background: "#f9fafb", outline: "none", flex: 1 },
  searchBtn: { padding: "10px 20px", background: "#3b82f6", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold" },
  clearBtn: { padding: "10px 20px", background: "#94a3b8", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold" },
  submitBtn: { padding: "14px", background: "#10b981", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", fontSize: "16px" },
  sectionTitle: { fontSize: "18px", color: "#374151", marginBottom: "15px", borderLeft: "4px solid #8b5cf6", paddingLeft: "10px" },
  emptyState: { textAlign: "center", padding: "40px", color: "#9ca3af" }
};

export default TravelMatesPage;