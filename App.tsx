
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Layout, Package, PlusCircle, BarChart3, Trash2, Calendar, LogOut, Store, Mail, Camera, ArrowRight, Lock, User, AlertCircle, Eye, EyeOff, Bell, CheckCircle2, X } from 'lucide-react';
import { Product, ExpirationRecord, ExpirationStatus, User as UserType } from './types';
import { STORAGE_KEYS, STATUS_CONFIG } from './constants';
import { calculateStatus, formatDaysLeft, generateId } from './utils';
import { format, parseISO } from 'date-fns';

interface NotificationToast {
  id: string;
  title: string;
  message: string;
  type: 'urgent' | 'expired';
}

const App: React.FC = () => {
  // Inicialização Robusta: Carrega do LocalStorage imediatamente na criação do estado
  const [user, setUser] = useState<UserType | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.USER);
    return saved ? JSON.parse(saved) : null;
  });

  const [allProducts, setAllProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    return saved ? JSON.parse(saved) : [];
  });

  const [allExpirations, setAllExpirations] = useState<ExpirationRecord[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.EXPIRATIONS);
    return saved ? JSON.parse(saved) : [];
  });

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  
  // Notification States
  const [toasts, setToasts] = useState<NotificationToast[]>([]);
  
  // Data States
  const [activeTab, setActiveTab] = useState<'board' | 'products' | 'notifications'>('board');
  
  // Filtered Data (Current User Only)
  const products = useMemo(() => allProducts.filter(p => p.userEmail === user?.email), [allProducts, user]);
  const expirations = useMemo(() => allExpirations.filter(e => e.userEmail === user?.email), [allExpirations, user]);

  // Critical items for notifications tab
  const criticalExpirations = useMemo(() => {
    return expirations.filter(e => {
      const s = calculateStatus(e.expiryDate);
      return s === 'URGENTE' || s === 'VENCIDO';
    });
  }, [expirations]);

  // Modal states
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isExpiryModalOpen, setIsExpiryModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  
  // Form states
  const [newProductName, setNewProductName] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  
  // Auth Form states
  const [authEmail, setAuthEmail] = useState('');
  const [authPass, setAuthPass] = useState('');
  const [authName, setAuthName] = useState('');
  const [authStore, setAuthStore] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sincronização Contínua com LocalStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(allProducts));
  }, [allProducts]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.EXPIRATIONS, JSON.stringify(allExpirations));
  }, [allExpirations]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
      const usersListStr = localStorage.getItem('cv_users_list') || '[]';
      const usersList: UserType[] = JSON.parse(usersListStr);
      const updatedList = usersList.some(u => u.email === user.email) 
        ? usersList.map(u => u.email === user.email ? user : u)
        : [...usersList, user];
      localStorage.setItem('cv_users_list', JSON.stringify(updatedList));
    } else {
      localStorage.removeItem(STORAGE_KEYS.USER);
    }
  }, [user]);

  // Notifications Logic
  useEffect(() => {
    if (!user || expirations.length === 0) return;

    const notifiedItemsKey = `cv_notified_${user.email}`;
    const notifiedIds = JSON.parse(localStorage.getItem(notifiedItemsKey) || '[]');
    const newNotifiedIds = [...notifiedIds];
    let triggered = false;

    expirations.forEach(item => {
      const status = calculateStatus(item.expiryDate);
      const product = products.find(p => p.id === item.productId);
      const productName = product?.name || 'Produto Desconhecido';

      if ((status === 'URGENTE' || status === 'VENCIDO') && !notifiedIds.includes(item.id)) {
        const type = status === 'URGENTE' ? 'urgent' : 'expired';
        const title = status === 'URGENTE' ? '⚠️ ALERTA: Item Urgente' : '🚨 CRÍTICO: Item Vencido';
        const message = `O produto "${productName}" entrou no card ${status.toLowerCase()}.`;
        
        // Add Toast
        addToast(title, message, type);
        
        // Mark as notified
        newNotifiedIds.push(item.id);
        triggered = true;

        // Simulate Email Sending
        simulateEmailSend(user.email, productName, status);
      }
    });

    if (triggered) {
      localStorage.setItem(notifiedItemsKey, JSON.stringify(newNotifiedIds));
    }
  }, [expirations, products, user]);

  const addToast = (title: string, message: string, type: 'urgent' | 'expired') => {
    const id = generateId();
    setToasts(prev => [...prev, { id, title, message, type }]);
    
    // Auto-remove toast after 6 seconds
    setTimeout(() => {
      removeToast(id);
    }, 6000);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const simulateEmailSend = (email: string, productName: string, status: string) => {
    console.log(`[SIMULAÇÃO DE EMAIL] Enviando alerta para: ${email}`);
    console.log(`Assunto: Alerta de Validade - ${productName}`);
    console.log(`Corpo: Atenção, o produto ${productName} está com status ${status}. Por favor, tome uma ação no PDV.`);
    
    // Mostra um toast discreto de confirmação de e-mail enviado
    setTimeout(() => {
      addToast('E-mail enviado', `Um alerta foi enviado para ${email}`, status === 'URGENTE' ? 'urgent' : 'expired');
    }, 1000);
  };

  // Handlers
  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    const usersListStr = localStorage.getItem('cv_users_list') || '[]';
    const usersList: UserType[] = JSON.parse(usersListStr);

    if (authMode === 'login') {
      const foundUser = usersList.find(u => u.email === authEmail);
      if (!foundUser) {
        setAuthError('E-mail não cadastrado. Por favor, crie uma conta.');
        return;
      }
      if (foundUser.password !== authPass) {
        setAuthError('Dados incorretos. Verifique sua senha.');
        return;
      }
      setUser(foundUser);
      setAuthPass('');
      setAuthEmail('');
    } else {
      if (usersList.some(u => u.email === authEmail)) {
        setAuthError('Este e-mail já está cadastrado.');
        return;
      }
      const newUser: UserType = {
        email: authEmail,
        password: authPass,
        name: authName,
        store: authStore,
        photoUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(authName)}&background=2563eb&color=fff`
      };
      usersList.push(newUser);
      localStorage.setItem('cv_users_list', JSON.stringify(usersList));
      
      // Reset after registration and go to login
      setAuthMode('login');
      setAuthSuccess('Conta criada com sucesso! Faça login para continuar.');
      setAuthName('');
      setAuthPass('');
      setAuthStore('');
    }
  };

  const handleLogout = () => {
    setUser(null);
    setAuthMode('login');
    setIsProfileModalOpen(false);
    setActiveTab('board');
    setAuthError(null);
    setAuthSuccess(null);
    setShowPassword(false);
    setToasts([]);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && user) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUser({ ...user, photoUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductName.trim() || !user) return;
    const newProduct: Product = { 
      id: generateId(), 
      name: newProductName.trim(), 
      userEmail: user.email,
      createdAt: Date.now() 
    };
    setAllProducts(prev => [...prev, newProduct]);
    setNewProductName('');
    setIsProductModalOpen(false);
  };

  const handleAddExpiration = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId || !expiryDate || !user) return;
    const newExpiry: ExpirationRecord = { 
      id: generateId(), 
      productId: selectedProductId, 
      expiryDate: expiryDate, 
      userEmail: user.email,
      createdAt: Date.now() 
    };
    setAllExpirations(prev => [...prev, newExpiry]);
    setExpiryDate('');
    setSelectedProductId('');
    setIsExpiryModalOpen(false);
  };

  // KPIs
  const kpis = useMemo(() => {
    const urgentCount = expirations.filter(e => calculateStatus(e.expiryDate) === 'URGENTE').length;
    const expiredCount = expirations.filter(e => calculateStatus(e.expiryDate) === 'VENCIDO').length;
    return { total: expirations.length, urgent: urgentCount, expired: expiredCount };
  }, [expirations]);

  const removeExpiration = (id: string) => {
    setAllExpirations(prev => prev.filter(e => e.id !== id));
  };

  const removeProduct = (id: string) => {
    if (expirations.some(e => e.productId === id)) {
      alert('Não é possível remover um produto com validades ativas.');
      return;
    }
    setAllProducts(prev => prev.filter(p => p.id !== id));
  };

  // View Components
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden transition-all">
          <div className="bg-blue-600 p-8 text-white text-center">
            <div className="inline-flex bg-white/20 p-4 rounded-2xl mb-4 shadow-inner">
              <Layout size={40} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Controle de Validade</h1>
            <p className="text-blue-100 text-sm mt-1 opacity-90">Gestão inteligente para promotores</p>
          </div>
          
          <div className="p-8">
            <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
              <button 
                onClick={() => { setAuthMode('login'); setAuthError(null); setAuthSuccess(null); setShowPassword(false); }}
                className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all ${authMode === 'login' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                Entrar
              </button>
              <button 
                onClick={() => { setAuthMode('register'); setAuthError(null); setAuthSuccess(null); setShowPassword(false); }}
                className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all ${authMode === 'register' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                Cadastrar
              </button>
            </div>

            {authError && (
              <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-xs font-semibold rounded-r-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
                <AlertCircle size={18} className="flex-shrink-0 text-red-500" />
                <span>{authError}</span>
              </div>
            )}

            {authSuccess && (
              <div className="mb-6 p-4 bg-emerald-50 border-l-4 border-emerald-500 text-emerald-700 text-xs font-semibold rounded-r-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
                <Package size={18} className="flex-shrink-0 text-emerald-500" />
                <span>{authSuccess}</span>
              </div>
            )}

            <form onSubmit={handleAuth} className="space-y-4">
              {authMode === 'register' && (
                <>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-wider">Nome Completo</label>
                    <div className="relative mt-1">
                      <User size={18} className="absolute left-3.5 top-3.5 text-slate-400" />
                      <input type="text" value={authName} onChange={e => setAuthName(e.target.value)} className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 placeholder:text-slate-400" placeholder="Como devemos te chamar?" required />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-wider">Loja de Atuação</label>
                    <div className="relative mt-1">
                      <Store size={18} className="absolute left-3.5 top-3.5 text-slate-400" />
                      <input type="text" value={authStore} onChange={e => setAuthStore(e.target.value)} className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 placeholder:text-slate-400" placeholder="Unidade ou Nome da Loja" required />
                    </div>
                  </div>
                </>
              )}
              
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-wider">E-mail Corporativo</label>
                <div className="relative mt-1">
                  <Mail size={18} className="absolute left-3.5 top-3.5 text-slate-400" />
                  <input type="email" value={authEmail} onChange={e => setAuthEmail(e.target.value)} className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 placeholder:text-slate-400" placeholder="seu@email.com" required />
                </div>
              </div>
              
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-wider">Senha de Acesso</label>
                <div className="relative mt-1">
                  <Lock size={18} className="absolute left-3.5 top-3.5 text-slate-400" />
                  <input 
                    type={showPassword ? "text" : "password"} 
                    value={authPass} 
                    onChange={e => setAuthPass(e.target.value)} 
                    className="w-full pl-11 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 placeholder:text-slate-400" 
                    placeholder="••••••••" 
                    required 
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-xl shadow-lg shadow-blue-100 flex items-center justify-center gap-2 transition-all mt-8 active:scale-[0.98]">
                {authMode === 'login' ? "Acessar Sistema" : "Finalizar Cadastro"}
                <ArrowRight size={20} />
              </button>
            </form>
            
            <p className="mt-8 text-center text-xs text-slate-400 font-medium">
              {authMode === 'login' ? "Não tem uma conta ainda?" : "Já possui cadastro?"} 
              <button 
                onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setAuthError(null); setAuthSuccess(null); setShowPassword(false); }} 
                className="ml-1 text-blue-600 font-bold hover:underline"
              >
                {authMode === 'login' ? "Cadastre-se aqui" : "Faça login"}
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col h-screen overflow-hidden bg-slate-50">
      {/* Toast Notification Container */}
      <div className="fixed top-20 right-4 z-[100] flex flex-col gap-3 w-full max-w-[320px] pointer-events-none">
        {toasts.map(toast => (
          <div key={toast.id} className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl shadow-2xl border-l-4 animate-in slide-in-from-right-full duration-300 ${toast.type === 'urgent' ? 'bg-white border-orange-500 text-slate-800' : toast.title === 'E-mail enviado' ? 'bg-emerald-50 border-emerald-500 text-emerald-900' : 'bg-zinc-900 border-zinc-700 text-white'}`}>
            <div className="mt-0.5">
              {toast.title === 'E-mail enviado' ? <CheckCircle2 size={18} className="text-emerald-500" /> : <Bell size={18} className={toast.type === 'urgent' ? 'text-orange-500' : 'text-zinc-400'} />}
            </div>
            <div className="flex-1">
              <h5 className="text-xs font-black uppercase tracking-wider leading-none mb-1">{toast.title}</h5>
              <p className="text-xs font-medium opacity-90">{toast.message}</p>
            </div>
            <button onClick={() => removeToast(toast.id)} className="text-current opacity-30 hover:opacity-100 p-0.5 transition-opacity"><X size={14} /></button>
          </div>
        ))}
      </div>

      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-4 py-3 flex justify-between items-center sticky top-0 z-20 flex-shrink-0 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 p-2 rounded-lg text-white shadow-sm"><Layout size={20} /></div>
          <h1 className="text-xl font-black text-slate-900 hidden sm:block tracking-tight">Controle de Validade</h1>
          <h1 className="text-xl font-black text-slate-900 sm:hidden tracking-tight">C.V.</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setIsProductModalOpen(true)} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-lg text-sm font-bold border border-slate-200 transition-colors active:scale-95">
            <Package size={18} /><span className="hidden sm:inline">Produtos</span>
          </button>
          <button onClick={() => setIsExpiryModalOpen(true)} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-sm font-bold shadow-sm transition-colors active:scale-95">
            <PlusCircle size={18} /><span className="hidden sm:inline">Novo Item</span>
          </button>
          <button onClick={() => setIsProfileModalOpen(true)} className="flex items-center gap-2 bg-slate-50 hover:bg-slate-100 p-1 pr-3 rounded-full transition-all border border-slate-200 ml-1 shadow-sm active:scale-95">
            <img src={user.photoUrl} alt="Foto" className="w-8 h-8 rounded-full border border-white shadow-sm object-cover" />
            <div className="hidden sm:flex flex-col items-start leading-tight">
              <span className="text-[9px] text-slate-400 font-black uppercase tracking-tighter">Perfil</span>
              <span className="text-xs font-black text-slate-900 truncate max-w-[80px]">{user.name.split(' ')[0]}</span>
            </div>
          </button>
        </div>
      </header>

      {/* KPI Section */}
      <section className="bg-white px-4 py-4 grid grid-cols-3 gap-4 flex-shrink-0 border-b border-slate-100">
        <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex flex-col items-center">
          <span className="text-[10px] sm:text-xs text-slate-500 uppercase font-black tracking-wider mb-1 text-center">Monitorados</span>
          <span className="text-xl sm:text-2xl font-black text-slate-800">{kpis.total}</span>
        </div>
        <div className="bg-red-50 p-3 rounded-2xl border border-red-100 flex flex-col items-center">
          <span className="text-[10px] sm:text-xs text-red-600 uppercase font-black tracking-wider mb-1 text-center">Urgentes</span>
          <span className="text-xl sm:text-2xl font-black text-red-700">{kpis.urgent}</span>
        </div>
        <div className="bg-zinc-100 p-3 rounded-2xl border border-zinc-200 flex flex-col items-center">
          <span className="text-[10px] sm:text-xs text-zinc-600 uppercase font-black tracking-wider mb-1 text-center">Vencidos</span>
          <span className="text-xl sm:text-2xl font-black text-zinc-900">{kpis.expired}</span>
        </div>
      </section>

      {/* Main Tabs */}
      <div className="flex border-b border-slate-200 bg-white flex-shrink-0 overflow-x-auto">
        <button onClick={() => setActiveTab('board')} className={`flex-1 flex items-center justify-center gap-2 py-3.5 px-4 text-xs sm:text-sm font-black transition-colors border-b-4 whitespace-nowrap ${activeTab === 'board' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}>
          <BarChart3 size={18} /> PAINEL
        </button>
        <button onClick={() => setActiveTab('products')} className={`flex-1 flex items-center justify-center gap-2 py-3.5 px-4 text-xs sm:text-sm font-black transition-colors border-b-4 whitespace-nowrap ${activeTab === 'products' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}>
          <Package size={18} /> CATÁLOGO
        </button>
        <button onClick={() => setActiveTab('notifications')} className={`flex-1 flex items-center justify-center gap-2 py-3.5 px-4 text-xs sm:text-sm font-black transition-colors border-b-4 whitespace-nowrap ${activeTab === 'notifications' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}>
          <Bell size={18} /> NOTIFICAÇÕES {criticalExpirations.length > 0 && <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full ml-1">{criticalExpirations.length}</span>}
        </button>
      </div>

      {/* Content Area */}
      <main className="flex-1 overflow-hidden relative">
        {activeTab === 'board' ? (
          <div className="h-full overflow-y-auto md:overflow-y-hidden md:overflow-x-auto kanban-scroll p-4 flex flex-col md:flex-row gap-4 w-full">
            {['OK', 'ATENÇÃO', 'URGENTE', 'VENCIDO'].map((status) => {
              const config = STATUS_CONFIG[status as ExpirationStatus];
              const items = expirations.filter(e => calculateStatus(e.expiryDate) === status);
              return (
                <div key={status} className="w-full md:flex-1 md:min-w-[240px] flex flex-col mb-8 md:mb-0 h-auto md:h-full">
                  <div className={`${config.bgColor} ${config.color} p-4 rounded-t-2xl font-black flex justify-between items-center shadow-sm uppercase tracking-widest text-xs`}>
                    <span>{config.label}</span>
                    <span className="bg-white/20 px-2.5 py-0.5 rounded-full text-[10px]">{items.length}</span>
                  </div>
                  <div className="flex-1 bg-slate-200/50 p-3 rounded-b-2xl overflow-y-auto space-y-3 shadow-inner min-h-[200px]">
                    {items.length === 0 ? <div className="text-slate-400 text-center py-12 text-sm italic font-medium">Sem itens nesta coluna</div> : 
                      items.map(item => {
                        const product = products.find(p => p.id === item.productId);
                        return (
                          <div key={item.id} className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-l-slate-300 hover:shadow-md transition-all relative group border border-slate-100">
                            <h4 className="font-bold text-slate-800 leading-tight pr-8">{product?.name || 'Produto Excluído'}</h4>
                            <button onClick={() => removeExpiration(item.id)} className="absolute top-2 right-2 text-slate-300 hover:text-red-500 p-2 transition-colors"><Trash2 size={16} /></button>
                            <div className="flex items-center text-[10px] text-slate-400 font-bold uppercase mt-3 tracking-wider"><Calendar size={12} className="mr-1.5" />{format(parseISO(item.expiryDate), 'dd/MM/yyyy')}</div>
                            <div className="text-xs font-black text-slate-600 mt-1 uppercase">{formatDaysLeft(item.expiryDate)}</div>
                          </div>
                        );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : activeTab === 'products' ? (
          <div className="h-full overflow-y-auto p-4 max-w-3xl mx-auto w-full">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-black text-slate-800 tracking-tight">Meu Catálogo de Produtos</h2>
              <button onClick={() => setIsProductModalOpen(true)} className="bg-blue-600 text-white px-4 py-2 rounded-xl font-black text-xs shadow-md shadow-blue-100 active:scale-95 transition-transform">+ CADASTRAR PRODUTO</button>
            </div>
            {products.length === 0 ? (
              <div className="bg-white rounded-3xl p-16 border-2 border-dashed border-slate-200 text-center text-slate-400 flex flex-col items-center">
                <Package size={48} className="mb-4 opacity-20" />
                <p className="font-bold">Nenhum produto em seu catálogo.</p>
                <p className="text-xs mt-1">Adicione produtos para começar a monitorar validades.</p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden divide-y divide-slate-100">
                {[...products].sort((a,b) => a.name.localeCompare(b.name)).map(p => (
                  <div key={p.id} className="flex justify-between items-center p-5 hover:bg-slate-50 transition-colors">
                    <span className="font-bold text-slate-700">{p.name}</span>
                    <button onClick={() => removeProduct(p.id)} className="text-slate-300 hover:text-red-500 transition-colors p-2"><Trash2 size={20} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="h-full overflow-y-auto p-4 max-w-3xl mx-auto w-full">
            <div className="flex flex-col gap-6">
              <div className="flex flex-col">
                <h2 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-2">
                  <Bell size={24} className="text-blue-600" /> Alertas Críticos
                </h2>
                <p className="text-xs text-slate-500 font-medium mt-1">Listagem de produtos que exigem ação imediata no PDV.</p>
              </div>

              {criticalExpirations.length === 0 ? (
                <div className="bg-white rounded-3xl p-16 border border-slate-200 text-center text-slate-400 flex flex-col items-center shadow-sm">
                  <div className="bg-emerald-50 text-emerald-500 p-4 rounded-full mb-4">
                    <CheckCircle2 size={48} />
                  </div>
                  <p className="font-bold text-slate-700">Tudo sob controle!</p>
                  <p className="text-xs mt-1">Nenhum produto com status Urgente ou Vencido no momento.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {criticalExpirations.map(item => {
                    const product = products.find(p => p.id === item.productId);
                    const status = calculateStatus(item.expiryDate);
                    const config = STATUS_CONFIG[status];
                    return (
                      <div key={item.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <div className={`${config.bgColor} p-3 rounded-2xl text-white shadow-sm`}>
                            {status === 'URGENTE' ? <AlertCircle size={24} /> : <Trash2 size={24} />}
                          </div>
                          <div>
                            <h4 className="font-black text-slate-800 leading-tight">{product?.name || 'Produto Desconhecido'}</h4>
                            <div className="flex items-center gap-3 mt-1.5">
                              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${config.bgColor} ${config.color}`}>
                                {config.label}
                              </span>
                              <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                                <Calendar size={12} /> {format(parseISO(item.expiryDate), 'dd/MM/yyyy')}
                              </span>
                            </div>
                            <p className="text-xs font-black text-slate-600 mt-2 uppercase">{formatDaysLeft(item.expiryDate)}</p>
                          </div>
                        </div>
                        <button 
                          onClick={() => removeExpiration(item.id)}
                          className="bg-slate-50 hover:bg-red-50 text-slate-400 hover:text-red-500 p-3 rounded-xl transition-all active:scale-95 border border-slate-100"
                          title="Remover Item"
                        >
                          <Trash2 size={20} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Profile Modal */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-blue-600 h-28 relative shadow-inner">
              <button onClick={() => setIsProfileModalOpen(false)} className="absolute top-5 right-5 text-white/80 hover:text-white bg-white/10 p-2 rounded-full transition-colors"><PlusCircle size={24} className="rotate-45"/></button>
            </div>
            <div className="px-8 pb-8 relative">
              <div className="absolute -top-12 left-8 group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                <div className="relative">
                  <img src={user.photoUrl} className="w-24 h-24 rounded-3xl border-4 border-white shadow-xl object-cover bg-white" />
                  <div className="absolute inset-0 bg-black/50 rounded-3xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all border-4 border-transparent">
                    <Camera size={24} className="text-white" />
                  </div>
                </div>
                <input type="file" ref={fileInputRef} onChange={handlePhotoUpload} accept="image/*" className="hidden" />
              </div>
              <div className="pt-16">
                <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-none">{user.name}</h3>
                <p className="text-blue-600 font-black text-xs uppercase tracking-widest mt-2">Promotor de Vendas</p>
                
                <div className="mt-8 space-y-4">
                  <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100 shadow-sm">
                    <Mail size={20} className="text-slate-400" />
                    <div><p className="text-[10px] font-black text-slate-400 uppercase leading-none tracking-widest mb-1">Acesso</p><p className="text-sm font-bold text-slate-900">{user.email}</p></div>
                  </div>
                  <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100 shadow-sm">
                    <Store size={20} className="text-slate-400" />
                    <div><p className="text-[10px] font-black text-slate-400 uppercase leading-none tracking-widest mb-1">Loja Fixa</p><p className="text-sm font-bold text-slate-900">{user.store}</p></div>
                  </div>
                </div>

                <div className="mt-8 p-4 bg-blue-50 border border-blue-100 rounded-2xl flex gap-3">
                  <div className="bg-blue-600 text-white p-2 rounded-xl h-fit shadow-sm"><Camera size={16} /></div>
                  <p className="text-xs text-blue-900 font-medium leading-relaxed">Personalize seu acesso. Clique na sua foto acima para atualizar sua imagem de perfil.</p>
                </div>

                <button onClick={handleLogout} className="w-full mt-10 flex items-center justify-center gap-2 text-red-600 bg-red-50 hover:bg-red-100 py-4 rounded-2xl font-black transition-all border border-red-100 shadow-sm active:scale-95">
                  <LogOut size={20}/> SAIR DO SISTEMA
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modais de Operação */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-xl font-black text-slate-900 tracking-tight">Adicionar ao Catálogo</h3>
              <button onClick={() => setIsProductModalOpen(false)} className="text-slate-300 hover:text-slate-500 p-1"><PlusCircle className="rotate-45" size={28} /></button>
            </div>
            <form onSubmit={handleAddProduct} className="space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-wider">Nome Comercial</label>
                <input type="text" value={newProductName} onChange={e => setNewProductName(e.target.value)} className="w-full px-5 py-4 rounded-2xl border border-slate-200 bg-slate-50 mt-1.5 outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-bold placeholder:text-slate-400" placeholder="Ex: Chocolate 90g" required />
              </div>
              <button type="submit" className="w-full bg-blue-600 text-white font-black py-4 rounded-2xl shadow-lg shadow-blue-100 active:scale-95 transition-all">SALVAR PRODUTO</button>
            </form>
          </div>
        </div>
      )}

      {isExpiryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-xl font-black text-slate-900 tracking-tight">Registrar Vencimento</h3>
              <button onClick={() => setIsExpiryModalOpen(false)} className="text-slate-300 hover:text-slate-500 p-1"><PlusCircle className="rotate-45" size={28} /></button>
            </div>
            <form onSubmit={handleAddExpiration} className="space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-wider">Item Monitorado</label>
                <select value={selectedProductId} onChange={e => setSelectedProductId(e.target.value)} className="w-full px-5 py-4 rounded-2xl border border-slate-200 bg-slate-50 mt-1.5 outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-bold appearance-none cursor-pointer" required>
                  <option value="">Selecione do Catálogo...</option>
                  {[...products].sort((a,b) => a.name.localeCompare(b.name)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-wider">Data do Vencimento</label>
                <input type="date" value={expiryDate} onChange={e => setExpiryDate(e.target.value)} className="w-full px-5 py-4 rounded-2xl border border-slate-200 bg-slate-50 mt-1.5 outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-bold cursor-pointer" required />
              </div>
              <button type="submit" disabled={products.length === 0} className="w-full bg-blue-600 disabled:bg-slate-200 text-white font-black py-4 rounded-2xl shadow-lg shadow-blue-100 active:scale-95 transition-all">
                {products.length === 0 ? 'CADASTRE UM PRODUTO PRIMEIRO' : 'CONFIRMAR MONITORAMENTO'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
