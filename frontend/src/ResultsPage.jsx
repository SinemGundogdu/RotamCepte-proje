import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "./api";
import { useUser } from "./context/UserContext";
import { useTrip } from "./context/TripContext";
import Reviews from "./Reviews"; 

/* ------------------ YARDIMCI FONKSİYON ------------------ */
const parsePrice = (text) => {
  const m = String(text || "").match(/(\d+)/);
  return m ? Number(m[1]) : 0;
};

function ResultsPage() {
  const navigate = useNavigate();
  const { user } = useUser();
  const { trip, setTrip } = useTrip();

  /* ------------------ STATE YÖNETİMİ ------------------ */
  const [places, setPlaces] = useState([]);
  const [budget, setBudget] = useState(trip?.budget || "");
  const [selectedTransport, setSelectedTransport] = useState(trip?.selectedTransport || null);
  const [remainingBudget, setRemainingBudget] = useState(trip?.remainingBudget || null);
  const [routePlaces, setRoutePlaces] = useState(trip?.routePlaces || []);

  const [openReviewId, setOpenReviewId] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [customName, setCustomName] = useState("");
  const [customPrice, setCustomPrice] = useState("");

  const totalBudget = budget ? Number(budget) : 0;

  /* ------------------ VERİ ÇEKME ------------------ */
  useEffect(() => {
    if (!trip) return;
    API.post("/api/places-by-cities", { cityIds: [trip.to.id] })
      .then((res) => setPlaces(res.data))
      .catch((err) => console.error("Mekan çekme hatası:", err));
  }, [trip]);

  /* ------------------ CONTEXT GÜNCELLEME ------------------ */
  useEffect(() => {
    if (!trip) return;
    setTrip({ ...trip, budget, selectedTransport, remainingBudget, routePlaces });
  }, [budget, selectedTransport, remainingBudget, routePlaces]);

  if (!trip) return <div style={{padding: 50, textAlign:'center'}}>Önce haritadan rota seçmelisiniz.</div>;

  const transports = [
    { key: "bus", label: "🚌 Otobüs", value: trip.transport.bus },
    { key: "train", label: "🚆 Tren", value: trip.transport.train },
    { key: "car", label: "🚗 Özel Araç", value: trip.transport.car },
  ];

  /* ------------------ İŞLEM FONKSİYONLARI ------------------ */
  const handleSelectTransport = (t) => {
    if (!totalBudget) return alert("Lütfen önce toplam bütçe giriniz");
    const price = parsePrice(t.value);
    if (price > totalBudget) return alert("Bu ulaşım bütçenizi aşıyor!");
    
    setSelectedTransport(t);
    setRemainingBudget(totalBudget - price);
    setRoutePlaces([]); 
  };

  const handleAddToRoute = (place) => {
    const price = Number(place.price);
    if (remainingBudget !== null && price > remainingBudget) return alert("❌ Bütçeniz yetersiz!");
    
    const itemToAdd = { ...place, uniqueId: Date.now() };
    setRoutePlaces((prev) => [...prev, itemToAdd]);
    if (remainingBudget !== null) setRemainingBudget((prev) => prev - price);
  };

  const handleToggleFavorite = async (placeId) => {
    if (favorites.includes(placeId)) {
        setFavorites(prev => prev.filter(id => id !== placeId));
    } else {
        setFavorites(prev => [...prev, placeId]);
        await API.post("/api/favorites", { user_id: user.id, place_id: placeId });
    }
  };

  const handleRemoveItem = (indexToRemove) => {
    const item = routePlaces[indexToRemove];
    const price = Number(item.price);
    setRoutePlaces(routePlaces.filter((_, index) => index !== indexToRemove));
    if (remainingBudget !== null) setRemainingBudget((prev) => prev + price);
  };

  const handleAddCustomItem = () => {
    if (!customName || !customPrice) return alert("İsim ve tutar giriniz");
    const price = Number(customPrice);
    if (remainingBudget !== null && price > remainingBudget) return alert("❌ Bütçeniz yetersiz!");

    const newItem = { id: Date.now(), name: customName, category: "Özel Harcama", price: price };
    setRoutePlaces((prev) => [...prev, newItem]);
    if (remainingBudget !== null) setRemainingBudget((prev) => prev - price);
    setCustomName(""); setCustomPrice("");
  };

  const currentSpent = totalBudget - (remainingBudget !== null ? remainingBudget : totalBudget);
  const progressPercent = totalBudget > 0 ? (currentSpent / totalBudget) * 100 : 0;
  const isBudgetLow = remainingBudget !== null && remainingBudget < 0;

  return (
    <div style={styles.container}>
      <style>{`
          .btn-press { transition: transform 0.1s ease; cursor: pointer; }
          .btn-press:active { transform: scale(0.95); opacity: 0.9; }
          .fav-anim { transition: transform 0.2s; cursor: pointer; }
          .fav-anim:active { transform: scale(1.3); }
      `}</style>

      {/* 1. ÜST NAVİGASYON */}
      <nav style={styles.navBar}>
        <button onClick={() => navigate("/")} className="btn-press" style={styles.navBtn}>⬅ Haritaya Dön</button>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button onClick={() => navigate("/favorites")} className="btn-press" style={styles.navBtnOutline}>❤️ Favorilerim</button>
          <button onClick={() => navigate("/my-suggestions")} className="btn-press" style={styles.navBtnOutline}>📝 Önerilerim</button>
          <button onClick={() => navigate("/travel-mates")} className="btn-press" style={styles.mateBtn}>🚗 Yol Arkadaşı</button>
          <button onClick={() => navigate("/profile")} className="btn-press" style={styles.profileBtn}>👤 Profilim</button>
        </div>
      </nav>

      {/* 2. SABİT BÜTÇE BAŞLIĞI */}
      <div style={styles.stickyHeader}>
        <div style={styles.headerContent}>
            {/* 🔥 YENİ: HAVA DURUMU KARTI BURAYA EKLENDİ */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <h2 style={styles.pageTitle}>{trip.to.name} Planı</h2>
                
                {trip.weather && (
                  <div style={styles.weatherCard}>
                    <span style={{ fontSize: "22px" }}>{trip.weather.icon}</span>
                    <div style={{ marginLeft: "8px", textAlign: "left" }}>
                      <div style={{ fontWeight: "bold", fontSize: "14px", lineHeight: "1" }}>{trip.weather.temp}°C</div>
                      <div style={{ fontSize: "10px", color: "#666" }}>{trip.weather.status}</div>
                    </div>
                  </div>
                )}
            </div>

            <div style={styles.budgetWrapper}>
                <div style={styles.budgetLabels}>
                    <span>Toplam: <strong>{totalBudget} ₺</strong></span>
                    <span style={{ color: isBudgetLow ? "#ef4444" : "#10b981" }}>
                        Kalan: <strong>{remainingBudget !== null ? remainingBudget : "-"} ₺</strong>
                    </span>
                </div>
                <div style={styles.progressBg}>
                    <div style={{ 
                        ...styles.progressFill, 
                        width: `${Math.min(progressPercent, 100)}%`,
                        backgroundColor: isBudgetLow ? "#ef4444" : "#3b82f6"
                    }}></div>
                </div>
            </div>
        </div>
      </div>

      <div style={styles.mainContent}>
        {/* 3. ULAŞIM SEÇİMİ */}
        <div style={styles.section}>
             <h3 style={styles.sectionTitle}>🚍 Ulaşım ve Bütçe</h3>
             <input 
                placeholder="Seyahat Bütçenizi Giriniz (TL)" 
                value={budget} 
                onChange={(e) => setBudget(e.target.value.replace(/\D/g, ""))} 
                style={styles.budgetInput}
             />
             <div style={styles.transportGrid}>
                {transports.map((t) => {
                    const price = parsePrice(t.value);
                    const isSelected = selectedTransport?.key === t.key;
                    const affordable = totalBudget && price <= totalBudget;
                    return (
                        <div 
                            key={t.key} 
                            onClick={() => handleSelectTransport(t)} 
                            className="btn-press"
                            style={{ 
                                ...styles.transportCard, 
                                border: isSelected ? "2px solid #3b82f6" : "2px solid transparent",
                                backgroundColor: isSelected ? "#eff6ff" : (affordable ? "white" : "#fee2e2"),
                            }}
                        >
                            <span style={{fontSize: "24px"}}>{t.label.split(" ")[0]}</span>
                            <div>
                                <strong style={{display:"block"}}>{t.label.split(" ").slice(1).join(" ")}</strong>
                                <span>{t.value}</span>
                            </div>
                        </div>
                    );
                })}
             </div>
        </div>

        {/* 4. MEKAN LİSTESİ */}
        <h3 style={styles.sectionTitle}>📍 Gidilecek Yerler</h3>
        <div style={styles.placesGrid}>
            {places.map((p) => {
                const isOpen = openReviewId === p.id;
                return (
                    <div key={p.id} style={styles.placeCard}>
                        <div style={styles.imageWrapper}>
                            <img src={p.image_url || "https://via.placeholder.com/300x150?text=Resim+Yok"} alt={p.name} style={styles.placeImage}/>
                            <button onClick={() => handleToggleFavorite(p.id)} className="fav-anim" style={styles.favBtn}>
                                {favorites.includes(p.id) ? "❤️" : "🤍"}
                            </button>
                        </div>
                        <div style={styles.cardBody}>
                            <div style={{display:"flex", justifyContent:"space-between"}}>
                                <h4 style={styles.placeName}>{p.name}</h4>
                                <span style={styles.priceTag}>{p.price} ₺</span>
                            </div>
                            <span style={styles.categoryBadge}>{p.category}</span>
                            <div style={styles.actionButtons}>
                                <button onClick={() => handleAddToRoute(p)} className="btn-press" style={styles.addBtn}>+ Ekle</button>
                                <button onClick={() => setOpenReviewId(isOpen ? null : p.id)} className="btn-press" style={{...styles.reviewBtn, background: isOpen ? "#9ca3af" : "#f59e0b"}}>
                                    {isOpen ? "Gizle" : "💬 Yorumlar"}
                                </button>
                            </div>
                            {isOpen && (
                                <div style={styles.reviewContainer}>
                                    <Reviews placeId={p.id} />
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>

        {/* 5. ROTA CÜZDANIM */}
        <div style={styles.walletSection}>
            <h3 style={styles.sectionTitle}>🪙 Rota Cüzdanım</h3>
            <div style={styles.quickAddBar}>
                <input placeholder="Hızlı Harcama (Örn: Yemek)" value={customName} onChange={e => setCustomName(e.target.value)} style={styles.quickInput} />
                <input type="number" placeholder="TL" value={customPrice} onChange={e => setCustomPrice(e.target.value)} style={{...styles.quickInput, width: "70px"}} />
                <button onClick={handleAddCustomItem} className="btn-press" style={styles.quickAddBtn}>Ekle</button>
            </div>
            <div style={styles.expenseList}>
                {routePlaces.length === 0 ? <p style={{color: "#888", fontStyle:"italic", fontSize:"13px"}}>Cüzdanınız boş, harcama ekleyin.</p> : (
                    routePlaces.map((p, i) => (
                        <div key={i} style={styles.expenseItem}>
                            <span>{p.category === "Özel Harcama" ? "🛒" : "📍"} {p.name} ({p.price} TL)</span>
                            <button onClick={() => handleRemoveItem(i)} className="btn-press" style={styles.deleteBtn}>🗑️</button>
                        </div>
                    ))
                )}
            </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: { minHeight: "100vh", backgroundColor: "#f9fafb", fontFamily: "'Poppins', sans-serif" },
  navBar: { padding: "15px 20px", background: "white", display: "flex", justifyContent: "space-between", alignItems: "center", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", flexWrap: "wrap", gap: "10px" },
  navBtn: { padding: "8px 16px", background: "#f3f4f6", border: "none", borderRadius: "20px", fontWeight: "600", color: "#374151" },
  navBtnOutline: { padding: "8px 16px", background: "white", border: "1px solid #d1d5db", borderRadius: "20px", fontWeight: "600", color: "#374151" },
  mateBtn: { padding: "8px 16px", background: "#8b5cf6", color: "white", border: "none", borderRadius: "20px", fontWeight: "600" },
  profileBtn: { padding: "8px 16px", background: "#f3f4f6", border: "1px solid #3b82f6", color: "#3b82f6", borderRadius: "20px", fontWeight: "600" },
  stickyHeader: { position: "sticky", top: 0, zIndex: 100, background: "white", boxShadow: "0 2px 4px rgba(0,0,0,0.05)", padding: "15px 20px" },
  headerContent: { maxWidth: "1200px", margin: "0 auto" },
  pageTitle: { margin: "0", fontSize: "20px" }, // Başlık marjinini temizledim
  budgetWrapper: { background: "#f3f4f6", padding: "10px", borderRadius: "8px" },
  budgetLabels: { display: "flex", justifyContent: "space-between", fontSize: "14px", marginBottom: "5px" },
  progressBg: { height: "8px", background: "#d1d5db", borderRadius: "4px", overflow: "hidden" },
  progressFill: { height: "100%", transition: "width 0.4s ease" },
  mainContent: { maxWidth: "1200px", margin: "0 auto", padding: "20px" },
  section: { background: "white", padding: "20px", borderRadius: "12px", boxShadow: "0 1px 2px rgba(0,0,0,0.05)", marginBottom: "30px" },
  sectionTitle: { fontSize: "18px", borderLeft: "4px solid #3b82f6", paddingLeft: "10px", marginBottom: "15px" },
  budgetInput: { width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "15px" },
  transportGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "15px" },
  transportCard: { padding: "12px", borderRadius: "10px", display: "flex", alignItems: "center", gap: "12px" },
  placesGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "20px" },
  placeCard: { background: "white", borderRadius: "12px", overflow: "hidden", border: "1px solid #eee", display: "flex", flexDirection: "column" },
  imageWrapper: { position: "relative", height: "150px" },
  placeImage: { width: "100%", height: "100%", objectFit: "cover" },
  favBtn: { position: "absolute", top: "10px", right: "10px", background: "white", border: "none", borderRadius: "50%", width: "32px", height: "32px", fontSize: "18px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" },
  cardBody: { padding: "12px", flex: 1 },
  placeName: { margin: 0, fontSize: "15px", fontWeight: "bold" },
  priceTag: { color: "#059669", fontWeight: "bold" },
  categoryBadge: { fontSize: "11px", background: "#f3f4f6", padding: "2px 6px", borderRadius: "4px", display: "inline-block", margin: "5px 0 12px" },
  actionButtons: { display: "flex", gap: "8px" },
  addBtn: { flex: 1, padding: "8px", background: "#3b82f6", color: "white", border: "none", borderRadius: "6px", fontWeight: "600" },
  reviewBtn: { flex: 1, padding: "8px", color: "white", border: "none", borderRadius: "6px", fontWeight: "600" },
  reviewContainer: { marginTop: "10px", borderTop: "1px solid #eee", paddingTop: "10px" },
  walletSection: { background: "white", padding: "20px", borderRadius: "12px", border: "2px solid #e5e7eb" },
  quickAddBar: { display: "flex", gap: "8px", marginBottom: "15px" },
  quickInput: { padding: "8px", border: "1px solid #ddd", borderRadius: "6px", flex: 1 },
  quickAddBtn: { padding: "8px 15px", background: "#10b981", color: "white", border: "none", borderRadius: "6px", fontWeight: "600" },
  expenseItem: { display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #eee" },
  deleteBtn: { background: "#fee2e2", color: "#ef4444", border: "none", padding: "4px 8px", borderRadius: "4px" },
  /* 🔥 YENİ: Hava Durumu Kartı Stili */
  weatherCard: {
    background: "white",
    padding: "6px 15px",
    borderRadius: "15px",
    display: "flex",
    alignItems: "center",
    boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
    border: "1px solid #edf2f7"
  }
};

export default ResultsPage;