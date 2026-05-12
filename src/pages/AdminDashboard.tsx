import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthProvider';
import { db, auth } from '../lib/firebase';
import { 
  collection, 
  query, 
  orderBy, 
  getDocs, 
  doc, 
  updateDoc, 
  deleteDoc, 
  writeBatch, 
  addDoc, 
  onSnapshot,
  arrayUnion,
  serverTimestamp
} from 'firebase/firestore';
import { Order, Product, Category, Coupon } from '../types';
import { 
  ShoppingBag, 
  Package, 
  LayoutDashboard, 
  LogOut, 
  Search, 
  Trash2, 
  CheckCircle, 
  Clock, 
  Truck, 
  XCircle,
  PlusCircle,
  RefreshCw,
  TrendingUp,
  AlertCircle,
  X,
  Download,
  FileDown,
  Tags,
  Edit2,
  Ticket,
  Zap,
  ChevronDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ADMIN_ACCESS_CODE, HIDDEN_ADMIN_PATH } from '../constants';
import { generateShippingPDF } from '../utils/pdfGenerator';

export function AdminDashboard() {
  const { user, isAdmin, logout, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'orders' | 'products' | 'stats' | 'categories' | 'coupons'>('orders');
  const [filter, setFilter] = useState('');
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newOrderAlert, setNewOrderAlert] = useState<Order | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const availableSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'OS'];

  const toggleSize = (size: string) => {
    setNewProduct(prev => ({
      ...prev,
      sizes: prev.sizes.includes(size) 
        ? prev.sizes.filter(s => s !== size)
        : [...prev.sizes, size]
    }));
  };

  const toggleEditingSize = (size: string) => {
    if (!editingProduct) return;
    const currentSizes = editingProduct.sizes || [];
    setEditingProduct({
      ...editingProduct,
      sizes: currentSizes.includes(size)
        ? currentSizes.filter(s => s !== size)
        : [...currentSizes, size]
    });
  };

  const [stockFilter, setStockFilter] = useState<'all' | 'low'>('all');

  const lowStockThreshold = 5;
  const lowStockProducts = useMemo(() => 
    products.filter(p => (p.stock ?? 0) <= lowStockThreshold),
    [products]
  );

  const filteredInventory = useMemo(() => {
    if (stockFilter === 'low') return lowStockProducts;
    return products;
  }, [stockFilter, products, lowStockProducts]);

  // New Product Form State
  const [newProduct, setNewProduct] = useState({
    name: '',
    price: 0,
    stock: 0,
    category: '',
    description: '',
    imageUrls: [] as string[],
    sizes: [] as string[]
  });

  const [newCategory, setNewCategory] = useState({
    name: ''
  });
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    discountType: 'percentage' as const,
    value: 0,
    minSpend: 0,
    active: true
  });
  const [uploading, setUploading] = useState(false);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploading(true);
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewProduct(prev => ({ 
          ...prev, 
          imageUrls: [...prev.imageUrls, reader.result as string] 
        }));
        setUploading(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEditImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && editingProduct) {
      setUploading(true);
      const reader = new FileReader();
      reader.onloadend = () => {
        const currentUrls = editingProduct.imageUrls || (editingProduct.imageUrl ? [editingProduct.imageUrl] : []);
        setEditingProduct({
          ...editingProduct,
          imageUrls: [...currentUrls, reader.result as string]
        });
        setUploading(false);
      };
      reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    
    const hasCode = localStorage.getItem('admin_access') === ADMIN_ACCESS_CODE;
    if (!hasCode || !isAdmin) {
      navigate(HIDDEN_ADMIN_PATH);
      return;
    }

    // Real-time Orders Listener
    const ordersQuery = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsubscribeOrders = onSnapshot(ordersQuery, (snapshot) => {
      const newDocs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Order));
      
      // If we already had orders and the first one is different, it's a new order
      if (orders.length > 0 && newDocs.length > orders.length) {
        const latestOrder = newDocs[0];
        setNewOrderAlert(latestOrder);
        // Play notification sound
        if (audioRef.current) {
          audioRef.current.play().catch(e => console.log("Audio play blocked"));
        }
      }
      
      setOrders(newDocs);
      setLoading(false);
    });

    // Real-time Products Listener (better for inventory sync)
    const unsubscribeProducts = onSnapshot(collection(db, 'products'), (snapshot) => {
      setProducts(snapshot.docs.map(d => ({ ...d.data(), id: d.id } as Product)));
    });

    // Real-time Categories Listener
    const unsubscribeCategories = onSnapshot(collection(db, 'categories'), (snapshot) => {
      setCategories(snapshot.docs.map(d => ({ ...d.data(), id: d.id } as Category)));
    });

    // Real-time Coupons Listener
    const unsubscribeCoupons = onSnapshot(collection(db, 'coupons'), (snapshot) => {
      setCoupons(snapshot.docs.map(d => ({ ...d.data(), id: d.id } as Coupon)));
    });

    return () => {
      unsubscribeOrders();
      unsubscribeProducts();
      unsubscribeCategories();
      unsubscribeCoupons();
    };
  }, [isAdmin, navigate, orders.length]);

  const handleFirestoreError = (error: unknown, operationType: string, path: string | null) => {
    const errInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: auth.currentUser?.uid,
        email: auth.currentUser?.email,
        emailVerified: auth.currentUser?.emailVerified,
      },
      operationType,
      path
    };
    console.error('Firestore Error: ', JSON.stringify(errInfo));
    alert(`Action failed: ${errInfo.error}`);
  };

  const updateOrderStatus = async (orderId: string, status: Order['status']) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { 
        status,
        statusHistory: arrayUnion({
          status,
          updatedAt: new Date()
        })
      });
    } catch (err) {
      handleFirestoreError(err, 'update', `orders/${orderId}`);
    }
  };

  const deleteOrder = async (orderId: string) => {
    if (deletingOrderId !== orderId) {
      setDeletingOrderId(orderId);
      // Auto-reset after 3 seconds
      setTimeout(() => setDeletingOrderId(null), 3000);
      return;
    }

    try {
      await deleteDoc(doc(db, 'orders', orderId));
      setDeletingOrderId(null);
    } catch (err) {
      handleFirestoreError(err, 'delete', `orders/${orderId}`);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'products'), newProduct);
      setShowAddProduct(false);
      setNewProduct({ 
        name: '', 
        price: 0, 
        stock: 0, 
        category: '', 
        description: '', 
        imageUrls: [],
        sizes: []
      });
    } catch (err) {
      handleFirestoreError(err, 'create', 'products');
    }
  };

  const handleEditProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      const { id, ...data } = editingProduct;
      await updateDoc(doc(db, 'products', id), data);
      setEditingProduct(null);
    } catch (err) {
      handleFirestoreError(err, 'update', `products/${editingProduct.id}`);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const slug = newCategory.name.toLowerCase().replace(/\s+/g, '-');
      await addDoc(collection(db, 'categories'), { ...newCategory, slug });
      setShowAddCategory(false);
      setNewCategory({ name: '' });
    } catch (err) {
      handleFirestoreError(err, 'create', 'categories');
    }
  };

  const deleteCategory = async (categoryId: string) => {
    if (deletingCategoryId !== categoryId) {
      setDeletingCategoryId(categoryId);
      return;
    }

    try {
      await deleteDoc(doc(db, 'categories', categoryId));
      setDeletingCategoryId(null);
    } catch (err) {
      handleFirestoreError(err, 'delete', `categories/${categoryId}`);
    }
  };

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'coupons'), {
        ...newCoupon,
        code: newCoupon.code.toUpperCase().replace(/\s+/g, '')
      });
      setNewCoupon({ code: '', discountType: 'percentage', value: 0, minSpend: 0, active: true });
    } catch (err) {
      handleFirestoreError(err, 'create', 'coupons');
    }
  };

  const deleteCoupon = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'coupons', id));
    } catch (err) {
      handleFirestoreError(err, 'delete', `coupons/${id}`);
    }
  };

  const toggleCoupon = async (id: string, current: boolean) => {
    try {
      await updateDoc(doc(db, 'coupons', id), { active: !current });
    } catch (err) {
      handleFirestoreError(err, 'update', `coupons/${id}`);
    }
  };

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);
  const [deletingCategoryId, setDeletingCategoryId] = useState<string | null>(null);
  const [expandedHistory, setExpandedHistory] = useState<string | null>(null);

  const exportOrdersToCSV = () => {
    if (orders.length === 0) return;

    // Enhanced CSV Structure: UNEX DISPATCH LOG
    const headers = [
      "Dispatch ID", 
      "Date", 
      "Time",
      "Customer", 
      "Phone", 
      "Email", 
      "Delivery Address", 
      "Quantity",
      "Manifest Details", 
      "Total (DH)", 
      "Registry Status"
    ];

    const rows = orders.map(order => {
      const dateObj = order.createdAt?.toDate?.() || new Date();
      return [
        order.id,
        dateObj.toLocaleDateString(),
        dateObj.toLocaleTimeString(),
        `"${order.customerName.replace(/"/g, '""')}"`,
        `"${order.customerPhone}"`,
        `"${order.customerEmail || ''}"`,
        `"${order.customerAddress.replace(/"/g, '""')}"`,
        order.items.reduce((sum, item) => sum + item.quantity, 0),
        `"${order.items.map(i => `${i.quantity}x ${i.productName}`).join(" | ")}"`,
        order.totalAmount,
        order.status.toUpperCase()
      ].join(";");
    });

    // sep=; tells Excel to use semicolon as delimiter
    const csvContent = ["sep=;", headers.join(";"), ...rows].join("\n");
    const blob = new Blob(["\ufeff", csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `UNEX_DISPATCH_LOG_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const deleteProduct = async (productId: string) => {
    if (deletingId !== productId) {
      setDeletingId(productId);
      return;
    }
    
    try {
      await deleteDoc(doc(db, 'products', productId));
      setDeletingId(null);
    } catch (err) {
      handleFirestoreError(err, 'delete', `products/${productId}`);
    }
  };

  const seedProducts = async () => {
    if (!confirm("Add sample garments?")) return;
    const sampleProducts = [
      { name: "UNEX OVERSIZED TEE", price: 350, stock: 20, category: "TOPS", description: "Heavyweight cotton, boxy fit.", imageUrls: ["https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=800"], sizes: ["S", "M", "L", "XL"] },
      { name: "CARGO ARCHIVE PANTS", price: 650, stock: 12, category: "BOTTOMS", description: "Multi-pocket techwear aesthetic.", imageUrls: ["https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&q=80&w=800"], sizes: ["30", "32", "34"] },
      { name: "URBAN GUARDIAN HOODIE", price: 850, stock: 15, category: "OUTERWEAR", description: "Water-resistant tech fleece.", imageUrls: ["https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&q=80&w=800"], sizes: ["M", "L", "XL"] },
      { name: "CORE LOGO BEANIE", price: 150, stock: 50, category: "ACCESSORIES", description: "Wool blend with precision embroidery.", imageUrls: ["https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?auto=format&fit=crop&q=80&w=800"], sizes: ["OS"] }
    ];

    try {
      const batch = writeBatch(db);
      sampleProducts.forEach(p => {
        const ref = doc(collection(db, 'products'));
        batch.set(ref, p);
      });
      await batch.commit();
    } catch (err) {
      alert("Error seeding products");
    }
  };

  const stats = {
    totalRevenue: orders.filter(o => o.status !== 'cancelled').reduce((sum, o) => sum + o.totalAmount, 0),
    pendingOrders: orders.filter(o => o.status === 'pending').length,
    deliveredOrders: orders.filter(o => o.status === 'delivered').length,
    averageOrder: orders.filter(o => o.status !== 'cancelled').length > 0 
      ? (orders.filter(o => o.status !== 'cancelled').reduce((sum, o) => sum + o.totalAmount, 0) / orders.filter(o => o.status !== 'cancelled').length).toFixed(0) 
      : 0
  };

  const filteredOrders = orders.filter(o => 
    o.customerName.toLowerCase().includes(filter.toLowerCase()) || 
    o.customerPhone.includes(filter)
  );

  const getStatusIcon = (status: Order['status']) => {
    switch (status) {
      case 'pending': return <Clock className="w-4 h-4 text-amber-500" />;
      case 'confirmed': return <CheckCircle className="w-4 h-4 text-blue-500" />;
      case 'shipped': return <Truck className="w-4 h-4 text-indigo-500" />;
      case 'delivered': return <CheckCircle className="w-4 h-4 text-emerald-500" />;
      case 'cancelled': return <XCircle className="w-4 h-4 text-red-500" />;
    }
  };

  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'pending': return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'confirmed': return 'bg-blue-50 text-blue-700 border-blue-100';
      case 'shipped': return 'bg-indigo-50 text-indigo-700 border-indigo-100';
      case 'delivered': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'cancelled': return 'bg-red-50 text-red-700 border-red-100';
    }
  };

  return (
    <div className="space-y-12 pb-20">
      <audio ref={audioRef} src="https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3" />

      {/* New Order Alert Banner */}
      <AnimatePresence>
        {newOrderAlert && (
          <motion.div 
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 20, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            className="fixed top-0 left-0 right-0 z-[60] flex justify-center px-4"
          >
            <div className="bg-black text-white p-6 border-2 border-white shadow-[0_20px_50px_rgba(0,0,0,0.3)] flex items-center gap-6 max-w-2xl w-full">
              <div className="bg-indigo-600 p-4 shrink-0">
                <AlertCircle className="w-8 h-8" />
              </div>
              <div className="flex-1">
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-indigo-400">🚨 New Order Received</p>
                <h4 className="text-xl font-black uppercase tracking-tight">{newOrderAlert.customerName} ordered {newOrderAlert.totalAmount} DH</h4>
                <p className="text-xs font-mono opacity-50">{newOrderAlert.customerPhone}</p>
              </div>
              <button 
                onClick={() => setNewOrderAlert(null)}
                className="p-2 hover:bg-neutral-800 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-12 border border-black group">
        <div className="flex items-center gap-6">
          <div className="bg-black p-4 border border-black shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] outline outline-1 outline-black">
            <LayoutDashboard className="text-white w-8 h-8" />
          </div>
          <div>
            <h1 className="text-5xl font-black uppercase tracking-tighter">Control Center</h1>
            <p className="text-neutral-500 font-mono text-xs uppercase tracking-widest mt-1">Admin: {user?.email}</p>
          </div>
        </div>
        
        <div className="flex gap-4">
          <button 
            onClick={() => {
              localStorage.removeItem('admin_access');
              logout();
            }}
            className="flex items-center gap-2 border border-black bg-neutral-100 text-black px-6 py-3 font-black uppercase text-xs tracking-widest hover:bg-black hover:text-white transition-all"
          >
            <LogOut className="w-4 h-4" />
            Terminal Logout
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-0 border border-black bg-white w-full md:w-fit">
        <button 
          onClick={() => setActiveTab('orders')}
          className={`flex-1 md:flex-none flex items-center justify-center gap-3 px-10 py-5 font-black uppercase text-xs tracking-[0.2em] transition-all border-r border-black ${activeTab === 'orders' ? 'bg-black text-white' : 'text-neutral-400 hover:bg-neutral-50'}`}
        >
          <ShoppingBag className="w-4 h-4" />
          Orders ({orders.length})
        </button>
        <button 
          onClick={() => setActiveTab('products')}
          className={`flex-1 md:flex-none flex items-center justify-center gap-3 px-10 py-5 font-black uppercase text-xs tracking-[0.2em] transition-all border-r border-black ${activeTab === 'products' ? 'bg-black text-white' : 'text-neutral-400 hover:bg-neutral-50'}`}
        >
          <Package className="w-4 h-4" />
          Inventory ({products.length})
        </button>
        <button 
          onClick={() => setActiveTab('categories')}
          className={`flex-1 md:flex-none flex items-center justify-center gap-3 px-10 py-5 font-black uppercase text-xs tracking-[0.2em] transition-all border-r border-black ${activeTab === 'categories' ? 'bg-black text-white' : 'text-neutral-400 hover:bg-neutral-50'}`}
        >
          <Tags className="w-4 h-4" />
          Categories ({categories.length})
        </button>
        <button 
          onClick={() => setActiveTab('coupons')}
          className={`flex-1 md:flex-none flex items-center justify-center gap-3 px-10 py-5 font-black uppercase text-xs tracking-[0.2em] transition-all border-r border-black ${activeTab === 'coupons' ? 'bg-black text-white' : 'text-neutral-400 hover:bg-neutral-50'}`}
        >
          <Ticket className="w-4 h-4" />
          Promo Codes ({coupons.length})
        </button>
        <button 
          onClick={() => setActiveTab('stats')}
          className={`flex-1 md:flex-none flex items-center justify-center gap-3 px-10 py-5 font-black uppercase text-xs tracking-[0.2em] transition-all ${activeTab === 'stats' ? 'bg-black text-white' : 'text-neutral-400 hover:bg-neutral-50'}`}
        >
          <TrendingUp className="w-4 h-4" />
          Insights
        </button>
      </div>

      {activeTab === 'orders' ? (
        <div className="space-y-10">
          <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
            <div className="relative flex-1 w-full max-w-xl">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
              <input 
                type="text" 
                placeholder="SEARCH BY NAME / PHONE REFERENCE..." 
                className="w-full bg-white border border-black pl-16 pr-6 h-20 font-black uppercase tracking-widest outline-none focus:bg-neutral-50 transition-all placeholder:text-neutral-200"
                value={filter}
                onChange={e => setFilter(e.target.value)}
              />
            </div>
              <button 
                onClick={exportOrdersToCSV}
                className="h-20 px-10 border border-black bg-black text-white font-black uppercase text-xs tracking-widest hover:bg-neutral-900 transition-all flex items-center gap-3 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] active:translate-x-1 active:translate-y-1 active:shadow-none"
              >
                <Download className="w-5 h-5" />
                Export Dispatch Log
              </button>
          </div>

          <div className="grid gap-0 border border-black divide-y divide-black">
            <AnimatePresence mode="popLayout">
              {filteredOrders.map(order => (
                <motion.div 
                  layout
                  key={order.id} 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-white p-12 space-y-10 group hover:bg-neutral-50 transition-colors"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
                    <div className="space-y-4">
                      <div className="flex items-center gap-6">
                        <h3 className="text-4xl font-black uppercase tracking-tighter">{order.customerName}</h3>
                        <span className={`flex items-center gap-2 px-3 py-1 font-black text-[10px] uppercase tracking-widest border border-black ${getStatusColor(order.status)}`}>
                          {getStatusIcon(order.status)}
                          {order.status}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xl font-black tabular-nums">{order.customerPhone}</p>
                        <p className="text-neutral-500 font-bold lowercase text-xs tracking-tight">{order.customerEmail}</p>
                        <p className="text-neutral-400 font-bold uppercase text-[10px] tracking-widest">{order.customerAddress}</p>
                      </div>
                    </div>
                    
                    <div className="flex flex-col gap-4 min-w-[240px]">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Update Shipment Status</label>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => generateShippingPDF({
                              orderId: order.id!,
                              customerName: order.customerName,
                              customerPhone: order.customerPhone,
                              customerEmail: order.customerEmail,
                              customerAddress: order.customerAddress,
                              items: order.items.map(i => ({ productName: i.productName, quantity: i.quantity, price: i.price })),
                              totalAmount: order.totalAmount,
                              date: order.createdAt?.toDate?.()?.toLocaleDateString() || new Date().toLocaleDateString()
                            })}
                            className="p-2 border border-black hover:bg-black hover:text-white transition-all"
                            title="Download Dispatch PDF"
                          >
                            <FileDown className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => deleteOrder(order.id!)}
                            className={`p-2 border transition-all ${
                              deletingOrderId === order.id 
                                ? 'bg-red-600 text-white border-red-600 scale-110' 
                                : 'border-black text-red-500 hover:bg-black hover:text-white'
                            }`}
                            title={deletingOrderId === order.id ? "Click again to confirm delete" : "Delete Order"}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <select 
                        value={order.status}
                        onChange={(e) => updateOrderStatus(order.id!, e.target.value as any)}
                        className="bg-neutral-50 border-2 border-black p-4 font-black uppercase text-xs tracking-widest outline-none focus:bg-white transition-all cursor-pointer"
                      >
                        <option value="pending">PENDING</option>
                        <option value="confirmed">CONFIRMED</option>
                        <option value="shipped">SHIPPED</option>
                        <option value="delivered">DELIVERED</option>
                        <option value="cancelled">CANCELLED</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-12 pt-10 border-t border-black/5">
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] font-black tracking-[0.3em] uppercase text-neutral-400">Manifest Summary</p>
                        {order.statusHistory && order.statusHistory.length > 0 && (
                          <button 
                            onClick={() => setExpandedHistory(expandedHistory === order.id ? null : order.id!)}
                            className="text-[10px] font-black uppercase tracking-widest text-indigo-600 hover:underline"
                          >
                            {expandedHistory === order.id ? '[ Hide Log ]' : `[ View Log: ${order.statusHistory.length} ]`}
                          </button>
                        )}
                      </div>
                      
                      <div className="space-y-2">
                        {expandedHistory === order.id ? (
                          <div className="space-y-4 bg-neutral-50 p-6 border-l-4 border-indigo-600">
                            {[...(order.statusHistory || [])].reverse().map((h, i) => (
                              <div key={i} className="flex items-start gap-4 text-xs">
                                <div className="mt-1">{getStatusIcon(h.status)}</div>
                                <div>
                                  <p className="font-black uppercase tracking-tight">{h.status}</p>
                                  <p className="text-[10px] text-neutral-400 font-mono">
                                    {h.updatedAt?.toDate?.()?.toLocaleString() || 'Syncing...'}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {order.items.map((item, i) => (
                              <div key={i} className="flex justify-between items-center bg-white p-4 border border-black/10 group-hover:border-black/30 transition-colors">
                                <div className="flex items-center gap-3">
                                  <span className="font-black uppercase text-xs tracking-tight">{item.quantity}× {item.productName}</span>
                                  {item.selectedSize && (
                                    <span className="text-[10px] bg-indigo-600 text-white px-1.5 py-0.5 font-black uppercase tracking-widest">{item.selectedSize}</span>
                                  )}
                                </div>
                                <span className="font-black tabular-nums">{item.price * item.quantity} DH</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col justify-end items-end gap-2 text-right">
                      <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Total Net</p>
                      <p className="text-6xl font-black tracking-tighter">{order.totalAmount} DH</p>
                      <p className="text-[10px] font-mono uppercase text-neutral-300 mt-4">Order ID: {order.id?.toUpperCase()}</p>
                      <p className="text-[10px] font-mono text-neutral-300">Timestamp: {order.createdAt?.toDate?.()?.toLocaleString()}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            
            {filteredOrders.length === 0 && !loading && (
              <div className="text-center py-32 bg-white flex flex-col items-center gap-6">
                <Search className="w-12 h-12 text-neutral-100" />
                <p className="text-neutral-400 font-black uppercase text-xs tracking-widest">No order match found in registry.</p>
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'products' ? (
        <div className="space-y-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between border-b-2 border-black pb-8 gap-6">
            <div className="flex items-center gap-6">
              <h2 className="text-3xl font-black uppercase tracking-tighter">Inventory Audit</h2>
              <div className="flex border border-black bg-white overflow-hidden shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                <button 
                  onClick={() => setStockFilter('all')}
                  className={`px-4 py-1.5 text-[8px] font-black uppercase tracking-widest transition-colors ${stockFilter === 'all' ? 'bg-black text-white' : 'bg-white text-black hover:bg-neutral-50'}`}
                >
                  Full Catalog
                </button>
                <button 
                  onClick={() => setStockFilter('low')}
                  className={`px-4 py-1.5 text-[8px] font-black uppercase tracking-widest transition-colors flex items-center gap-2 ${stockFilter === 'low' ? 'bg-red-600 text-white' : 'bg-white text-red-600 hover:bg-red-50'}`}
                >
                  <AlertCircle className="w-3 h-3" />
                  Low Stock ({lowStockProducts.length})
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-4">
              <button 
                onClick={() => setShowAddProduct(true)}
                className="btn-brutal text-xs flex items-center gap-3 bg-indigo-600"
              >
                <PlusCircle className="w-4 h-4" />
                Add New Drop
              </button>
              <button onClick={seedProducts} className="btn-brutal text-xs flex items-center gap-3">
                <RefreshCw className="w-4 h-4" />
                Seed System Data
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-0 border border-black bg-white">
            <AnimatePresence>
              {filteredInventory.map(product => (
                <motion.div 
                  layout
                  key={product.id} 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="p-4 border-r border-b border-black flex flex-col gap-4 group hover:bg-neutral-50 transition-all"
                >
                  <div className="aspect-[3/4] border border-black overflow-hidden bg-neutral-100 grayscale transition-all group-hover:grayscale-0 relative cursor-pointer"
                    onClick={() => setEditingProduct(product)}
                  >
                    <img src={product.imageUrls?.[0] || product.imageUrl} alt={product.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                      <div className="bg-white p-2 border border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                        <Edit2 className="w-4 h-4" />
                      </div>
                    </div>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteProduct(product.id);
                      }}
                      className={`absolute top-1 right-1 p-1.5 border transition-all z-20 ${
                        deletingId === product.id 
                          ? 'bg-red-600 text-white border-white scale-110' 
                          : 'bg-black text-white border-white opacity-100 md:opacity-0 group-hover:opacity-100'
                      }`}
                      aria-label="Delete product"
                    >
                      {deletingId === product.id ? (
                        <div className="flex items-center gap-1">
                          <Trash2 className="w-3 h-3" />
                          <span className="text-[8px] font-black uppercase">Del?</span>
                        </div>
                      ) : (
                        <Trash2 className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-black uppercase text-[10px] truncate tracking-tight">{product.name}</h4>
                    <p className="text-lg font-black">{product.price} DH</p>
                    
                    <div className="flex flex-col gap-1.5 pt-1">
                      <div className="flex items-center justify-between">
                        <span className="bg-black text-white text-[8px] px-1.5 py-0.5 font-black uppercase tracking-widest">{product.category}</span>
                        <span className={`text-[8px] px-1.5 py-0.5 font-black uppercase tracking-widest border border-black ${
                          (product.stock ?? 0) <= 0 ? 'bg-red-50 text-red-600' : 
                          (product.stock ?? 0) <= 5 ? 'bg-amber-50 text-amber-600' : 
                          'bg-emerald-50 text-emerald-600'
                        }`}>
                          {(product.stock ?? 0) <= 0 ? 'OUT' : (product.stock ?? 0)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 mt-1">
                        <div className="flex-1 flex items-center justify-between border border-black bg-white">
                          <button 
                            onClick={async () => {
                              const newStock = Math.max(0, (product.stock ?? 0) - 1);
                              await updateDoc(doc(db, 'products', product.id), { stock: newStock });
                            }}
                            className="w-6 h-6 flex items-center justify-center hover:bg-neutral-100 font-black text-xs"
                          >
                            -
                          </button>
                          <span className="font-black text-[10px]">{product.stock ?? 0}</span>
                          <button 
                            onClick={async () => {
                              const newStock = (product.stock ?? 0) + 1;
                              await updateDoc(doc(db, 'products', product.id), { stock: newStock });
                            }}
                            className="w-6 h-6 flex items-center justify-center hover:bg-neutral-100 font-black text-xs"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Add Product Modal Overlay */}
          <AnimatePresence>
            {showAddProduct && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm">
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="bg-white border-2 border-black p-12 max-w-2xl w-full shadow-[20px_20px_0px_0px_rgba(0,0,0,1)] space-y-10"
                >
                  <div className="flex justify-between items-start">
                    <h2 className="text-5xl font-black uppercase tracking-tighter">New Drop</h2>
                    <button onClick={() => setShowAddProduct(false)} className="border-2 border-black p-2 hover:bg-neutral-100">
                      <X className="w-6 h-6" />
                    </button>
                  </div>

                  <form onSubmit={handleAddProduct} className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-8">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Unit Name</label>
                        <input 
                          required
                          type="text" 
                          placeholder="UNEX LOGO TEE" 
                          className="w-full bg-neutral-50 border-b-2 border-black p-4 font-black uppercase tracking-widest outline-none focus:bg-white transition-all"
                          value={newProduct.name}
                          onChange={e => setNewProduct({ ...newProduct, name: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Price (DH)</label>
                        <input 
                          required
                          type="number" 
                          className="w-full bg-neutral-50 border-b-2 border-black p-4 font-black outline-none focus:bg-white transition-all"
                          value={newProduct.price}
                          onChange={e => setNewProduct({ ...newProduct, price: Number(e.target.value) })}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Inventory Stock</label>
                        <input 
                          required
                          type="number" 
                          placeholder="0" 
                          className="w-full bg-neutral-50 border-b-2 border-black p-4 font-black outline-none focus:bg-white transition-all"
                          value={newProduct.stock}
                          onChange={e => setNewProduct({ ...newProduct, stock: Number(e.target.value) })}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Category</label>
                        <select 
                          className="w-full bg-neutral-50 border-b-2 border-black p-4 font-black uppercase tracking-widest outline-none focus:bg-white transition-all mb-4"
                          value={newProduct.category}
                          onChange={e => setNewProduct({ ...newProduct, category: e.target.value })}
                        >
                          <option value="">Select Category</option>
                          {categories.map(cat => (
                            <option key={cat.id} value={cat.name}>{cat.name}</option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Inventory Photos</label>
                        <div className="space-y-4">
                          <div className="grid grid-cols-3 gap-2">
                            {newProduct.imageUrls.map((url, idx) => (
                              <div key={idx} className="aspect-square border border-black overflow-hidden relative group bg-neutral-100 italic flex items-center justify-center">
                                <img src={url} className="w-full h-full object-cover" alt={`Preview ${idx}`} />
                                <button 
                                  type="button"
                                  onClick={() => setNewProduct(prev => ({ 
                                    ...prev, 
                                    imageUrls: prev.imageUrls.filter((_, i) => i !== idx) 
                                  }))}
                                  className="absolute top-0 right-0 bg-red-600 text-white p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                            <div className="aspect-square border border-black border-dashed flex items-center justify-center relative bg-neutral-50 hover:bg-neutral-100 transition-colors">
                              <input 
                                type="file" 
                                accept="image/*"
                                onChange={handleImageUpload}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                              />
                              <div className="flex flex-col items-center gap-1">
                                <PlusCircle className="w-4 h-4 text-neutral-400" />
                                <span className="text-[8px] font-black uppercase text-neutral-400">Add Image</span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="space-y-2">
                            <label className="text-[8px] text-neutral-400 font-mono uppercase tracking-widest">Image URL Direct Link</label>
                            <div className="flex gap-2">
                              <input 
                                type="url" 
                                id="direct-url-input"
                                placeholder="HTTPS://IMAGE-HOST.COM/..." 
                                className="flex-1 bg-neutral-50 border-b-2 border-black p-4 font-mono text-[10px] outline-none focus:bg-white transition-all"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    const input = e.currentTarget as HTMLInputElement;
                                    if (input.value) {
                                      setNewProduct(prev => ({ ...prev, imageUrls: [...prev.imageUrls, input.value] }));
                                      input.value = '';
                                    }
                                  }
                                }}
                              />
                              <button 
                                type="button"
                                onClick={() => {
                                  const input = document.getElementById('direct-url-input') as HTMLInputElement;
                                  if (input.value) {
                                    setNewProduct(prev => ({ ...prev, imageUrls: [...prev.imageUrls, input.value] }));
                                    input.value = '';
                                  }
                                }}
                                className="px-4 bg-black text-white font-black uppercase text-[10px]"
                              >
                                Add
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Description</label>
                      <textarea 
                        required
                        className="w-full bg-neutral-50 border-b-2 border-black p-4 font-medium outline-none focus:bg-white transition-all h-32"
                        value={newProduct.description}
                        onChange={e => setNewProduct({ ...newProduct, description: e.target.value })}
                      />
                    </div>
                    <div className="space-y-4 pt-6 border-t border-black/10">
                      <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Available Dimensions</label>
                      <div className="flex flex-wrap gap-2">
                        {availableSizes.map(size => (
                          <button
                            key={size}
                            type="button"
                            onClick={() => toggleSize(size)}
                            className={`w-12 h-12 flex items-center justify-center border-2 font-black transition-all ${newProduct.sizes.includes(size) ? 'bg-black text-white border-black' : 'bg-white border-black hover:bg-neutral-50'}`}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button type="submit" className="btn-brutal w-full text-xl mt-6">
                      Add to Collection
                    </button>
                  </form>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Edit Product Modal */}
          <AnimatePresence>
            {editingProduct && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm">
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="bg-white border-2 border-black p-12 max-w-2xl w-full shadow-[20px_20px_0px_0px_rgba(0,0,0,1)] max-h-[90vh] overflow-y-auto space-y-10"
                >
                  <div className="flex justify-between items-start">
                    <h2 className="text-5xl font-black uppercase tracking-tighter">Edit Garment</h2>
                    <button onClick={() => setEditingProduct(null)} className="border-2 border-black p-2 hover:bg-neutral-100">
                      <X className="w-6 h-6" />
                    </button>
                  </div>

                  <form onSubmit={handleEditProduct} className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-8">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Unit Name</label>
                        <input 
                          required
                          type="text" 
                          className="w-full bg-neutral-50 border-b-2 border-black p-4 font-black uppercase tracking-widest outline-none focus:bg-white transition-all"
                          value={editingProduct.name}
                          onChange={e => setEditingProduct({ ...editingProduct, name: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Price (DH)</label>
                        <input 
                          required
                          type="number" 
                          className="w-full bg-neutral-50 border-b-2 border-black p-4 font-black outline-none focus:bg-white transition-all"
                          value={editingProduct.price}
                          onChange={e => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Inventory Stock</label>
                        <input 
                          required
                          type="number" 
                          className="w-full bg-neutral-50 border-b-2 border-black p-4 font-black outline-none focus:bg-white transition-all"
                          value={editingProduct.stock || 0}
                          onChange={e => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Category</label>
                        <select 
                          className="w-full bg-neutral-50 border-b-2 border-black p-4 font-black uppercase tracking-widest outline-none focus:bg-white transition-all mb-4"
                          value={editingProduct.category}
                          onChange={e => setEditingProduct({ ...editingProduct, category: e.target.value })}
                        >
                          <option value="">Select Category</option>
                          {categories.map(cat => (
                            <option key={cat.id} value={cat.name}>{cat.name}</option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Inventory Photos</label>
                        <div className="space-y-4">
                          <div className="grid grid-cols-3 gap-2">
                            {(editingProduct.imageUrls || (editingProduct.imageUrl ? [editingProduct.imageUrl] : [])).map((url, idx) => (
                              <div key={idx} className="aspect-square border border-black overflow-hidden relative group bg-neutral-100 italic flex items-center justify-center">
                                <img src={url} className="w-full h-full object-cover" alt={`Preview ${idx}`} />
                                <button 
                                  type="button"
                                  onClick={() => {
                                    const current = editingProduct.imageUrls || (editingProduct.imageUrl ? [editingProduct.imageUrl] : []);
                                    setEditingProduct({ 
                                      ...editingProduct, 
                                      imageUrls: current.filter((_, i) => i !== idx),
                                      imageUrl: undefined 
                                    });
                                  }}
                                  className="absolute top-0 right-0 bg-red-600 text-white p-1 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                            <div className="aspect-square border border-black border-dashed flex items-center justify-center relative bg-neutral-50 hover:bg-neutral-100 transition-colors">
                              <input 
                                type="file" 
                                accept="image/*"
                                onChange={handleEditImageUpload}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                              />
                              <div className="flex flex-col items-center gap-1">
                                <PlusCircle className="w-4 h-4 text-neutral-400" />
                                <span className="text-[8px] font-black uppercase text-neutral-400">Add Image</span>
                              </div>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <label className="text-[8px] text-neutral-400 font-mono uppercase tracking-widest">Image URL Direct Link</label>
                            <div className="flex gap-2">
                              <input 
                                type="url" 
                                id="edit-direct-url-input"
                                placeholder="HTTPS://IMAGE-HOST.COM/..." 
                                className="flex-1 bg-neutral-50 border-b-2 border-black p-4 font-mono text-[10px] outline-none focus:bg-white transition-all"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    const input = e.currentTarget as HTMLInputElement;
                                    if (input.value) {
                                      const current = editingProduct.imageUrls || (editingProduct.imageUrl ? [editingProduct.imageUrl] : []);
                                      setEditingProduct({ 
                                        ...editingProduct, 
                                        imageUrls: [...current, input.value],
                                        imageUrl: undefined 
                                      });
                                      input.value = '';
                                    }
                                  }
                                }}
                              />
                              <button 
                                type="button"
                                onClick={() => {
                                  const input = document.getElementById('edit-direct-url-input') as HTMLInputElement;
                                  if (input.value) {
                                    const current = editingProduct.imageUrls || (editingProduct.imageUrl ? [editingProduct.imageUrl] : []);
                                    setEditingProduct({ 
                                      ...editingProduct, 
                                      imageUrls: [...current, input.value],
                                      imageUrl: undefined 
                                    });
                                    input.value = '';
                                  }
                                }}
                                className="px-4 bg-black text-white font-black uppercase text-[10px]"
                              >
                                Add
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Description</label>
                      <textarea 
                        required
                        className="w-full bg-neutral-50 border-b-2 border-black p-4 font-medium outline-none focus:bg-white transition-all h-32"
                        value={editingProduct.description}
                        onChange={e => setEditingProduct({ ...editingProduct, description: e.target.value })}
                      />
                    </div>
                    <div className="space-y-4 pt-6 border-t border-black/10">
                      <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Available Dimensions</label>
                      <div className="flex flex-wrap gap-2">
                        {availableSizes.map(size => (
                          <button
                            key={size}
                            type="button"
                            onClick={() => toggleEditingSize(size)}
                            className={`w-12 h-12 flex items-center justify-center border-2 font-black transition-all ${(editingProduct.sizes || []).includes(size) ? 'bg-black text-white border-black' : 'bg-white border-black hover:bg-neutral-50'}`}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button type="submit" className="btn-brutal w-full text-xl mt-6">
                      Save Changes
                    </button>
                  </form>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      ) : activeTab === 'categories' ? (
        <div className="space-y-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between border-b-2 border-black pb-8 gap-6">
            <h2 className="text-3xl font-black uppercase tracking-tighter">Category Management</h2>
            <button 
              onClick={() => setShowAddCategory(true)}
              className="btn-brutal text-xs flex items-center gap-3 bg-indigo-600"
            >
              <PlusCircle className="w-4 h-4" />
              Add New Category
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
            <AnimatePresence mode="popLayout">
              {categories.map(category => (
                <motion.div 
                  layout
                  key={category.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white border-2 border-black p-8 group shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-none transition-all"
                >
                  <div className="flex justify-between items-center mb-4">
                    <Tags className="w-6 h-6 text-indigo-600" />
                    <button 
                      onClick={() => deleteCategory(category.id)}
                      className={`p-2 border transition-all ${
                        deletingCategoryId === category.id 
                          ? 'bg-red-600 text-white border-white scale-110' 
                          : 'bg-white text-red-500 border-black/10 hover:bg-red-50'
                      }`}
                      title={deletingCategoryId === category.id ? "Confirm Delete" : "Delete Category"}
                    >
                      {deletingCategoryId === category.id ? (
                        <div className="flex items-center gap-1">
                          <Trash2 className="w-4 h-4" />
                          <span className="text-[10px] font-black uppercase">Confirm?</span>
                        </div>
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <h3 className="text-xl font-black uppercase tracking-tight">{category.name}</h3>
                  <p className="text-[10px] font-mono text-neutral-400 mt-2 uppercase tracking-widest">Slug: {category.slug}</p>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <AnimatePresence>
            {showAddCategory && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm">
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="bg-white border-2 border-black p-12 max-w-md w-full shadow-[20px_20px_0px_0px_rgba(0,0,0,1)] space-y-10"
                >
                  <div className="flex justify-between items-start">
                    <h2 className="text-4xl font-black uppercase tracking-tighter">New Category</h2>
                    <button onClick={() => setShowAddCategory(false)} className="border-2 border-black p-2 hover:bg-neutral-100">
                      <X className="w-6 h-6" />
                    </button>
                  </div>

                  <form onSubmit={handleAddCategory} className="space-y-8">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Category Name</label>
                      <input 
                        required
                        type="text" 
                        placeholder="e.g. SNEAKERS" 
                        className="w-full bg-neutral-50 border-b-2 border-black p-4 font-black uppercase tracking-widest outline-none focus:bg-white transition-all"
                        value={newCategory.name}
                        onChange={e => setNewCategory({ name: e.target.value })}
                      />
                    </div>
                    <button type="submit" className="btn-brutal w-full text-lg">
                      Create Category
                    </button>
                  </form>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      ) : activeTab === 'coupons' ? (
        <div className="space-y-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between border-b-2 border-black pb-8 gap-6">
            <h2 className="text-3xl font-black uppercase tracking-tighter">Discount Matrix</h2>
            <form onSubmit={handleAddCoupon} className="flex flex-wrap items-end gap-4 bg-white p-6 border-2 border-dashed border-black">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Coupon Code</label>
                <input 
                  required
                  type="text" 
                  placeholder="SAVE10" 
                  className="bg-neutral-50 border-b-2 border-black p-3 font-black uppercase tracking-widest outline-none focus:bg-white transition-all w-32"
                  value={newCoupon.code}
                  onChange={e => setNewCoupon({ ...newCoupon, code: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Type</label>
                <select 
                  className="bg-neutral-50 border-b-2 border-black p-3 font-black uppercase text-xs outline-none focus:bg-white transition-all"
                  value={newCoupon.discountType}
                  onChange={e => setNewCoupon({ ...newCoupon, discountType: e.target.value as any })}
                >
                  <option value="percentage">% OFF</option>
                  <option value="fixed">DH OFF</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Value</label>
                <input 
                  required
                  type="number" 
                  className="bg-neutral-50 border-b-2 border-black p-3 font-black outline-none focus:bg-white transition-all w-24"
                  value={newCoupon.value}
                  onChange={e => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Min Spend</label>
                <input 
                  type="number" 
                  className="bg-neutral-50 border-b-2 border-black p-3 font-black outline-none focus:bg-white transition-all w-24"
                  value={newCoupon.minSpend}
                  onChange={e => setNewCoupon({ ...newCoupon, minSpend: Number(e.target.value) })}
                />
              </div>
              <button type="submit" className="btn-brutal h-12 flex items-center gap-2 bg-indigo-600 border-2">
                <PlusCircle className="w-4 h-4" />
                Forge Code
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {coupons.map(coupon => (
                <motion.div 
                  layout
                  key={coupon.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className={`bg-white border-2 border-black p-8 group relative overflow-hidden transition-all ${!coupon.active ? 'opacity-50 grayscale' : 'shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]'}`}
                >
                  <div className="absolute top-0 right-0 p-2 flex gap-1">
                    <button 
                      onClick={() => toggleCoupon(coupon.id!, coupon.active)}
                      className={`p-1.5 border border-black transition-all ${coupon.active ? 'bg-emerald-500 text-white' : 'bg-neutral-200 text-neutral-500'}`}
                    >
                      <CheckCircle className="w-3 h-3" />
                    </button>
                    <button 
                      onClick={() => deleteCoupon(coupon.id!)}
                      className="p-1.5 border border-black bg-white text-red-500 hover:bg-red-500 hover:text-white transition-all"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Active Voucher</p>
                      <h3 className="text-3xl font-black uppercase tracking-tighter truncate">{coupon.code}</h3>
                    </div>
                    <div className="flex items-end justify-between">
                      <div>
                        <p className="text-4xl font-black">
                          {coupon.discountType === 'percentage' ? `${coupon.value}%` : `${coupon.value} DH`}
                          <span className="text-xs uppercase text-neutral-400 ml-2">DISCOUNT</span>
                        </p>
                        {coupon.minSpend ? (
                          <p className="text-[10px] font-mono text-neutral-400 uppercase mt-2">Min. Spend: {coupon.minSpend} DH</p>
                        ) : (
                          <p className="text-[10px] font-mono text-neutral-400 uppercase mt-2">No Minimum Spend</p>
                        )}
                      </div>
                      <div className="bg-black text-white p-3 rotate-3 shadow-[4px_4px_0px_0px_rgba(79,70,229,1)]">
                        <Ticket className="w-8 h-8 opacity-20 absolute -bottom-2 -right-2" />
                        <span className="relative z-10 text-[10px] font-black uppercase">{coupon.active ? 'ACTIVE' : 'VOID'}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      ) : activeTab === 'stats' ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-0 border border-black bg-white">
          <div className="p-12 border-r border-black space-y-4">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-neutral-400">Total Net Revenue</p>
            <p className="text-6xl font-black tracking-tighter tabular-nums">{stats.totalRevenue} DH</p>
            <p className="text-xs font-bold text-emerald-500 uppercase tracking-widest">Growth +12%</p>
          </div>
          <div className="p-12 border-r border-black space-y-4">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-neutral-400">Awaiting Conf.</p>
            <p className="text-6xl font-black tracking-tighter tabular-nums">{stats.pendingOrders}</p>
            <p className="text-xs font-bold text-amber-500 uppercase tracking-widest">Action Required</p>
          </div>
          <div className="p-12 border-r border-black space-y-4">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-neutral-400">Delivered Success</p>
            <p className="text-6xl font-black tracking-tighter tabular-nums">{stats.deliveredOrders}</p>
            <p className="text-xs font-bold text-indigo-500 uppercase tracking-widest">Customer Satisfaction</p>
          </div>
          <div className="p-12 space-y-4">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-neutral-400">Avg. Order Basket</p>
            <p className="text-6xl font-black tracking-tighter tabular-nums">{stats.averageOrder} DH</p>
            <p className="text-xs font-bold text-neutral-400 uppercase tracking-widest">Per Customer</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
