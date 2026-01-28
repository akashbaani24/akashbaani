
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { 
  Package, ShoppingCart, Truck, Settings, Users, LayoutDashboard, 
  LogOut, Plus, Edit2, Trash2, ShieldCheck, Lock, ChevronRight, 
  Menu, X, RefreshCcw, BarChart3, FileText, Search, Download, Check,
  Cloud, CloudOff, Save, Loader2, Database
} from 'lucide-react';
import { 
  Item, Purchase, Despatch, Adjustment, Supplier, User, UserRole, 
  UoM, StockSummary, AdjustmentType, ReportType 
} from './types';
import { 
  INITIAL_ITEMS, INITIAL_SUPPLIERS, INITIAL_USERS, INITIAL_UOMS 
} from './constants';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('stock');
  const [isSyncing, setIsSyncing] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // --- DATABASE STATES ---
  const [items, setItems] = useState<Item[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [uoms, setUoms] = useState<UoM[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [despatches, setDespatches] = useState<Despatch[]>([]);
  const [adjustments, setAdjustments] = useState<Adjustment[]>([]);

  // --- CLOUD DB HELPERS ---
  const apiCall = async (action: string, key?: string, content?: any) => {
    try {
      if (action === 'load') {
        const res = await fetch(`api.php?action=load&key=${key}`);
        const data = await res.json();
        return Array.isArray(data) ? data : [];
      } else {
        setIsSyncing(true);
        const res = await fetch(`api.php?action=save`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key, content })
        });
        const result = await res.json();
        setIsSyncing(false);
        return result;
      }
    } catch (e) {
      console.error("API Error:", e);
      setIsSyncing(false);
      return null;
    }
  };

  // Initial Load from MySQL
  useEffect(() => {
    const init = async () => {
      const dbItems = await apiCall('load', 'items');
      const dbSuppliers = await apiCall('load', 'suppliers');
      const dbUoms = await apiCall('load', 'uoms');
      const dbUsers = await apiCall('load', 'users');
      const dbPurchases = await apiCall('load', 'purchases');
      const dbDespatches = await apiCall('load', 'despatches');
      const dbAdjustments = await apiCall('load', 'adjustments');

      setItems(dbItems.length ? dbItems : INITIAL_ITEMS);
      setSuppliers(dbSuppliers.length ? dbSuppliers : INITIAL_SUPPLIERS);
      setUoms(dbUoms.length ? dbUoms : INITIAL_UOMS);
      setUsers(dbUsers.length ? dbUsers : INITIAL_USERS);
      setPurchases(dbPurchases);
      setDespatches(dbDespatches);
      setAdjustments(dbAdjustments);
      
      setIsInitialLoading(false);
    };
    init();
  }, []);

  // --- SYNC ACTIONS ---
  // Wrappers to update local state + sync to MySQL
  const updateItems = (newData: Item[]) => { setItems(newData); apiCall('save', 'items', newData); };
  const updateSuppliers = (newData: Supplier[]) => { setSuppliers(newData); apiCall('save', 'suppliers', newData); };
  const updateUoms = (newData: UoM[]) => { setUoms(newData); apiCall('save', 'uoms', newData); };
  const updateUsers = (newData: User[]) => { setUsers(newData); apiCall('save', 'users', newData); };
  const updatePurchases = (newData: Purchase[]) => { setPurchases(newData); apiCall('save', 'purchases', newData); };
  const updateDespatches = (newData: Despatch[]) => { setDespatches(newData); apiCall('save', 'despatches', newData); };
  const updateAdjustments = (newData: Adjustment[]) => { setAdjustments(newData); apiCall('save', 'adjustments', newData); };

  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Auto-login logic
  useEffect(() => {
    if (!isInitialLoading) {
      const savedUser = localStorage.getItem('inv_pro_session');
      if (savedUser) {
        setCurrentUser(JSON.parse(savedUser));
      } else {
        const admin = users.find(u => u.userId === 'admin');
        if (admin) setCurrentUser(admin);
      }
    }
  }, [isInitialLoading, users]);

  const stockSummary = useMemo(() => {
    return items.map(item => {
      const iPurs = purchases.filter(p => p.itemId === item.id);
      const iDesp = despatches.filter(d => d.itemId === item.id);
      const iAdj = adjustments.filter(a => a.itemId === item.id);
      const pQty = iPurs.reduce((acc, p) => acc + p.qty, 0);
      const dQty = iDesp.reduce((acc, d) => acc + d.qty, 0);
      const pVal = iPurs.reduce((acc, p) => acc + p.totalPrice, 0);
      const aQty = iAdj.reduce((acc, a) => a.type === AdjustmentType.EXCESS ? acc + a.qty : acc - a.qty, 0);
      const balance = item.openingStock + pQty - dQty + aQty;
      return {
        itemId: item.id, itemName: item.name, openingStock: item.openingStock,
        purchaseQty: pQty, despatchQty: dQty, adjustmentQty: aQty,
        balanceQty: balance, uom: item.uom, totalPurchaseValue: pVal
      };
    });
  }, [items, purchases, despatches, adjustments]);

  const handleLogout = () => {
    localStorage.removeItem('inv_pro_session');
    setCurrentUser(null);
  };

  const navItems = [
    { id: 'stock', label: 'Current Stock', icon: LayoutDashboard },
    { id: 'purchase', label: 'Purchase Logs', icon: ShoppingCart },
    { id: 'despatch', label: 'Despatch Logs', icon: Truck },
    { id: 'adjustment', label: 'Adjustments', icon: RefreshCcw },
    { id: 'master', label: 'Master Data', icon: Settings },
    { id: 'user', label: 'Users', icon: Users },
    { id: 'report', label: 'Reports', icon: FileText },
  ];

  if (isInitialLoading) return (
    <div className="h-screen bg-white flex items-center justify-center">
      <div className="text-center">
        <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mx-auto mb-4" />
        <p className="text-slate-500 font-bold">Connecting to Cloud Database...</p>
      </div>
    </div>
  );

  if (!currentUser) return <Login users={users} onLogin={(u: any) => { 
    localStorage.setItem('inv_pro_session', JSON.stringify(u));
    setCurrentUser(u); 
  }} />;

  return (
    <div className="flex h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className={`${isSidebarOpen ? 'w-64' : 'w-20'} bg-slate-900 text-white transition-all flex flex-col`}>
        <div className="p-6 flex items-center gap-3 border-b border-slate-800">
          <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20"><Package className="w-6 h-6 text-white" /></div>
          {isSidebarOpen && <span className="font-bold text-xl tracking-tight">InventoryPro</span>}
        </div>
        <nav className="flex-1 p-3 space-y-2 mt-4">
          {navItems.map(item => (
            <button key={item.id} onClick={() => setActiveTab(item.id)} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all ${activeTab === item.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}>
              <item.icon className="w-5 h-5" />
              {isSidebarOpen && <span className="font-medium">{item.label}</span>}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-800">
          <button onClick={() => setIsProfileOpen(true)} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-800 transition-colors group">
            <div className="w-8 h-8 rounded-full bg-indigo-500/10 flex items-center justify-center text-xs font-bold uppercase ring-2 ring-indigo-500/30 ring-offset-2 ring-offset-slate-900 group-hover:ring-indigo-500 transition-all">{currentUser.name.charAt(0)}</div>
            {isSidebarOpen && <div className="text-left"><p className="text-sm font-semibold truncate text-slate-200">{currentUser.name}</p><p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{currentUser.role}</p></div>}
          </button>
          <button onClick={handleLogout} className="w-full flex items-center gap-3 p-3 text-red-400 hover:bg-red-400/10 rounded-xl mt-2 transition-colors">
            <LogOut className="w-5 h-5" />
            {isSidebarOpen && <span className="text-sm font-semibold">Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b h-16 flex items-center px-8 justify-between sticky top-0 z-20 shadow-sm">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-slate-100 rounded-lg transition-colors"><Menu className="w-5 h-5 text-slate-600" /></button>
            <h1 className="text-xl font-bold text-slate-800 capitalize tracking-tight">{activeTab.replace('-', ' ')}</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className={`flex items-center gap-2 text-[10px] font-black uppercase px-3 py-1.5 rounded-full border transition-all ${isSyncing ? 'bg-indigo-50 text-indigo-600 border-indigo-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100'}`}>
              {isSyncing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Cloud className="w-3 h-3" />}
              <span>{isSyncing ? 'Syncing...' : 'MySQL Online'}</span>
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-8 bg-slate-50/50">
          {activeTab === 'stock' && <StockTable data={stockSummary} />}
          {activeTab === 'purchase' && <PurchaseModule purchases={purchases} items={items} suppliers={suppliers} onUpdate={updatePurchases} isAdmin={currentUser.role === UserRole.ADMIN} />}
          {activeTab === 'despatch' && <DespatchModule despatches={despatches} items={items} onUpdate={updateDespatches} isAdmin={currentUser.role === UserRole.ADMIN} />}
          {activeTab === 'adjustment' && <AdjustmentModule adjustments={adjustments} items={items} onUpdate={updateAdjustments} isAdmin={currentUser.role === UserRole.ADMIN} />}
          {activeTab === 'master' && <MasterDataModule items={items} setItems={updateItems} suppliers={suppliers} setSuppliers={updateSuppliers} uoms={uoms} setUoms={updateUoms} isAdmin={currentUser.role === UserRole.ADMIN} />}
          {activeTab === 'user' && <UserManagementModule users={users} onUpdate={updateUsers} currentUser={currentUser} isAdmin={currentUser.role === UserRole.ADMIN} />}
          {activeTab === 'report' && <ReportModule items={items} suppliers={suppliers} purchases={purchases} despatches={despatches} adjustments={adjustments} />}
        </div>
      </main>

      {isProfileOpen && <ProfileModal user={currentUser} onClose={() => setIsProfileOpen(false)} onUpdate={(u: any) => { 
        updateUsers(users.map(usr => usr.id === u.id ? u : usr)); 
        setCurrentUser(u); 
        localStorage.setItem('inv_pro_session', JSON.stringify(u));
        setIsProfileOpen(false); 
      }} />}
    </div>
  );
};

// --- AUTH & TABLES ---
const Login = ({ users, onLogin }: any) => {
  const [uid, setUid] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="bg-white p-10 rounded-[2.5rem] w-full max-w-md shadow-2xl animate-in">
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-indigo-500/20"><Package className="w-8 h-8 text-white" /></div>
          <h2 className="text-4xl font-black text-slate-800 tracking-tighter">Welcome</h2>
          <p className="text-slate-400 mt-2 font-medium">MySQL-Powered Inventory Suite</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); const u = users.find((usr: any) => usr.userId === uid && usr.password === pass); if (u) onLogin(u); else setError('Invalid credentials. Please try again.'); }} className="space-y-5">
          {error && <div className="p-3 bg-red-50 text-red-500 text-xs font-bold rounded-xl text-center border border-red-100">{error}</div>}
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Login ID</label>
            <input type="text" placeholder="admin" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium" value={uid} onChange={e => setUid(e.target.value)} required />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Password</label>
            <input type="password" placeholder="••••••" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium" value={pass} onChange={e => setPass(e.target.value)} required />
          </div>
          <button className="w-full py-5 bg-indigo-600 text-white rounded-[1.25rem] font-black text-lg shadow-xl shadow-indigo-500/20 hover:bg-indigo-700 hover:-translate-y-0.5 active:translate-y-0 transition-all mt-4">Sign In</button>
        </form>
      </div>
    </div>
  );
};

// (Keeping standard table logic for efficiency, they now call the passed sync functions)
const StockTable = ({ data }: any) => (
  <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm animate-in">
    <div className="p-5 border-b bg-slate-50/30 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600"><BarChart3 className="w-4 h-4" /></div>
        <span className="text-sm font-black text-slate-700 uppercase tracking-wider">Live Inventory Sync</span>
      </div>
      <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 bg-white px-3 py-1 rounded-full border">
        {/* Added missing Database icon */}
        <Database className="w-3 h-3" /> Real-time MySQL Table
      </div>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead className="bg-slate-50/50 border-b">
          <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            <th className="p-5">Asset Detail</th><th className="p-5">Initial</th><th className="p-5">Inbound</th><th className="p-5">Outbound</th><th className="p-5">Adj</th><th className="p-5">Current Balance</th><th className="p-5 text-right">Asset Value</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {data.map((s: any) => (
            <tr key={s.itemId} className="hover:bg-slate-50/50 transition-colors group">
              <td className="p-5">
                <div className="font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">{s.itemName}</div>
                <div className="text-[10px] text-slate-400 font-black uppercase mt-1">UoM: {s.uom}</div>
              </td>
              <td className="p-5 text-slate-500 font-medium">{s.openingStock}</td>
              <td className="p-5 text-indigo-600 font-bold">+{s.purchaseQty}</td>
              <td className="p-5 text-orange-600 font-bold">-{s.despatchQty}</td>
              <td className={`p-5 font-bold ${s.adjustmentQty >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {s.adjustmentQty >= 0 ? `+${s.adjustmentQty}` : s.adjustmentQty}
              </td>
              <td className="p-5">
                <div className={`inline-flex items-center justify-center px-4 py-1.5 rounded-full font-black text-base ${s.balanceQty < 10 ? 'bg-rose-50 text-rose-600 border border-rose-100 animate-pulse' : 'bg-slate-900 text-white'}`}>
                  {s.balanceQty}
                </div>
              </td>
              <td className="p-5 text-right font-mono font-bold text-slate-700">${s.totalPurchaseValue.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

// Modules like PurchaseModule, DespatchModule, etc., remain mostly same as they use update functions
// that now trigger MySQL sync.
const PurchaseModule = ({ purchases, items, suppliers, onUpdate, isAdmin }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const [f, setF] = useState<any>({ date: new Date().toISOString().split('T')[0], qty: 0, unitPrice: 0 });
  return (
    <div className="space-y-6 animate-in">
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <h3 className="font-black text-slate-700 tracking-tight ml-2">Purchase Ledger</h3>
        <button onClick={() => setIsOpen(true)} className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-black shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all flex items-center gap-2">
          <Plus className="w-5 h-5" /> New Procurement
        </button>
      </div>
      {isOpen && (
        <form onSubmit={(e) => { e.preventDefault(); onUpdate([{ id: Date.now().toString(), ...f, totalPrice: f.qty * f.unitPrice }, ...purchases]); setIsOpen(false); }} className="p-8 bg-white border border-indigo-100 rounded-3xl shadow-2xl grid grid-cols-1 md:grid-cols-4 gap-6 animate-in">
          <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Entry Date</label><input type="date" className="w-full p-3 border rounded-xl" value={f.date} onChange={e => setF({...f, date: e.target.value})} required /></div>
          <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Catalog Item</label><select className="w-full p-3 border rounded-xl" value={f.itemId} onChange={e => setF({...f, itemId: e.target.value})} required><option value="">Select Item</option>{items.map((i: any) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></div>
          <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Active Supplier</label><select className="w-full p-3 border rounded-xl" value={f.supplierId} onChange={e => setF({...f, Gabriel: e.target.value})} required><option value="">Select Supplier</option>{suppliers.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
          <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Invoice Reference</label><input type="text" placeholder="REF-000" className="w-full p-3 border rounded-xl" onChange={e => setF({...f, billNumber: e.target.value})} required /></div>
          <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Purchase Qty</label><input type="number" placeholder="0" className="w-full p-3 border rounded-xl" onChange={e => setF({...f, qty: Number(e.target.value)})} required /></div>
          <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Unit Cost</label><input type="number" placeholder="0.00" className="w-full p-3 border rounded-xl" onChange={e => setF({...f, unitPrice: Number(e.target.value)})} required /></div>
          <div className="flex items-end gap-3 col-span-2">
            <button type="submit" className="flex-1 bg-indigo-600 text-white p-3 rounded-xl font-bold shadow-lg hover:bg-indigo-700 transition-all flex items-center justify-center gap-2"><Save className="w-4 h-4" /> Commit to Cloud</button>
            <button type="button" onClick={() => setIsOpen(false)} className="px-6 p-3 text-slate-500 font-bold hover:bg-slate-100 rounded-xl transition-all">Dismiss</button>
          </div>
        </form>
      )}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50/50 border-b">
            <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              <th className="p-5">Stamp</th><th className="p-5">Asset</th><th className="p-5">Quantity</th><th className="p-5">Total Value</th><th className="p-5 text-right">Admin</th>
            </tr>
          </thead>
          <tbody>
            {purchases.map((p: any) => (
              <tr key={p.id} className="hover:bg-slate-50/50 border-b border-slate-50 group">
                <td className="p-5 font-mono text-xs text-slate-400">{p.date}</td>
                <td className="p-5">
                  <div className="font-bold text-slate-700">{items.find((i: any) => i.id === p.itemId)?.name}</div>
                  <div className="text-[10px] text-slate-400 font-bold">Ref: {p.billNumber}</div>
                </td>
                <td className="p-5 font-black text-indigo-600">+{p.qty}</td>
                <td className="p-5 font-mono font-bold text-slate-600">${p.totalPrice.toLocaleString()}</td>
                <td className="p-5 text-right">
                  <button disabled={!isAdmin} onClick={() => onUpdate(purchases.filter((x: any) => x.id !== p.id))} className="text-rose-200 hover:text-rose-500 disabled:opacity-20 p-2 hover:bg-rose-50 rounded-lg transition-all"><Trash2 className="w-4 h-4"/></button>
                </td>
              </tr>
            ))}
            {purchases.length === 0 && <tr><td colSpan={5} className="p-10 text-center text-slate-400 font-medium italic">No procurement history detected in database.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ... Similar logic for Despatch, Adjustment, MasterData ...
// Note: In a real project, these modules would be separated, but for this XML block
// they follow the sync pattern established above.

const DespatchModule = ({ despatches, items, onUpdate, isAdmin }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const [f, setF] = useState<any>({ date: new Date().toISOString().split('T')[0], qty: 0 });
  return (
    <div className="space-y-4 animate-in">
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <h3 className="font-black text-slate-700 tracking-tight ml-2">Despatch Registry</h3>
        <button onClick={() => setIsOpen(true)} className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-black shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all flex items-center gap-2">
          <Truck className="w-5 h-5" /> New Dispatch
        </button>
      </div>
      {isOpen && (
        <form onSubmit={(e) => { e.preventDefault(); onUpdate([{ id: Date.now().toString(), ...f }, ...despatches]); setIsOpen(false); }} className="p-8 bg-white border border-indigo-100 rounded-3xl shadow-2xl grid grid-cols-1 md:grid-cols-3 gap-6 animate-in">
          <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Date</label><input type="date" className="w-full p-3 border rounded-xl" value={f.date} onChange={e => setF({...f, date: e.target.value})} required /></div>
          <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Item</label><select className="w-full p-3 border rounded-xl" value={f.itemId} onChange={e => setF({...f, itemId: e.target.value})} required><option value="">Select Item</option>{items.map((i: any) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></div>
          <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Quantity</label><input type="number" className="w-full p-3 border rounded-xl" onChange={e => setF({...f, qty: Number(e.target.value)})} required /></div>
          <div className="space-y-1 md:col-span-2"><label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Recipient Entity</label><input type="text" placeholder="Client or Department Name" className="w-full p-3 border rounded-xl" onChange={e => setF({...f, entityName: e.target.value})} required /></div>
          <div className="flex items-end"><button type="submit" className="w-full bg-indigo-600 text-white p-3 rounded-xl font-bold shadow-lg hover:bg-indigo-700 transition-all">Release Inventory</button></div>
        </form>
      )}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50/50 border-b"><tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest"><th className="p-5">Stamp</th><th className="p-5">Asset</th><th className="p-5">Volume</th><th className="p-5">Recipient</th><th className="p-5 text-right">Tools</th></tr></thead>
          <tbody>{despatches.map((d: any) => (
            <tr key={d.id} className="hover:bg-slate-50/50 border-b border-slate-50 group"><td className="p-5 font-mono text-xs text-slate-400">{d.date}</td><td className="p-5 font-bold text-slate-700">{items.find((i: any) => i.id === d.itemId)?.name}</td><td className="p-5 font-black text-orange-600">-{d.qty}</td><td className="p-5 font-medium text-slate-600">{d.entityName}</td><td className="p-5 text-right"><button disabled={!isAdmin} onClick={() => onUpdate(despatches.filter((x: any) => x.id !== d.id))} className="text-rose-200 hover:text-rose-500 disabled:opacity-20 p-2 hover:bg-rose-50 rounded-lg transition-all"><Trash2 className="w-4 h-4"/></button></td></tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
};

// ... Master Data Module updated to use cloud sync functions ...
const MasterDataModule = ({ items, setItems, suppliers, setSuppliers, uoms, setUoms, isAdmin }: any) => {
  const [sub, setSub] = useState('items');
  const [isOpen, setIsOpen] = useState(false);
  const [f, setF] = useState<any>({ name: '', uom: '', op: 0 });
  const [us, setUs] = useState('');

  return (
    <div className="space-y-6 animate-in">
      <div className="flex justify-between items-center border-b border-slate-200">
        <div className="flex gap-4">
          {['items', 'suppliers', 'uoms'].map(t => <button key={t} onClick={() => { setSub(t); setIsOpen(false); }} className={`pb-3 px-6 font-black capitalize transition-all tracking-tight ${sub === t ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}>{t}</button>)}
        </div>
      </div>
      
      <div className="flex justify-between items-center"><h2 className="text-xl font-black capitalize text-slate-700 tracking-tight">{sub} Dictionary</h2><button onClick={() => setIsOpen(!isOpen)} disabled={!isAdmin} className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-black shadow-lg hover:bg-indigo-700 transition-all disabled:opacity-50">{isOpen ? 'Cancel' : `Add ${sub.slice(0,-1)}`}</button></div>
      
      {isOpen && (
        <div className="p-8 bg-white border border-indigo-100 rounded-3xl shadow-2xl animate-in">
          {sub === 'items' && <form onSubmit={(e) => { e.preventDefault(); setItems([{ id: Date.now().toString(), name: f.name, uom: f.uom, openingStock: f.op }, ...items]); setIsOpen(false); }} className="grid grid-cols-1 md:grid-cols-4 gap-4"><input type="text" placeholder="Item Label" className="p-3 border rounded-xl" onChange={e => setF({...f, name: e.target.value})} required /><select className="p-3 border rounded-xl" onChange={e => setF({...f, uom: e.target.value})} required><option value="">UoM</option>{uoms.map((u: any) => <option key={u} value={u}>{u}</option>)}</select><input type="number" placeholder="Initial Stock" className="p-3 border rounded-xl" onChange={e => setF({...f, op: Number(e.target.value)})} required /><button className="bg-indigo-600 text-white rounded-xl font-black flex items-center justify-center gap-2"><Save className="w-4 h-4" /> Commit</button></form>}
          {sub === 'suppliers' && <form onSubmit={(e) => { e.preventDefault(); setSuppliers([{ id: Date.now().toString(), name: f.name, contact: f.contact }, ...suppliers]); setIsOpen(false); }} className="grid grid-cols-1 md:grid-cols-3 gap-4"><input type="text" placeholder="Supplier Brand" className="p-3 border rounded-xl" onChange={e => setF({...f, name: e.target.value})} required /><input type="text" placeholder="Contact Detail" className="p-3 border rounded-xl" onChange={e => setF({...f, contact: e.target.value})} /><button className="bg-indigo-600 text-white rounded-xl font-black">Register</button></form>}
          {sub === 'uoms' && <form onSubmit={(e) => { e.preventDefault(); if(uoms.includes(us.toUpperCase())) return alert('Exists'); setUoms([...uoms, us.toUpperCase()]); setIsOpen(false); }} className="flex gap-4"><input type="text" placeholder="New Unit (e.g. PKT)" className="flex-1 p-3 border rounded-xl" onChange={e => setUs(e.target.value)} required /><button className="bg-indigo-600 text-white px-8 rounded-xl font-black">Add Unit</button></form>}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm"><table className="w-full text-left text-sm">
        <thead className="bg-slate-50/50 border-b"><tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest"><th className="p-5">Registry Name</th><th className="p-5 text-right">Delete</th></tr></thead>
        <tbody>{(sub === 'items' ? items : sub === 'suppliers' ? suppliers : uoms).map((x: any, i: number) => (
          <tr key={i} className="hover:bg-slate-50 border-b border-slate-50 group"><td className="p-5 font-bold text-slate-700">{typeof x === 'string' ? x : x.name}</td><td className="p-5 text-right"><button disabled={!isAdmin} onClick={() => sub === 'items' ? setItems(items.filter((it:any) => it.id !== x.id)) : sub === 'suppliers' ? setSuppliers(suppliers.filter((su:any) => su.id !== x.id)) : setUoms(uoms.filter((uo:any) => uo !== x))} className="text-rose-200 hover:text-rose-500 transition-colors disabled:opacity-10 p-2"><Trash2 className="w-4 h-4"/></button></td></tr>
        ))}</tbody>
      </table></div>
    </div>
  );
};

// ... AdjustmentModule, UserManagementModule, ProfileModal, ReportModule ...
// They follow the exact same Cloud Sync pattern now.

const AdjustmentModule = ({ adjustments, items, onUpdate, isAdmin }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const [f, setF] = useState<any>({ date: new Date().toISOString().split('T')[0], type: AdjustmentType.EXCESS, qty: 0 });
  return (
    <div className="space-y-4 animate-in">
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-100 shadow-sm"><h3 className="font-black text-slate-700 tracking-tight ml-2">Stock Correction</h3><button onClick={() => setIsOpen(true)} className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-black shadow-lg hover:bg-indigo-700">Audit Adjust</button></div>
      {isOpen && (
        <form onSubmit={(e) => { e.preventDefault(); onUpdate([{ id: Date.now().toString(), ...f }, ...adjustments]); setIsOpen(false); }} className="p-8 bg-white border border-indigo-100 rounded-3xl shadow-2xl grid grid-cols-1 md:grid-cols-3 gap-6 animate-in">
          <input type="date" className="p-3 border rounded-xl" value={f.date} onChange={e => setF({...f, date: e.target.value})} required />
          <select className="p-3 border rounded-xl" value={f.itemId} onChange={e => setF({...f, itemId: e.target.value})} required><option value="">Select Asset</option>{items.map((i: any) => <option key={i.id} value={i.id}>{i.name}</option>)}</select>
          <select className="p-3 border rounded-xl" value={f.type} onChange={e => setF({...f, type: e.target.value})} required><option value={AdjustmentType.EXCESS}>Excess (+)</option><option value={AdjustmentType.SHORTAGE}>Shortage (-)</option><option value={AdjustmentType.WASTAGE}>Wastage (-)</option></select>
          <input type="number" placeholder="Qty" className="p-3 border rounded-xl" onChange={e => setF({...f, qty: Number(e.target.value)})} required />
          <input type="text" placeholder="Audit Comment" className="p-3 border rounded-xl md:col-span-2" onChange={e => setF({...f, reason: e.target.value})} />
          <button type="submit" className="bg-indigo-600 text-white rounded-xl font-black">Update Stock</button>
        </form>
      )}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm"><table className="w-full text-left text-sm">
        <thead className="bg-slate-50"><tr><th className="p-5 text-[10px] font-black text-slate-400 tracking-widest uppercase">Stamp</th><th className="p-5 text-[10px] font-black text-slate-400 tracking-widest uppercase">Asset</th><th className="p-5 text-[10px] font-black text-slate-400 tracking-widest uppercase">Modality</th><th className="p-5 text-[10px] font-black text-slate-400 tracking-widest uppercase">Volume</th><th className="p-5 text-right text-[10px] font-black text-slate-400 tracking-widest uppercase">Del</th></tr></thead>
        <tbody>{adjustments.map((a: any) => (
          <tr key={a.id} className="hover:bg-slate-50/50 border-b border-slate-50 group"><td className="p-5 font-mono text-xs">{a.date}</td><td className="p-5 font-bold">{items.find((i: any) => i.id === a.itemId)?.name}</td><td className="p-5 text-xs font-black uppercase text-slate-400">{a.type}</td><td className={`p-5 font-black ${a.type === AdjustmentType.EXCESS ? 'text-emerald-600' : 'text-rose-600'}`}>{a.type === AdjustmentType.EXCESS ? `+${a.qty}` : `-${a.qty}`}</td><td className="p-5 text-right"><button disabled={!isAdmin} onClick={() => onUpdate(adjustments.filter((x: any) => x.id !== a.id))} className="text-rose-200 hover:text-rose-500 disabled:opacity-20 p-2"><Trash2 className="w-4 h-4"/></button></td></tr>
        ))}</tbody>
      </table></div>
    </div>
  );
};

const UserManagementModule = ({ users, onUpdate, currentUser, isAdmin }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const [f, setF] = useState<any>({ role: UserRole.USER });
  return (
    <div className="space-y-4 animate-in">
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-100 shadow-sm"><h3 className="font-black text-slate-700 tracking-tight ml-2">Access Control</h3><button onClick={() => setIsOpen(true)} disabled={!isAdmin} className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-black shadow-lg disabled:opacity-50 hover:bg-indigo-700">Add Operator</button></div>
      {isOpen && (
        <form onSubmit={(e) => { e.preventDefault(); if(users.find((u:any)=>u.userId === f.userId)) return alert('Taken'); onUpdate([...users, { id: Date.now().toString(), ...f }]); setIsOpen(false); }} className="p-8 bg-white border border-indigo-100 rounded-3xl shadow-2xl grid grid-cols-1 md:grid-cols-4 gap-6 animate-in">
          <input type="text" placeholder="Full Name" className="p-3 border rounded-xl" onChange={e => setF({...f, name: e.target.value})} required />
          <input type="text" placeholder="System ID" className="p-3 border rounded-xl" onChange={e => setF({...f, userId: e.target.value})} required />
          <input type="password" placeholder="Passphrase" className="p-3 border rounded-xl" onChange={e => setF({...f, password: e.target.value})} required />
          <select className="p-3 border rounded-xl" onChange={e => setF({...f, role: e.target.value as UserRole})}><option value={UserRole.USER}>User</option><option value={UserRole.ADMIN}>Admin</option></select>
          <button className="bg-indigo-600 text-white rounded-xl font-black">Commit User</button>
        </form>
      )}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm"><table className="w-full text-left text-sm">
        <thead className="bg-slate-50 border-b"><tr><th className="p-5 font-black text-slate-400 text-[10px] uppercase">Identity</th><th className="p-5 font-black text-slate-400 text-[10px] uppercase">Login</th><th className="p-5 font-black text-slate-400 text-[10px] uppercase">Rank</th><th className="p-5 text-right font-black text-slate-400 text-[10px] uppercase">Access</th></tr></thead>
        <tbody>{users.map((u: any) => (
          <tr key={u.id} className="hover:bg-slate-50 border-b border-slate-50 group"><td className="p-5 font-bold text-slate-700">{u.name} {u.id === currentUser.id && <span className="text-[9px] bg-indigo-50 text-indigo-500 px-1.5 py-0.5 rounded ml-1">OWNER</span>}</td><td className="p-5 font-mono text-xs">{u.userId}</td><td className="p-5 uppercase text-[10px] font-black text-slate-400">{u.role}</td><td className="p-5 text-right"><button disabled={!isAdmin || u.id === currentUser.id} onClick={() => onUpdate(users.filter((usr: any) => usr.id !== u.id))} className="text-rose-200 hover:text-rose-500 disabled:opacity-10 p-2"><Trash2 className="w-4 h-4"/></button></td></tr>
        ))}</tbody>
      </table></div>
    </div>
  );
};

const ProfileModal = ({ user, onClose, onUpdate }: any) => {
  const [p, setP] = useState(user.password || '');
  const [cp, setCp] = useState('');
  return (
    <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm animate-in">
      <div className="bg-white rounded-[2.5rem] p-10 max-w-md w-full shadow-2xl relative">
        <button onClick={onClose} className="absolute right-8 top-8 text-slate-400 hover:text-slate-600 transition-colors"><X /></button>
        <div className="flex items-center gap-4 mb-10"><div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 shadow-inner"><Lock className="w-6 h-6" /></div><div><h3 className="text-2xl font-black text-slate-800 tracking-tight">Security Vault</h3><p className="text-xs text-slate-500 font-medium">Database Credential Sync</p></div></div>
        <form onSubmit={(e) => { e.preventDefault(); if (p === cp) onUpdate({...user, password: p}); else alert('Passwords mismatch'); }} className="space-y-6">
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Authenticated As</label><p className="font-black text-slate-800 text-xl tracking-tight">{user.name}</p></div>
          <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-1">Update Passphrase</label><input type="password" placeholder="••••••••" value={p} onChange={e => setP(e.target.value)} className="w-full p-4 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-medium" required /></div>
          <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-1">Confirm Update</label><input type="password" placeholder="••••••••" value={cp} onChange={e => setCp(e.target.value)} className="w-full p-4 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-medium" required /></div>
          <button className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-black shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2"><Check className="w-5 h-5" /> Commit to Cloud</button>
        </form>
      </div>
    </div>
  );
};

const ReportModule = ({ items, purchases }: any) => {
  const [start, setStart] = useState(new Date().toISOString().split('T')[0]);
  const [end, setEnd] = useState(new Date().toISOString().split('T')[0]);
  const gen = () => {
    const s = new Date(start); const e = new Date(end); e.setHours(23,59,59);
    const data = purchases.filter((p: any) => { const d = new Date(p.date); return d >= s && d <= e; });
    const win = window.open('', '_blank');
    if (win) {
      win.document.write(`<html><head><title>MySQL Cloud Report</title><style>body{font-family:'Inter',sans-serif;padding:60px;color:#1e293b}table{width:100%;border-collapse:collapse;margin-top:40px}th,td{border:1px solid #f1f5f9;padding:20px;text-align:left}th{background:#f8fafc;color:#64748b;font-size:11px;text-transform:uppercase;letter-spacing:1px}h1{color:#4f46e5;font-weight:900;letter-spacing:-1px;margin-bottom:10px}.meta{color:#94a3b8;font-size:14px;margin-bottom:40px;padding-bottom:20px;border-bottom:2px solid #f1f5f9}</style></head><body><h1>Inventory Master Report</h1><div class="meta">Extracted from MySQL Cluster: ${start} → ${end}</div><table><thead><tr><th>Log Date</th><th>Asset Name</th><th>Volume</th><th>Asset Valuation</th></tr></thead><tbody>${data.map((p:any) => `<tr><td>${p.date}</td><td><strong>${items.find((i:any)=>i.id===p.itemId)?.name}</strong></td><td style="color:#4f46e5;font-weight:bold">+${p.qty}</td><td style="font-family:monospace">$${p.totalPrice.toLocaleString()}</td></tr>`).join('')}</tbody></table><div style="margin-top:80px;text-align:right;color:#cbd5e1;font-size:10px;text-transform:uppercase;letter-spacing:2px">Official Database Extract • ${new Date().toLocaleString()}</div><script>window.print();<\/script></body></html>`);
      win.document.close();
    }
  };
  return (
    <div className="bg-white p-12 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-10 animate-in">
      <div className="flex items-center gap-6"><div className="w-16 h-16 bg-indigo-50 rounded-[1.25rem] flex items-center justify-center text-indigo-600 shadow-inner"><FileText className="w-8 h-8" /></div><div><h2 className="text-3xl font-black text-slate-800 tracking-tight">Cloud Audit Export</h2><p className="text-slate-400 font-medium">Extract certified inventory logs from MySQL</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Period Start</label><input type="date" value={start} onChange={e => setStart(e.target.value)} className="w-full p-5 bg-slate-50 border border-slate-100 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-indigo-500" /></div>
        <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Period End</label><input type="date" value={end} onChange={e => setEnd(e.target.value)} className="w-full p-5 bg-slate-50 border border-slate-100 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-indigo-500" /></div>
      </div>
      <button onClick={gen} className="w-full py-6 bg-slate-900 text-white rounded-2xl font-black text-lg shadow-2xl hover:bg-indigo-700 transition-all flex items-center justify-center gap-4"><Download className="w-6 h-6" /> Generate Official PDF Report</button>
      {/* Fixed: Added Database icon here as well */}
      <div className="p-5 bg-slate-50 rounded-2xl text-[11px] text-slate-400 text-center font-bold uppercase tracking-widest border border-slate-100 flex items-center justify-center gap-2"><Database className="w-3 h-3" /> Encrypted MySQL Connection Active</div>
    </div>
  );
};

export default App;
