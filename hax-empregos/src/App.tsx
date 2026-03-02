import React, { useState, useEffect, useRef } from 'react';
import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  onSnapshot, 
  serverTimestamp, 
  orderBy,
  Timestamp
} from "firebase/firestore";
import { 
  ArrowLeft, 
  MessageSquare, 
  Globe, 
  Target, 
  Users, 
  Star, 
  Send, 
  Menu, 
  X, 
  LogOut,
  MapPin,
  Briefcase,
  DollarSign,
  User as UserIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapContainer, TileLayer, Marker, useMapEvents, Popup } from 'react-leaflet';
import L from 'leaflet';
import { db } from './firebase';
import { UserProfile, Message, UserType, ChatContact } from './types';
import { cn } from './utils';

// Fix for Leaflet default icon issue
// @ts-ignore
import markerIcon from 'leaflet/dist/images/marker-icon.png';
// @ts-ignore
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// --- COMPONENTS ---

const ProfileForm = ({ type, onNext }: { type: 'employer' | 'candidate', onNext: (data: any) => void }) => {
  const [selectedLocation, setSelectedLocation] = useState<{lat: number, lng: number} | null>(null);

  return (
    <div className="min-h-screen flex items-center justify-center p-6 py-24">
      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-full max-w-2xl bg-neutral-900 p-10 border border-neutral-800 border-t-4 border-t-wine-blood shadow-2xl"
      >
        <h2 className="text-xl font-black text-wine-blood uppercase tracking-widest mb-8">
          {type === 'employer' ? 'Dados da Vaga' : 'Seu Perfil Profissional'}
        </h2>
        
        <form 
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
          onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            const data: any = {};
            formData.forEach((value, key) => data[key] = value);
            if (type === 'employer' && selectedLocation) {
              data.lat = selectedLocation.lat;
              data.lng = selectedLocation.lng;
            }
            onNext({ ...data, userType: type });
          }}
        >
          {type === 'employer' ? (
            <>
              <div className="space-y-2"><label className="text-[10px] font-bold uppercase text-wine-blood tracking-widest">Nome da Empresa</label><input name="name" required className="input-field" /></div>
              <div className="space-y-2"><label className="text-[10px] font-bold uppercase text-wine-blood tracking-widest">Cargo Oferecido</label><input name="role" required className="input-field" /></div>
              <div className="space-y-2"><label className="text-[10px] font-bold uppercase text-wine-blood tracking-widest">Localização</label><input name="location" required className="input-field" /></div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase text-wine-blood tracking-widest">Tipo</label>
                <select name="type" className="input-field">
                  <option value="Remoto">Remoto</option>
                  <option value="Presencial">Presencial</option>
                  <option value="Híbrido">Híbrido</option>
                </select>
              </div>
              <div className="space-y-2"><label className="text-[10px] font-bold uppercase text-wine-blood tracking-widest">Salário Médio</label><input name="salary" placeholder="Ex: R$ 4.000,00" className="input-field" /></div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-[10px] font-bold uppercase text-wine-blood tracking-widest">Marque a localização no mapa</label>
                <MapPicker onLocationSelect={(lat, lng) => setSelectedLocation({lat, lng})} />
              </div>
              <div className="space-y-2 md:col-span-2"><label className="text-[10px] font-bold uppercase text-wine-blood tracking-widest">Descrição Curta</label><textarea name="desc" rows={3} className="input-field" /></div>
            </>
          ) : (
            <>
              <div className="space-y-2"><label className="text-[10px] font-bold uppercase text-wine-blood tracking-widest">Nome Completo</label><input name="name" required className="input-field" /></div>
              <div className="space-y-2"><label className="text-[10px] font-bold uppercase text-wine-blood tracking-widest">Cargo Desejado</label><input name="role" required className="input-field" /></div>
              <div className="space-y-2"><label className="text-[10px] font-bold uppercase text-wine-blood tracking-widest">Tempo de Experiência</label><input name="exp" required className="input-field" /></div>
              <div className="space-y-2"><label className="text-[10px] font-bold uppercase text-wine-blood tracking-widest">Link Portfólio/LinkedIn</label><input name="link" type="url" required className="input-field" /></div>
              <div className="space-y-2 md:col-span-2"><label className="text-[10px] font-bold uppercase text-wine-blood tracking-widest">Habilidade Principal</label><input name="skill" required className="input-field" /></div>
            </>
          )}
          <Button type="submit" className="md:col-span-2 py-4 mt-4">Próximo Passo</Button>
        </form>
      </motion.div>
    </div>
  );
};

const MapPicker = ({ onLocationSelect, initialPos }: { onLocationSelect: (lat: number, lng: number) => void, initialPos?: [number, number] }) => {
  const [position, setPosition] = useState<[number, number] | null>(initialPos || null);

  const MapEvents = () => {
    useMapEvents({
      click(e) {
        setPosition([e.latlng.lat, e.latlng.lng]);
        onLocationSelect(e.latlng.lat, e.latlng.lng);
      },
    });
    return position ? <Marker position={position} /> : null;
  };

  return (
    <div className="h-64 w-full border border-neutral-800 rounded-lg overflow-hidden mt-4">
      <MapContainer center={initialPos || [-23.5505, -46.6333]} zoom={13} style={{ height: '100%', width: '100%' }}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <MapEvents />
      </MapContainer>
    </div>
  );
};

const MapDisplay = ({ lat, lng, name }: { lat: number, lng: number, name: string }) => {
  return (
    <div className="h-32 w-full border border-neutral-800 rounded-lg overflow-hidden my-4">
      <MapContainer center={[lat, lng]} zoom={15} style={{ height: '100%', width: '100%' }} zoomControl={false} dragging={false} scrollWheelZoom={false}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Marker position={[lat, lng]}>
          <Popup>{name}</Popup>
        </Marker>
      </MapContainer>
    </div>
  );
};

const Logo = ({ onClick }: { onClick?: () => void }) => (
  <h1 
    className="text-2xl md:text-3xl font-black text-white uppercase tracking-tighter cursor-pointer select-none"
    onClick={onClick}
  >
    HAX <span className="text-wine-blood">EMPREGOS</span>
  </h1>
);

const Card = ({ children, className, onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) => (
  <div className={cn("card-item group", className)} onClick={onClick}>
    {children}
  </div>
);

const Button = ({ children, onClick, className, variant = 'primary', type = 'button', disabled }: { 
  children: React.ReactNode; 
  onClick?: () => void; 
  className?: string; 
  variant?: 'primary' | 'outline' | 'ghost';
  type?: 'button' | 'submit';
  disabled?: boolean;
}) => {
  const variants = {
    primary: "bg-wine-blood text-white hover:bg-red-700",
    outline: "border border-wine-blood text-wine-blood hover:bg-wine-blood hover:text-white",
    ghost: "text-neutral-400 hover:text-white"
  };

  return (
    <button 
      type={type}
      onClick={onClick} 
      disabled={disabled}
      className={cn(
        "px-6 py-2 font-bold uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50",
        variants[variant],
        className
      )}
    >
      {children}
    </button>
  );
};

// --- MAIN APP ---

export default function App() {
  const [currentPage, setCurrentPage] = useState<'home' | 'auth' | 'select-companies' | 'companies' | 'select-employees' | 'employees' | 'about' | 'chat' | 'employer-form' | 'candidate-form'>('home');
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [tempProfileData, setTempProfileData] = useState<Partial<UserProfile> | null>(null);
  const [flowType, setFlowType] = useState<UserType | ''>('');
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  
  // Lists state
  const [companies, setCompanies] = useState<UserProfile[]>([]);
  const [candidates, setCandidates] = useState<UserProfile[]>([]);
  const [filterType, setFilterType] = useState<'all' | 'match'>('all');
  const [loading, setLoading] = useState(false);

  // Chat state
  const [chatContacts, setChatContacts] = useState<ChatContact[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [chatPartnerName, setChatPartnerName] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // --- NAVIGATION ---
  const navigateTo = (page: typeof currentPage) => {
    setCurrentPage(page);
    window.scrollTo(0, 0);
  };

  const goBack = () => {
    if (currentPage === 'companies') navigateTo('select-companies');
    else if (currentPage === 'employees') navigateTo('select-employees');
    else navigateTo('home');
  };

  // --- AUTH LOGIC ---
  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const email = (formData.get('email') as string).trim();
    const password = (formData.get('password') as string).trim();

    if (!email || !password) {
      alert("Por favor, preencha todos os campos.");
      return;
    }

    setLoading(true);
    try {
      console.log("Tentando login para:", email);
      const qEmp = query(collection(db, "companies"), where("email", "==", email), where("password", "==", password));
      const qCand = query(collection(db, "candidates"), where("email", "==", email), where("password", "==", password));

      const [resEmp, resCand] = await Promise.all([getDocs(qEmp), getDocs(qCand)]);

      let userFound: UserProfile | null = null;
      resEmp.forEach(doc => userFound = { id: doc.id, ...doc.data() } as UserProfile);
      if (!userFound) resCand.forEach(doc => userFound = { id: doc.id, ...doc.data() } as UserProfile);

      if (userFound) {
        console.log("Usuário encontrado:", userFound.name);
        setCurrentUser(userFound);
        navigateTo('home');
      } else {
        alert('E-mail ou senha incorretos. Verifique se você já criou sua conta.');
      }
    } catch (error: any) {
      console.error("Erro no login:", error);
      alert(`Erro ao fazer login: ${error.message || 'Erro desconhecido'}. Verifique sua conexão ou as regras do Firebase.`);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const email = (formData.get('email') as string).trim();
    const password = (formData.get('password') as string).trim();

    if (!tempProfileData) {
      alert('Dados do perfil não encontrados. Por favor, preencha o formulário de "Contratar" ou "Trabalhar" primeiro.');
      navigateTo('home');
      return;
    }

    if (!email || !password) {
      alert("Por favor, escolha um e-mail e uma senha.");
      return;
    }

    setLoading(true);
    try {
      const finalData = { 
        ...tempProfileData, 
        email, 
        password, 
        createdAt: serverTimestamp() 
      };
      
      // Usa o userType do tempProfileData para garantir consistência
      const collectionName = tempProfileData.userType === 'employer' ? 'companies' : 'candidates';
      
      console.log(`Cadastrando na coleção: ${collectionName}`, finalData);
      await addDoc(collection(db, collectionName), finalData);
      
      alert('Conta criada com sucesso! Agora você pode entrar.');
      setAuthTab('login');
      setTempProfileData(null); // Limpa dados temporários após sucesso
    } catch (error: any) {
      console.error("Erro no cadastro:", error);
      alert(`Erro ao criar conta: ${error.message || 'Erro desconhecido'}. Verifique se o seu Firebase permite gravações.`);
    } finally {
      setLoading(false);
    }
  };

  // --- DATA FETCHING ---
  const fetchLists = async (type: 'companies' | 'candidates', filter: 'all' | 'match') => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, type));
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserProfile));
      
      if (filter === 'match' && currentUser) {
        const userRole = (currentUser.role || '').toLowerCase();
        const filtered = data.filter(item => {
          const itemRole = (item.role || '').toLowerCase();
          return itemRole.includes(userRole) || userRole.includes(itemRole);
        });
        if (type === 'companies') setCompanies(filtered);
        else setCandidates(filtered);
      } else {
        if (type === 'companies') setCompanies(data);
        else setCandidates(data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentPage === 'companies') fetchLists('companies', filterType);
    if (currentPage === 'employees') fetchLists('candidates', filterType);
  }, [currentPage, filterType]);

  // --- CHAT LOGIC ---
  useEffect(() => {
    if (currentPage === 'chat' && currentUser) {
      const q = query(collection(db, "messages"), orderBy("createdAt", "desc"));
      const unsubscribe = onSnapshot(q, (snap) => {
        const contactsSet = new Set<string>();
        snap.forEach(doc => {
          const m = doc.data() as Message;
          const participants = m.chatId.split('_');
          if (participants.includes(currentUser.name)) {
            const other = participants.find(n => n !== currentUser.name);
            if (other) contactsSet.add(other);
          }
        });
        
        const contacts = Array.from(contactsSet).map(name => ({
          name,
          chatId: [currentUser.name, name].sort().join("_")
        }));
        setChatContacts(contacts);
      });
      return () => unsubscribe();
    }
  }, [currentPage, currentUser]);

  useEffect(() => {
    if (currentChatId) {
      const q = query(
        collection(db, "messages"), 
        where("chatId", "==", currentChatId), 
        orderBy("createdAt", "asc")
      );
      const unsubscribe = onSnapshot(q, (snap) => {
        const msgs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message));
        setMessages(msgs);
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      });
      return () => unsubscribe();
    }
  }, [currentChatId]);

  const sendMessage = async () => {
    if (!newMessage.trim() || !currentChatId || !currentUser) return;
    const text = newMessage.trim();
    setNewMessage('');
    try {
      await addDoc(collection(db, "messages"), {
        chatId: currentChatId,
        sender: currentUser.name,
        text,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.error(error);
    }
  };

  const startChat = (targetName: string) => {
    if (!currentUser) {
      alert("Faça login para contatar.");
      navigateTo('auth');
      return;
    }
    if (targetName === currentUser.name) {
      alert("Você não pode iniciar um chat consigo mesmo.");
      return;
    }
    const chatId = [currentUser.name, targetName].sort().join("_");
    setCurrentChatId(chatId);
    setChatPartnerName(targetName);
    navigateTo('chat');
  };

  // --- RENDER HELPERS ---

  const renderHome = () => (
    <div className="flex flex-col md:flex-row h-screen w-full overflow-hidden">
      <motion.section 
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="group relative flex-1 flex items-center justify-center bg-neutral-950 border-b md:border-b-0 md:border-r border-neutral-800 cursor-pointer overflow-hidden"
        onClick={() => { setFlowType('employer'); navigateTo('employer-form'); }}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-neutral-800/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
        <div className="relative z-10 text-center px-6">
          <h2 className="text-5xl md:text-7xl font-black leading-none mb-4">QUERO <br/><span className="text-wine-blood">CONTRATAR</span></h2>
          <p className="text-neutral-500 uppercase tracking-widest text-sm md:text-base">Encontre os melhores talentos para a sua empresa.</p>
        </div>
      </motion.section>

      <motion.section 
        initial={{ x: 100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="group relative flex-1 flex items-center justify-center bg-wine-deep border-t md:border-t-0 md:border-l border-neutral-800 cursor-pointer overflow-hidden"
        onClick={() => { setFlowType('candidate'); navigateTo('candidate-form'); }}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-wine-blood/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
        <div className="relative z-10 text-center px-6">
          <h2 className="text-5xl md:text-7xl font-black leading-none mb-4">QUERO <br/><span className="text-wine-blood">TRABALHAR</span></h2>
          <p className="text-neutral-500 uppercase tracking-widest text-sm md:text-base">As melhores oportunidades do mercado estão aqui.</p>
        </div>
      </motion.section>
    </div>
  );

  const renderAuth = () => (
    <div className="min-h-screen flex items-center justify-center p-6">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-md bg-neutral-900 p-8 border border-neutral-800 border-t-4 border-t-wine-blood shadow-2xl"
      >
        <div className="flex border-b border-neutral-800 mb-8">
          <button 
            className={cn("flex-1 py-3 font-bold uppercase tracking-widest transition-all", authTab === 'login' ? "text-wine-blood border-b-2 border-wine-blood" : "text-neutral-500")}
            onClick={() => setAuthTab('login')}
          >
            Login
          </button>
          <button 
            className={cn("flex-1 py-3 font-bold uppercase tracking-widest transition-all", authTab === 'register' ? "text-wine-blood border-b-2 border-wine-blood" : "text-neutral-500")}
            onClick={() => setAuthTab('register')}
          >
            Cadastro
          </button>
        </div>

        {authTab === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-wine-blood tracking-widest">E-mail</label>
              <input name="email" type="email" required className="input-field" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-wine-blood tracking-widest">Senha</label>
              <input name="password" type="password" required className="input-field" />
            </div>
            <Button type="submit" className="w-full py-4" disabled={loading}>
              {loading ? 'Entrando...' : 'Entrar na Hax'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-wine-blood tracking-widest">E-mail de Acesso</label>
              <input name="email" type="email" required className="input-field" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-wine-blood tracking-widest">Crie uma Senha</label>
              <input name="password" type="password" required className="input-field" />
            </div>
            <Button type="submit" className="w-full py-4" disabled={loading}>
              {loading ? 'Finalizando...' : 'Finalizar Conta'}
            </Button>
          </form>
        )}
      </motion.div>
    </div>
  );

  const renderSelection = (type: 'companies' | 'employees') => (
    <div className="max-w-4xl mx-auto px-6 py-20">
      <h2 className="text-4xl md:text-6xl font-black text-center uppercase mb-16 leading-none">
        {type === 'companies' ? 'O QUE ' : 'ENCONTRE '}
        <span className="text-wine-blood">{type === 'companies' ? 'PROCURA?' : 'TALENTOS'}</span>
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card 
          className="p-10 text-center cursor-pointer hover:border-wine-blood"
          onClick={() => { setFilterType('all'); navigateTo(type); }}
        >
          <div className="w-16 h-16 bg-wine-blood/10 rounded-full flex items-center justify-center mx-auto mb-6">
            {type === 'companies' ? <Globe className="text-wine-blood" /> : <Users className="text-wine-blood" />}
          </div>
          <h3 className="text-xl font-bold uppercase mb-2">{type === 'companies' ? 'Todas as Vagas' : 'Todos os Candidatos'}</h3>
          <p className="text-neutral-500 text-sm">{type === 'companies' ? 'Veja tudo o que está disponível.' : 'Explore nossa base completa.'}</p>
        </Card>
        <Card 
          className="p-10 text-center cursor-pointer hover:border-wine-blood"
          onClick={() => { setFilterType('match'); navigateTo(type); }}
        >
          <div className="w-16 h-16 bg-wine-blood/10 rounded-full flex items-center justify-center mx-auto mb-6">
            {type === 'companies' ? <Target className="text-wine-blood" /> : <Star className="text-wine-blood" />}
          </div>
          <h3 className="text-xl font-bold uppercase mb-2">{type === 'companies' ? 'Vagas para Mim' : 'Recomendados'}</h3>
          <p className="text-neutral-500 text-sm">{type === 'companies' ? 'Baseado no seu perfil atual.' : 'Talentos que dão match com você.'}</p>
        </Card>
      </div>
    </div>
  );

  const renderList = (type: 'companies' | 'employees') => (
    <div className="max-w-6xl mx-auto px-6 py-20">
      <h2 className="text-4xl md:text-6xl font-black text-center uppercase mb-16 leading-none">
        {type === 'companies' ? 'VAGAS ' : 'TALENTOS '}
        <span className="text-wine-blood">{type === 'companies' ? 'DISPONÍVEIS' : 'EM DESTAQUE'}</span>
      </h2>
      
      {loading ? (
        <div className="text-center py-20">
          <div className="inline-block w-8 h-8 border-4 border-wine-blood border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-wine-blood font-bold uppercase tracking-widest">Buscando dados na HAX...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(type === 'companies' ? companies : candidates).map((item) => (
            <div key={item.id} className="flex">
              <Card className="flex flex-col w-full">
                <div className="flex-1">
                {type === 'employees' && (
                  <div className="w-20 h-20 bg-neutral-800 rounded-full mx-auto mb-6 flex items-center justify-center border-2 border-wine-blood overflow-hidden">
                    <UserIcon size={40} className="text-neutral-600" />
                  </div>
                )}
                <h4 className="text-xl font-bold uppercase text-white mb-1">{item.name}</h4>
                <h5 className="text-sm font-bold uppercase text-wine-blood mb-4 tracking-wider">{item.role}</h5>
                
                <div className="space-y-2 mb-6">
                  {type === 'companies' ? (
                    <>
                      <div className="flex items-center gap-2 text-xs text-neutral-400">
                        <MapPin size={14} className="text-wine-blood" /> {item.location} | {item.type}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-neutral-400">
                        <DollarSign size={14} className="text-wine-blood" /> {item.salary || 'A combinar'}
                      </div>
                      {item.lat && item.lng && (
                        <MapDisplay lat={item.lat} lng={item.lng} name={item.name} />
                      )}
                    </>
                  ) : (
                    <>
                      <div className="text-xs text-neutral-400">
                        <strong className="text-wine-blood uppercase">Habilidade:</strong> {item.skill}
                      </div>
                      <div className="text-xs text-neutral-400">
                        <strong className="text-wine-blood uppercase">Exp:</strong> {item.exp}
                      </div>
                    </>
                  )}
                </div>
                
                <p className="text-sm text-neutral-500 italic mb-6 line-clamp-3">
                  {item.desc || (type === 'companies' ? 'Sem descrição.' : 'Perfil profissional em destaque.')}
                </p>
              </div>
              
              <Button 
                variant="outline" 
                className="w-full text-xs py-3"
                onClick={() => startChat(item.name)}
              >
                {type === 'companies' ? 'Tenho Interesse' : 'Contactar'}
              </Button>
            </Card>
          </div>
          ))}
          {(type === 'companies' ? companies : candidates).length === 0 && (
            <div className="col-span-full text-center py-20 text-neutral-600 uppercase font-bold tracking-widest">
              Nenhum item encontrado.
            </div>
          )}
        </div>
      )}
    </div>
  );

  const renderChat = () => (
    <div className="h-screen flex flex-col pt-20">
      <div className="flex-1 flex overflow-hidden bg-neutral-950">
        {/* Sidebar */}
        <aside className={cn(
          "fixed inset-y-0 left-0 z-40 w-80 bg-neutral-900 border-r border-neutral-800 transition-transform duration-300 md:relative md:translate-x-0",
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}>
          <div className="h-full flex flex-col">
            <div className="p-6 border-b border-wine-blood flex items-center justify-between">
              <h3 className="font-bold uppercase text-wine-blood tracking-widest">Conversas</h3>
              <button className="md:hidden text-white" onClick={() => setIsSidebarOpen(false)}><X /></button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {chatContacts.length === 0 ? (
                <div className="p-10 text-center text-neutral-600 text-xs uppercase font-bold leading-relaxed">
                  Nenhuma conversa ativa.<br/>Inicie uma através das listas.
                </div>
              ) : (
                chatContacts.map((contact) => (
                  <div 
                    key={contact.chatId}
                    className={cn(
                      "p-4 border-b border-neutral-800 cursor-pointer transition-all hover:bg-neutral-800",
                      currentChatId === contact.chatId && "bg-neutral-800 border-l-4 border-l-wine-blood"
                    )}
                    onClick={() => {
                      setCurrentChatId(contact.chatId);
                      setChatPartnerName(contact.name);
                      if (window.innerWidth < 768) setIsSidebarOpen(false);
                    }}
                  >
                    <div className="font-bold text-white text-sm">{contact.name}</div>
                    <div className="text-[10px] text-neutral-500 uppercase mt-1">Clique para abrir</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>

        {/* Main Chat Area */}
        <main className="flex-1 flex flex-col relative">
          {currentChatId ? (
            <>
              <header className="p-4 bg-neutral-900 border-b border-neutral-800 flex items-center gap-4">
                <button className="md:hidden text-white" onClick={() => setIsSidebarOpen(true)}><Menu /></button>
                <div className="w-10 h-10 bg-wine-blood/20 rounded-full flex items-center justify-center">
                  <UserIcon size={20} className="text-wine-blood" />
                </div>
                <h4 className="font-bold text-white uppercase tracking-wider">{chatPartnerName}</h4>
              </header>
              
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.map((msg, idx) => {
                  const isSent = msg.sender === currentUser?.name;
                  return (
                    <motion.div 
                      initial={{ y: 10, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      key={msg.id || idx}
                      className={cn(
                        "max-w-[80%] p-4 rounded-lg text-sm leading-relaxed",
                        isSent 
                          ? "ml-auto bg-wine-blood text-white rounded-tr-none" 
                          : "mr-auto bg-neutral-800 text-neutral-300 rounded-tl-none border border-neutral-700"
                      )}
                    >
                      {msg.text}
                      <div className={cn("text-[9px] mt-2 opacity-50", isSent ? "text-right" : "text-left")}>
                        {msg.createdAt?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </motion.div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              <div className="p-4 bg-neutral-900 border-t border-neutral-800 flex gap-3">
                <input 
                  type="text" 
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Digite sua mensagem..."
                  className="flex-1 bg-neutral-950 border border-neutral-800 p-3 text-sm text-white outline-none focus:border-wine-blood transition-all"
                />
                <button 
                  onClick={sendMessage}
                  className="w-12 h-12 bg-wine-blood text-white flex items-center justify-center hover:bg-red-700 transition-all active:scale-90"
                >
                  <Send size={18} />
                </button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-neutral-700">
              <MessageSquare size={80} className="mb-6 opacity-20" />
              <p className="uppercase font-black tracking-[0.2em] text-sm">Selecione uma conversa para começar</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-black selection:bg-wine-blood selection:text-white">
      {/* Header */}
      <header className="fixed top-0 left-0 w-full z-50 bg-black/80 backdrop-blur-md border-b border-neutral-900 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Logo onClick={() => navigateTo('home')} />
          
          <nav className="hidden md:flex items-center gap-8">
            <button onClick={() => navigateTo('about')} className="text-[10px] font-bold uppercase text-neutral-500 hover:text-white tracking-widest transition-colors">Sobre</button>
            <button onClick={() => navigateTo('select-companies')} className="text-[10px] font-bold uppercase text-neutral-500 hover:text-white tracking-widest transition-colors">Empresas</button>
            <button onClick={() => navigateTo('select-employees')} className="text-[10px] font-bold uppercase text-neutral-500 hover:text-white tracking-widest transition-colors">Talentos</button>
            <button 
              onClick={() => currentUser ? navigateTo('chat') : navigateTo('auth')} 
              className="text-[10px] font-bold uppercase text-neutral-500 hover:text-white tracking-widest transition-colors flex items-center gap-2"
            >
              Chat <MessageSquare size={14} className={currentUser ? "text-wine-bright" : ""} />
            </button>
          </nav>

          <div className="flex items-center gap-4">
            {currentUser ? (
              <div className="flex items-center gap-4">
                <span className="hidden sm:inline text-[10px] font-bold uppercase text-wine-blood tracking-widest">Olá, {currentUser.name.split(' ')[0]}</span>
                <button 
                  onClick={() => { setCurrentUser(null); navigateTo('home'); }}
                  className="p-2 text-neutral-500 hover:text-white transition-colors"
                  title="Sair"
                >
                  <LogOut size={18} />
                </button>
              </div>
            ) : (
              <Button variant="outline" className="text-[10px] px-4 py-2" onClick={() => navigateTo('auth')}>Login</Button>
            )}
          </div>
        </div>
      </header>

      {/* Back Button */}
      {currentPage !== 'home' && (
        <button 
          onClick={goBack}
          className="fixed top-24 left-6 z-40 flex items-center gap-2 text-[10px] font-black uppercase text-neutral-500 hover:text-wine-blood tracking-[0.2em] transition-all"
        >
          <ArrowLeft size={16} /> Voltar
        </button>
      )}

      {/* Pages */}
      <main className="relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            {currentPage === 'home' && renderHome()}
            {currentPage === 'auth' && renderAuth()}
            {currentPage === 'select-companies' && renderSelection('companies')}
            {currentPage === 'select-employees' && renderSelection('employees')}
            {currentPage === 'companies' && renderList('companies')}
            {currentPage === 'employees' && renderList('employees')}
            {currentPage === 'chat' && renderChat()}
            {currentPage === 'employer-form' && (
              <ProfileForm 
                type="employer" 
                onNext={(data) => {
                  setTempProfileData(data);
                  navigateTo('auth');
                  setAuthTab('register');
                }} 
              />
            )}
            {currentPage === 'candidate-form' && (
              <ProfileForm 
                type="candidate" 
                onNext={(data) => {
                  setTempProfileData(data);
                  navigateTo('auth');
                  setAuthTab('register');
                }} 
              />
            )}
            {currentPage === 'about' && (
              <div className="max-w-4xl mx-auto px-6 py-32 text-center">
                <h2 className="text-4xl md:text-6xl font-black uppercase mb-12">NOSSO <span className="text-wine-blood">TIME</span></h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-12">
                  <Card className="p-10">
                    <div className="w-32 h-32 bg-neutral-800 rounded-full mx-auto mb-6 border-2 border-wine-blood overflow-hidden grayscale hover:grayscale-0 transition-all duration-500">
                      <img src="https://picsum.photos/seed/filipe/300/300" alt="Arthur Filipe" referrerPolicy="no-referrer" />
                    </div>
                    <h4 className="text-xl font-bold uppercase mb-1">Arthur Filipe</h4>
                    <span className="text-xs font-bold text-wine-blood uppercase tracking-widest">Fundador & CEO</span>
                  </Card>
                  <Card className="p-10">
                    <div className="w-32 h-32 bg-neutral-800 rounded-full mx-auto mb-6 border-2 border-wine-blood overflow-hidden grayscale hover:grayscale-0 transition-all duration-500">
                      <img src="https://picsum.photos/seed/alberth/300/300" alt="Alberth Khawan" referrerPolicy="no-referrer" />
                    </div>
                    <h4 className="text-xl font-bold uppercase mb-1">Alberth Khawan</h4>
                    <span className="text-xs font-bold text-wine-blood uppercase tracking-widest">CTO & Lead Developer</span>
                  </Card>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
