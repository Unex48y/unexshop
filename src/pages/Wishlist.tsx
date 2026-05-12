import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, documentId } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useWishlist } from '../context/WishlistContext';
import { Product } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, ShoppingCart, Trash2, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { Link } from 'react-router-dom';

export function Wishlist() {
  const { wishlist, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWishlistProducts = async () => {
      if (wishlist.length === 0) {
        setProducts([]);
        setLoading(false);
        return;
      }

      try {
        // Firestore 'in' query is limited to 10-30 items depending on version, 
        // usually we split or just fetch if list is small.
        const q = query(
          collection(db, 'products'),
          where(documentId(), 'in', wishlist.slice(0, 30))
        );
        const snap = await getDocs(q);
        setProducts(snap.docs.map(d => ({ ...d.data(), id: d.id } as Product)));
      } catch (err) {
        console.error("Error fetching wishlist products:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchWishlistProducts();
  }, [wishlist]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="font-black uppercase tracking-[0.4em] animate-pulse">Syncing Vault...</div>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b-4 border-black pb-8">
        <div className="space-y-4">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-neutral-400">Curated Inventory</p>
          <h1 className="text-6xl md:text-8xl font-black uppercase tracking-tighter italic">Personal Vault</h1>
        </div>
        <div className="bg-black text-white px-8 py-4 font-black uppercase text-xs tracking-widest shadow-[8px_8px_0px_0px_rgba(79,70,229,1)]">
          {wishlist.length} ASSETS SAVED
        </div>
      </div>

      {products.length === 0 ? (
        <div className="py-32 text-center bg-white border-2 border-dashed border-black/10">
          <Heart className="w-16 h-16 mx-auto text-neutral-200 mb-6" />
          <h2 className="text-2xl font-black uppercase tracking-tight">Your vault is empty</h2>
          <p className="text-neutral-400 font-bold uppercase text-[10px] tracking-widest mt-2 mb-8">No pieces have been marked for collection</p>
          <Link to="/" className="btn-brutal inline-flex items-center gap-3">
            Browse Archives <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <AnimatePresence mode="popLayout">
            {products.map((product) => (
              <motion.div
                layout
                key={product.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
              >
                <Link
                  to={`/product/${product.id}`}
                  className="group bg-white border-2 border-black overflow-hidden hover:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] transition-all flex flex-col h-full"
                >
                  <div className="relative aspect-[4/5] overflow-hidden border-b-2 border-black">
                    <img 
                      src={product.imageUrl || product.imageUrls?.[0]} 
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      referrerPolicy="no-referrer"
                    />
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        toggleWishlist(product.id!);
                      }}
                      className="absolute top-4 right-4 p-3 bg-white border-2 border-black text-red-500 hover:bg-black hover:text-white transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] z-10"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400 mb-1">{product.category}</p>
                      <h3 className="text-xl font-black uppercase tracking-tight leading-none group-hover:underline underline-offset-4">{product.name}</h3>
                      <p className="text-2xl font-black mt-2 tabular-nums">{product.price} DH</p>
                    </div>
                    <div className="btn-brutal w-full flex items-center justify-center gap-3 py-4">
                      <ArrowRight className="w-5 h-5" />
                      View Details
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
