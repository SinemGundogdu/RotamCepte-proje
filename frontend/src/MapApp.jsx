import React, { useEffect, useMemo, useState } from "react";
import API from "./api";
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  Popup
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useNavigate } from "react-router-dom";
import { useUser } from "./context/UserContext";
import { useTrip } from "./context/TripContext";

/* ================= LEAFLET ICON FIX ================= */
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

/* ================= ICONS ================= */
const makeIcon = (color) =>
  new L.Icon({
    iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-${color}.png`,
    shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
  });

const ICON_START = makeIcon("blue");
const ICON_END = makeIcon("green");

// 🚗 ARABA İKONU
const ICON_CAR = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/3097/3097180.png",
  iconSize: [40, 40],
  iconAnchor: [20, 20],
});

function MapApp() {
  const navigate = useNavigate();
  const { user, logout } = useUser();
  const { trip, setTrip, clearTrip } = useTrip();

  /* --------- STATE --------- */
  const [cities, setCities] = useState([]);
  const [fromCityId, setFromCityId] = useState("");
  const [toCityId, setToCityId] = useState("");
  const [routeData, setRouteData] = useState(null);
  
  const [carPosition, setCarPosition] = useState(null);

  /* --------- ŞEHİRLERİ ÇEK --------- */
  useEffect(() => {
    API.get("/api/cities")
      .then((res) => setCities(res.data))
      .catch((err) => console.error("Şehirler yüklenemedi:", err));
  }, []);

  /* --------- ESKİ ROTAYI GERİ YÜKLE --------- */
  useEffect(() => {
    if (trip && trip.from && trip.to) {
      setFromCityId(trip.from.id);
      setToCityId(trip.to.id);
      
      const data = {
        from: trip.from,
        to: trip.to,
        distance: trip.distance,
        transport: trip.transport,
        weather: trip.weather // Hava durumunu context'ten geri yükle
      };
      setRouteData(data);
      setCarPosition([Number(trip.to.lat), Number(trip.to.lng)]);
    } else {
      setFromCityId("");
      setToCityId("");
      setRouteData(null);
      setCarPosition(null);
    }
  }, [trip]);

  /* --------- 🏎️ ARABA ANİMASYONU --------- */
  useEffect(() => {
    if (!routeData) return;

    const startLat = Number(routeData.from.lat);
    const startLng = Number(routeData.from.lng);
    const endLat = Number(routeData.to.lat);
    const endLng = Number(routeData.to.lng);

    let startTime = null;
    const duration = 2000;

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = timestamp - startTime;
      const percent = Math.min(progress / duration, 1); 

      const currentLat = startLat + (endLat - startLat) * percent;
      const currentLng = startLng + (endLng - startLng) * percent;

      if (!isNaN(currentLat) && !isNaN(currentLng)) {
        setCarPosition([currentLat, currentLng]);
      }

      if (progress < duration) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
  }, [routeData]);

  /* --------- POLYLINE --------- */
  const routePolyline = useMemo(() => {
    if (!routeData) return [];
    return [
      [Number(routeData.from.lat), Number(routeData.from.lng)],
      [Number(routeData.to.lat), Number(routeData.to.lng)],
    ];
  }, [routeData]);

  /* --------- ROTA HESAPLA --------- */
  const handleCalculateRoute = async () => {
    if (!fromCityId || !toCityId) return alert("Başlangıç ve hedef seçmelisin.");
    if (fromCityId === toCityId) return alert("Aynı şehri seçemezsiniz.");

    try {
      const res = await API.post("/api/route", {
        fromCityId: Number(fromCityId),
        toCityId: Number(toCityId),
        user_id: user?.id,
      });
      // Backend artık weather objesini de gönderiyor
      setRouteData(res.data);
      setCarPosition([Number(res.data.from.lat), Number(res.data.from.lng)]);
    } catch (error) {
      console.error("Rota hatası:", error);
      alert("Rota hesaplanamadı.");
    }
  };

  /* --------- SONUÇLARA GİT (DÜZENLENDİ) --------- */
  const handleGoResults = () => {
    if (!routeData) return alert("Önce rotayı hesapla");

    let existingData = {};
    if (trip && trip.from?.id === routeData.from.id && trip.to?.id === routeData.to.id) {
       existingData = { ...trip };
    }

    // 🔥 BURASI ÖNEMLİ: routeData paketini tamamen açıyoruz
    // Bu sayede backend'den gelen 'weather' objesi context'e geçiyor
    setTrip({
      ...routeData,
      ...existingData 
    });
    navigate("/results");
  };

  /* --------- 🚪 ÇIKIŞ YAP FONKSİYONU --------- */
  const handleLogout = async () => {
     if (user?.id) {
        try {
          await API.post("/api/logout", { user_id: user.id });
        } catch (err) {
          console.log("Log hatası önemsiz.");
        }
     }
     clearTrip();
     logout();
     navigate("/");
  };

  return (
    <div style={styles.container}>
      <div style={styles.sidebar}>
        <div>
            <h2 style={styles.title}>🗺️ Rota Planlayıcı</h2>
            <p style={styles.subtitle}>
                Hoş geldin, <span style={{fontWeight:"bold", color:"#2563eb"}}>{user?.full_name}</span>
            </p>
            
            <div style={styles.inputGroup}>
            <label style={styles.label}>Nereden?</label>
            <select style={styles.select} value={fromCityId} onChange={(e) => setFromCityId(e.target.value)}>
                <option value="">Şehir Seçiniz...</option>
                {cities.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
                ))}
            </select>
            </div>

            <div style={styles.inputGroup}>
            <label style={styles.label}>Nereye?</label>
            <select style={styles.select} value={toCityId} onChange={(e) => setToCityId(e.target.value)}>
                <option value="">Şehir Seçiniz...</option>
                {cities.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
                ))}
            </select>
            </div>

            <button style={styles.calcBtn} onClick={handleCalculateRoute}>
            🚀 Rotayı Çiz
            </button>

            {routeData && (
            <div style={styles.resultBox}>
                <p>🛣️ Mesafe: <strong>{routeData.distance} km</strong></p>
                <button style={styles.goBtn} onClick={handleGoResults}>
                Detayları Gör
                </button>
            </div>
            )}
        </div>

        <div style={{ marginTop: "auto" }}>
            <hr style={{ border: "0", borderTop: "1px solid #e5e7eb", margin: "20px 0" }} />
            <button style={styles.logoutBtn} onClick={handleLogout}>
                🚪 Çıkış Yap
            </button>
        </div>
      </div>

      <div style={styles.mapWrapper}>
        <MapContainer center={[39, 35]} zoom={6} style={{ height: "100%", width: "100%" }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          
          {routePolyline.length > 1 && (
            <Polyline 
              positions={routePolyline} 
              pathOptions={{ color: '#3b82f6', weight: 4, dashArray: '10, 10' }} 
            />
          )}

          {routeData && (
            <>
              <Marker position={[Number(routeData.from.lat), Number(routeData.from.lng)]} icon={ICON_START}>
                <Popup>Başlangıç: {routeData.from.name}</Popup>
              </Marker>
              <Marker position={[Number(routeData.to.lat), Number(routeData.to.lng)]} icon={ICON_END}>
                <Popup>Hedef: {routeData.to.name}</Popup>
              </Marker>
            </>
          )}

          {carPosition && (
            <Marker position={carPosition} icon={ICON_CAR} zIndexOffset={1000}>
              <Popup>Vınn Vınnn! 🚗💨</Popup>
            </Marker>
          )}
        </MapContainer>
      </div>
    </div>
  );
}

const styles = {
  container: { display: "flex", height: "100vh", fontFamily: "'Poppins', sans-serif", backgroundColor: "#f3f4f6", margin: 0, padding: 0 },
  sidebar: { width: "320px", background: "white", padding: "30px", boxShadow: "4px 0 15px rgba(0,0,0,0.1)", zIndex: 999, display: "flex", flexDirection: "column", justifyContent: "space-between" },
  mapWrapper: { flex: 1, position: "relative" },
  title: { fontSize: "24px", color: "#1e3a8a", marginBottom: "5px", marginTop: 0 },
  subtitle: { fontSize: "14px", color: "#6b7280", marginBottom: "20px" },
  inputGroup: { display: "flex", flexDirection: "column", gap: "8px", marginBottom: "15px" },
  label: { fontSize: "14px", fontWeight: "600", color: "#374151" },
  select: { padding: "12px", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "15px", outline: "none", backgroundColor: "#f9fafb" },
  calcBtn: { width: "100%", padding: "14px", background: "linear-gradient(90deg, #2563eb, #1e40af)", color: "white", border: "none", borderRadius: "10px", fontSize: "16px", fontWeight: "bold", cursor: "pointer", boxShadow: "0 4px 6px rgba(37, 99, 235, 0.3)", transition: "transform 0.2s" },
  resultBox: { marginTop: "20px", padding: "15px", backgroundColor: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "10px", textAlign: "center" },
  goBtn: { marginTop: "10px", padding: "10px 20px", backgroundColor: "#10b981", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "600", width: "100%" },
  logoutBtn: { width: "100%", padding: "12px", backgroundColor: "#ef4444", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer", transition: "background 0.3s" }
};

export default MapApp;