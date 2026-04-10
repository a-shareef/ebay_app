import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  PlusCircle, 
  Image as ImageIcon, 
  Tags,
  Settings, 
  LogOut, 
  Upload, 
  Link as LinkIcon, 
  Trash2, 
  CheckCircle2,
  X,
  Menu,
  ChevronRight,
  ChevronLeft,
  Search,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { User, Image as ImageType, Category } from './types';

// --- Components ---

const Button = ({ className, variant = 'primary', ...props }: any) => {
  const variants = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700',
    secondary: 'bg-white text-gray-900 border border-gray-200 hover:bg-gray-50',
    danger: 'bg-red-600 text-white hover:bg-red-700',
    ghost: 'bg-transparent text-gray-600 hover:bg-gray-100',
  };
  return (
    <button 
      className={cn(
        'px-4 py-2 rounded-lg font-medium transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2',
        variants[variant as keyof typeof variants],
        className
      )} 
      {...props} 
    />
  );
};

const Input = ({ className, ...props }: any) => (
  <input 
    className={cn(
      'w-full px-4 py-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all',
      className
    )} 
    {...props} 
  />
);

const Modal = ({ isOpen, onClose, title, children, footer }: any) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-6 py-6">
          {children}
        </div>
        {footer && (
          <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3">
            {footer}
          </div>
        )}
      </motion.div>
    </div>
  );
};

// --- Auth Pages ---

const AuthPage = ({ onLogin }: { onLogin: (user: User) => void }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const endpoint = isLogin ? '/api/login' : '/api/signup';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Something went wrong');
      
      if (isLogin) {
        onLogin(data.user);
      } else {
        setIsLogin(true);
        setError('Account created! Please login.');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border border-gray-100"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-200">
            <ImageIcon className="text-white w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">ImageVault</h1>
          <p className="text-gray-500 mt-1">{isLogin ? 'Welcome back!' : 'Create your account'}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <Input 
              type="email" 
              placeholder="you@example.com" 
              value={email}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <Input 
              type="password" 
              placeholder="••••••••" 
              value={password}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
              required
            />
          </div>
          
          {error && (
            <p className={cn("text-sm text-center", error.includes('created') ? "text-green-600" : "text-red-600")}>
              {error}
            </p>
          )}

          <Button type="submit" className="w-full py-3" disabled={loading}>
            {loading ? <Loader2 className="animate-spin w-5 h-5" /> : (isLogin ? 'Sign In' : 'Create Account')}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={() => setIsLogin(!isLogin)}
            className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
          >
            {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const CategoryManagementPage = ({ onAuthError }: { onAuthError: () => void }) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories');
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories);
      } else if (res.status === 401) {
        onAuthError();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName }),
      });
      if (res.ok) {
        setNewName('');
        fetchCategories();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!editName.trim()) return;
    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName }),
      });
      if (res.ok) {
        setEditingId(null);
        fetchCategories();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        fetchCategories();
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="animate-spin text-indigo-600" /></div>;

  return (
    <div className="max-w-2xl mx-auto">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Categories</h1>
        <p className="text-gray-500">Organize your images with custom categories</p>
      </header>

      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm mb-8">
        <h2 className="text-lg font-semibold mb-4">Add New Category</h2>
        <form onSubmit={handleAdd} className="flex gap-3">
          <Input 
            placeholder="Category name (e.g. Nature, Work, Personal)" 
            value={newName}
            onChange={(e: any) => setNewName(e.target.value)}
          />
          <Button type="submit">Add</Button>
        </form>
      </div>

      <div className="space-y-4">
        {categories.map(cat => (
          <div key={cat.id} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between group">
            {editingId === cat.id ? (
              <div className="flex-1 flex gap-2">
                <Input 
                  value={editName}
                  onChange={(e: any) => setEditName(e.target.value)}
                  autoFocus
                />
                <Button onClick={() => handleUpdate(cat.id)}>Save</Button>
                <Button variant="secondary" onClick={() => setEditingId(null)}>Cancel</Button>
              </div>
            ) : (
              <>
                <span className="font-medium text-gray-900">{cat.name}</span>
                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => {
                      setEditingId(cat.id);
                      setEditName(cat.name);
                    }}
                  >
                    Edit
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => handleDelete(cat.id)}
                  >
                    Delete
                  </Button>
                </div>
              </>
            )}
          </div>
        ))}
        {categories.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <Tags className="w-12 h-12 mx-auto mb-2 opacity-20" />
            <p>No categories created yet</p>
          </div>
        )}
      </div>
    </div>
  );
};

// --- Dashboard Pages ---

const AddImagePage = ({ onAuthError }: { onAuthError: () => void }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [linksText, setLinksText] = useState('');
  const [previews, setPreviews] = useState<string[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch('/api/categories');
        if (res.ok) {
          const data = await res.json();
          setCategories(data.categories);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchCategories();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setFiles(prev => [...prev, ...newFiles]);
      
      const newPreviews = newFiles.map(file => URL.createObjectURL(file as unknown as Blob));
      setPreviews(prev => [...prev, ...newPreviews]);
    }
  };

  const handleLinksChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setLinksText(e.target.value);
  };

  const handleSubmit = async () => {
    setLoading(true);
    const formData = new FormData();
    files.forEach(file => formData.append('images', file));
    
    const links = linksText.split('\n').map(l => l.trim()).filter(l => l !== '');
    formData.append('links', JSON.stringify(links));
    if (selectedCategoryId) {
      formData.append('categoryId', selectedCategoryId);
    }

    try {
      const res = await fetch('/api/images/upload', {
        method: 'POST',
        body: formData,
      });
      if (res.ok) {
        setSuccess(true);
        setFiles([]);
        setPreviews([]);
        setLinksText('');
        setTimeout(() => setSuccess(false), 3000);
      } else {
        if (res.status === 401) {
          onAuthError();
          return;
        }
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Failed to upload images');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const removePreview = (index: number) => {
    setPreviews(prev => prev.filter((_, i) => i !== index));
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const linkPreviews = linksText.split('\n').map(l => l.trim()).filter(l => l !== '');

  return (
    <div className="max-w-4xl mx-auto">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Add Images</h1>
        <p className="text-gray-500">Upload local files or paste image URLs</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Tags className="w-5 h-5 text-indigo-600" />
              Category
            </h2>
            <select 
              className="w-full px-4 py-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
            >
              <option value="">No Category</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Upload className="w-5 h-5 text-indigo-600" />
              Local Upload
            </h2>
            <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center hover:border-indigo-400 transition-colors cursor-pointer relative">
              <input 
                type="file" 
                multiple 
                accept="image/*" 
                onChange={handleFileChange}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <PlusCircle className="w-10 h-10 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600">Click or drag images to upload</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <LinkIcon className="w-5 h-5 text-indigo-600" />
              Image Links
            </h2>
            <textarea 
              className="w-full h-32 p-4 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-none"
              placeholder="Paste image links here (one per line)..."
              value={linksText}
              onChange={handleLinksChange}
            />
          </div>

          {error && <p className="text-sm text-red-600 text-center">{error}</p>}

          <Button 
            className="w-full py-4 text-lg shadow-lg shadow-indigo-100" 
            onClick={handleSubmit}
            disabled={loading || (files.length === 0 && linkPreviews.length === 0)}
          >
            {loading ? <Loader2 className="animate-spin" /> : (success ? <CheckCircle2 /> : 'Save to Vault')}
          </Button>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm min-h-[400px]">
          <h2 className="text-lg font-semibold mb-4">Preview</h2>
          <div className="grid grid-cols-2 gap-4">
            <AnimatePresence>
              {previews.map((url, i) => (
                <motion.div 
                  key={`file-${i}`}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="relative group aspect-square rounded-lg overflow-hidden bg-gray-100 border border-gray-200"
                >
                  <img src={url} alt="preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  <button 
                    onClick={() => removePreview(i)}
                    className="absolute top-2 right-2 p-1 bg-white/80 backdrop-blur-sm rounded-full text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </motion.div>
              ))}
              {linkPreviews.map((url, i) => (
                <motion.div 
                  key={`link-${i}`}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative aspect-square rounded-lg overflow-hidden bg-gray-100 border border-gray-200"
                >
                  <img src={url} alt="preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  <div className="absolute top-2 left-2 px-2 py-0.5 bg-indigo-600 text-white text-[10px] font-bold rounded-full uppercase">Link</div>
                </motion.div>
              ))}
            </AnimatePresence>
            {previews.length === 0 && linkPreviews.length === 0 && (
              <div className="col-span-2 flex flex-col items-center justify-center h-64 text-gray-400">
                <ImageIcon className="w-12 h-12 mb-2 opacity-20" />
                <p>No previews yet</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const ViewImagesPage = ({ onAuthError }: { onAuthError: () => void }) => {
  const [images, setImages] = useState<ImageType[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  // Categories
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('');
  
  // Search and Pagination State
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const limit = 10;

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch('/api/categories');
        if (res.ok) {
          const data = await res.json();
          setCategories(data.categories);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchCategories();
  }, []);

  const fetchImages = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        search: searchQuery,
        page: currentPage.toString(),
        limit: limit.toString()
      });
      if (selectedCategoryFilter) {
        params.append('categoryId', selectedCategoryFilter);
      }
      
      const res = await fetch(`/api/images?${params.toString()}`);
      const contentType = res.headers.get('content-type');
      
      if (!res.ok) {
        if (res.status === 401) {
          onAuthError();
          return;
        }
        const errorData = contentType?.includes('application/json') 
          ? await res.json() 
          : { error: `Server returned ${res.status}` };
        throw new Error(errorData.error || `Server returned ${res.status}`);
      }

      if (!contentType?.includes('application/json')) {
        const text = await res.text();
        console.error('Expected JSON but got:', text.substring(0, 100));
        throw new Error('Server returned non-JSON response. Check console for details.');
      }

      const data = await res.json();
      if (data && Array.isArray(data.images)) {
        setImages(data.images);
        setTotalPages(data.pagination.totalPages || 1);
        setTotalItems(data.pagination.total || 0);
      } else {
        console.error('Expected array of images in data.images, got:', data);
        setImages([]);
      }
    } catch (err: any) {
      console.error('Fetch images error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchImages();
  }, [currentPage]);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (currentPage !== 1) {
        setCurrentPage(1);
      } else {
        fetchImages();
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery, selectedCategoryFilter]);

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const confirmDelete = async () => {
    try {
      const res = await fetch('/api/images', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds }),
      });
      if (res.ok) {
        setImages(prev => prev.filter(img => !selectedIds.includes(img.id)));
        setSelectedIds([]);
        setIsDeleteModalOpen(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="animate-spin text-indigo-600" /></div>;

  if (error) return (
    <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-2xl text-center">
      <X className="w-12 h-12 mx-auto mb-2 opacity-50" />
      <h2 className="text-lg font-semibold">Failed to load images</h2>
      <p className="text-sm opacity-80 mb-4">{error}</p>
      <Button variant="secondary" onClick={fetchImages}>Try Again</Button>
    </div>
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Your Vault</h1>
          <p className="text-gray-500">{totalItems} images stored</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <select 
            className="w-full sm:w-48 px-4 py-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm"
            value={selectedCategoryFilter}
            onChange={(e) => setSelectedCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input 
              placeholder="Search images..." 
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {selectedIds.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-4"
            >
              <span className="text-sm font-medium text-gray-600 whitespace-nowrap">{selectedIds.length} selected</span>
              <Button variant="danger" onClick={() => setIsDeleteModalOpen(true)}>
                <Trash2 className="w-4 h-4" />
                Delete
              </Button>
            </motion.div>
          )}
        </div>
      </header>

      {/* Pagination Controls (Top) */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500">
            Page <span className="font-medium text-gray-900">{currentPage}</span> of <span className="font-medium text-gray-900">{totalPages}</span>
          </p>
          <div className="flex items-center gap-2">
            <Button 
              variant="secondary" 
              size="sm" 
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => prev - 1)}
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </Button>
            <Button 
              variant="secondary" 
              size="sm" 
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(prev => prev + 1)}
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-64"><Loader2 className="animate-spin text-indigo-600" /></div>
      ) : !Array.isArray(images) || images.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
          <ImageIcon className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900">Vault is empty</h2>
          <p className="text-gray-500 mb-6">Start by adding some images to your collection.</p>
          <Button onClick={() => window.location.hash = 'add'}>Add Your First Image</Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {images.map(img => (
            <motion.div 
              layout
              key={img.id}
              className={cn(
                "group relative aspect-square rounded-2xl overflow-hidden bg-white border-2 transition-all cursor-pointer",
                selectedIds.includes(img.id) ? "border-indigo-600 ring-4 ring-indigo-50" : "border-transparent hover:border-gray-200 shadow-sm"
              )}
              onClick={() => toggleSelect(img.id)}
            >
              <img 
                src={img.url} 
                alt="vault" 
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                referrerPolicy="no-referrer"
              />
              
              {/* Checkbox Overlay */}
              <div className={cn(
                "absolute bottom-3 right-3 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all",
                selectedIds.includes(img.id) 
                  ? "bg-indigo-600 border-indigo-600 text-white" 
                  : "bg-white/80 border-gray-300 text-transparent group-hover:border-indigo-400"
              )}>
                <CheckCircle2 className="w-4 h-4" />
              </div>

              {img.type === 'link' && (
                <div className="absolute top-3 left-3 px-2 py-0.5 bg-indigo-600/90 backdrop-blur-sm text-white text-[10px] font-bold rounded-full uppercase">Link</div>
              )}

              {img.categoryName && (
                <div className="absolute top-3 right-3 px-2 py-0.5 bg-white/90 backdrop-blur-sm text-gray-900 text-[10px] font-bold rounded-full">{img.categoryName}</div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Pagination Controls (Bottom) */}
      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 pt-8">
          <Button 
            variant="secondary" 
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(prev => prev - 1)}
          >
            <ChevronLeft className="w-4 h-4 mr-2" />
            Previous
          </Button>
          <div className="flex items-center gap-2">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={cn(
                  "w-10 h-10 rounded-xl font-medium transition-all",
                  currentPage === page 
                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100" 
                    : "bg-white text-gray-600 hover:bg-gray-50 border border-gray-100"
                )}
              >
                {page}
              </button>
            ))}
          </div>
          <Button 
            variant="secondary" 
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(prev => prev + 1)}
          >
            Next
            <ChevronRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      )}

      <AnimatePresence>
        <Modal 
          isOpen={isDeleteModalOpen} 
          onClose={() => setIsDeleteModalOpen(false)}
          title="Delete Images"
          footer={
            <>
              <Button variant="secondary" onClick={() => setIsDeleteModalOpen(false)}>Cancel</Button>
              <Button variant="danger" onClick={confirmDelete}>Delete {selectedIds.length} Items</Button>
            </>
          }
        >
          <p className="text-gray-600">
            Are you sure you want to delete {selectedIds.length} selected images? This action cannot be undone.
          </p>
        </Modal>
      </AnimatePresence>
    </div>
  );
};

const SettingsPage = () => (
  <div className="max-w-2xl">
    <h1 className="text-3xl font-bold text-gray-900 mb-8">Settings</h1>
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">Profile</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
            <Input disabled value="user@example.com" />
          </div>
          <Button variant="secondary">Change Password</Button>
        </div>
      </div>
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
        <h2 className="text-lg font-semibold mb-4 text-red-600">Danger Zone</h2>
        <p className="text-sm text-gray-500 mb-4">Once you delete your account, there is no going back. Please be certain.</p>
        <Button variant="danger">Delete Account</Button>
      </div>
    </div>
  </div>
);

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('view');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();

    const handleHash = () => {
      const hash = window.location.hash.replace('#', '');
      if (['view', 'add', 'categories', 'settings'].includes(hash)) {
        setActiveTab(hash);
      }
    };
    window.addEventListener('hashchange', handleHash);
    handleHash();
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const handleLogout = async () => {
    await fetch('/api/logout', { method: 'POST' });
    setUser(null);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50"><Loader2 className="animate-spin text-indigo-600 w-10 h-10" /></div>;

  if (!user) return <AuthPage onLogin={setUser} />;

  const navItems = [
    { id: 'view', label: 'View Images', icon: ImageIcon },
    { id: 'add', label: 'Add Image', icon: PlusCircle },
    { id: 'categories', label: 'Categories', icon: Tags },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 280 : 80 }}
        className="fixed left-0 top-0 h-full bg-white border-r border-gray-200 z-50 flex flex-col"
      >
        <div className="p-6 flex items-center justify-between">
          {isSidebarOpen && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                <ImageIcon className="text-white w-5 h-5" />
              </div>
              <span className="font-bold text-xl text-gray-900">Vault</span>
            </div>
          )}
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-gray-100 rounded-lg text-gray-500"
          >
            {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                window.location.hash = item.id;
              }}
              className={cn(
                "w-full flex items-center gap-3 p-3 rounded-xl transition-all group",
                activeTab === item.id 
                  ? "bg-indigo-50 text-indigo-600" 
                  : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              <item.icon className={cn("w-6 h-6", activeTab === item.id ? "text-indigo-600" : "text-gray-400 group-hover:text-gray-600")} />
              {isSidebarOpen && <span className="font-medium">{item.label}</span>}
              {isSidebarOpen && activeTab === item.id && <ChevronRight className="ml-auto w-4 h-4" />}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-100">
          <div className={cn("flex items-center gap-3 p-3 mb-2", !isSidebarOpen && "justify-center")}>
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
              {user.email[0].toUpperCase()}
            </div>
            {isSidebarOpen && (
              <div className="overflow-hidden">
                <p className="text-sm font-semibold text-gray-900 truncate">{user.email}</p>
                <p className="text-xs text-gray-500">Pro Plan</p>
              </div>
            )}
          </div>
          <button 
            onClick={handleLogout}
            className={cn(
              "w-full flex items-center gap-3 p-3 rounded-xl text-red-600 hover:bg-red-50 transition-all",
              !isSidebarOpen && "justify-center"
            )}
          >
            <LogOut className="w-6 h-6" />
            {isSidebarOpen && <span className="font-medium">Logout</span>}
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main 
        className="flex-1 transition-all duration-300"
        style={{ marginLeft: isSidebarOpen ? 280 : 80 }}
      >
        <div className="p-8 lg:p-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'view' && <ViewImagesPage onAuthError={() => setUser(null)} />}
              {activeTab === 'add' && <AddImagePage onAuthError={() => setUser(null)} />}
              {activeTab === 'categories' && <CategoryManagementPage onAuthError={() => setUser(null)} />}
              {activeTab === 'settings' && <SettingsPage />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
