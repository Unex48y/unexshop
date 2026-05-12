import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  serverTimestamp 
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Review } from '../types';
import { Star, MessageSquare, Send, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ReviewSectionProps {
  productId: string;
}

export function ReviewSection({ productId }: ReviewSectionProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [newReview, setNewReview] = useState({ rating: 5, comment: '', userName: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, 'reviews'),
      where('productId', '==', productId),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const reviewData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Review[];
      setReviews(reviewData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReview.comment || !newReview.userName) return;

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'reviews'), {
        productId,
        userId: auth.currentUser?.uid || null,
        userName: newReview.userName,
        rating: newReview.rating,
        comment: newReview.comment,
        createdAt: serverTimestamp()
      });
      setNewReview({ rating: 5, comment: '', userName: '' });
      setShowForm(false);
    } catch (err) {
      console.error("Error submitting review:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const averageRating = reviews.length > 0 
    ? reviews.reduce((acc, rev) => acc + rev.rating, 0) / reviews.length 
    : 0;

  return (
    <div className="space-y-8 pt-12 border-t-2 border-black">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <h2 className="text-4xl font-black uppercase tracking-tighter italic">Feedback Registry</h2>
          <div className="flex items-center gap-4">
            <div className="flex text-amber-500">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star 
                  key={s} 
                  className={`w-5 h-5 ${s <= averageRating ? 'fill-current' : 'text-neutral-200'}`} 
                />
              ))}
            </div>
            <span className="font-black text-xl tabular-nums">{averageRating.toFixed(1)}</span>
            <span className="text-neutral-400 font-bold uppercase text-[10px] tracking-widest pl-2 border-l border-black/10">
              {reviews.length} VERIFIED ENTRIES
            </span>
          </div>
        </div>
        
        <button 
          onClick={() => setShowForm(!showForm)}
          className="btn-brutal bg-white text-black self-start"
        >
          {showForm ? 'Cancel Entry' : 'Log New Response'}
        </button>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.form 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            onSubmit={handleSubmit}
            className="overflow-hidden bg-white border border-black p-8 space-y-6"
          >
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <label className="block text-[10px] font-black uppercase tracking-widest text-neutral-400">Agent Identifier</label>
                <input 
                  type="text"
                  required
                  placeholder="NAME OR ALIAS"
                  value={newReview.userName}
                  onChange={e => setNewReview({ ...newReview, userName: e.target.value })}
                  className="w-full bg-neutral-50 border border-black p-4 font-black uppercase placeholder:opacity-30 focus:outline-none focus:bg-white transition-colors"
                />
              </div>
              <div className="space-y-4">
                <label className="block text-[10px] font-black uppercase tracking-widest text-neutral-400">satisfaction Index</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setNewReview({ ...newReview, rating: s })}
                      className={`w-12 h-12 flex items-center justify-center border border-black font-black transition-all ${
                        newReview.rating >= s ? 'bg-amber-400 text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]' : 'bg-white text-black'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <label className="block text-[10px] font-black uppercase tracking-widest text-neutral-400">Data Logs / Comments</label>
              <textarea 
                required
                rows={4}
                placeholder="YOUR EXPERIENCE DETAILS..."
                value={newReview.comment}
                onChange={e => setNewReview({ ...newReview, comment: e.target.value })}
                className="w-full bg-neutral-50 border border-black p-4 font-bold placeholder:opacity-30 focus:outline-none focus:bg-white transition-colors resize-none"
              />
            </div>

            <button 
              type="submit" 
              disabled={isSubmitting}
              className="btn-brutal w-full flex items-center justify-center gap-3 py-6"
            >
              {isSubmitting ? 'PROCESSING...' : (
                <>
                  <Send className="w-5 h-5" />
                  INITIATE UPLOAD
                </>
              )}
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="grid lg:grid-cols-2 gap-4">
        {loading ? (
          <div className="col-span-2 text-center py-10 opacity-20 font-black animate-pulse uppercase tracking-[0.3em]">Downloading database...</div>
        ) : reviews.length === 0 ? (
          <div className="col-span-2 text-center py-20 bg-neutral-50 border-2 border-dashed border-black/10">
            <MessageSquare className="w-12 h-12 mx-auto text-neutral-200 mb-4" />
            <p className="text-neutral-400 font-black uppercase tracking-widest text-xs">No feedback recorded for this asset</p>
          </div>
        ) : (
          reviews.map((review) => (
            <motion.div 
              key={review.id} 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white border border-black p-6 space-y-4 hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all group"
            >
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-black text-white flex items-center justify-center font-black">
                    {review.userName[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="font-black uppercase text-xs tracking-tight">{review.userName}</p>
                    <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-widest">
                      {review.createdAt?.toDate?.()?.toLocaleDateString() || 'Verifying...'}
                    </p>
                  </div>
                </div>
                <div className="flex text-amber-400">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star 
                      key={s} 
                      className={`w-3 h-3 ${s <= review.rating ? 'fill-current' : 'text-neutral-100'}`} 
                    />
                  ))}
                </div>
              </div>
              <p className="text-sm font-medium leading-relaxed text-neutral-700 italic border-l-2 border-black/10 pl-4">
                "{review.comment}"
              </p>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
