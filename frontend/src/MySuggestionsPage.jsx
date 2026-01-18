import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "./api";
import { useUser } from "./context/UserContext";
import { useTrip } from "./context/TripContext"; 

function MySuggestionsPage() {
  const navigate = useNavigate();
  const { user } = useUser();
  const { trip, setTrip } = useTrip(); 

  // --- STATE ---
  const [suggestions, setSuggestions] = useState([]);
  const [cities, setCities] = useState([]);

  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [selectedCityId, setSelectedCityId] = useState("");

  /* -------- Verileri Getir -------- */
  useEffect(() => {
    API.get("/api/cities").then((res) => setCities(res.data));
    if (!user) return;
    API.get(`/api/my-suggestions/${user.id}`).then((res) => {
      setSuggestions(res.data);
    });
  }, [user]);

  /* -------- Yeni Öneri Gönder -------- */
  const handleSubmitSuggestion = async (e) => {
    e.preventDefault(); 
    if (!newName || !newCategory || !selectedCityId) {
      alert("Yer adı, Şehir ve Kategori zorunludur!");
      return;
    }

    try {
      await API.post("/api/place-suggestion", {
        user_id: user.id,
        city_id: selectedCityId,
        name: newName,
        category: newCategory,
        description: newDesc,
      });

      alert("Önerin alındı ❤️");
      setNewName("");
      setNewCategory("");
      setNewDesc("");
      setSelectedCityId("");

      const res = await API.get(`/api/my-suggestions/${user.id}`);
      setSuggestions(res.data);
    } catch (error) {
      console.error("Öneri hatası:", error);
      alert("Bir hata oluştu.");
    }
  };

  /* -------- 🔥 GÜNCELLENEN KISIM: FİYAT SORARAK EKLEME 🔥 -------- */
  const handleAddToRoute = (suggestion) => {
    if (!trip) {
      alert("Aktif bir rotan yok. Önce rota oluşturmalısın.");
      return;
    }

    // 1. Kullanıcıya Fiyat Sor
    const inputPrice = prompt(`"${suggestion.name}" için tahmini harcama tutarı giriniz (TL):`, "0");

    // 2. Eğer "İptal" derse işlem yapma
    if (inputPrice === null) return;

    // 3. Girilen değeri sayıya çevir
    const price = Number(inputPrice);

    // 4. Sayı kontrolü
    if (isNaN(price) || price < 0) {
        alert("Lütfen geçerli bir tutar giriniz.");
        return;
    }

    // 5. Bütçe Kontrolü
    if (trip.remainingBudget !== null && price > trip.remainingBudget) {
        alert("❌ Bütçen yetersiz! Daha düşük bir tutar girmelisin.");
        return;
    }

    const itemToAdd = {
      id: `suggestion-${suggestion.id}`, 
      name: suggestion.name,
      category: suggestion.category,
      price: price, // 🔥 Kullanıcının girdiği fiyat
      isSuggestion: true
    };

    // 6. Rotaya Ekle ve Bütçeden Düş
    setTrip({
      ...trip,
      routePlaces: [...(trip.routePlaces || []), itemToAdd],
      remainingBudget: trip.remainingBudget !== null ? trip.remainingBudget - price : null
    });

    alert(`${suggestion.name} rotana eklendi! (Tutar: ${price} TL)`);
  };

  /* -------- Öneri Silme -------- */
  const handleDeleteSuggestion = async (id) => {
    if(!window.confirm("Bu öneriyi silmek istediğine emin misin?")) return;

    try {
      await API.delete(`/api/suggestion/${id}`);
      setSuggestions(prev => prev.filter(s => s.id !== id));
    } catch (error) {
      console.error("Silme hatası:", error);
      alert("Silinemedi.");
    }
  };

  /* -------- JSX -------- */
  return (
    <div style={styles.container}>
      
      {/* ÜST MENÜ */}
      <nav style={styles.navBar}>
        <button onClick={() => navigate("/results")} className="btn-press" style={styles.navBtn}>⬅ Listeye Dön</button>
        <button onClick={() => navigate("/")} className="btn-press" style={styles.navBtnOutline}>🗺️ Harita</button>
        <button onClick={() => navigate("/favorites")} className="btn-press" style={styles.navBtnOutline}>❤️ Favoriler</button>
      </nav>

      <div style={styles.content}>
        <h2 style={styles.pageTitle}>💡 Mekan Önerilerim</h2>
        <p style={styles.subtitle}>Keşfettiğin gizli kalmış yerleri bizimle paylaş, rotalara ekleyelim!</p>

        <div style={styles.layoutGrid}>
          
          {/* SOL TARA: FORM */}
          <div style={styles.formCard}>
            <h3 style={styles.cardTitle}>✨ Yeni Öneri Gönder</h3>
            <form onSubmit={handleSubmitSuggestion} style={styles.form}>
              
              <div style={styles.inputGroup}>
                <label>Şehir Seçiniz</label>
                <select 
                  value={selectedCityId} 
                  onChange={(e) => setSelectedCityId(e.target.value)} 
                  style={styles.input} 
                >
                  <option value="">Şehir Seç...</option>
                  {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>

              <div style={styles.inputGroup}>
                <label>Mekan Adı</label>
                <input 
                  type="text" 
                  value={newName} 
                  onChange={(e) => setNewName(e.target.value)} 
                  placeholder="Örn: Tarihi Çınaraltı" 
                  style={styles.input} 
                />
              </div>

              <div style={styles.inputGroup}>
                <label>Kategori</label>
                <select 
                  value={newCategory} 
                  onChange={(e) => setNewCategory(e.target.value)} 
                  style={styles.input}
                >
                  <option value="">Kategori Seç...</option>
                  <option value="Meşhur Lezzetler">🍽 Yemek</option>
                  <option value="Tarih & Kültür">🏛 Tarihi</option>
                  <option value="Doğa & Aktivite">🌿 Gezilecek</option>
                  <option value="Diğer">🔹 Diğer</option>
                </select>
              </div>

              <div style={styles.inputGroup}>
                <label>Açıklama / Not</label>
                <textarea 
                  value={newDesc} 
                  onChange={(e) => setNewDesc(e.target.value)} 
                  placeholder="Neden burayı öneriyorsun?" 
                  style={{...styles.input, height: "80px", resize:"none"}} 
                />
              </div>

              <button type="submit" className="btn-press" style={styles.submitBtn}>🚀 Gönder</button>
            </form>
          </div>

          {/* SAĞ TARAF: LİSTE */}
          <div style={styles.listSection}>
            <h3 style={styles.cardTitle}>📜 Gönderdiğim Öneriler</h3>
            
            {suggestions.length === 0 ? (
              <div style={styles.emptyState}>
                <span style={{fontSize:"40px"}}>📭</span>
                <p>Henüz bir öneri göndermediniz.</p>
              </div>
            ) : (
              <div style={styles.suggestionsGrid}>
                {suggestions.map((s) => (
                  <div key={s.id} style={styles.suggestionCard}>
                    
                    <div style={styles.statusBadge}>
                       {s.status === 'approved' ? '✅ Onaylandı' : '⏳ İnceleniyor'}
                    </div>

                    <h4 style={styles.suggestionName}>{s.name}</h4>
                    
                    <div style={styles.infoRow}>
                      <span style={styles.cityTag}>📍 {s.city_name || "Şehir Yok"}</span>
                      <span style={styles.catTag}>📂 {s.category}</span>
                    </div>

                    {s.description && (
                      <p style={styles.desc}>"{s.description}"</p>
                    )}

                    <div style={styles.cardFooter}>
                      
                      {/* 🔥 ARTIK FİYAT SORUYOR 🔥 */}
                      {trip && (
                        <button 
                          onClick={() => handleAddToRoute(s)} 
                          className="btn-press"
                          style={styles.addBtn}
                        >
                          ➕ Rotama Ekle
                        </button>
                      )}

                      <button 
                        onClick={() => handleDeleteSuggestion(s.id)} 
                        className="btn-press"
                        style={styles.deleteBtn}
                      >
                        🗑️ Sil
                      </button>
                    </div>

                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>

      <style>{`
        .btn-press { transition: transform 0.1s; cursor: pointer; }
        .btn-press:active { transform: scale(0.95); opacity: 0.9; }
      `}</style>
    </div>
  );
}

/* ================= CSS STYLES ================= */
const styles = {
  container: {
    minHeight: "100vh",
    backgroundColor: "#f3f4f6",
    fontFamily: "'Poppins', sans-serif",
  },
  navBar: {
    padding: "15px 20px",
    background: "white",
    display: "flex",
    gap: "10px",
    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
    alignItems: "center",
    flexWrap: "wrap"
  },
  navBtn: {
    padding: "8px 16px",
    background: "#3b82f6",
    color: "white",
    border: "none",
    borderRadius: "20px",
    fontWeight: "600",
  },
  navBtnOutline: {
    padding: "8px 16px",
    background: "white",
    border: "1px solid #d1d5db",
    borderRadius: "20px",
    fontWeight: "600",
    color: "#374151",
  },
  content: {
    maxWidth: "1100px",
    margin: "0 auto",
    padding: "30px 20px",
  },
  pageTitle: {
    color: "#1f2937",
    margin: "0 0 5px 0",
    fontSize: "26px",
  },
  subtitle: {
    color: "#6b7280",
    marginBottom: "30px",
  },
  layoutGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))", 
    gap: "30px",
    alignItems: "start"
  },
  formCard: {
    background: "white",
    padding: "25px",
    borderRadius: "15px",
    boxShadow: "0 4px 6px rgba(0,0,0,0.05)",
    border: "1px solid #e5e7eb"
  },
  cardTitle: {
    marginTop: 0,
    marginBottom: "20px",
    color: "#374151",
    fontSize: "18px",
    borderBottom: "2px solid #f3f4f6",
    paddingBottom: "10px"
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "15px"
  },
  inputGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "5px",
    fontSize: "14px",
    color: "#4b5563",
    fontWeight: "500"
  },
  input: {
    padding: "12px",
    borderRadius: "8px",
    border: "1px solid #d1d5db",
    fontSize: "14px",
    background: "#f9fafb",
    outline: "none"
  },
  submitBtn: {
    padding: "14px",
    background: "#10b981",
    color: "white",
    border: "none",
    borderRadius: "8px",
    fontWeight: "bold",
    fontSize: "16px",
    marginTop: "10px"
  },
  listSection: {
    //
  },
  emptyState: {
    background: "white",
    padding: "40px",
    borderRadius: "15px",
    textAlign: "center",
    color: "#9ca3af",
    border: "2px dashed #e5e7eb"
  },
  suggestionsGrid: {
    display: "flex",
    flexDirection: "column",
    gap: "15px"
  },
  suggestionCard: {
    background: "white",
    padding: "20px",
    borderRadius: "12px",
    boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
    border: "1px solid #e5e7eb",
    position: "relative"
  },
  statusBadge: {
    position: "absolute",
    top: "15px",
    right: "15px",
    fontSize: "12px",
    background: "#fff7ed",
    color: "#c2410c",
    padding: "4px 8px",
    borderRadius: "6px",
    border: "1px solid #ffedd5"
  },
  suggestionName: {
    margin: "0 0 10px 0",
    color: "#111827",
    fontSize: "18px"
  },
  infoRow: {
    display: "flex",
    gap: "10px",
    marginBottom: "10px"
  },
  cityTag: {
    fontSize: "12px",
    background: "#eff6ff",
    color: "#2563eb",
    padding: "2px 8px",
    borderRadius: "4px"
  },
  catTag: {
    fontSize: "12px",
    background: "#f3f4f6",
    color: "#4b5563",
    padding: "2px 8px",
    borderRadius: "4px"
  },
  desc: {
    fontSize: "14px",
    color: "#6b7280",
    fontStyle: "italic",
    background: "#f9fafb",
    padding: "10px",
    borderRadius: "8px",
    margin: "10px 0"
  },
  cardFooter: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: "10px",
    paddingTop: "10px",
    borderTop: "1px solid #f3f4f6",
    gap: "10px"
  },
  addBtn: {
    flex: 1,
    padding: "8px",
    background: "#3b82f6",
    color: "white",
    border: "none",
    borderRadius: "6px",
    fontSize: "13px",
    fontWeight: "600"
  },
  deleteBtn: {
    background: "#fee2e2",
    color: "#ef4444",
    border: "none",
    padding: "8px 12px",
    borderRadius: "6px",
    fontSize: "13px",
    fontWeight: "600"
  }
};

export default MySuggestionsPage;