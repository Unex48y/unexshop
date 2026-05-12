import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthProvider';
import { db } from '../lib/firebase';
import { 
  collection, 
  addDoc, 
  serverTimestamp, 
  doc, 
  runTransaction,
  query,
  where,
  getDocs,
  limit
} from 'firebase/firestore';
import { ShieldCheck, Truck, ChevronLeft, CheckCircle2, FileDown, Ticket, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Coupon } from '../types';
import { generateShippingPDF } from '../utils/pdfGenerator';
import emailjs from '@emailjs/browser';

export function Checkout() {
  const { items, totalPrice, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    city: '',
    address: '',
  });

  React.useEffect(() => {
    if (user?.email) {
      setFormData(prev => ({ ...prev, email: user.email! }));
    }
  }, [user]);

  const [loading, setLoading] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  const calculateDiscount = () => {
    if (!appliedCoupon) return 0;
    if (appliedCoupon.discountType === 'percentage') {
      return (totalPrice * appliedCoupon.value) / 100;
    }
    return appliedCoupon.value;
  };

  const finalTotal = totalPrice - calculateDiscount();

  const handleApplyCoupon = async () => {
    if (!couponInput) return;
    setCouponError(null);
    try {
      const q = query(
        collection(db, 'coupons'), 
        where('code', '==', couponInput.toUpperCase()),
        where('active', '==', true),
        limit(1)
      );
      const snap = await getDocs(q);
      
      if (snap.empty) {
        setCouponError('Invalid or expired coupon code.');
        return;
      }

      const coupon = { id: snap.docs[0].id, ...snap.docs[0].data() } as Coupon;
      
      if (coupon.minSpend && totalPrice < coupon.minSpend) {
        setCouponError(`Minimum spend of ${coupon.minSpend} DH required.`);
        return;
      }

      setAppliedCoupon(coupon);
      setCouponInput('');
    } catch (err) {
      setCouponError('Error validating coupon.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    
    setLoading(true);
    try {
      // 1. Transactional stock verification and decrement
      await runTransaction(db, async (transaction) => {
        // First, check all items
        const itemStockData: { ref: any, currentStock: number, name: string, quantity: number }[] = [];
        
        for (const item of items) {
          const productRef = doc(db, 'products', item.id);
          const productSnap = await transaction.get(productRef);
          
          if (!productSnap.exists()) {
            throw new Error(`Product ${item.name} no longer exists.`);
          }
          
          const currentStock = productSnap.data().stock ?? 0;
          if (currentStock < item.quantity) {
            throw new Error(`Not enough stock for ${item.name}. Available: ${currentStock}`);
          }
          
          itemStockData.push({ 
            ref: productRef, 
            currentStock, 
            name: item.name, 
            quantity: item.quantity 
          });
        }

        // Second, perform updates
        for (const data of itemStockData) {
          transaction.update(data.ref, {
            stock: data.currentStock - data.quantity
          });
        }

        // Add order document inside transaction? 
        // Better to addDoc outside or use setDoc inside.
        // Actually, let's just do addDoc outside after success, 
        // OR better yet, include order creation in transaction for perfect atomicity.
        const orderRef = doc(collection(db, 'orders'));
        const orderData = {
          customerName: formData.name,
          customerPhone: formData.phone,
          customerEmail: formData.email || user?.email || 'Guest',
          customerAddress: formData.address,
          customerCity: formData.city,
          items: items.map(i => ({
            productId: i.id,
            productName: i.name,
            quantity: i.quantity,
            price: i.price,
            selectedSize: i.selectedSize || null
          })),
          totalAmount: finalTotal,
          status: 'pending' as const,
          appliedCoupon: appliedCoupon?.code || null,
          discountAmount: calculateDiscount(),
          statusHistory: [
            {
              status: 'pending' as const,
              updatedAt: new Date()
            }
          ],
          createdAt: serverTimestamp(),
        };
        transaction.set(orderRef, orderData);
        setOrderId(orderRef.id);

        // Send Email Notification
        const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
        const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
        const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

        if (serviceId && templateId && publicKey) {
          try {
            await emailjs.send(
              serviceId,
              templateId,
              {
                order_id: orderRef.id.slice(-8).toUpperCase(),
                customer_name: formData.name,
                customer_email: formData.email || user?.email || 'Guest',
                customer_phone: formData.phone,
                customer_city: formData.city,
                customer_address: formData.address,
                order_total: finalTotal,
                items_summary: items.map(i => `${i.quantity}x ${i.name}`).join(", "),
                admin_email: import.meta.env.VITE_ADMIN_EMAIL || 'ocity6311@gmail.com'
              },
              publicKey
            );
            console.log("Email notification sent successfully");
          } catch (emailErr) {
            console.error("Email notification failed:", emailErr);
          }
        } else {
          console.warn("EmailJS credentials missing. Notification skipped.");
        }

        // Auto-generate PDF
        try {
          generateShippingPDF({
            orderId: orderRef.id,
            customerName: formData.name,
            customerPhone: formData.phone,
            customerEmail: formData.email || user?.email || 'Guest',
            customerAddress: `${formData.city}, ${formData.address}`,
            items: items.map(i => ({ 
              productName: i.name, 
              quantity: i.quantity, 
              price: i.price 
            })),
            totalAmount: finalTotal,
            date: new Date().toLocaleDateString()
          });
        } catch (pdfErr) {
          console.error("PDF auto-generation failed:", pdfErr);
        }
      });

      clearCart();
    } catch (err) {
      console.error("Error creating order:", err);
      alert(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (orderId) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-12 text-center max-w-xl mx-auto border border-black bg-white p-12 shadow-[12px_12px_0px_0px_rgba(0,0,0,1)]">
        <div className="bg-emerald-500 p-6 border-2 border-black">
          <CheckCircle2 className="w-16 h-16 text-white" />
        </div>
        <div className="space-y-6">
          <h2 className="text-6xl font-black uppercase tracking-tighter">SUCCESS</h2>
          <p className="text-neutral-500 font-medium text-lg leading-relaxed">
            Order confirmed for <span className="font-black text-black uppercase">{formData.name}</span>. 
            We will call you on <span className="font-black text-black">{formData.phone}</span> for delivery.
          </p>
          <div className="border-t-2 border-black pt-6 inline-block w-full">
            <p className="text-[10px] text-neutral-400 uppercase tracking-[0.3em] font-black">Order Reference</p>
            <p className="text-2xl font-mono font-black mt-2">#{orderId.slice(-8).toUpperCase()}</p>
          </div>
          <button 
            onClick={() => generateShippingPDF({
              orderId,
              customerName: formData.name,
              customerPhone: formData.phone,
              customerEmail: formData.email || user?.email || 'Guest',
              customerAddress: `${formData.city}, ${formData.address}`,
              items: items.map(i => ({ productName: i.name, quantity: i.quantity, price: i.price })),
              totalAmount: totalPrice,
              date: new Date().toLocaleDateString()
            })}
            className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-neutral-400 hover:text-black transition-colors mx-auto mt-4"
          >
            <FileDown className="w-4 h-4" />
            Download Shipping PDF
          </button>
        </div>
        <button 
          onClick={() => navigate('/')} 
          className="btn-brutal w-full text-xl"
        >
          Back to Drops
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-12">
      <div className="flex items-center gap-6">
        <button onClick={() => navigate('/cart')} className="border-2 border-black p-3 hover:bg-black hover:text-white transition-all">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h1 className="text-7xl font-black tracking-tighter uppercase leading-none">Checkout</h1>
      </div>

      <div className="grid lg:grid-cols-2 gap-0 border border-black bg-white">
        <div className="p-12 border-r border-black">
          <section className="space-y-12">
            <div className="flex items-center gap-3">
              <h2 className="text-3xl font-black uppercase tracking-tighter">Delivery Info</h2>
              <div className="h-1 flex-1 bg-black"></div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="space-y-6">
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Full Name</label>
                  <input 
                    required
                    type="text" 
                    placeholder="AHMED BENANI" 
                    className="w-full bg-neutral-50 border-b-2 border-black p-4 font-black uppercase tracking-widest placeholder:text-neutral-200 outline-none focus:bg-white transition-all"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Email Address (Optional)</label>
                  <input 
                    type="email" 
                    placeholder="AHMED@EXAMPLE.COM" 
                    className="w-full bg-neutral-50 border-b-2 border-black p-4 font-black uppercase tracking-widest placeholder:text-neutral-200 outline-none focus:bg-white transition-all"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Phone Number</label>
                  <input 
                    required
                    type="tel" 
                    placeholder="06 XX XX XX XX" 
                    className="w-full bg-neutral-50 border-b-2 border-black p-4 font-black tracking-widest placeholder:text-neutral-200 outline-none focus:bg-white transition-all"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-8">
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">City</label>
                    <input 
                      required
                      type="text" 
                      placeholder="CASABLANCA" 
                      className="w-full bg-neutral-50 border-b-2 border-black p-4 font-black uppercase tracking-widest placeholder:text-neutral-200 outline-none focus:bg-white transition-all"
                      value={formData.city}
                      onChange={e => setFormData({ ...formData, city: e.target.value })}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Address</label>
                    <input 
                      required
                      type="text" 
                      placeholder="STREET, APT..." 
                      className="w-full bg-neutral-50 border-b-2 border-black p-4 font-black uppercase tracking-widest placeholder:text-neutral-200 outline-none focus:bg-white transition-all"
                      value={formData.address}
                      onChange={e => setFormData({ ...formData, address: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="border border-black p-8 bg-neutral-50 flex items-start gap-4">
                <div className="bg-black p-2 mt-1">
                  <ShieldCheck className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-black uppercase text-sm tracking-widest">Cash on Delivery</p>
                  <p className="text-neutral-500 text-xs font-medium uppercase mt-1 leading-relaxed">No card needed. Pay {finalTotal} DH at your door.</p>
                </div>
              </div>

              <button 
                type="submit" 
                disabled={loading || items.length === 0}
                className="btn-brutal w-full text-2xl flex items-center justify-center min-h-[80px]"
              >
                {loading ? <div className="animate-spin h-6 w-6 border-b-2 border-white"></div> : "Confirm Order"}
              </button>
            </form>
          </section>
        </div>

        <div className="p-12 space-y-12 bg-neutral-50">
          <h2 className="text-3xl font-black uppercase tracking-tighter">Review</h2>
          <div className="space-y-6 max-h-[500px] overflow-auto pr-4">
            {items.map(item => (
              <div key={item.id} className="flex gap-6 items-center bg-white p-4 border border-black group">
                <div className="w-16 h-20 border border-black overflow-hidden bg-neutral-100 shrink-0 italic flex items-center justify-center">
                  <img 
                    src={item.imageUrls?.[0] || item.imageUrl} 
                    alt={item.name} 
                    className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all font-black text-[8px]" 
                    referrerPolicy="no-referrer" 
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-black uppercase text-sm tracking-tight truncate">{item.name}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-neutral-500 text-[10px] font-black uppercase tracking-widest">{item.quantity} units x {item.price} DH</p>
                    {item.selectedSize && (
                      <span className="text-[10px] bg-indigo-600 text-white px-1.5 py-0.5 font-black uppercase tracking-widest leading-none">
                        Dim: {item.selectedSize}
                      </span>
                    )}
                  </div>
                </div>
                <p className="font-black text-lg shrink-0">{item.quantity * item.price} DH</p>
              </div>
            ))}
          </div>
          
          <div className="space-y-4 pt-10 border-t-2 border-black font-black uppercase text-sm tracking-[0.2em]">
            {/* Promo Code Input */}
            {!appliedCoupon ? (
              <div className="space-y-2 pb-6">
                <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Apply Promo Code</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Ticket className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                    <input 
                      type="text"
                      placeholder="ENTER CODE"
                      value={couponInput}
                      onChange={e => setCouponInput(e.target.value.toUpperCase())}
                      className="w-full bg-white border border-black p-3 pl-10 font-bold uppercase text-xs tracking-widest outline-none focus:bg-neutral-100 transition-all"
                    />
                  </div>
                  <button 
                    onClick={handleApplyCoupon}
                    className="px-6 bg-black text-white text-xs font-black uppercase tracking-widest hover:bg-neutral-900 transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-1 active:translate-y-1 active:shadow-none"
                  >
                    Apply
                  </button>
                </div>
                {couponError && (
                  <p className="text-[10px] text-red-500 font-bold tracking-tight">{couponError}</p>
                )}
              </div>
            ) : (
              <div className="bg-emerald-50 border-2 border-dashed border-emerald-500 p-4 mb-6 flex items-center justify-between">
                <div className="flex items-center gap-3 text-emerald-700">
                  <Ticket className="w-5 h-5" />
                  <div>
                    <p className="text-xs font-black tracking-widest leading-none truncate">{appliedCoupon.code}</p>
                    <p className="text-[10px] font-bold uppercase opacity-60">Applied Discount</p>
                  </div>
                </div>
                <button 
                  onClick={() => setAppliedCoupon(null)}
                  className="p-1 hover:bg-emerald-100 rounded-full transition-colors"
                >
                  <X className="w-4 h-4 text-emerald-700" />
                </button>
              </div>
            )}

            <div className="flex justify-between text-neutral-400">
              <span>Subtotal</span>
              <span className="text-black">{totalPrice} DH</span>
            </div>
            {appliedCoupon && (
              <div className="flex justify-between text-emerald-600">
                <span>Discount ({appliedCoupon.code})</span>
                <span>-{calculateDiscount()} DH</span>
              </div>
            )}
            <div className="flex justify-between text-neutral-400">
              <span>Shipping</span>
              <span className="text-black">FREE</span>
            </div>
            <div className="flex justify-between text-4xl font-black tracking-tighter text-black pt-4 border-t border-black/10">
              <span className="text-xl">Total</span>
              <span>{finalTotal} DH</span>
            </div>
            <div className="pt-2 text-[10px] text-neutral-400 tracking-normal normal-case italic">
              * Total updated for Morocco cash on delivery orders.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
