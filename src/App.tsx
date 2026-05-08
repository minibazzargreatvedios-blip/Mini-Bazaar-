import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, Store, Ticket, Download, Sparkles, User, Phone, Lock, ChevronRight, ArrowLeft } from 'lucide-react';
import confetti from 'canvas-confetti';
import { toPng } from 'html-to-image';
import { ScratchCard } from './components/ScratchCard.tsx';
import { db } from './lib/firebase.ts';
import { collection, addDoc, serverTimestamp, getDocs, query, where, updateDoc, doc } from 'firebase/firestore';
import { StaffPanel } from './components/StaffPanel.tsx';

export default function App() {
  const [discount, setDiscount] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [isClaimed, setIsClaimed] = useState(false);
  
  // Customer details
  const [customerName, setCustomerName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isReturning, setIsReturning] = useState(false);
  const [checkingReturn, setCheckingReturn] = useState(false);
  const [currentClaimId, setCurrentClaimId] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  
  // Staff Panel state
  const [isStaff, setIsStaff] = useState(false);
  const [showStaffLogin, setShowStaffLogin] = useState(false);
  const [staffPassword, setStaffPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const couponRef = useRef<HTMLDivElement>(null);

  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + 15);
  const formattedExpiry = expiryDate.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  useEffect(() => {
    const options = [5, 10, 15];
    const chosen = options[Math.floor(Math.random() * options.length)];
    setDiscount(chosen);
  }, []);

  const handleComplete = () => {
    setRevealed(true);
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#D4AF37', '#800000', '#F5F2ED']
    });
  };

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !phoneNumber) return;
    
    setIsClaiming(true);
    try {
      if (isReturning && currentClaimId) {
        // Update existing record for returning customer
        await updateDoc(doc(db, 'coupon_claims', currentClaimId), {
          discountPercent: discount,
          expiryDate: formattedExpiry,
          claimedAt: serverTimestamp(),
          canScratch: false // Reset flag
        });
      } else {
        // Create new record
        await addDoc(collection(db, 'coupon_claims'), {
          customerName,
          phoneNumber,
          discountPercent: discount,
          expiryDate: formattedExpiry,
          claimedAt: serverTimestamp(),
          canScratch: false
        });
      }
      setIsClaimed(true);
      confetti({
        particleCount: 50,
        spread: 40,
        origin: { y: 0.8 }
      });
    } catch (err) {
      console.error("Error claiming coupon:", err);
      alert("Failed to save claim. Please check your internet connection.");
    } finally {
      setIsClaiming(false);
    }
  };

  const checkReturningCustomer = async () => {
    if (!phoneNumber) return;
    setCheckingReturn(true);
    try {
      const q = query(collection(db, 'coupon_claims'), where('phoneNumber', '==', phoneNumber));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const claimData = querySnapshot.docs[0].data();
        if (claimData.canScratch) {
          setCustomerName(claimData.customerName);
          setCurrentClaimId(querySnapshot.docs[0].id);
          setIsReturning(true);
          setRevealed(false);
          setIsClaimed(false);
          setResetKey(prev => prev + 1);
          // New discount for new scratch
          const options = [5, 10, 15];
          setDiscount(options[Math.floor(Math.random() * options.length)]);
          alert(`Welcome back ${claimData.customerName}! You are eligible for a new coupon.`);
        } else {
          alert("You have already claimed a coupon. Please wait for staff to regenerate it after your next purchase.");
        }
      } else {
        alert("No record found with this phone number. Please scratch and claim as a new customer.");
      }
    } catch (err) {
      console.error("Error checking customer:", err);
    } finally {
      setCheckingReturn(false);
    }
  };

  const handleDownload = async () => {
    if (!couponRef.current) return;
    setIsDownloading(true);
    try {
      const dataUrl = await toPng(couponRef.current, {
        cacheBust: true,
        backgroundColor: '#fff',
        quality: 1,
        pixelRatio: 2,
      });
      const link = document.createElement('a');
      link.download = `minibazaar-coupon-${discount}percent.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('oops, something went wrong!', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleStaffLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (staffPassword === 'MINIBAZAAR5*40') {
      setIsStaff(true);
      setShowStaffLogin(false);
      setStaffPassword('');
      setLoginError('');
    } else {
      setLoginError('Incorrect password');
    }
  };

  if (isStaff) {
    return <StaffPanel onLogout={() => setIsStaff(false)} />;
  }

  return (
    <div className="min-h-screen textile-pattern flex flex-col items-center justify-center p-4 md:p-8 font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg bg-white shadow-2xl rounded-3xl overflow-hidden border-4 border-gold relative"
      >
        {/* Banner Section */}
        <div className="bg-maroon p-6 text-center border-b-2 border-gold relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
             {[...Array(6)].map((_, i) => (
               <div key={i} className="absolute border border-gold rounded-full w-40 h-40" style={{ top: i * 20, left: i * 30 }} />
             ))}
          </div>
          
          <div className="flex items-center justify-center gap-2 mb-2">
            <Store className="text-gold" size={24} />
            <h1 className="font-display text-2xl md:text-3xl text-gold font-bold tracking-tight">
              Mini Bazaar
            </h1>
          </div>
          <p className="text-silk/80 text-sm md:text-base font-medium uppercase tracking-[0.2em]">
            Textile Showroom Mysore
          </p>
        </div>

        {/* Content Section */}
        <div className="p-8 space-y-6 text-center flex flex-col items-center">
          {!isClaimed ? (
            <div className="space-y-6 w-full flex flex-col items-center">
              <div className="space-y-3">
                <h2 className="text-stone-800 text-xl font-semibold">
                  Thank you for shopping for ₹5,500!
                </h2>
                <p className="text-stone-600 text-sm leading-relaxed max-w-sm mx-auto">
                  Scratch the card below to reveal your surprise discount for your next visit!
                </p>
              </div>

              {/* Scratch Card Area */}
              <div className="relative p-2 bg-gradient-to-br from-gold/40 to-transparent rounded-2xl shadow-xl">
                 <div key={`${revealed ? 'revealed' : 'hidden'}-${resetKey}`}>
                   {!revealed && (
                     <ScratchCard 
                       key={resetKey}                       width={300} 
                       height={160} 
                       finishPercent={65}
                       onComplete={handleComplete}
                     >
                       <div className="flex flex-col items-center justify-center p-4 bg-white w-full h-full">
                         <span className="text-stone-400 text-[10px] uppercase tracking-[0.3em] mb-1 font-bold">Special Discount</span>
                         <div className="flex items-baseline text-maroon">
                           <span className="text-6xl font-display font-black leading-none">{discount}</span>
                           <span className="text-3xl font-display font-bold">%</span>
                         </div>
                         <span className="text-stone-800 font-bold mt-2 tracking-tight text-sm">OFF YOUR NEXT PURCHASE</span>
                       </div>
                     </ScratchCard>
                   )}
                   {revealed && (
                     <div className="w-[300px] h-[160px] flex flex-col items-center justify-center p-4 bg-white rounded-lg border-2 border-dashed border-gold/30">
                        <span className="text-stone-400 text-[10px] uppercase tracking-[0.3em] mb-1 font-bold">Special Discount</span>
                        <div className="flex items-baseline text-maroon">
                           <span className="text-6xl font-display font-black leading-none">{discount}</span>
                           <span className="text-3xl font-display font-bold">%</span>
                        </div>
                        <span className="text-stone-800 font-bold mt-2 tracking-tight text-sm">OFF YOUR NEXT PURCHASE</span>
                     </div>
                   )}
                 </div>
              </div>

              {/* Customer Verification Form */}
              <AnimatePresence>
                {revealed && (
                  <motion.form 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    onSubmit={handleClaim}
                    className="w-full space-y-4 pt-4 border-t border-stone-100"
                  >
                    <div className="text-left space-y-4">
                      <p className="text-xs font-bold text-stone-500 uppercase tracking-widest text-center">Verification Details</p>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={16} />
                        <input 
                          required
                          type="text"
                          placeholder="Your Full Name"
                          className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-maroon focus:border-transparent outline-none transition-all font-medium"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                        />
                      </div>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={16} />
                        <input 
                          required
                          type="tel"
                          placeholder="Your Phone Number"
                          className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-maroon focus:border-transparent outline-none transition-all font-medium"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                        />
                      </div>
                    </div>

                    <button 
                      type="submit"
                      disabled={isClaiming}
                      className="w-full bg-stone-900 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-3 shadow-lg hover:bg-maroon transition-all active:scale-95 disabled:opacity-50"
                    >
                      {isClaiming ? 'VERIFYING...' : 'CLAIM & ACTIVATE COUPON'}
                      {!isClaiming && <ChevronRight size={18} />}
                    </button>
                    
                    <p className="text-[10px] text-stone-400">Claim your discount to unlock the download</p>
                  </motion.form>
                )}
              </AnimatePresence>

              {!revealed ? (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center gap-4 w-full"
                >
                  <div className="flex flex-col items-center gap-3">
                    <div className="flex items-center gap-2 text-stone-400 text-xs font-bold uppercase tracking-widest animate-pulse">
                       <Ticket size={14} className="text-gold" />
                       <span>Scratch to reveal discount</span>
                    </div>
                    <div className="h-1 w-12 bg-gold/20 rounded-full" />
                  </div>

                  <div className="w-full pt-4 border-t border-stone-100 flex flex-col gap-3">
                      <p className="text-[10px] text-stone-400 uppercase font-bold tracking-[0.2em]">Returning Customer?</p>
                      <div className="flex gap-2">
                        <input 
                          type="tel"
                          placeholder="Enter Phone Number"
                          className="flex-1 px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs outline-none focus:ring-1 focus:ring-maroon"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                        />
                        <button 
                          onClick={checkReturningCustomer}
                          disabled={checkingReturn || !phoneNumber}
                          className="bg-stone-900 text-white px-4 py-2 rounded-xl text-[10px] font-bold hover:bg-maroon transition-all disabled:opacity-50"
                        >
                          {checkingReturn ? 'CHECKING...' : 'RE-VERIFY'}
                        </button>
                      </div>
                  </div>
                </motion.div>
              ) : null}
            </div>
          ) : (
            <div className="space-y-8 w-full flex flex-col items-center py-4">
              <div className="bg-green-50 text-green-700 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest flex items-center gap-2">
                <Sparkles size={14} /> Claimed Successfully
              </div>

              {/* The Downloadable Coupon Area */}
              <div 
                ref={couponRef}
                className="bg-white p-6 border-2 border-stone-200 rounded-3xl shadow-xl w-full max-w-[340px] text-center space-y-6"
              >
                <div className="space-y-1">
                   <h3 className="font-display text-xl text-maroon font-bold">Mini Bazaar</h3>
                   <p className="text-[10px] text-stone-400 uppercase tracking-widest font-bold">Textile Showroom Mysore</p>
                </div>

                <div className="py-6 bg-maroon/5 border-2 border-dashed border-maroon/20 rounded-2xl space-y-2">
                   <span className="text-stone-400 text-[10px] uppercase tracking-[0.2em] font-bold">Verified Coupon</span>
                   <div className="flex items-baseline justify-center text-maroon">
                     <span className="text-7xl font-display font-black leading-none">{discount}</span>
                     <span className="text-4xl font-display font-bold">%</span>
                   </div>
                   <p className="text-stone-800 font-bold tracking-tight text-sm uppercase">Off Next Purchase</p>
                </div>

                <div className="text-left space-y-3 bg-stone-50 p-4 rounded-xl border border-stone-100">
                   <div className="flex justify-between items-center text-[11px]">
                      <span className="text-stone-400 font-bold uppercase">Customer</span>
                      <span className="text-stone-800 font-bold uppercase tracking-tight">{customerName}</span>
                   </div>
                   <div className="flex justify-between items-center text-[11px]">
                      <span className="text-stone-400 font-bold uppercase">Phone</span>
                      <span className="text-stone-800 font-bold uppercase tracking-tight">{phoneNumber}</span>
                   </div>
                   <div className="flex justify-between items-center text-[11px] pt-2 border-t border-stone-200">
                      <span className="text-stone-400 font-bold uppercase">Valid Until</span>
                      <span className="text-maroon font-bold uppercase tracking-tight">{formattedExpiry}</span>
                   </div>
                </div>
                
                <p className="text-[10px] text-stone-400 leading-tight">
                  Present this coupon code on your next visit to Mini Bazaar Mysore Textile Showroom.
                </p>
              </div>

              <button 
                onClick={handleDownload}
                disabled={isDownloading}
                className="w-full bg-maroon text-gold font-bold py-5 rounded-2xl flex items-center justify-center gap-3 shadow-lg hover:bg-stone-900 transition-all active:scale-95 disabled:opacity-50 mt-4"
              >
                <Download size={22} />
                {isDownloading ? 'GENERATING...' : 'DOWNLOAD COUPON'}
              </button>
              
              <button 
                onClick={() => setIsClaimed(false)}
                className="text-stone-400 hover:text-maroon transition-colors text-xs font-bold uppercase tracking-widest flex items-center gap-2"
              >
                <ArrowLeft size={14} /> Back
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-stone-50 p-4 border-t border-stone-100 flex items-center justify-between">
           <button 
             onClick={() => setShowStaffLogin(true)}
             className="text-[10px] text-stone-300 hover:text-stone-500 transition-colors font-bold uppercase tracking-widest flex items-center gap-1"
           >
             <Lock size={10} /> Staff
           </button>
           <p className="text-[10px] text-stone-400 font-medium uppercase tracking-widest">
            Textile Showroom Mysore
          </p>
        </div>

        {/* Staff Login Modal */}
        <AnimatePresence>
          {showStaffLogin && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-white/95 backdrop-blur-sm flex items-center justify-center p-8"
            >
              <div className="w-full space-y-6 text-center">
                <div className="mx-auto w-16 h-16 bg-maroon/10 rounded-full flex items-center justify-center text-maroon mb-2">
                  <Lock size={32} />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display text-2xl font-bold text-stone-900">Staff Secure Area</h3>
                  <p className="text-stone-500 text-sm">Enter password to view customer claims</p>
                </div>
                
                <form onSubmit={handleStaffLogin} className="space-y-4">
                  <input 
                    type="password"
                    placeholder="Staff Password"
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl text-center text-lg focus:ring-2 focus:ring-maroon outline-none transition-all"
                    value={staffPassword}
                    onChange={(e) => setStaffPassword(e.target.value)}
                    autoFocus
                  />
                  {loginError && <p className="text-xs text-red-500 font-bold">{loginError}</p>}
                  
                  <div className="flex gap-3">
                    <button 
                      type="button"
                      onClick={() => {
                        setShowStaffLogin(false);
                        setLoginError('');
                        setStaffPassword('');
                      }}
                      className="flex-1 px-4 py-3 border border-stone-200 rounded-xl text-stone-500 font-bold text-sm"
                    >
                      CANCEL
                    </button>
                    <button 
                      type="submit"
                      className="flex-1 px-4 py-3 bg-maroon text-gold rounded-xl font-bold text-sm shadow-lg"
                    >
                      LOGIN
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
      
      <div className="mt-8">
        <p className="text-[10px] font-bold text-stone-400 uppercase tracking-[0.3em] opacity-60">
           Est. 1981 • Mini Bazaar
        </p>
      </div>
    </div>
  );
}
