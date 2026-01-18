
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "./api";
import { useUser } from "./context/UserContext";
import { useTrip } from "./context/TripContext"; 

function FavoritesPage() {
  const navigate = useNavigate();
  const { user } = useUser();
  const { trip, setTrip } = useTrip(); 

  const [favorites, setFavorites] = useState([]);
  const [showAll, setShowAll] = useState(false); 

  /* ------------------ FAVORİLERİ GETİR (Senin Kodun) ------------------ */
  useEffect(() => {
    if (!user) return;

    let queryParams = "";
    if (trip && trip.from && trip.to && !showAll) {
      queryParams = `?filterCityIds=${trip.from.id},${trip.to.id}`;
    }

    API.get(`/api/favorites/${user.id}${queryParams}`)
      .then((res) => setFavorites(res.data))
      .catch((err) => console.error("Favori hatası:", err));

  }, [user, trip, showAll]); 

  /* ------------------ SİLME İŞLEMİ (Senin Kodun) ------------------ */
  const handleDeleteFavorite = async (placeId) => {
    if(!window.confirm("Bu favoriyi silmek istediğine emin misin?")) return;

    try {
      await API.delete("/api/favorites", {
        data: { user_id: user.id, place_id: placeId }
      });
      setFavorites((prev) => prev.filter((f) => f.id !== placeId));
    } catch (err) {
      console.error(err);
      alert("Silme işlemi başarısız!");
    }
  };

  /* ------------------ ROTAYA EKLEME (Senin Kodun) ------------------ */
  const handleAddToRoute = (place) => {
    if (!trip) {
      alert("Aktif bir rotan yok. Önce haritadan rota oluşturmalısın.");
      return;
    }

    const price = Number(place.price);
    if (trip.remainingBudget !== null && price > trip.remainingBudget) {
      alert("❌ Bütçen yetersiz!");
      return;
    }

    setTrip({
      ...trip,
      routePlaces: [...(trip.routePlaces || []), place],
      remainingBudget: trip.remainingBudget !== null ? trip.remainingBudget - price : null
    });

    alert(`${place.name} rotana eklendi! ✅`);
  };

  /* ------------------ MODERN TASARIM (Benim Dokunuşum) ------------------ */
  return (
    <div style={styles.container}>
      
      {/* ÜST NAVİGASYON (Hap Menü) */}
      <nav style={styles.navBar}>
        <button onClick={() => navigate("/results")} className="btn-press" style={styles.navBtn}>⬅ Listeye Dön</button>
        <button onClick={() => navigate("/")} className="btn-press" style={styles.navBtnOutline}>🗺️ Harita</button>
        
        {/* FİLTRE BUTONU (Modern) */}
        {trip && (
          <button 
            onClick={() => setShowAll(!showAll)}
            className="btn-press"
            style={{ 
              ...styles.filterBtn, 
              backgroundColor: showAll ? '#6b7280' : '#10b981' 
            }}
          >
            {showAll ? "🌪️ Rotama Göre Filtrele" : "🌍 Tüm Favorilerimi Göster"}
          </button>
        )}
      </nav>

      <div style={styles.content}>
        <h2 style={styles.title}>❤️ Favori Mekanlarım</h2>

        {/* BİLGİ KUTUSU */}
        {trip && !showAll && (
          <div style={styles.infoBox}>
            ℹ️ Şu an sadece <b>{trip.from.name}</b> ve <b>{trip.to.name}</b> rotasındaki favorilerini görüyorsun.
          </div>
        )}

        {favorites.length === 0 ? (
          <div style={styles.emptyState}>
            <span style={{fontSize: "50px"}}>💔</span>
            <p>Favori mekan bulunamadı.</p>
          </div>
        ) : (
          <div style={styles.grid}>
            {favorites.map((fav) => (
              <div key={fav.id} style={styles.card}>
                
                {/* 1. RESİM ALANI (EKLENDİ) */}
                <div style={styles.imageWrapper}>
                  <img 
                    src={fav.image_url || "https://via.placeholder.com/300x150?text=Resim+Yok"} 
                    alt={fav.name} 
                    style={styles.image} 
                  />
                  <div style={styles.priceTag}>{fav.price === 0 ? "Ücretsiz" : `${fav.price} ₺`}</div>
                </div>

                {/* 2. BİLGİ ALANI */}
                <div style={styles.cardBody}>
                  <div style={{display:'flex', justifyContent:'space-between', alignItems:'start'}}>
                    <h3 style={styles.placeName}>{fav.name}</h3>
                    <span style={styles.cityBadge}>{fav.city_name}</span>
                  </div>
                  
                  <span style={styles.categoryBadge}>{fav.category}</span>
                  
                  {/* BUTONLAR */}
                  <div style={styles.actionButtons}>
                    {trip && (
                      <button 
                        onClick={() => handleAddToRoute(fav)}
                        className="btn-press" 
                        style={styles.addBtn}
                      >
                        ➕ Ekle
                      </button>
                    )}
                    
                    <button 
                      onClick={() => handleDeleteFavorite(fav.id)} 
                      className="btn-press"
                      style={styles.removeBtn}
                    >
                      🗑️ Sil
                    </button>
                  </div>
                </div>

              </div>
            ))}
          </div>
        )}
      </div>

      {/* TIKLAMA EFEKTLERİ */}
      <style>{`
        .btn-press { transition: transform 0.1s; }
        .btn-press:active { transform: scale(0.95); opacity: 0.9; }
      `}</style>
    </div>
  );
}

/* ================= YENİ STİL DOSYASI ================= */
const styles = {
  container: {
    minHeight: "100vh",
    backgroundColor: "#f9fafb",
    fontFamily: "'Poppins', sans-serif",
    paddingBottom: "40px"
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
    cursor: "pointer",
    fontWeight: "600",
  },
  navBtnOutline: {
    padding: "8px 16px",
    background: "white",
    border: "1px solid #d1d5db",
    borderRadius: "20px",
    cursor: "pointer",
    fontWeight: "600",
    color: "#374151",
  },
  filterBtn: {
    padding: "8px 16px",
    color: "white",
    border: "none",
    borderRadius: "20px",
    cursor: "pointer",
    fontWeight: "600",
    marginLeft: "auto" // Sağa yaslar
  },
  content: {
    maxWidth: "1200px",
    margin: "0 auto",
    padding: "30px 20px",
  },
  title: {
    color: "#1f2937",
    marginBottom: "20px",
    borderLeft: "5px solid #ef4444",
    paddingLeft: "15px",
    marginTop: 0
  },
  infoBox: {
    background: "#ecfdf5",
    color: "#065f46",
    padding: "15px",
    borderRadius: "10px",
    marginBottom: "20px",
    border: "1px solid #a7f3d0"
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
    gap: "20px",
  },
  card: {
    background: "white",
    borderRadius: "15px",
    overflow: "hidden",
    boxShadow: "0 4px 6px rgba(0,0,0,0.05)",
    border: "1px solid #e5e7eb",
    display: "flex",
    flexDirection: "column",
  },
  imageWrapper: {
    position: "relative",
    height: "160px",
  },
  image: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },
  priceTag: {
    position: "absolute",
    bottom: "10px",
    right: "10px",
    background: "rgba(0,0,0,0.7)",
    color: "#4ade80",
    padding: "4px 8px",
    borderRadius: "6px",
    fontWeight: "bold",
    fontSize: "12px",
  },
  cardBody: {
    padding: "15px",
    display: "flex",
    flexDirection: "column",
    flex: 1,
  },
  placeName: {
    margin: "0 0 5px 0",
    fontSize: "16px",
    color: "#111827",
  },
  cityBadge: {
    fontSize: "11px",
    background: "#f3f4f6",
    padding: "3px 8px",
    borderRadius: "10px",
    color: "#4b5563",
    height: "fit-content"
  },
  categoryBadge: {
    alignSelf: "start",
    fontSize: "12px",
    color: "#6b7280",
    marginBottom: "15px",
  },
  actionButtons: {
    marginTop: "auto",
    display: "flex",
    gap: "10px"
  },
  addBtn: {
    flex: 1,
    padding: "10px",
    background: "#3b82f6",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
  },
  removeBtn: {
    flex: 1,
    padding: "10px",
    background: "#fee2e2",
    color: "#ef4444",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
  },
  emptyState: {
    textAlign: "center",
    padding: "50px",
    color: "#6b7280",
  }
};

export default FavoritesPage;