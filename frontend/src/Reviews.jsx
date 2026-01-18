import React, { useState, useEffect } from "react";
import API from "./api";
import { useUser } from "./context/UserContext";

const Reviews = ({ placeId }) => {
  const { user } = useUser();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Form State
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [hover, setHover] = useState(0);

  // Yorumları Getir
  const fetchReviews = async () => {
    try {
      setLoading(true);
      const res = await API.get(`/api/reviews/${placeId}`);
      setReviews(res.data);
    } catch (err) {
      console.error("Yorumlar alınamadı", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (placeId) fetchReviews();
  }, [placeId]);

  // Yorum Gönder
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return alert("Yorum yapmak için giriş yapmalısın!");
    if (rating === 0) return alert("Lütfen bir puan seç!");

    try {
      await API.post("/api/reviews", {
        user_id: user.id,
        place_id: placeId,
        rating,
        comment
      });
      
      alert("Yorumun eklendi! 🚀");
      setComment("");
      setRating(0);
      fetchReviews(); 
    } catch (err) {
      alert("Yorum gönderilemedi.");
      console.error(err);
    }
  };

  // 🔥 YORUM SİLME FONKSİYONU
  const handleDelete = async (reviewId) => {
    if (!window.confirm("Yorumunu silmek istediğine emin misin?")) return;

    try {
      await API.delete(`/api/reviews/${reviewId}`);
      setReviews(reviews.filter((r) => r.id !== reviewId)); // Listeden sil
    } catch (err) {
      alert("Silme başarısız.");
    }
  };

  return (
    <div style={styles.container}>
      <h4 style={{borderBottom: '2px solid #eee', paddingBottom: 10}}>💬 Ziyaretçi Yorumları</h4>
      
      {/* YORUM LİSTESİ */}
      <div style={styles.list}>
        {loading ? <p>Yükleniyor...</p> : reviews.length === 0 ? (
          <p style={{color: '#888', fontStyle: 'italic'}}>Henüz yorum yapılmamış. İlk yorumu sen yap!</p>
        ) : (
          reviews.map((rev) => (
            <div key={rev.id} style={styles.reviewCard}>
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                <div>
                  <strong>{rev.full_name} </strong>
                  <span style={{color: '#f1c40f', marginLeft: 5}}>
                     {"★".repeat(rev.rating)}{"☆".repeat(5 - rev.rating)}
                  </span>
                </div>
                
                {/* 🔥 SİLME BUTONU (Sadece kendi yorumuysa görünür) */}
                {user && user.id === rev.user_id && (
                  <button 
                    onClick={() => handleDelete(rev.id)}
                    style={styles.deleteBtn}
                    title="Yorumu Sil"
                  >
                    🗑️
                  </button>
                )}
              </div>
              
              <p style={{margin: '5px 0', fontSize: '14px'}}>{rev.comment}</p>
              <small style={{color: '#aaa', fontSize: '11px'}}>{new Date(rev.created_at).toLocaleDateString()}</small>
            </div>
          ))
        )}
      </div>

      {/* YORUM EKLEME FORMU */}
      {user ? (
        <form onSubmit={handleSubmit} style={styles.form}>
          <h5>Deneyimini Paylaş</h5>
          
          <div style={{marginBottom: 10}}>
            {[...Array(5)].map((star, index) => {
              const ratingValue = index + 1;
              return (
                <label key={index}>
                  <input 
                    type="radio" 
                    name="rating" 
                    value={ratingValue} 
                    onClick={() => setRating(ratingValue)}
                    style={{display: 'none'}}
                  />
                  <span 
                    style={{
                      cursor: 'pointer', 
                      color: ratingValue <= (hover || rating) ? "#f1c40f" : "#e4e5e9",
                      fontSize: "25px",
                      transition: "color 200ms"
                    }}
                    onMouseEnter={() => setHover(ratingValue)}
                    onMouseLeave={() => setHover(null)}
                  >
                    ★
                  </span>
                </label>
              );
            })}
          </div>

          <textarea
            placeholder="Mekan nasıldı? Tavsiyelerin var mı?"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            style={styles.textarea}
            required
          />
          <button type="submit" style={styles.button}>Yorumu Gönder</button>
        </form>
      ) : (
        <div style={{padding: 10, backgroundColor: '#f9f9f9', textAlign: 'center', marginTop: 10}}>
          Yorum yapmak için <a href="/login">giriş yapmalısın</a>.
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    marginTop: 20,
    padding: 15,
    backgroundColor: '#fff',
    borderRadius: 8,
    border: '1px solid #ddd'
  },
  list: {
    maxHeight: '200px',
    overflowY: 'auto',
    marginBottom: 20
  },
  reviewCard: {
    padding: '10px 0',
    borderBottom: '1px solid #f0f0f0'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8
  },
  textarea: {
    padding: 10,
    borderRadius: 5,
    border: '1px solid #ccc',
    minHeight: 60,
    fontFamily: 'inherit'
  },
  button: {
    padding: '8px 15px',
    backgroundColor: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: 5,
    cursor: 'pointer',
    fontWeight: 'bold'
  },
  // 🔥 Yeni Stil
  deleteBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '16px'
  }
};

export default Reviews;