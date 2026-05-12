import React from 'react';
import { Link } from 'react-router-dom';
import { Product } from '../types';
import { ShoppingCart, ArrowRight, Heart } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { motion } from 'motion/react';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const inWishlist = isInWishlist(product.id!);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="group bg-white border border-black overflow-hidden hover:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] transition-all duration-200 h-full flex flex-col"
    >
      <div className="relative aspect-[3/4] overflow-hidden border-b border-black">
        <Link to={`/product/${product.id}`} className="block h-full">
          <img 
            src={product.imageUrls?.[0] || product.imageUrl} 
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            referrerPolicy="no-referrer"
          />
        </Link>
        <div className="absolute top-4 left-4 flex flex-col gap-2">
          {product.imageUrls && product.imageUrls.length > 1 && (
            <span className="bg-white text-black text-[8px] font-black uppercase tracking-widest px-2 py-1 w-fit border border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
              +{product.imageUrls.length - 1} Photos
            </span>
          )}
          <span className="bg-black text-white text-[10px] font-black uppercase tracking-widest px-2 py-1 w-fit">
            {product.category}
          </span>
          {(product.stock ?? 0) <= 0 ? (
            <span className="bg-red-600 text-white text-[8px] font-black uppercase tracking-widest px-2 py-1 w-fit">
              Out of Stock
            </span>
          ) : (product.stock ?? 0) <= 5 && (
            <span className="bg-amber-500 text-black text-[8px] font-black uppercase tracking-widest px-2 py-1 w-fit">
              Low Stock: {product.stock}
            </span>
          )}
        </div>
        
        <button 
          onClick={(e) => {
            e.preventDefault();
            toggleWishlist(product.id!);
          }}
          className={`absolute top-4 right-4 p-2.5 rounded-none border border-black transition-all ${inWishlist ? 'bg-indigo-600 text-white' : 'bg-white text-black hover:bg-neutral-100'}`}
        >
          <Heart className={`w-4 h-4 ${inWishlist ? 'fill-current' : ''}`} />
        </button>
      </div>
      
      <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
        <div className="space-y-1">
          <Link to={`/product/${product.id}`}>
            <h3 className="font-black uppercase text-sm tracking-tight leading-tight min-h-[2.5rem] hover:underline">
              {product.name}
            </h3>
          </Link>
          <p className="text-2xl font-black">{product.price} DH</p>
        </div>

        <button 
          disabled={(product.stock ?? 0) <= 0}
          onClick={() => addToCart(product)}
          className={`w-full py-4 font-black uppercase tracking-tighter flex items-center justify-center gap-2 transition-colors ${
            (product.stock ?? 0) <= 0 
              ? 'bg-neutral-200 text-neutral-400 cursor-not-allowed border border-neutral-300' 
              : 'bg-black text-white hover:bg-neutral-800'
          }`}
        >
          {(product.stock ?? 0) <= 0 ? (
            'Sold Out'
          ) : (
            <>
              <ShoppingCart className="w-4 h-4" />
              Add to Cart
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
}
