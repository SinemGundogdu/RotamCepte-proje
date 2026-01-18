import React, { createContext, useContext, useEffect, useState } from "react";

// 1. Context Oluştur
const TripContext = createContext(null);

const STORAGE_KEY = "rotamcepte_trip_v2";

// 2. Provider Bileşeni (Sarmalayıcı)
export function TripProvider({ children }) {
  // Sayfa yenilense bile veriyi localStorage'dan geri getiriyoruz
  const [trip, setTrip] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Trip verisi her değiştiğinde localStorage'a kaydet
  useEffect(() => {
    try {
      if (trip) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trip));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {
      console.error("LocalStorage hatası:", e);
    }
  }, [trip]);

  const clearTrip = () => setTrip(null);

  return (
    <TripContext.Provider value={{ trip, setTrip, clearTrip }}>
      {children}
    </TripContext.Provider>
  );
}

// 3. Hook (Kanca) - Diğer sayfalarda "useTrip" diyerek kullanabilmek için
export function useTrip() {
  const ctx = useContext(TripContext);
  
  // Eğer provider ile sarmalanmamışsa hata vererek uyarır
  if (!ctx) {
    throw new Error("useTrip must be used within TripProvider");
  }
  
  return ctx;
}

export default TripContext;