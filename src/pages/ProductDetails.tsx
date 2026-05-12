import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { doc, getDoc, collection, query, where, limit, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Product } from '../types';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { ShoppingCart, ArrowLeft, ShieldCheck, Truck, RotateCcw, Heart, Share2, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ReviewSection } from '../components/ReviewSection';

export function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return;
      // Reset state for new product
      setQuantity(1);
      setSelectedSize(null);
      setError(null);
      setActiveImage(0);
      
      try {
        const docRef = doc(db, 'products', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = { id: docSnap.id, ...docSnap.data() } as Product;
          setProduct(data);
          
          // Fetch related
          const q = query(
            collection(db, 'products'),
            where('category', '==', data.category),
            where('__name__', '!=', id),
            limit(4)
          );
          const relatedSnap = await getDocs(q);
          setRelatedProducts(relatedSnap.docs.map(d => ({ ...d.data(), id: d.id } as Product)));
        }
      } catch (err) {
        console.error("Error fetching product:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  const handleAddToCart = () => {
    if (!product) return;
    if (product.sizes && product.sizes.length > 0 && !selectedSize) {
      setError('SELECT SIZE TO PROCEED');
      return;
    }
    addToCart(product, quantity, selectedSize || undefined);
    setError(null);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareProduct = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: product?.name,
          text: `Check out ${product?.name} at UNEX SHOP`,
          url: window.location.href
        });
      } catch (err) {
        // Fallback to copy if user cancelled or sharing failed
        if ((err as Error).name !== 'AbortError') {
          copyToClipboard();
        }
      }
    } else {
      copyToClipboard();
    }
  };

  if (loading) return <div className="min-h-[60vh] flex items-center justify-center"><div className="font-black uppercase tracking-[0.4em] animate-pulse">Syncing Asset...</div></div>;
  if (!product) return <div className="text-center py-20 font-black uppercase">Asset not found</div>;

  const images = product.imageUrls && product.imageUrls.length > 0 
    ? product.imageUrls 
    : [product.imageUrl || ''];

  return (
    <div className="space-y-24">
      <div className="flex flex-col md:flex-row gap-16">
        {/* Left: Gallery */}
        <div className="w-full md:w-1/2 space-y-6">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-neutral-400 font-black uppercase text-[10px] tracking-widest hover:text-black transition-all">
            <ArrowLeft className="w-3 h-3" />
            UNEX SHOP
          </button>

          <div className="relative group">
            <div className="aspect-[4/5] overflow-hidden border-2 border-black bg-white shadow-[12px_12px_0px_0px_rgba(0,0,0,1)]">
              <AnimatePresence mode="wait">
                <motion.img 
                  key={activeImage}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  src={images[activeImage]} 
                  alt={product.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </AnimatePresence>
            </div>
            
            <div className="absolute top-6 right-6 flex flex-col gap-3">
              <button 
                onClick={() => toggleWishlist(product.id!)}
                className={`p-4 border-2 border-black transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-1 active:translate-y-1 ${isInWishlist(product.id!) ? 'bg-indigo-600 text-white' : 'bg-white text-black'}`}
              >
                <Heart className={`w-6 h-6 ${isInWishlist(product.id!) ? 'fill-current' : ''}`} />
              </button>
              <div className="relative">
                <button 
                  onClick={shareProduct}
                  className="p-4 border-2 border-black bg-white text-black transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-1 active:translate-y-1"
                >
                  <Share2 className="w-6 h-6" />
                </button>
                <AnimatePresence>
                  {copied && (
                    <motion.div 
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      className="absolute right-full mr-4 top-1/2 -translate-y-1/2 bg-black text-white px-3 py-1.5 text-[8px] font-black uppercase tracking-widest whitespace-nowrap shadow-[4px_4px_0px_0px_rgba(79,70,229,1)]"
                    >
                      Linked Copied
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
          
          {images.length > 1 && (
            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
              {images.map((url, idx) => (
                <button 
                  key={idx}
                  onClick={() => setActiveImage(idx)}
                  className={`w-24 aspect-[4/5] flex-shrink-0 border-2 border-black overflow-hidden transition-all ${activeImage === idx ? 'ring-4 ring-indigo-600 scale-95' : 'opacity-40 grayscale hover:opacity-100 hover:grayscale-0'}`}
                >
                  <img src={url} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Info */}
        <div className="w-full md:w-1/2 space-y-10">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <span className="bg-black text-white px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em]">{product.category}</span>
              {(product.stock ?? 0) <= 5 && (
                <span className="bg-red-600 text-white px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em]">Scarcity Warning</span>
              )}
            </div>
            <h1 className="text-7xl font-black tracking-tighter uppercase leading-[0.8]">{product.name}</h1>
            <div className="flex items-baseline gap-4">
              <p className="text-5xl font-black italic">{product.price} DH</p>
              <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest border-b border-black">Tax Inclusive</span>
            </div>
          </div>

          <p className="text-neutral-500 font-medium text-lg leading-relaxed">{product.description}</p>

          {/* Size Choice */}
          {product.sizes && product.sizes.length > 0 && (
            <div className="space-y-4 pt-10 border-t border-black/10">
              <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Dimensions Matrix</p>
              <div className="flex flex-wrap gap-3">
                {product.sizes.map(size => (
                  <button
                    key={size}
                    onClick={() => {
                      setSelectedSize(size);
                      setError(null);
                    }}
                    className={`w-16 h-16 flex items-center justify-center border-2 font-black transition-all ${
                      selectedSize === size ? 'bg-black text-white border-black shadow-[4px_4px_0px_0px_rgba(79,70,229,1)]' : 'bg-white border-black hover:bg-neutral-50'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
              {error && <p className="text-[10px] text-red-600 font-black uppercase tracking-widest animate-pulse">{error}</p>}
            </div>
          )}

          <div className="space-y-8 pt-10 border-t border-black/10">
            <div className="flex flex-col sm:flex-row items-stretch gap-4">
              <div className="flex items-center border-2 border-black p-1 shrink-0 bg-white">
                <button 
                  disabled={(product.stock ?? 0) <= 0}
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  className="w-12 h-12 flex items-center justify-center hover:bg-neutral-100 font-black text-xl disabled:opacity-20"
                >
                  -
                </button>
                <span className="w-12 text-center font-black text-lg">{(product.stock ?? 0) <= 0 ? 0 : quantity}</span>
                <button 
                  disabled={(product.stock ?? 0) <= 0 || quantity >= (product.stock ?? 999)}
                  onClick={() => setQuantity(q => q + 1)}
                  className="w-12 h-12 flex items-center justify-center hover:bg-neutral-100 font-black text-xl disabled:opacity-20"
                >
                  +
                </button>
              </div>
              <button 
                disabled={(product.stock ?? 0) <= 0}
                onClick={handleAddToCart}
                className={`btn-brutal flex-1 text-xl flex items-center justify-center gap-3 py-6 ${
                  (product.stock ?? 0) <= 0 ? 'bg-neutral-200 text-neutral-400 border-neutral-300 cursor-not-allowed shadow-none active:translate-y-0' : 'bg-indigo-600 text-white'
                }`}
              >
                {(product.stock ?? 0) <= 0 ? 'Exhausted' : 'Acquire Asset'}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-black/5">
              <div className="text-center space-y-2">
                <Truck className="w-5 h-5 mx-auto text-indigo-600" />
                <p className="text-[8px] font-black uppercase tracking-widest">Rapid Drop</p>
              </div>
              <div className="text-center space-y-2 border-x border-black/10">
                <ShieldCheck className="w-5 h-5 mx-auto text-indigo-600" />
                <p className="text-[8px] font-black uppercase tracking-widest">Protocol Guard</p>
              </div>
              <div className="text-center space-y-2">
                <RotateCcw className="w-5 h-5 mx-auto text-indigo-600" />
                <p className="text-[8px] font-black uppercase tracking-widest">Sync Cycle</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recommended */}
      {relatedProducts.length > 0 && (
        <section className="space-y-12">
          <div className="flex items-center justify-between border-b-2 border-black pb-6">
            <h2 className="text-4xl font-black uppercase tracking-tighter italic">Matching Clusters</h2>
            <Link to="/" className="flex items-center gap-2 font-black uppercase text-[10px] tracking-widest hover:underline">
              Discovery Mode <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {relatedProducts.map(p => (
              <Link 
                key={p.id} 
                to={`/product/${p.id}`}
                className="group space-y-4"
              >
                <div className="aspect-[3/4] border-2 border-black bg-white overflow-hidden group-hover:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] transition-all">
                  <img 
                    src={p.imageUrls?.[0] || p.imageUrl} 
                    alt="" 
                    className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-transform duration-700" 
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="space-y-1">
                  <p className="text-[8px] font-black uppercase tracking-widest text-neutral-400">{p.category}</p>
                  <h3 className="font-black uppercase text-xs truncate">{p.name}</h3>
                  <p className="font-black italic">{p.price} DH</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <ReviewSection productId={product.id!} />
    </div>
  );
}
