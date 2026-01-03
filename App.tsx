
import React, { useState, useEffect, useRef } from 'react';
import { auth, db } from './services/firebase';
import firebase from 'firebase/compat/app';
import { 
  Shield, 
  LogOut, 
  User as UserIcon, 
  Store, 
  Search, 
  Plus,
  X,
  Tag,
  Image as ImageIcon,
  DollarSign,
  Package,
  MessageCircle,
  Send,
  MessageSquare,
  ArrowLeft,
  Star,
  Clock,
  Settings,
  Key,
  Mail,
  CheckCircle2,
  AlertCircle,
  MoreVertical,
  ChevronLeft,
  Upload,
  FileWarning,
  Minus,
  Circle,
  Briefcase,
  MapPin,
  Camera,
  Flag,
  AlertTriangle,
  Info,
  Award,
  ThumbsUp,
  HelpCircle
} from 'lucide-react';

// Initial Sample Data
const INITIAL_CATEGORIES = [
  {
    category: "Electronics",
    items: [
      { id: 's1', name: "Pro Smartphone X", price: "25,000 BDT", image: "https://images.unsplash.com/photo-1598327773204-c3e6af636086?w=500&q=80", rating: 4.8, reviewsCount: 120, sellerId: 'system_1', sellerName: 'TechHub', description: 'The ultimate smartphone experience with high-end camera features and long battery life.' },
      { id: 's2', name: "Wireless Noise Cancelling Buds", price: "2,500 BDT", image: "https://images.unsplash.com/photo-1572569028738-411a78531dad?w=500&q=80", rating: 4.5, reviewsCount: 85, sellerId: 'system_2', sellerName: 'AudioPros', description: 'Crystal clear audio with industry-leading noise cancellation technology.' },
    ]
  }
];

const MAX_FILE_SIZE = 1024 * 1024; // 1MB

const REPORT_REASONS = [
  "Inappropriate content",
  "Fraudulent listing",
  "Incorrect category",
  "Spam or misleading",
  "Prohibited item",
  "Other"
];

export default function App() {
  const [user, setUser] = useState<firebase.User | null>(null);
  const [userName, setUserName] = useState('');
  const [userOccupation, setUserOccupation] = useState('');
  const [userAddress, setUserAddress] = useState('');
  const [userPhoto, setUserPhoto] = useState<string | null>(null);
  const [view, setView] = useState<'marketplace' | 'auth' | 'settings'>('auth');
  
  // Auth State
  const [isRegistering, setIsRegistering] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Settings State
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [editName, setEditName] = useState('');
  const [editOccupation, setEditOccupation] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editPhotoPreview, setEditPhotoPreview] = useState<string | null>(null);

  // Marketplace & Product State
  const [userProducts, setUserProducts] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState('');
  const [newProduct, setNewProduct] = useState({
    name: '',
    category: 'Electronics',
    price: '',
    imageUrl: '',
    description: ''
  });

  // Detail & Review State
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [reviews, setReviews] = useState<any[]>([]);
  const [newRating, setNewRating] = useState(5);
  const [newReviewComment, setNewReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Public Comments (Q&A) State
  const [comments, setComments] = useState<any[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  // Seller Reputation State
  const [sellerReviews, setSellerReviews] = useState<any[]>([]);
  const [activeDetailTab, setActiveDetailTab] = useState<'product' | 'seller'>('product');
  const [newSellerRating, setNewSellerRating] = useState(5);
  const [newSellerReviewComment, setNewSellerReviewComment] = useState('');
  const [isSubmittingSellerReview, setIsSubmittingSellerReview] = useState(false);

  // Report State
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportingProduct, setReportingProduct] = useState<any>(null);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [showReportConfirmStep, setShowReportConfirmStep] = useState(false);

  // Chat State
  const [isChatWidgetOpen, setIsChatWidgetOpen] = useState(false);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [lastReadMap, setLastReadMap] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('market_chat_read_status');
    return saved ? JSON.parse(saved) : {};
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Common State
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Derived State
  const unreadCount = conversations.filter(conv => {
    const lastUpdate = conv.lastUpdate?.seconds ? conv.lastUpdate.seconds * 1000 : 0;
    const lastRead = lastReadMap[conv.id] || 0;
    return lastUpdate > lastRead;
  }).length;

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const doc = await db.collection('sellers').doc(currentUser.uid).get();
        if (doc.exists) {
          const data = doc.data();
          setUserName(data?.name || '');
          setUserOccupation(data?.occupation || '');
          setUserAddress(data?.address || '');
          setUserPhoto(data?.profilePhoto || null);
          
          setEditName(data?.name || '');
          setEditOccupation(data?.occupation || '');
          setEditAddress(data?.address || '');
          setEditPhotoPreview(data?.profilePhoto || null);
        } else if (currentUser.displayName) {
          setUserName(currentUser.displayName);
          setEditName(currentUser.displayName);
        }
        fetchUserProducts();
        listenToConversations(currentUser.uid);
        setView('marketplace');
      } else {
        setView('auth');
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (activeChatId) {
      const unsubscribe = db.collection('messages')
        .where('chatId', '==', activeChatId)
        .onSnapshot(snapshot => {
          const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          data.sort((a: any, b: any) => {
            const tA = a.timestamp?.seconds || Date.now() / 1000;
            const tB = b.timestamp?.seconds || Date.now() / 1000;
            return tA - tB;
          });
          setMessages(data);
          scrollToBottom();
          markAsRead(activeChatId);
        }, (err) => {
          console.error("Messages snapshot error:", err);
        });
      return () => unsubscribe();
    }
  }, [activeChatId]);

  // Listen for reviews, comments, and seller info
  useEffect(() => {
    if (selectedProduct && isDetailModalOpen) {
      const unsubProductReviews = db.collection('reviews')
        .where('productId', '==', selectedProduct.id)
        .orderBy('timestamp', 'desc')
        .onSnapshot(snapshot => {
          setReviews(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        });

      const unsubProductComments = db.collection('productComments')
        .where('productId', '==', selectedProduct.id)
        .orderBy('timestamp', 'desc')
        .onSnapshot(snapshot => {
          setComments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        });

      const unsubSellerReviews = db.collection('sellerReviews')
        .where('sellerId', '==', selectedProduct.sellerId)
        .orderBy('timestamp', 'desc')
        .onSnapshot(snapshot => {
          setSellerReviews(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        });

      return () => {
        unsubProductReviews();
        unsubProductComments();
        unsubSellerReviews();
      };
    }
  }, [selectedProduct, isDetailModalOpen]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const listenToConversations = (userId: string) => {
    db.collection('chats')
      .where('participants', 'array-contains', userId)
      .onSnapshot(snapshot => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        data.sort((a: any, b: any) => {
          const tA = a.lastUpdate?.seconds || 0;
          const tB = b.lastUpdate?.seconds || 0;
          return tB - tA;
        });
        setConversations(data);
      }, (err) => {
        console.error("Conversations snapshot error:", err);
      });
  };

  const markAsRead = (chatId: string) => {
    const now = Date.now();
    setLastReadMap(prev => {
      const next = { ...prev, [chatId]: now };
      localStorage.setItem('market_chat_read_status', JSON.stringify(next));
      return next;
    });
  };

  const fetchUserProducts = async () => {
    try {
      const snapshot = await db.collection('products').orderBy('createdAt', 'desc').get();
      setUserProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) { console.error(err); }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setImageError('');
    if (file) {
      if (file.size > MAX_FILE_SIZE) {
        setImageError('Image exceeds 1MB limit.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProfilePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > MAX_FILE_SIZE) {
        setError('Profile photo exceeds 1MB limit.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const startChat = async (receiverId: string, receiverName: string, fromProduct?: string) => {
    if (!user) return;
    if (receiverId === user.uid) {
      setError("You can't chat with yourself!");
      return;
    }

    const chatId = [user.uid, receiverId].sort().join('_');
    const chatRef = db.collection('chats').doc(chatId);
    const chatDoc = await chatRef.get();

    if (!chatDoc.exists) {
      await chatRef.set({
        id: chatId,
        participants: [user.uid, receiverId],
        participantNames: { [user.uid]: userName, [receiverId]: receiverName },
        lastMessage: fromProduct ? `Interested in ${fromProduct}` : '',
        lastUpdate: firebase.firestore.FieldValue.serverTimestamp()
      });
      
      if (fromProduct) {
        await db.collection('messages').add({
          chatId: chatId,
          senderId: user.uid,
          senderName: userName,
          content: `Hi, I'm interested in your product: ${fromProduct}`,
          timestamp: firebase.firestore.FieldValue.serverTimestamp()
        });
      }
    }

    setActiveChatId(chatId);
    setIsChatWidgetOpen(true);
    markAsRead(chatId);
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChatId || !user) return;

    const msg = newMessage;
    setNewMessage('');

    await db.collection('messages').add({
      chatId: activeChatId,
      senderId: user.uid,
      senderName: userName,
      content: msg,
      timestamp: firebase.firestore.FieldValue.serverTimestamp()
    });

    await db.collection('chats').doc(activeChatId).update({
      lastMessage: msg,
      lastUpdate: firebase.firestore.FieldValue.serverTimestamp()
    });
    markAsRead(activeChatId);
    scrollToBottom();
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);
    try {
      if (isForgotPassword) {
        await auth.sendPasswordResetEmail(email);
        setSuccessMsg('Reset link sent to your email!');
        setIsForgotPassword(false);
      } else if (isRegistering) {
        if (password.length < 6) throw new Error("Password must be at least 6 characters.");
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const newUser = userCredential.user;
        if (newUser) {
          await newUser.updateProfile({ displayName: name });
          await db.collection("sellers").doc(newUser.uid).set({
            name: name, email, createdAt: new Date().toISOString(), status: 'Active'
          });
          setUserName(name);
          setEditName(name);
        }
      } else {
        await auth.signInWithEmailAndPassword(email, password);
      }
    } catch (err: any) {
      setError(err.message.replace('Firebase: ', ''));
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (!user) return;

    setLoading(true);
    try {
      await db.collection('sellers').doc(user.uid).update({
        name: editName,
        occupation: editOccupation,
        address: editAddress,
        profilePhoto: editPhotoPreview
      });
      
      setUserName(editName);
      setUserOccupation(editOccupation);
      setUserAddress(editAddress);
      setUserPhoto(editPhotoPreview);
      
      await user.updateProfile({ displayName: editName });

      setSuccessMsg("Profile updated successfully!");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (newPassword !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }
    if (newPassword.length < 6) {
      setError("Password should be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      await user?.updatePassword(newPassword);
      setSuccessMsg("Password updated successfully!");
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      if (err.code === 'auth/requires-recent-login') {
        setError("Please sign out and sign in again to change your password for security reasons.");
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imagePreview) {
      setImageError('Product image is required.');
      return;
    }
    setLoading(true);
    try {
      await db.collection('products').add({
        ...newProduct,
        imageUrl: imagePreview,
        sellerId: user?.uid,
        sellerName: userName,
        sellerPhoto: userPhoto,
        rating: 5.0,
        reviewsCount: 0,
        createdAt: new Date().toISOString(),
        price: `${newProduct.price} BDT`
      });
      setSuccessMsg('Product added successfully!');
      setTimeout(() => { 
        setSuccessMsg(''); 
        setIsModalOpen(false); 
        setImagePreview(null);
      }, 2000);
      setNewProduct({ name: '', category: 'Electronics', price: '', imageUrl: '', description: '' });
      fetchUserProducts();
    } catch (err: any) { 
      setError(err.message); 
    } finally { 
      setLoading(false); 
    }
  };

  const handleReportProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !reportingProduct) return;
    
    if (!showReportConfirmStep) {
      setShowReportConfirmStep(true);
      return;
    }

    setLoading(true);
    try {
      await db.collection('reports').add({
        productId: reportingProduct.id,
        productName: reportingProduct.name,
        sellerId: reportingProduct.sellerId,
        reporterId: user.uid,
        reporterName: userName,
        reason: reportReason,
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        status: 'pending'
      });
      
      setSuccessMsg('Report submitted. Thank you for keeping Live Market safe!');
      setShowReportConfirmStep(false);
      setTimeout(() => {
        setSuccessMsg('');
        setIsReportModalOpen(false);
        setReportingProduct(null);
      }, 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedProduct || !newReviewComment.trim()) return;

    setIsSubmittingReview(true);
    try {
      await db.collection('reviews').add({
        productId: selectedProduct.id,
        userId: user.uid,
        userName: userName,
        userPhoto: userPhoto,
        rating: newRating,
        comment: newReviewComment,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
      });

      setNewReviewComment('');
      setNewRating(5);
      setSuccessMsg('Review posted!');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: any) {
      console.error(err);
      setError('Failed to post review.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedProduct || !newCommentText.trim()) return;

    setIsSubmittingComment(true);
    try {
      await db.collection('productComments').add({
        productId: selectedProduct.id,
        userId: user.uid,
        userName: userName,
        userPhoto: userPhoto,
        text: newCommentText,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
      });

      setNewCommentText('');
      setSuccessMsg('Question posted to community!');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: any) {
      console.error(err);
      setError('Failed to post comment.');
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleSellerReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedProduct || !newSellerReviewComment.trim()) return;

    setIsSubmittingSellerReview(true);
    try {
      await db.collection('sellerReviews').add({
        sellerId: selectedProduct.sellerId,
        userId: user.uid,
        userName: userName,
        userPhoto: userPhoto,
        rating: newSellerRating,
        comment: newSellerReviewComment,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
      });

      setNewSellerReviewComment('');
      setNewSellerRating(5);
      setSuccessMsg('Seller review posted!');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: any) {
      console.error(err);
      setError('Failed to post seller review.');
    } finally {
      setIsSubmittingSellerReview(false);
    }
  };

  const handleLogout = () => {
    auth.signOut();
    setView('auth');
    setUserProducts([]);
    setIsChatWidgetOpen(false);
    setActiveChatId(null);
    setUserName('');
    setUserOccupation('');
    setUserAddress('');
    setUserPhoto(null);
  };

  const getDisplayCategories = () => {
    const combined = JSON.parse(JSON.stringify(INITIAL_CATEGORIES));
    userProducts.forEach(prod => {
      const catIdx = combined.findIndex((c: any) => c.category === prod.category);
      if (catIdx > -1) combined[catIdx].items = [prod, ...combined[catIdx].items];
      else combined.push({ category: prod.category, items: [prod] });
    });
    return combined;
  };

  const openProductDetail = (item: any) => {
    setSelectedProduct(item);
    setIsDetailModalOpen(true);
    setActiveDetailTab('product');
  };

  const calculateAverageRating = (reviewsArr: any[]) => {
    if (!reviewsArr.length) return 5.0;
    const sum = reviewsArr.reduce((acc, r) => acc + (r.rating || 0), 0);
    return (sum / reviewsArr.length).toFixed(1);
  };

  // --- Layout Helpers ---

  const renderNavbar = () => {
    return (
      <nav className="bg-white sticky top-0 z-40 shadow-sm border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('marketplace')}>
              <div className="bg-brand-600 p-1.5 rounded-lg rotate-3"><Store className="w-5 h-5 text-white" /></div>
              <span className="font-bold text-xl text-gray-900 tracking-tight">Live Market</span>
            </div>
            <div className="flex items-center gap-4">
              <button onClick={() => setIsChatWidgetOpen(!isChatWidgetOpen)} className={`p-2 rounded-full transition-colors relative ${isChatWidgetOpen ? 'bg-brand-50 text-brand-600' : 'text-gray-500 hover:bg-gray-100'}`}>
                <MessageSquare className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white ring-2 ring-white">
                    {unreadCount}
                  </span>
                )}
              </button>
              <button onClick={() => setView('settings')} className={`p-2 rounded-full transition-colors ${view === 'settings' ? 'bg-brand-50 text-brand-600' : 'text-gray-500 hover:bg-gray-100'}`}>
                <Settings className="w-5 h-5" />
              </button>
              <button onClick={() => setIsModalOpen(true)} className="hidden sm:flex items-center gap-1 bg-brand-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-brand-700 transition-all">
                <Plus className="w-4 h-4" /> Add Product
              </button>
              <div className="group relative cursor-pointer flex items-center gap-2">
                 <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-brand-100 flex items-center justify-center bg-brand-50 shadow-sm">
                   {userPhoto ? (
                     <img src={userPhoto} alt={userName} className="w-full h-full object-cover" />
                   ) : (
                     <span className="text-brand-700 font-bold uppercase">{userName.charAt(0)}</span>
                   )}
                 </div>
                 <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-lg shadow-xl border opacity-0 group-hover:opacity-100 invisible group-hover:visible transition-all">
                   <button onClick={() => setView('settings')} className="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 rounded-t-lg">
                     <Settings className="w-4 h-4" /> Account Settings
                   </button>
                   <button onClick={handleLogout} className="w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 rounded-b-lg">
                     <LogOut className="w-4 h-4" /> Sign Out
                   </button>
                 </div>
              </div>
            </div>
          </div>
        </div>
      </nav>
    );
  };

  const renderChatWidget = () => {
    if (!isChatWidgetOpen || !user) return null;

    const activeConv = conversations.find(c => c.id === activeChatId);
    const otherId = activeConv?.participants.find((p: string) => p !== user.uid);
    const otherName = activeConv ? (activeConv.participantNames?.[otherId || ''] || 'Chat') : 'Inbox';

    return (
      <div className="fixed inset-0 md:inset-auto md:bottom-6 md:right-6 md:w-[280px] md:h-[385px] z-50 flex flex-col bg-white md:rounded-3xl shadow-2xl overflow-hidden border border-gray-100 animate-in slide-in-from-bottom-5 duration-300">
        <div className="bg-brand-600 px-4 py-3 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2">
            {activeChatId && (
              <button onClick={() => setActiveChatId(null)} className="p-1 hover:bg-white/20 rounded-lg transition-colors">
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            <div className="min-w-0">
              <h3 className="font-black text-sm truncate max-w-[140px]">{otherName}</h3>
              <div className="flex items-center gap-1">
                <div className="w-1 h-1 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-[8px] font-black uppercase tracking-widest opacity-80">Online</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => setIsChatWidgetOpen(false)} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors">
              <Minus className="w-4 h-4" />
            </button>
            <button onClick={() => { setIsChatWidgetOpen(false); setActiveChatId(null); }} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors md:hidden">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col bg-gray-50/50">
          {activeChatId ? (
            <>
              <div className="flex-1 p-3 overflow-y-auto space-y-3 scroll-smooth">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center p-4">
                    <div className="bg-brand-50 p-2 rounded-full mb-2"><MessageCircle className="w-6 h-6 text-brand-600" /></div>
                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">No messages</p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.senderId === user.uid ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-1`}>
                      <div className={`flex flex-col ${msg.senderId === user.uid ? 'items-end' : 'items-start'} max-w-[90%]`}>
                        <div className={`px-3 py-2 rounded-xl text-xs shadow-sm ${msg.senderId === user.uid ? 'bg-brand-600 text-white rounded-br-none' : 'bg-white text-gray-800 rounded-bl-none border border-gray-100'}`}>
                          <p className="leading-relaxed font-medium">{msg.content}</p>
                        </div>
                        <span className="text-[7px] font-black text-gray-400 uppercase tracking-widest mt-0.5 px-1">
                          {msg.timestamp?.toDate?.()?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) || 'Now'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>
              <div className="p-3 bg-white border-t border-gray-100">
                <form onSubmit={sendMessage} className="flex items-center gap-2">
                  <input 
                    className="flex-1 bg-gray-50 border-none px-3 py-1.5 rounded-lg text-xs font-medium outline-none focus:ring-2 focus:ring-brand-500/20 transition-all"
                    placeholder="Message..."
                    value={newMessage}
                    onChange={e => setNewMessage(e.target.value)}
                  />
                  <button 
                    type="submit" 
                    disabled={!newMessage.trim()}
                    className="bg-brand-600 text-white p-1.5 rounded-lg hover:bg-brand-700 disabled:opacity-30 shadow shadow-brand-100 active:scale-95 transition-all"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 overflow-y-auto divide-y divide-gray-50 bg-white">
              <div className="p-3 bg-gray-50/50">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                  <input className="w-full pl-8 pr-3 py-1.5 bg-white border border-gray-200 rounded-lg text-[11px] focus:ring-2 focus:ring-brand-500/10 focus:border-brand-500 transition-all outline-none" placeholder="Search..." />
                </div>
              </div>
              {conversations.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="mx-auto w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center mb-2"><MessageSquare className="w-5 h-5 text-gray-300" /></div>
                  <p className="text-[11px] font-bold text-gray-400 uppercase">Empty inbox</p>
                </div>
              ) : (
                conversations.map(conv => {
                  const otherId = conv.participants.find((p: string) => p !== user.uid);
                  const otherName = conv.participantNames?.[otherId || ''] || 'User';
                  const lastUpdateTime = conv.lastUpdate?.seconds ? conv.lastUpdate.seconds * 1000 : 0;
                  const lastReadTime = lastReadMap[conv.id] || 0;
                  const isUnread = lastUpdateTime > lastReadTime;

                  return (
                    <div 
                      key={conv.id} 
                      onClick={() => { setActiveChatId(conv.id); markAsRead(conv.id); }}
                      className={`p-3 cursor-pointer hover:bg-brand-50/40 transition-all flex gap-2 border-l-4 ${activeChatId === conv.id ? 'bg-brand-50/50 border-brand-600' : 'border-transparent'}`}
                    >
                      <div className="relative shrink-0">
                        <div className="w-10 h-10 bg-brand-100 rounded-xl flex items-center justify-center text-brand-700 font-black uppercase border border-brand-200 text-xs">
                          {otherName.charAt(0)}
                        </div>
                        {isUnread && (
                          <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-brand-600 border border-white"></span>
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-baseline mb-0.5">
                          <span className={`truncate text-xs ${isUnread ? 'font-black text-gray-900' : 'font-bold text-gray-700'}`}>{otherName}</span>
                          <span className="text-[8px] text-gray-400 font-bold uppercase shrink-0 ml-1">
                            {conv.lastUpdate?.toDate?.()?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) || 'Now'}
                          </span>
                        </div>
                        <p className={`text-[10px] truncate ${isUnread ? 'text-gray-900 font-bold' : 'text-gray-500 font-medium'}`}>
                          {conv.lastMessage || 'Start chat'}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderProductDetailModal = () => {
    if (!isDetailModalOpen || !selectedProduct) return null;

    const sellerAvgRating = calculateAverageRating(sellerReviews);

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
        <div className="bg-white w-full max-w-2xl rounded-[40px] shadow-2xl overflow-hidden relative animate-in zoom-in duration-300 max-h-[90vh] flex flex-col">
          <div className="relative h-64 shrink-0">
            <img src={selectedProduct.imageUrl || selectedProduct.image} className="w-full h-full object-cover" alt={selectedProduct.name} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
            <button onClick={() => setIsDetailModalOpen(false)} className="absolute top-6 right-6 p-2 bg-white/20 backdrop-blur-md rounded-2xl text-white hover:bg-white/40 transition-all">
              <X className="w-6 h-6" />
            </button>
            <div className="absolute bottom-8 left-8 text-white">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] bg-brand-600 px-3 py-1 rounded-full mb-3 inline-block shadow-lg">
                {selectedProduct.category}
              </span>
              <h2 className="text-3xl font-black">{selectedProduct.name}</h2>
              <p className="text-xl font-medium text-brand-100">{selectedProduct.price}</p>
            </div>
          </div>

          {/* Modal Tabs */}
          <div className="flex border-b border-gray-100 px-8 bg-white shrink-0">
            <button 
              onClick={() => setActiveDetailTab('product')}
              className={`py-4 text-xs font-black uppercase tracking-widest border-b-2 transition-all mr-8 ${activeDetailTab === 'product' ? 'border-brand-600 text-brand-600' : 'border-transparent text-gray-400'}`}
            >
              Product & Q&A
            </button>
            <button 
              onClick={() => setActiveDetailTab('seller')}
              className={`py-4 text-xs font-black uppercase tracking-widest border-b-2 transition-all ${activeDetailTab === 'seller' ? 'border-brand-600 text-brand-600' : 'border-transparent text-gray-400'}`}
            >
              Seller Info
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-8 space-y-10 custom-scrollbar">
            {activeDetailTab === 'product' ? (
              <>
                <section>
                  <h3 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-3 flex items-center gap-2">
                    <Info className="w-4 h-4" /> About Product
                  </h3>
                  <p className="text-gray-600 leading-relaxed font-medium">
                    {selectedProduct.description || "No detailed description available for this item."}
                  </p>
                </section>

                {/* Community Comments / Q&A Section */}
                <section className="pt-6 border-t border-gray-50">
                  <h3 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-6 flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-brand-500" /> Community Questions & Comments
                  </h3>
                  
                  {user && (
                    <div className="flex gap-4 mb-8">
                       <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center shrink-0 overflow-hidden">
                         {userPhoto ? <img src={userPhoto} className="w-full h-full object-cover" /> : user.displayName?.charAt(0)}
                       </div>
                       <form onSubmit={handleCommentSubmit} className="flex-1 relative">
                          <input 
                            required
                            className="w-full pl-4 pr-12 py-3 bg-gray-50 border-none rounded-2xl text-xs font-medium focus:ring-2 focus:ring-brand-500/20 outline-none"
                            placeholder="Ask a question about this item..."
                            value={newCommentText}
                            onChange={e => setNewCommentText(e.target.value)}
                          />
                          <button 
                            type="submit" 
                            disabled={isSubmittingComment || !newCommentText.trim()}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-brand-600 hover:bg-brand-50 rounded-xl transition-all disabled:opacity-20"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                       </form>
                    </div>
                  )}

                  <div className="space-y-4">
                    {comments.length === 0 ? (
                      <div className="text-center py-6 bg-gray-50 rounded-3xl border border-dashed border-gray-200">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">No public discussion yet</p>
                      </div>
                    ) : (
                      comments.map(comment => (
                        <div key={comment.id} className="flex gap-4 group">
                          <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-[9px] font-black text-gray-400 uppercase overflow-hidden shrink-0">
                            {comment.userPhoto ? <img src={comment.userPhoto} className="w-full h-full object-cover" /> : comment.userName?.charAt(0)}
                          </div>
                          <div className="flex-1">
                             <div className="flex items-center gap-2 mb-1">
                                <span className="text-[11px] font-black text-gray-800">{comment.userName}</span>
                                <span className="text-[8px] font-bold text-gray-300 uppercase">
                                  {comment.timestamp?.toDate?.()?.toLocaleDateString([], { month: 'short', day: 'numeric' }) || 'Recent'}
                                </span>
                             </div>
                             <p className="text-xs text-gray-600 leading-relaxed font-medium">{comment.text}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                {/* Product Reviews Section */}
                <section className="pt-6 border-t border-gray-50">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h3 className="text-xs font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                        <Star className="w-4 h-4 text-yellow-400 fill-current" /> Verified Customer Reviews
                      </h3>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex">
                          {[1, 2, 3, 4, 5].map(s => (
                            <Star key={s} className={`w-2.5 h-2.5 ${s <= (selectedProduct.rating || 5) ? 'text-yellow-400 fill-current' : 'text-gray-200'}`} />
                          ))}
                        </div>
                        <span className="text-[9px] font-black text-gray-400 uppercase tracking-tighter">{reviews.length} feedback posts</span>
                      </div>
                    </div>
                  </div>

                  {user && user.uid !== selectedProduct.sellerId && (
                    <div className="bg-white border-2 border-brand-50 p-6 rounded-[32px] mb-10 shadow-sm">
                      <form onSubmit={handleReviewSubmit} className="space-y-4">
                        <div className="flex items-center gap-3 bg-gray-50 w-fit p-3 rounded-2xl">
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button key={star} type="button" onClick={() => setNewRating(star)} className="hover:scale-125 transition-transform">
                                <Star className={`w-5 h-5 ${star <= newRating ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} />
                              </button>
                            ))}
                          </div>
                        </div>
                        <textarea required className="w-full p-4 bg-gray-50 border-none rounded-2xl text-sm font-medium outline-none h-24 resize-none" placeholder="Rate your purchase..." value={newReviewComment} onChange={e => setNewReviewComment(e.target.value)} />
                        <button type="submit" disabled={isSubmittingReview} className="w-full py-4 bg-brand-600 text-white font-black rounded-2xl shadow-lg shadow-brand-100">
                          {isSubmittingReview ? 'Posting...' : 'Submit Feedback'}
                        </button>
                      </form>
                    </div>
                  )}

                  <div className="space-y-6">
                    {reviews.map(review => (
                      <div key={review.id} className="bg-white p-5 rounded-[28px] border border-gray-100">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg overflow-hidden bg-brand-50 flex items-center justify-center text-[10px] font-black">
                              {review.userPhoto ? <img src={review.userPhoto} className="w-full h-full object-cover" /> : review.userName?.charAt(0)}
                            </div>
                            <span className="text-sm font-black text-gray-900">{review.userName}</span>
                          </div>
                          <div className="flex">
                            {[1, 2, 3, 4, 5].map(s => <Star key={s} className={`w-2.5 h-2.5 ${s <= review.rating ? 'text-yellow-400 fill-current' : 'text-gray-200'}`} />)}
                          </div>
                        </div>
                        <p className="text-sm text-gray-600 font-medium leading-relaxed italic">"{review.comment}"</p>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            ) : (
              /* Seller Reputation View */
              <div className="space-y-10 animate-in fade-in slide-in-from-bottom-2">
                 <section className="bg-brand-50 p-8 rounded-[40px] border border-brand-100 flex flex-col items-center text-center">
                    <div className="relative mb-6">
                      <div className="w-24 h-24 rounded-[32px] overflow-hidden border-4 border-white shadow-xl bg-white">
                        {selectedProduct.sellerPhoto ? <img src={selectedProduct.sellerPhoto} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-3xl font-black text-brand-600">{selectedProduct.sellerName?.charAt(0)}</div>}
                      </div>
                      <div className="absolute -bottom-2 -right-2 bg-yellow-400 p-2 rounded-xl shadow-lg border-2 border-white">
                        <Award className="w-5 h-5 text-brand-900" />
                      </div>
                    </div>
                    <h3 className="text-2xl font-black text-gray-900">{selectedProduct.sellerName}</h3>
                    <p className="text-xs font-black text-brand-600 uppercase tracking-widest mt-1 mb-4">Top Rated Seller</p>
                    <div className="flex items-center gap-6 py-4 px-8 bg-white/50 rounded-3xl border border-white">
                       <div className="text-center">
                         <p className="text-2xl font-black text-gray-900">{sellerAvgRating}</p>
                         <p className="text-[9px] font-black text-gray-400 uppercase tracking-tighter">Avg Ranking</p>
                       </div>
                       <div className="w-px h-8 bg-brand-200"></div>
                       <div className="text-center">
                         <p className="text-2xl font-black text-gray-900">{sellerReviews.length}</p>
                         <p className="text-[9px] font-black text-gray-400 uppercase tracking-tighter">Reviews</p>
                       </div>
                    </div>
                 </section>

                 <section>
                    <h3 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-2">
                       <ThumbsUp className="w-5 h-5 text-brand-500" /> Seller Feedback
                    </h3>

                    {user && user.uid !== selectedProduct.sellerId && (
                      <div className="bg-white border-2 border-gray-100 p-6 rounded-[32px] mb-8">
                         <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Rate your interaction with the seller</p>
                         <form onSubmit={handleSellerReviewSubmit} className="space-y-4">
                            <div className="flex gap-2 mb-4">
                               {[1, 2, 3, 4, 5].map(star => (
                                 <button key={star} type="button" onClick={() => setNewSellerRating(star)} className="hover:scale-110 transition-transform">
                                    <Star className={`w-8 h-8 ${star <= newSellerRating ? 'text-yellow-400 fill-current' : 'text-gray-200'}`} />
                                 </button>
                               ))}
                            </div>
                            <textarea 
                              required 
                              className="w-full p-4 bg-gray-50 border-none rounded-2xl text-sm font-medium h-24 resize-none" 
                              placeholder="How was the service, communication, and shipping?" 
                              value={newSellerReviewComment} 
                              onChange={e => setNewSellerReviewComment(e.target.value)} 
                            />
                            <button type="submit" disabled={isSubmittingSellerReview} className="w-full py-4 bg-brand-600 text-white font-black rounded-2xl shadow-xl shadow-brand-100">
                               {isSubmittingSellerReview ? 'Submitting...' : 'Post Seller Review'}
                            </button>
                         </form>
                      </div>
                    )}

                    <div className="space-y-4">
                       {sellerReviews.length === 0 ? (
                         <div className="text-center py-10 opacity-40">
                            <MessageCircle className="w-10 h-10 mx-auto mb-2" />
                            <p className="text-xs font-black uppercase tracking-widest">No seller reviews yet</p>
                         </div>
                       ) : (
                         sellerReviews.map(review => (
                           <div key={review.id} className="p-6 rounded-[32px] border border-gray-50 bg-white shadow-sm flex gap-4">
                              <div className="w-10 h-10 rounded-2xl overflow-hidden bg-brand-50 shrink-0 border border-brand-100 flex items-center justify-center text-xs font-black">
                                 {review.userPhoto ? <img src={review.userPhoto} className="w-full h-full object-cover" /> : review.userName?.charAt(0)}
                              </div>
                              <div className="flex-1 min-w-0">
                                 <div className="flex justify-between items-start mb-1">
                                    <h4 className="font-black text-gray-900 text-sm">{review.userName}</h4>
                                    <div className="flex">
                                       {[1, 2, 3, 4, 5].map(s => <Star key={s} className={`w-2 h-2 ${s <= review.rating ? 'text-yellow-400 fill-current' : 'text-gray-200'}`} />)}
                                    </div>
                                 </div>
                                 <p className="text-sm text-gray-600 font-medium leading-relaxed italic">"{review.comment}"</p>
                              </div>
                           </div>
                         ))
                       )}
                    </div>
                 </section>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (view === 'auth') {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center p-4 font-sans">
        <div className="w-full max-sm:px-4 max-w-sm space-y-8 bg-white p-8 rounded-3xl shadow-2xl border border-gray-100">
          <div className="text-center">
            <div className="mx-auto h-14 w-14 bg-brand-600 rounded-2xl flex items-center justify-center rotate-6 mb-6 shadow-xl shadow-brand-200">
              <Store className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-3xl font-black text-gray-900 tracking-tight">Live Market</h2>
            <p className="mt-2 text-sm text-gray-500 font-medium">
              {isForgotPassword ? 'Reset your password' : isRegistering ? 'Create your seller account' : 'Sign in to your dashboard'}
            </p>
          </div>
          <form className="space-y-4" onSubmit={handleAuth}>
            {error && <div className="bg-red-50 text-red-600 p-3 text-sm rounded-xl border border-red-100 flex items-center gap-2"><AlertCircle className="w-4 h-4"/> {error}</div>}
            {successMsg && <div className="bg-green-50 text-green-600 p-3 text-sm rounded-xl border border-green-100 flex items-center gap-2"><CheckCircle2 className="w-4 h-4"/> {successMsg}</div>}
            
            {isRegistering && !isForgotPassword && (
              <div className="relative">
                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input required className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none transition-all" placeholder="Full Name" value={name} onChange={e => setName(e.target.value)} />
              </div>
            )}
            
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input type="email" required className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none transition-all" placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} />
            </div>

            {!isForgotPassword && (
              <div className="space-y-1">
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input type="password" required className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none transition-all" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
                </div>
                {!isRegistering && (
                  <button type="button" onClick={() => {setIsForgotPassword(true); setError(''); setSuccessMsg('');}} className="text-xs text-brand-600 hover:underline font-bold float-right mt-1">
                    Forgot Password?
                  </button>
                )}
              </div>
            )}

            <button type="submit" disabled={loading} className="w-full py-4 bg-brand-600 text-white font-bold rounded-xl hover:bg-brand-700 disabled:opacity-70 transition-all shadow-lg shadow-brand-100 mt-4">
              {loading ? 'Processing...' : (isForgotPassword ? 'Send Reset Link' : isRegistering ? 'Start Selling' : 'Enter Market')}
            </button>
          </form>

          <div className="text-center space-y-4">
            <button onClick={() => { 
              if (isForgotPassword) setIsForgotPassword(false);
              else setIsRegistering(!isRegistering); 
              setError(''); 
              setSuccessMsg('');
            }} className="text-sm font-bold text-gray-600 hover:text-brand-600 transition-colors">
              {isForgotPassword ? 'Back to Sign In' : isRegistering ? 'Already have an account? Sign in' : "Don't have an account? Register"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'settings') {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        {renderNavbar()}
        <main className="max-w-4xl mx-auto w-full p-6 py-12">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-3 bg-brand-100 rounded-2xl text-brand-700">
              <Settings className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-gray-900">Account Settings</h1>
              <p className="text-gray-500">Manage your profile and security</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm text-center relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-full h-24 bg-brand-600"></div>
                <div className="relative pt-8">
                  <div className="relative mx-auto w-32 h-32 rounded-[40px] border-4 border-white overflow-hidden bg-gray-100 shadow-xl">
                    {editPhotoPreview ? (
                      <img src={editPhotoPreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl text-brand-700 font-black uppercase">
                        {userName.charAt(0)}
                      </div>
                    )}
                    <label className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer transition-all backdrop-blur-sm">
                      <Camera className="w-8 h-8 text-white mb-1" />
                      <span className="text-[10px] text-white font-black uppercase">Change</span>
                      <input type="file" className="hidden" accept="image/*" onChange={handleProfilePhotoChange} />
                    </label>
                  </div>
                  <h2 className="mt-4 text-xl font-black text-gray-900">{userName}</h2>
                  <p className="text-sm text-brand-600 font-bold flex items-center justify-center gap-1">
                    <Briefcase className="w-3.5 h-3.5" /> {userOccupation || 'Seller'}
                  </p>
                  <p className="mt-2 text-xs text-gray-400 flex items-center justify-center gap-1">
                    <MapPin className="w-3 h-3" /> {userAddress || 'Location not set'}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 space-y-8">
              <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
                <h3 className="text-lg font-black text-gray-900 mb-6 flex items-center gap-2">
                  <UserIcon className="w-5 h-5 text-brand-600" />
                  Public Profile Information
                </h3>
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                  {error && <div className="bg-red-50 text-red-600 p-3 text-sm rounded-xl border border-red-100 flex items-center gap-2"><AlertCircle className="w-4 h-4"/> {error}</div>}
                  {successMsg && <div className="bg-green-50 text-green-600 p-3 text-sm rounded-xl border border-green-100 flex items-center gap-2"><CheckCircle2 className="w-4 h-4"/> {successMsg}</div>}
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Display Name</label>
                      <input required className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none" placeholder="Your full name" value={editName} onChange={e => setEditName(e.target.value)} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Occupation</label>
                      <input className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none" placeholder="What do you do?" value={editOccupation} onChange={e => setEditOccupation(e.target.value)} />
                    </div>
                  </div>
                  
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Address</label>
                    <textarea className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none h-24 resize-none" placeholder="Your physical address in Bangladesh" value={editAddress} onChange={e => setEditAddress(e.target.value)} />
                  </div>

                  <button type="submit" disabled={loading} className="px-8 py-3 bg-brand-600 text-white font-black rounded-xl hover:bg-brand-700 disabled:opacity-70 transition-all shadow-lg shadow-brand-100">
                    {loading ? 'Updating Profile...' : 'Save Profile Changes'}
                  </button>
                </form>
              </div>

              <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
                <h3 className="text-lg font-black text-gray-900 mb-6 flex items-center gap-2">
                  <Key className="w-5 h-5 text-brand-600" />
                  Account Security
                </h3>
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">New Password</label>
                      <input type="password" required className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none" placeholder="Min. 6 chars" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Confirm New Password</label>
                      <input type="password" required className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none" placeholder="Repeat password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
                    </div>
                  </div>
                  <button type="submit" disabled={loading} className="px-8 py-3 border-2 border-brand-600 text-brand-600 font-black rounded-xl hover:bg-brand-50 disabled:opacity-70 transition-all">
                    Update Security
                  </button>
                </form>
              </div>

              <div className="flex justify-center pt-4">
                <button onClick={() => setView('marketplace')} className="flex items-center gap-2 text-sm text-gray-500 hover:text-brand-600 font-bold transition-colors">
                  <ArrowLeft className="w-4 h-4" /> Back to Marketplace
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-800">
      {renderNavbar()}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24">
        <div className="bg-gradient-to-r from-brand-600 to-brand-800 rounded-3xl p-10 mb-10 text-white shadow-2xl shadow-brand-100 relative overflow-hidden">
          <div className="relative z-10 max-w-xl">
            <h1 className="text-4xl font-black mb-4">Welcome back, {userName}!</h1>
            <p className="text-brand-100 mb-8 text-lg font-medium">Empower your business. Manage your listings or discover new opportunities in the market.</p>
            <div className="flex flex-wrap gap-3">
              <button onClick={() => setIsModalOpen(true)} className="bg-white text-brand-700 px-8 py-4 rounded-2xl font-black hover:bg-brand-50 transition-all shadow-xl active:scale-95">Add Product</button>
              <button onClick={() => setIsChatWidgetOpen(true)} className="bg-brand-500/20 backdrop-blur-xl border border-white/20 text-white px-8 py-4 rounded-2xl font-black hover:bg-white/10 transition-all flex items-center gap-2">
                <MessageCircle className="w-6 h-6" /> Open Inbox
              </button>
            </div>
          </div>
          <div className="absolute -right-20 -top-20 w-80 h-80 bg-white/10 rounded-full blur-3xl"></div>
          <div className="absolute -left-20 -bottom-20 w-60 h-60 bg-black/10 rounded-full blur-2xl"></div>
        </div>

        {getDisplayCategories().map((catGroup: any, idx: number) => (
          <section key={idx} className="mb-12">
            <h2 className="text-2xl font-black text-gray-900 mb-8 flex items-center gap-2"><Tag className="w-6 h-6 text-brand-500" /> {catGroup.category}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {catGroup.items.map((item: any) => (
                <div key={item.id} className="bg-white rounded-3xl border border-gray-100 overflow-hidden hover:shadow-2xl transition-all duration-500 group flex flex-col">
                  <div className="relative aspect-square bg-gray-100 overflow-hidden cursor-pointer" onClick={() => openProductDetail(item)}>
                    <img src={item.imageUrl || item.image || 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=500'} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                    {item.sellerId === user?.uid && <span className="absolute top-4 left-4 bg-brand-500 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-lg">Your Item</span>}
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                       <span className="bg-white/90 backdrop-blur text-brand-700 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest shadow-xl scale-90 group-hover:scale-100 transition-transform">View Details</span>
                    </div>
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center gap-1 mb-2">
                      <Star className="w-4 h-4 text-yellow-400 fill-current" />
                      <span className="text-xs font-black text-gray-600">{item.rating || 5.0}</span>
                      <span className="text-[10px] font-bold text-gray-300">({item.reviewsCount || 0})</span>
                    </div>
                    <div className="flex justify-between items-start gap-2">
                      <h3 className="font-bold text-gray-900 truncate text-lg flex-1 cursor-pointer" onClick={() => openProductDetail(item)}>{item.name}</h3>
                      {item.sellerId !== user?.uid && (
                        <button onClick={() => { setReportingProduct(item); setIsReportModalOpen(true); setShowReportConfirmStep(false); }} className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all" title="Report Product">
                          <Flag className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <p className="text-brand-600 font-black mt-1 mb-6 text-xl">{item.price}</p>
                    <div className="mt-auto space-y-3 pt-4 border-t border-gray-50">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center text-[10px] font-bold text-gray-500 uppercase overflow-hidden">
                            {item.sellerPhoto ? <img src={item.sellerPhoto} className="w-full h-full object-cover" /> : item.sellerName?.charAt(0)}
                          </div>
                          <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest truncate max-w-[80px]">{item.sellerName}</p>
                        </div>
                        <div className="flex items-center gap-1 bg-brand-50 px-2 py-0.5 rounded-lg">
                           <Award className="w-3 h-3 text-brand-600" />
                           <span className="text-[9px] font-black text-brand-700">4.9 Seller</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button onClick={() => openProductDetail(item)} className="w-full py-3 bg-gray-50 text-gray-600 font-black text-[10px] uppercase tracking-widest rounded-xl hover:bg-gray-100 border border-gray-100 transition-all">Details</button>
                        {item.sellerId !== user?.uid ? (
                          <button onClick={() => startChat(item.sellerId, item.sellerName, item.name)} className="w-full py-3 bg-brand-50 text-brand-600 font-black text-[10px] uppercase tracking-widest rounded-xl hover:bg-brand-600 hover:text-white border border-brand-100 flex items-center justify-center gap-1 transition-all">
                            <MessageCircle className="w-4 h-4" /> Message
                          </button>
                        ) : (
                          <div className="w-full py-3 bg-gray-50 text-gray-400 font-black text-[10px] uppercase tracking-widest rounded-xl flex items-center justify-center border border-gray-100 opacity-50 cursor-default">Owned</div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </main>

      {/* Product Detail & Reviews Modal */}
      {renderProductDetailModal()}

      {/* Floating Chat Icon (Right-Down Corner) */}
      {user && !isChatWidgetOpen && (
        <button 
          onClick={() => setIsChatWidgetOpen(true)}
          className="fixed bottom-6 right-6 z-40 bg-brand-600 text-white p-4 rounded-full shadow-2xl hover:bg-brand-700 hover:scale-110 active:scale-95 transition-all group animate-bounce-slow"
        >
          <MessageSquare className="w-6 h-6" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white ring-4 ring-white">
              {unreadCount}
            </span>
          )}
        </button>
      )}

      {/* Floating Chat Widget */}
      {renderChatWidget()}

      {/* Report Product Modal */}
      {isReportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
          <div className="bg-white w-full max-sm:w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden relative animate-in fade-in zoom-in duration-300">
            <div className="bg-red-600 p-6 text-white flex justify-between items-center">
              <div className="flex items-center gap-3"><AlertTriangle className="w-6 h-6" /><h2 className="text-xl font-black">Report Listing</h2></div>
              <button onClick={() => { setIsReportModalOpen(false); setReportingProduct(null); setShowReportConfirmStep(false); }} className="hover:bg-white/20 p-2 rounded-xl transition-colors"><X className="w-5 h-5"/></button>
            </div>
            <form onSubmit={handleReportProduct} className="p-6 space-y-4">
              {successMsg && <div className="bg-green-50 text-green-600 p-3 text-xs rounded-xl border border-green-100 flex items-center gap-2"><CheckCircle2 className="w-4 h-4"/> {successMsg}</div>}
              {error && <div className="bg-red-50 text-red-600 p-3 text-xs rounded-xl border border-red-100 flex items-center gap-2"><AlertCircle className="w-4 h-4"/> {error}</div>}
              
              {!showReportConfirmStep ? (
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Why are you reporting this product?</p>
                  <div className="space-y-2">
                    {REPORT_REASONS.map((reason) => (
                      <label key={reason} className={`flex items-center p-3 rounded-2xl border transition-all cursor-pointer ${reportReason === reason ? 'bg-red-50 border-red-200 ring-1 ring-red-200' : 'bg-gray-50 border-gray-100 hover:bg-gray-100'}`}>
                        <input type="radio" name="reportReason" value={reason} checked={reportReason === reason} onChange={(e) => setReportReason(e.target.value)} className="w-4 h-4 text-red-600 border-gray-300 focus:ring-red-500" />
                        <span className={`ml-3 text-xs font-bold ${reportReason === reason ? 'text-red-700' : 'text-gray-600'}`}>{reason}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4 py-2">
                  <div className="flex items-start gap-4 text-red-600 bg-red-50 p-4 rounded-2xl border border-red-100">
                    <AlertCircle className="w-8 h-8 shrink-0 mt-1" />
                    <div>
                      <p className="text-sm font-black mb-1">Are you sure?</p>
                      <p className="text-[11px] font-bold leading-relaxed opacity-80">Reporting help maintain the quality and safety of our marketplace.</p>
                    </div>
                  </div>
                </div>
              )}
              
              <div className="pt-2 flex gap-3">
                {showReportConfirmStep && <button type="button" onClick={() => setShowReportConfirmStep(false)} className="flex-1 py-3.5 bg-gray-100 text-gray-600 font-black rounded-2xl hover:bg-gray-200 transition-all">Back</button>}
                <button type="submit" disabled={loading} className="flex-[2] py-3.5 bg-red-600 text-white font-black rounded-2xl hover:bg-red-700 shadow-xl shadow-red-100 transition-all active:scale-95 disabled:opacity-50">
                  {loading ? 'Submitting...' : showReportConfirmStep ? 'Confirm & Submit' : 'Next'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden relative animate-in fade-in zoom-in duration-300">
            <div className="bg-brand-600 p-8 text-white flex justify-between items-center">
              <div className="flex items-center gap-3"><Package className="w-7 h-7" /><h2 className="text-2xl font-black">Add Product</h2></div>
              <button onClick={() => { setIsModalOpen(false); setImagePreview(null); setImageError(''); }} className="hover:bg-white/20 p-2 rounded-2xl transition-colors"><X className="w-6 h-6"/></button>
            </div>
            <form onSubmit={handleAddProduct} className="p-8 space-y-5">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex justify-between items-center">Product Image <span className={`text-[9px] ${imageError ? 'text-red-500' : 'text-gray-400'}`}>Max 1MB</span></label>
                {!imagePreview ? (
                  <label className={`flex flex-col items-center justify-center w-full h-40 bg-gray-50 border-2 border-dashed rounded-3xl cursor-pointer hover:bg-gray-100 transition-all ${imageError ? 'border-red-200 bg-red-50/30' : 'border-gray-200'}`}>
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <Upload className={`w-8 h-8 mb-2 ${imageError ? 'text-red-400' : 'text-gray-300'}`} />
                      <p className={`text-xs font-black uppercase tracking-tighter ${imageError ? 'text-red-500' : 'text-gray-500'}`}>{imageError || 'Click to upload'}</p>
                    </div>
                    <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                  </label>
                ) : (
                  <div className="relative group rounded-3xl overflow-hidden h-40 shadow-inner border border-gray-100">
                    <img src={imagePreview} className="w-full h-full object-cover" alt="Preview" />
                    <button type="button" onClick={() => setImagePreview(null)} className="absolute top-2 right-2 bg-black/40 text-white p-1.5 rounded-full hover:bg-red-600 transition-all opacity-0 group-hover:opacity-100 backdrop-blur-sm">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Name</label>
                <input required className="w-full px-5 py-3 bg-gray-50 border border-gray-200 rounded-2xl outline-none transition-all" placeholder="What are you selling?" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Category</label>
                  <select className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl outline-none appearance-none font-bold text-sm" value={newProduct.category} onChange={e => setNewProduct({...newProduct, category: e.target.value})}>
                    <option>Electronics</option><option>Fashion</option><option>Home</option><option>Groceries</option><option>Services</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Price (BDT)</label>
                  <input required type="number" className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-bold" placeholder="0.00" value={newProduct.price} onChange={e => setNewProduct({...newProduct, price: e.target.value})} />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Description</label>
                <textarea className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl outline-none h-24 resize-none text-sm" placeholder="Tell buyers more about your product..." value={newProduct.description} onChange={e => setNewProduct({...newProduct, description: e.target.value})} />
              </div>

              <button type="submit" disabled={loading || !!imageError} className="w-full py-4 bg-brand-600 text-white font-black rounded-2xl hover:bg-brand-700 shadow-xl shadow-brand-100 transition-all active:scale-95 mt-4 disabled:opacity-50">
                {loading ? 'Processing...' : 'Publish to Marketplace'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
