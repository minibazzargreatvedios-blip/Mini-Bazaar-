import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, Timestamp, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase.ts';
import { Search, LogOut, ChevronLeft, Calendar, User, Phone, Tag, RefreshCcw, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const StaffPanel = ({ onLogout }: { onLogout: () => void }) => {
  const [claims, setClaims] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'coupon_claims'), orderBy('claimedAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        claimedAt: (doc.data().claimedAt as Timestamp).toDate()
      }));
      setClaims(data);
      setLoading(loading && false);
    }, (error) => {
        console.error("Firestore Error: ", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleRegenerate = async (claimId: string) => {
    try {
      await updateDoc(doc(db, 'coupon_claims', claimId), {
        canScratch: true,
        lastRegenAt: serverTimestamp()
      });
      alert("Coupon regenerated! The customer can now scratch a new coupon by entering their phone number on the home page.");
    } catch (err) {
      console.error("Error regenerating coupon:", err);
      alert("Failed to regenerate coupon.");
    }
  };

  const filteredClaims = claims.filter(claim => 
    claim.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    claim.phoneNumber.includes(searchTerm)
  );

  return (
    <div className="min-h-screen bg-stone-50 p-4 md:p-8">
      <header className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-display font-bold text-stone-900">Staff Dashboard</h1>
          <p className="text-stone-500 text-sm">Review customer coupon claims</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
            <input 
              type="text"
              placeholder="Search by name or phone..."
              className="pl-10 pr-4 py-2 bg-white border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-maroon outline-none w-full md:w-64"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            onClick={onLogout}
            className="flex items-center gap-2 bg-white border border-stone-200 px-4 py-2 rounded-xl text-stone-600 hover:text-maroon transition-colors text-sm font-semibold"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto">
        {loading ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-maroon"></div>
          </div>
        ) : filteredClaims.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {filteredClaims.map((claim) => (
                <motion.div 
                  key={claim.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex flex-col items-end gap-1">
                      <div className="bg-maroon/5 text-maroon font-display font-bold px-3 py-1 rounded-lg text-lg">
                        {claim.discountPercent}% OFF
                      </div>
                      {claim.canScratch && (
                        <div className="flex items-center gap-1 text-[9px] text-green-600 font-bold uppercase tracking-tighter">
                          <CheckCircle2 size={10} /> Ready for regen
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-stone-50 rounded-full text-stone-400">
                        <User size={16} />
                      </div>
                      <p className="font-bold text-stone-900">{claim.customerName}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-stone-50 rounded-full text-stone-400">
                        <Phone size={16} />
                      </div>
                      <p className="text-stone-600 font-medium">{claim.phoneNumber}</p>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-stone-100 flex flex-col gap-3">
                    <div className="flex items-center justify-between text-[10px]">
                       <span className="text-stone-400 font-bold uppercase">Expires On</span>
                       <span className="text-maroon font-bold">{claim.expiryDate}</span>
                    </div>
                    
                    <button 
                      onClick={() => handleRegenerate(claim.id)}
                      disabled={claim.canScratch}
                      className={`w-full py-2 rounded-xl flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                        claim.canScratch 
                          ? 'bg-stone-100 text-stone-400 cursor-not-allowed' 
                          : 'bg-stone-900 text-white hover:bg-maroon'
                      }`}
                    >
                      <RefreshCcw size={14} className={claim.canScratch ? '' : 'animate-spin-slow'} />
                      {claim.canScratch ? 'REGENERATED' : 'REGENERATE COUPON'}
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="text-center py-20">
            <p className="text-stone-400 font-medium">No results found matching your search.</p>
          </div>
        )}
      </main>
    </div>
  );
};
