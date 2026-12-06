import React, { useState, useEffect } from 'react';
import {
  Plus,
  Edit,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Package,
  Layers,
  Sparkles,
  Loader2,
  X,
  RefreshCw,
  Search,
  ShieldCheck,
  Image as ImageIcon
} from 'lucide-react';
import { Product, ProductCategory } from '../../types';
import { fetchAdminProducts, fetchCategories, updateAdminProduct, createAdminProduct, deleteAdminProduct } from '../../services/api';
import { getProductPrimaryImage } from '../../utils/productImages';
import { SinglePhotoUpload, MultiPhotoUpload } from './SoftCopyPhotoUploader';
import { SecurityActionModal } from './DeleteConfirmationModal';

const DEFAULT_CATEGORIES: ProductCategory[] = [
  { id: 1, name: 'Fruit Drinks', slug: 'fruit-drinks', description: '', image_url: '', display_order: 1 },
  { id: 2, name: 'Mango Drinks', slug: 'mango-drinks', description: '', image_url: '', display_order: 2 },
  { id: 3, name: 'Flavored Candy', slug: 'candy', description: '', image_url: '', display_order: 3 },
  { id: 4, name: 'Fruit Jelly', slug: 'jelly', description: '', image_url: '', display_order: 4 },
  { id: 5, name: 'Natural Mineral Water', slug: 'mineral-water', description: '', image_url: '', display_order: 5 },
];

export const ProductInventoryTab: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Edit / Add Modal
  const [editingProduct, setEditingProduct] = useState<(Product & { extraImagesList?: string[] }) | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState<number | null>(null);

  // Product Delete & Update Security Modals
  const [deleteSecurityOpen, setDeleteSecurityOpen] = useState(false);
  const [updateSecurityOpen, setUpdateSecurityOpen] = useState(false);
  const [pendingDeleteProduct, setPendingDeleteProduct] = useState<{ id: number; name: string } | null>(null);

  // New Product Form
  const [newProd, setNewProd] = useState({
    name: '',
    flavor: '',
    categoryId: 1,
    packSize: '',
    packagingType: '',
    description: '',
    qtyPerCase: '' as number | '',
    mrpPerPiece: '' as number | '',
    boxRate: '' as number | '',
    retailPrice: 20.0,
    wholesalePrice: 14.0,
    stockQuantity: 200,
    minWholesaleQty: 100,
    imageUrl: '',
    shotImageUrl: '',
    extraImages: [] as string[],
    isActive: 1,
    featured: 0,
  });

  const loadProducts = async () => {
    setLoading(true);
    try {
      const [data, cats] = await Promise.all([
        fetchAdminProducts(),
        fetchCategories().catch(() => DEFAULT_CATEGORIES),
      ]);
      setProducts(data);
      if (Array.isArray(cats) && cats.length > 0) {
        setCategories(cats);
      }
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleQuickAddStock = async (prodId: number, currentStock: number, addAmount: number) => {
    try {
      await updateAdminProduct(prodId, { stockQuantity: currentStock + addAmount });
      await loadProducts();
    } catch (err) {
      alert('Failed to update stock');
    }
  };

  const handleToggleActive = async (prod: Product) => {
    try {
      await updateAdminProduct(prod.id, { isActive: prod.is_active === 1 ? 0 : 1 });
      await loadProducts();
    } catch (err) {
      alert('Failed to toggle status');
    }
  };

  const handleDeleteProduct = (prodId: number, prodName: string) => {
    setPendingDeleteProduct({ id: prodId, name: prodName });
    setDeleteSecurityOpen(true);
  };

  const handleAuthorizedDeleteProduct = async () => {
    if (!pendingDeleteProduct) return;
    const target = pendingDeleteProduct;
    setIsDeleting(target.id);
    setDeleteSecurityOpen(false);
    try {
      await deleteAdminProduct(target.id);
      setProducts((prev) => prev.filter((p) => p.id !== target.id));
      if (editingProduct && editingProduct.id === target.id) {
        setEditingProduct(null);
      }
      try {
        await loadProducts();
      } catch (refreshErr) {
        console.warn('Product deleted, but refreshing list failed:', refreshErr);
      }
      alert(`"${target.name}" and its stored images have been permanently deleted.`);
    } catch (err: any) {
      alert('Failed to delete product: ' + (err?.message || 'Error'));
    } finally {
      setIsDeleting(null);
      setPendingDeleteProduct(null);
    }
  };

  const handleSaveEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setUpdateSecurityOpen(true);
  };

  const handleAuthorizedSaveEdit = async () => {
    if (!editingProduct) return;
    const cleanExtra = (editingProduct.extraImagesList || []).filter(Boolean);
    const resolvedImageUrl =
      (editingProduct.image_url || '').trim() ||
      (editingProduct.shot_image_url || '').trim() ||
      cleanExtra[0] ||
      '';
    if (!resolvedImageUrl) {
      alert('Please upload at least one product photo.');
      setUpdateSecurityOpen(false);
      return;
    }

    setIsSaving(true);
    try {
      await updateAdminProduct(editingProduct.id, {
        name: editingProduct.name,
        flavor: editingProduct.flavor,
        categoryId: editingProduct.category_id,
        packSize: editingProduct.pack_size,
        packagingType: editingProduct.packaging_type,
        retailPrice: editingProduct.retail_price,
        wholesalePrice: editingProduct.wholesale_price,
        qtyPerCase: editingProduct.qty_per_case ?? null,
        mrpPerPiece: editingProduct.mrp_per_piece ?? null,
        boxRate: editingProduct.box_rate ?? null,
        stockQuantity: editingProduct.stock_quantity,
        minWholesaleQty: editingProduct.min_wholesale_qty,
        description: editingProduct.description,
        imageUrl: resolvedImageUrl,
        shotImageUrl: (editingProduct.shot_image_url || '').trim(),
        isActive: editingProduct.is_active,
        featured: editingProduct.featured,
        extraImages: cleanExtra,
      });
      await loadProducts();
      setEditingProduct(null);
      setUpdateSecurityOpen(false);
    } catch (err: any) {
      alert('Failed to save product updates: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanExtra = newProd.extraImages.filter(Boolean);
    const resolvedImageUrl =
      newProd.imageUrl.trim() ||
      newProd.shotImageUrl.trim() ||
      cleanExtra[0] ||
      '';
    if (!resolvedImageUrl) {
      alert('Please upload at least one product photo.');
      return;
    }

    setIsSaving(true);
    try {
      await createAdminProduct({
        ...newProd,
        qtyPerCase: newProd.qtyPerCase === '' ? null : Number(newProd.qtyPerCase),
        mrpPerPiece: newProd.mrpPerPiece === '' ? null : Number(newProd.mrpPerPiece),
        boxRate: newProd.boxRate === '' ? null : Number(newProd.boxRate),
        imageUrl: resolvedImageUrl,
        shotImageUrl: newProd.shotImageUrl.trim() || '',
        extraImages: cleanExtra,
        isActive: newProd.isActive ? 1 : 0,
      });
      await loadProducts();
      setIsAddModalOpen(false);
      // Reset form
      setNewProd({
        name: '',
        flavor: '',
        categoryId: categories[0]?.id || 1,
        packSize: '',
        packagingType: '',
        description: '',
        qtyPerCase: '',
        mrpPerPiece: '',
        boxRate: '',
        retailPrice: 20.0,
        wholesalePrice: 14.0,
        stockQuantity: 200,
        minWholesaleQty: 100,
        imageUrl: '',
        shotImageUrl: '',
        extraImages: [],
        isActive: 1,
        featured: 0,
      });
    } catch (err: any) {
      alert('Failed to create product: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.flavor.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-3xl border border-[#E6EBDD] shadow-sm">
        <div className="relative flex-1 min-w-[200px]">
          <input
            type="text"
            placeholder="Search products by title or flavor..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-[#E6EBDD] focus:outline-none focus:border-[#138443]"
          />
          <Search className="w-4 h-4 text-[#68756B] absolute left-3 top-1/2 -translate-y-1/2" />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#138443] hover:bg-[#0d6131] text-white flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Beverage Item</span>
          </button>
          <button
            onClick={loadProducts}
            className="p-2 text-[#68756B] hover:text-[#138443] rounded-xl hover:bg-slate-100"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Product Table */}
      <div className="bg-white rounded-3xl border border-[#E6EBDD] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F4F8F0] text-[#183D2B] font-bold border-b border-[#E6EBDD]">
              <tr>
                <th className="py-3.5 px-4">Item & Packaging</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Pack Size</th>
                <th className="py-3.5 px-4 text-center">Qty / Case</th>
                <th className="py-3.5 px-4 text-right">MRP / Piece</th>
                <th className="py-3.5 px-4 text-right">Box Rate</th>
                <th className="py-3.5 px-4 text-right">Retail Rates</th>
                <th className="py-3.5 px-4 text-right">Bulk Order Rates</th>
                <th className="py-3.5 px-4 text-center">Warehouse Stock</th>
                <th className="py-3.5 px-4 text-center">Wholesale MOQ</th>
                <th className="py-3.5 px-4 text-center">Catalog Status</th>
                <th className="py-3.5 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EBDD]">
              {loading ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-[#68756B]">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#138443]" />
                    <span>Loading products inventory...</span>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-[#68756B]">
                    No products found.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const isLow = p.stock_quantity < 50;
                  return (
                    <tr key={p.id} className="hover:bg-[#FFFEF7] transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={getProductPrimaryImage(p)}
                            alt={p.name}
                            className="w-12 h-12 object-contain bg-slate-50 rounded-xl p-1 border border-[#E6EBDD]"
                          />
                          <div>
                            <div className="font-bold text-[#183D2B]">{p.name}</div>
                            <div className="text-[11px] text-[#138443] font-semibold">{p.flavor}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-[#68756B]">{p.category_name}</span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#183D2B]">{p.pack_size}</div>
                        <div className="text-[10px] text-slate-500">{p.packaging_type}</div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="font-bold text-[#183D2B]">
                          {p.qty_per_case ? `${p.qty_per_case} pcs` : '—'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="font-bold text-[#183D2B]">
                          {p.mrp_per_piece != null ? `₹${Number(p.mrp_per_piece).toFixed(2)}` : '—'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="font-bold text-[#183D2B]">
                          {p.box_rate != null ? `₹${Number(p.box_rate).toFixed(2)}` : '—'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="font-extrabold text-[#183D2B] text-sm">₹{Number(p.retail_price || 0).toFixed(2)}</span>
                        <div className="text-[10px] text-[#68756B]">Retail Rates</div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="font-extrabold text-[#138443] text-sm">₹{Number(p.wholesale_price || 0).toFixed(2)}</span>
                        <div className="text-[10px] text-emerald-700 font-semibold">Bulk Order Rates</div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                              isLow
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {p.stock_quantity} units
                          </span>
                          {/* Quick replenish buttons */}
                          <div className="flex gap-1 text-[10px]">
                            <button
                              onClick={() => handleQuickAddStock(p.id, p.stock_quantity, 50)}
                              className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-[#138443] hover:text-white transition-colors"
                              title="Add 50 units"
                            >
                              +50
                            </button>
                            <button
                              onClick={() => handleQuickAddStock(p.id, p.stock_quantity, 100)}
                              className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-[#138443] hover:text-white transition-colors"
                              title="Add 100 units"
                            >
                              +100
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="font-bold text-[#F7941D]">{p.min_wholesale_qty}+ units</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleToggleActive(p)}
                          className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] transition-all ${
                            p.is_active === 1
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                          }`}
                        >
                          {p.is_active === 1 ? 'Active (Live)' : 'Disabled'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setEditingProduct({ ...p, extraImagesList: p.extra_images ? [...p.extra_images] : [] })}
                            className="p-1.5 rounded-xl border border-[#E6EBDD] text-[#138443] hover:bg-[#F4F8F0] shadow-sm"
                            title="Edit Product Details"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(p.id, p.name)}
                            disabled={isDeleting === p.id}
                            className="p-1.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 shadow-sm transition-colors"
                            title="Delete Product"
                          >
                            {isDeleting === p.id ? (
                              <Loader2 className="w-4 h-4 animate-spin text-red-600" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#E6EBDD] space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center pb-3 border-b border-[#E6EBDD]">
              <h3 className="font-bold text-base text-[#183D2B]">Edit Product Details</h3>
              <button onClick={() => setEditingProduct(null)} className="p-1 text-slate-400 hover:text-black">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#183D2B] mb-1">Product Title</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#183D2B] mb-1">Flavor / Variety</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.flavor}
                    onChange={(e) => setEditingProduct({ ...editingProduct, flavor: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#183D2B] mb-1">Pack Size</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.pack_size}
                    onChange={(e) => setEditingProduct({ ...editingProduct, pack_size: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#183D2B] mb-1">Category</label>
                  <select
                    value={editingProduct.category_id}
                    onChange={(e) => setEditingProduct({ ...editingProduct, category_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD] bg-white"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#F8FBF4] border border-[#E6EBDD] space-y-3">
                <div className="text-[11px] font-bold text-[#183D2B] uppercase tracking-wider">
                  Price Categories & Case Breakdown
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-[#183D2B] mb-1">Qty Per Case</label>
                    <input
                      type="number"
                      min="1"
                      placeholder="e.g. 24"
                      value={editingProduct.qty_per_case ?? ''}
                      onChange={(e) => setEditingProduct({
                        ...editingProduct,
                        qty_per_case: e.target.value === '' ? null : Number(e.target.value)
                      })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD] bg-white font-bold text-[#183D2B]"
                    />
                    <span className="text-[10px] text-[#68756B]">Pieces per box/case</span>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#183D2B] mb-1">MRP Per Piece (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="e.g. 10.00"
                      value={editingProduct.mrp_per_piece ?? ''}
                      onChange={(e) => setEditingProduct({
                        ...editingProduct,
                        mrp_per_piece: e.target.value === '' ? null : Number(e.target.value)
                      })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD] bg-white font-bold text-[#183D2B]"
                    />
                    <span className="text-[10px] text-[#68756B]">Printed unit MRP</span>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#183D2B] mb-1">Box Rate (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="e.g. 180.00"
                      value={editingProduct.box_rate ?? ''}
                      onChange={(e) => setEditingProduct({
                        ...editingProduct,
                        box_rate: e.target.value === '' ? null : Number(e.target.value)
                      })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD] bg-white font-bold text-[#183D2B]"
                    />
                    <span className="text-[10px] text-[#68756B]">Rate per full box</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-semibold text-[#183D2B] mb-1">Retail Rates (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={editingProduct.retail_price}
                      onChange={(e) => setEditingProduct({ ...editingProduct, retail_price: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD] bg-white font-bold text-[#183D2B]"
                    />
                    <span className="text-[10px] text-[#68756B]">Normal Customer rate</span>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#183D2B] mb-1">Bulk Order Rates (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={editingProduct.wholesale_price || 0}
                      onChange={(e) => setEditingProduct({ ...editingProduct, wholesale_price: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-emerald-300 font-bold text-[#138443] bg-emerald-50/50"
                    />
                    <span className="text-[10px] text-emerald-700 font-medium">Dealer / Bulk rate</span>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#183D2B] mb-1">Warehouse Stock</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={editingProduct.stock_quantity}
                      onChange={(e) => setEditingProduct({ ...editingProduct, stock_quantity: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD] bg-white font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#183D2B] mb-1">Wholesale MOQ</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={editingProduct.min_wholesale_qty}
                      onChange={(e) => setEditingProduct({ ...editingProduct, min_wholesale_qty: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD] bg-white font-bold"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#183D2B] mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editingProduct.description || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD]"
                />
              </div>

              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F4F8F0] border border-[#E6EBDD] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProduct.is_active === 1}
                  onChange={(e) => setEditingProduct({ ...editingProduct, is_active: e.target.checked ? 1 : 0 })}
                  className="w-4 h-4 accent-[#138443] rounded"
                />
                <span className="font-bold text-[#183D2B]">Visible on Public Storefront (Active)</span>
              </label>

              {/* Soft Copy Photos Upload (Compressed to ~2KB for Database) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <SinglePhotoUpload
                  label="Primary Product Photo"
                  sublabel="Main soft copy (~2KB)"
                  value={editingProduct.image_url}
                  onChange={(dataUrl) => setEditingProduct({ ...editingProduct, image_url: dataUrl })}
                />
                <SinglePhotoUpload
                  label="Shot / Detail Image Photo"
                  sublabel="Secondary soft copy (~2KB)"
                  value={editingProduct.shot_image_url || ''}
                  onChange={(dataUrl) => setEditingProduct({ ...editingProduct, shot_image_url: dataUrl })}
                />
              </div>

              {/* Multiple Soft Copy Pictures */}
              <MultiPhotoUpload
                label="Multiple Product Pictures"
                images={editingProduct.extraImagesList || []}
                onChange={(imgs) => setEditingProduct({ ...editingProduct, extraImagesList: imgs })}
              />

              <div className="pt-3 border-t border-[#E6EBDD] flex items-center justify-between">
                <button
                  type="button"
                  disabled={isDeleting === editingProduct.id}
                  onClick={() => handleDeleteProduct(editingProduct.id, editingProduct.name)}
                  className="px-3 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-bold flex items-center gap-1 text-xs disabled:opacity-50"
                >
                  {isDeleting === editingProduct.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  <span>{isDeleting === editingProduct.id ? 'Deleting...' : 'Delete Product'}</span>
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="px-4 py-2 rounded-xl border border-[#E6EBDD]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-5 py-2 rounded-xl font-bold bg-[#138443] text-white hover:bg-[#0d6131] shadow"
                  >
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Product Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#E6EBDD] space-y-4 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-[#E6EBDD]">
              <div>
                <h3 className="font-bold text-base text-[#183D2B]">Add New Beverage Product</h3>
                <p className="text-[11px] text-[#68756B]">Enter details and multiple picture URLs</p>
              </div>
              <button onClick={() => setIsAddModalOpen(false)} className="p-1 text-slate-400 hover:text-black">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#183D2B] mb-1">Product Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Juci Cool Lychee Drink"
                  value={newProd.name}
                  onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#183D2B] mb-1">Flavor</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Royal Lychee"
                    value={newProd.flavor}
                    onChange={(e) => setNewProd({ ...newProd, flavor: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#183D2B] mb-1">Category</label>
                  <select
                    value={newProd.categoryId}
                    onChange={(e) => setNewProd({ ...newProd, categoryId: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD] bg-white"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#183D2B] mb-1">Pack Size</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 250 ml Bottle"
                    value={newProd.packSize}
                    onChange={(e) => setNewProd({ ...newProd, packSize: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#183D2B] mb-1">Packaging Type</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. PET Bottle"
                    value={newProd.packagingType}
                    onChange={(e) => setNewProd({ ...newProd, packagingType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD]"
                  />
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#F8FBF4] border border-[#E6EBDD] space-y-3">
                <div className="text-[11px] font-bold text-[#183D2B] uppercase tracking-wider">
                  Price Categories & Case Breakdown
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-[#183D2B] mb-1">Qty Per Case</label>
                    <input
                      type="number"
                      min="1"
                      placeholder="e.g. 24"
                      value={newProd.qtyPerCase}
                      onChange={(e) => setNewProd({
                        ...newProd,
                        qtyPerCase: e.target.value === '' ? '' : Number(e.target.value)
                      })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD] bg-white font-bold text-[#183D2B]"
                    />
                    <span className="text-[10px] text-[#68756B]">Pieces per box/case</span>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#183D2B] mb-1">MRP Per Piece (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="e.g. 10.00"
                      value={newProd.mrpPerPiece}
                      onChange={(e) => setNewProd({
                        ...newProd,
                        mrpPerPiece: e.target.value === '' ? '' : Number(e.target.value)
                      })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD] bg-white font-bold text-[#183D2B]"
                    />
                    <span className="text-[10px] text-[#68756B]">Printed unit MRP</span>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#183D2B] mb-1">Box Rate (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="e.g. 180.00"
                      value={newProd.boxRate}
                      onChange={(e) => setNewProd({
                        ...newProd,
                        boxRate: e.target.value === '' ? '' : Number(e.target.value)
                      })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD] bg-white font-bold text-[#183D2B]"
                    />
                    <span className="text-[10px] text-[#68756B]">Rate per full box</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-semibold text-[#183D2B] mb-1">Retail Rates (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={newProd.retailPrice}
                      onChange={(e) => setNewProd({ ...newProd, retailPrice: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD] bg-white font-bold text-[#183D2B]"
                    />
                    <span className="text-[10px] text-[#68756B]">Normal Customer</span>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#183D2B] mb-1">Bulk Order Rates (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={newProd.wholesalePrice}
                      onChange={(e) => setNewProd({ ...newProd, wholesalePrice: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-emerald-300 font-bold text-[#138443] bg-emerald-50/50"
                    />
                    <span className="text-[10px] text-emerald-700 font-medium">Dealer / Bulk</span>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#183D2B] mb-1">Initial Stock</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={newProd.stockQuantity}
                      onChange={(e) => setNewProd({ ...newProd, stockQuantity: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD] bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#183D2B] mb-1">Wholesale MOQ</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={newProd.minWholesaleQty}
                      onChange={(e) => setNewProd({ ...newProd, minWholesaleQty: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD] bg-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#183D2B] mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Fresh fruit beverage details..."
                  value={newProd.description}
                  onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6EBDD]"
                />
              </div>

              {/* Soft Copy Photos Upload */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <SinglePhotoUpload
                  label="Primary Product Photo"
                  sublabel="Main soft copy (~2KB)"
                  value={newProd.imageUrl}
                  onChange={(dataUrl) => setNewProd({ ...newProd, imageUrl: dataUrl })}
                />
                <SinglePhotoUpload
                  label="Shot / Detail Image Photo"
                  sublabel="Optional secondary photo (~2KB)"
                  value={newProd.shotImageUrl || ''}
                  onChange={(dataUrl) => setNewProd({ ...newProd, shotImageUrl: dataUrl })}
                />
              </div>

              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F4F8F0] border border-[#E6EBDD] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newProd.isActive === 1}
                  onChange={(e) => setNewProd({ ...newProd, isActive: e.target.checked ? 1 : 0 })}
                  className="w-4 h-4 accent-[#138443] rounded"
                />
                <span className="font-bold text-[#183D2B]">Show on Public Storefront immediately (Active)</span>
              </label>

              {/* Multiple Soft Copy Pictures */}
              <MultiPhotoUpload
                label="Multiple Pictures Choice"
                images={newProd.extraImages}
                onChange={(imgs) => setNewProd({ ...newProd, extraImages: imgs })}
              />

              <div className="pt-3 border-t border-[#E6EBDD] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E6EBDD]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl font-bold bg-[#138443] text-white hover:bg-[#0d6131] shadow"
                >
                  {isSaving ? 'Creating...' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Product Delete Security Password Modal */}
      <SecurityActionModal
        isOpen={deleteSecurityOpen}
        actionType="delete"
        title="Confirm Product Deletion"
        itemName={pendingDeleteProduct?.name || ''}
        itemType="Product"
        description="You are about to permanently remove this product and all its stored soft-copy images from the database."
        confirmButtonText="Delete Product Permanently"
        onClose={() => {
          setDeleteSecurityOpen(false);
          setPendingDeleteProduct(null);
        }}
        onConfirm={handleAuthorizedDeleteProduct}
        isLoading={isDeleting !== null}
      />

      {/* Product Update Security Password Modal */}
      <SecurityActionModal
        isOpen={updateSecurityOpen}
        actionType="update"
        title="Authorize Product Updates"
        itemName={editingProduct?.name || ''}
        itemType="Beverage Product"
        description="Please authorize modifying pricing, stock, description, or pictures for this product."
        confirmButtonText="Authorize & Save Product"
        onClose={() => setUpdateSecurityOpen(false)}
        onConfirm={handleAuthorizedSaveEdit}
        isLoading={isSaving}
      />
    </div>
  );
};
