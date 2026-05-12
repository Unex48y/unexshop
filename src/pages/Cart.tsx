import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { ShoppingBag, Trash2, ArrowRight, Minus, Plus } from 'lucide-react';
import { motion } from 'motion/react';

export function Cart() {
  const { items, updateQuantity, removeFromCart, totalPrice, totalItems } = useCart();

  const handleRemove = (id: string, size?: string) => {
    removeFromCart(id, size);
  };

  const handleUpdateQuantity = (id: string, quantity: number, size?: string) => {
    updateQuantity(id, quantity, size);
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-32 space-y-8 text-center">
        <div className="border border-black p-12 bg-white">
          <ShoppingBag className="w-20 h-20 text-neutral-200" />
        </div>
        <div className="space-y-4">
          <h2 className="text-4xl font-black uppercase">Your Bag is Empty</h2>
          <p className="text-neutral-500 max-w-sm font-medium uppercase text-xs tracking-widest">Streetwear waits for no one. Grab your gear now.</p>
        </div>
        <Link to="/" className="btn-brutal text-xl">
          Back to Drops
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-12 pb-20">
      <h1 className="text-7xl font-black tracking-tighter uppercase leading-none">Your Bag ({totalItems})</h1>

      <div className="grid lg:grid-cols-3 gap-0 border border-black bg-white">
        <div className="lg:col-span-2 border-r border-black divide-y divide-black">
          {items.map((item) => (
            <motion.div 
              layout
              key={item.id} 
              className="flex gap-8 p-8 items-center bg-white group"
            >
              <div className="w-32 h-40 shrink-0 border border-black overflow-hidden bg-neutral-100 italic flex items-center justify-center">
                <img 
                  src={item.imageUrls?.[0] || item.imageUrl} 
                  alt={item.name} 
                  className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all" 
                  referrerPolicy="no-referrer" 
                />
              </div>
              <div className="flex-1 min-w-0 space-y-4">
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <h3 className="font-black uppercase text-xl text-black truncate">{item.name}</h3>
                    <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400 mt-1">{item.category}</p>
                    {item.selectedSize && (
                      <div className="mt-2 text-[10px] bg-black text-white px-2 py-1 inline-block font-black uppercase tracking-widest">
                        Dim: {item.selectedSize}
                      </div>
                    )}
                  </div>
                  <button onClick={() => handleRemove(item.id!, item.selectedSize)} className="text-neutral-300 hover:text-black transition-colors p-2">
                    <Trash2 className="w-6 h-6" />
                  </button>
                </div>
                
                <div className="flex flex-wrap items-center justify-between gap-6 pt-4">
                  <div className="flex items-center border-2 border-black p-0.5">
                    <button onClick={() => handleUpdateQuantity(item.id!, item.quantity - 1, item.selectedSize)} className="w-10 h-10 flex items-center justify-center hover:bg-neutral-100 font-black">
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-10 text-center font-black text-lg">{item.quantity}</span>
                    <button onClick={() => handleUpdateQuantity(item.id!, item.quantity + 1, item.selectedSize)} className="w-10 h-10 flex items-center justify-center hover:bg-neutral-100 font-black">
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="font-black text-2xl">{item.price * item.quantity} DH</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="p-8 space-y-10 flex flex-col justify-between min-h-[400px]">
          <div className="space-y-8">
            <h3 className="text-3xl font-black uppercase tracking-tighter">Summary</h3>
            
            <div className="space-y-4 font-black uppercase text-xs tracking-[0.2em]">
              <div className="flex justify-between text-neutral-400">
                <span>Subtotal</span>
                <span className="text-black">{totalPrice} DH</span>
              </div>
              <div className="flex justify-between text-neutral-400">
                <span>Shipping</span>
                <span className="text-black">FREE (PROMO)</span>
              </div>
            </div>

            <div className="pt-8 border-t border-black flex justify-between items-end">
              <div>
                <p className="text-neutral-400 text-[10px] uppercase font-black tracking-widest">Total Due</p>
                <p className="text-5xl font-black tracking-tighter">{totalPrice} DH</p>
              </div>
            </div>
          </div>

          <Link 
            to="/checkout" 
            className="btn-brutal w-full text-2xl flex items-center justify-center gap-3"
          >
            Checkout
            <ArrowRight className="w-6 h-6" />
          </Link>
        </div>
      </div>
    </div>
  );
}
