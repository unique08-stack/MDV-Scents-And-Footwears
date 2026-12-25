import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  Database,
  Loader2,
  LogOut,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { formatPrice, PRODUCTS as SEED_PRODUCTS } from '../data/catalog';
import { ADMIN_EMAIL, isAdminUser } from '../lib/adminConfig';
import {
  deleteProductFromDb,
  saveProductToDb,
  seedProductsToDb,
  slugifyProductId,
  uploadProductImage,
} from '../lib/productDb';
import {
  FragranceGender,
  Product,
  ProductCategory,
  ProductDetailRow,
  ProductVariant,
} from '../types';
import { ResilientImage } from './ResilientImage';

interface AdminPageProps {
  user: User | null;
  authReady: boolean;
  dbProducts: Product[];
  dbProductsLoading: boolean;
  onRefreshProducts: () => Promise<void>;
  onGoogleSignIn: () => void;
  onEmailSignIn: (email: string, password: string) => void;
  onSignOut: () => void;
  authError: string | null;
  signingIn: boolean;
  onReturnHome: () => void;
}

const BACKDROP_SWATCHES = [
  { label: 'Warm Stone', value: '#eae4da' },
  { label: 'Soft Ivory', value: '#f3efe8' },
  { label: 'Deep Espresso', value: '#271912' },
  { label: 'Dark Umber', value: '#1e140e' },
];

const DEFAULT_SHOE_SIZES = ['EU 38', 'EU 39', 'EU 40', 'EU 41', 'EU 42', 'EU 43', 'EU 44', 'EU 45', 'EU 46'];

interface DraftForm {
  id: string;
  isNew: boolean;
  category: ProductCategory;
  name: string;
  subtitle: string;
  basePrice: string;
  stock: string;
  availabilityLabel: string;
  description: string;
  storyNote: string;
  imageBg: string;
  images: string[];
  // Perfume
  volumes: { label: string; price: string }[];
  topNotes: string;
  heartNotes: string;
  baseNotes: string;
  longevity: string;
  gender: FragranceGender;
  // Footwear
  sizes: string[];
  colors: string[];
  materialNote: string;
  constructionNote: string;
  fitNote: string;
}

function createEmptyDraft(category: ProductCategory): DraftForm {
  return {
    id: '',
    isNew: true,
    category,
    name: '',
    subtitle:
      category === 'Footwear'
        ? 'Hand-Lasted Footwear'
        : category === 'Sets'
        ? 'Curated Fragrance Coffret'
        : 'Eau de Parfum',
    basePrice: category === 'Footwear' ? '280' : '115',
    stock: '10',
    availabilityLabel: '',
    description: '',
    storyNote: '',
    imageBg: category === 'Footwear' ? '#eae4da' : '#271912',
    images: [],
    volumes:
      category === 'Sets'
        ? [{ label: '3 × 15ml Coffret', price: '95' }]
        : [
            { label: '50ml', price: '115' },
            { label: '100ml', price: '165' },
          ],
    topNotes: '',
    heartNotes: '',
    baseNotes: '',
    longevity: '7 – 9 hours on skin',
    gender: 'Unisex',
    sizes: ['EU 39', 'EU 40', 'EU 41', 'EU 42', 'EU 43', 'EU 44'],
    colors: ['Espresso Suede'],
    materialNote: '',
    constructionNote: '',
    fitNote: 'True to size',
  };
}

function productToDraft(product: Product): DraftForm {
  const findDetail = (label: string) =>
    product.details.find((d) => d.label.toLowerCase() === label.toLowerCase())?.value ?? '';

  return {
    id: product.id,
    isNew: false,
    category: product.category,
    name: product.name,
    subtitle: product.subtitle,
    basePrice: String(product.basePrice),
    stock: String(product.stock),
    availabilityLabel: product.availabilityLabel ?? '',
    description: product.description,
    storyNote: product.storyNote ?? '',
    imageBg: product.imageBg || '#eae4da',
    images: product.images && product.images.length > 0 ? [...product.images] : [product.image],
    volumes:
      product.category !== 'Footwear' && product.variants.length > 0
        ? product.variants.map((v) => ({ label: v.label, price: String(v.price) }))
        : [
            { label: '50ml', price: String(product.basePrice) },
          ],
    topNotes: product.topNotes ?? findDetail('Top Notes'),
    heartNotes: product.heartNotes ?? findDetail('Heart Notes'),
    baseNotes: product.baseNotes ?? findDetail('Base Notes'),
    longevity: product.longevity ?? findDetail('Longevity'),
    gender: product.gender ?? 'Unisex',
    sizes:
      product.sizes && product.sizes.length > 0
        ? [...product.sizes]
        : product.category === 'Footwear'
        ? product.variants.map((v) => v.label)
        : ['EU 39', 'EU 40', 'EU 41', 'EU 42', 'EU 43', 'EU 44'],
    colors:
      product.colors && product.colors.length > 0
        ? [...product.colors]
        : findDetail('Colors')
        ? findDetail('Colors').split(',').map((s) => s.trim()).filter(Boolean)
        : [],
    materialNote: findDetail('Upper'),
    constructionNote: findDetail('Construction') || findDetail('Sole'),
    fitNote: findDetail('Fit'),
  };
}

export function AdminPage({
  user,
  authReady,
  dbProducts,
  dbProductsLoading,
  onRefreshProducts,
  onGoogleSignIn,
  onEmailSignIn,
  onSignOut,
  authError,
  signingIn,
  onReturnHome,
}: AdminPageProps) {
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [draft, setDraft] = useState<DraftForm | null>(null);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [colorInput, setColorInput] = useState('');
  const [customSizeInput, setCustomSizeInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const authorized = isAdminUser(user?.email, user?.emailVerified);

  const stats = useMemo(() => {
    const total = dbProducts.length;
    const fragrances = dbProducts.filter((p) => p.category !== 'Footwear').length;
    const footwear = dbProducts.filter((p) => p.category === 'Footwear').length;
    const lowStock = dbProducts.filter((p) => p.stock <= 5).length;
    return { total, fragrances, footwear, lowStock };
  }, [dbProducts]);

  const missingSeedCount = useMemo(() => {
    const existingIds = new Set(dbProducts.map((p) => p.id));
    return SEED_PRODUCTS.filter((p) => !existingIds.has(p.id)).length;
  }, [dbProducts]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#f4f0e9] text-[#1e1814] flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-[#7b7267]" />
      </div>
    );
  }

  // Gate 1: Not signed in
  if (!user) {
    return (
      <div className="min-h-screen bg-[#f4f0e9] text-[#1e1814] flex flex-col items-center justify-center px-6 py-16">
        <div className="w-full max-w-md bg-[#f8f5f0] border border-[#dad2c6] p-8 md:p-10">
          <p className="text-[11px] tracking-[0.18em] uppercase text-[#7b7267]">
            MDV Atelier
          </p>
          <h1 className="mt-2 font-serif text-[32px] leading-tight text-[#1e1814]">
            Studio Access
          </h1>
          <p className="mt-2 text-[14px] text-[#5c544b] leading-relaxed">
            Sign in with the authorized administrator account to manage inventory, pricing, and imagery.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onEmailSignIn(loginEmail, loginPassword);
            }}
            className="mt-7 space-y-4"
          >
            <div>
              <label htmlFor="admin-email" className="block text-[12px] text-[#5c544b] mb-1.5">
                Email Address
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full h-11 px-3.5 bg-transparent border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
              />
            </div>
            <div>
              <label htmlFor="admin-password" className="block text-[12px] text-[#5c544b] mb-1.5">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full h-11 px-3.5 bg-transparent border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
              />
            </div>

            {authError && (
              <p className="text-[13px] text-[#8c2d23]" role="alert">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={signingIn}
              className="w-full h-11 bg-[#1c130e] text-[#f8f5f0] hover:bg-[#35241a] disabled:opacity-60 text-[12px] tracking-[0.14em] uppercase transition-colors cursor-pointer"
            >
              {signingIn ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-4">
            <div className="h-px flex-1 bg-[#dad2c6]" />
            <span className="text-[11px] tracking-[0.14em] uppercase text-[#7b7267]">or</span>
            <div className="h-px flex-1 bg-[#dad2c6]" />
          </div>

          <button
            type="button"
            onClick={onGoogleSignIn}
            disabled={signingIn}
            className="w-full h-11 border border-[#1c130e] text-[#1c130e] hover:bg-[#1c130e] hover:text-[#f8f5f0] text-[12px] tracking-[0.12em] uppercase transition-colors cursor-pointer"
          >
            Continue with Google
          </button>

          <button
            type="button"
            onClick={onReturnHome}
            className="mt-6 block w-full text-center text-[12px] text-[#7b7267] hover:text-[#1e1814] underline underline-offset-4 cursor-pointer"
          >
            Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  // Gate 2: Signed in, but not the verified admin email
  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#f4f0e9] text-[#1e1814] flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="w-full max-w-md bg-[#f8f5f0] border border-[#dad2c6] p-8 md:p-10">
          <p className="text-[11px] tracking-[0.18em] uppercase text-[#7b7267]">
            Restricted
          </p>
          <h1 className="mt-2 font-serif text-[32px] leading-tight text-[#1e1814]">
            Access Denied
          </h1>
          <p className="mt-3 text-[14px] text-[#5c544b] leading-relaxed">
            {user.email} does not have permission to access this studio
            {!user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL
              ? ' because the email address has not been verified yet. Please verify your email and reload.'
              : '.'}
          </p>
          <div className="mt-7 flex flex-col gap-3">
            <button
              type="button"
              onClick={onReturnHome}
              className="w-full h-11 bg-[#1c130e] text-[#f8f5f0] hover:bg-[#35241a] text-[12px] tracking-[0.14em] uppercase transition-colors cursor-pointer"
            >
              Return to Storefront
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="w-full h-11 border border-[#dad2c6] text-[#5c544b] hover:border-[#1c130e] hover:text-[#1e1814] text-[12px] tracking-[0.12em] uppercase transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSeed = async () => {
    setSeeding(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const { seeded, skipped } = await seedProductsToDb(SEED_PRODUCTS);
      await onRefreshProducts();
      setStatusMessage(
        seeded > 0
          ? `Seeded ${seeded} product${seeded === 1 ? '' : 's'} into Firestore${skipped > 0 ? ` (${skipped} already existed)` : ''}.`
          : 'All 6 starter products are already seeded in Firestore.'
      );
    } catch {
      setErrorMessage('Could not seed products to Firestore. Check permissions and try again.');
    } finally {
      setSeeding(false);
    }
  };

  const handleUploadFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!draft || !e.target.files || e.target.files.length === 0) return;
    const files = Array.from(e.target.files);
    const remainingSlots = Math.max(0, 8 - draft.images.length);
    if (remainingSlots === 0) {
      setErrorMessage('Each product supports up to 8 images.');
      return;
    }

    setUploading(true);
    setErrorMessage(null);
    try {
      const targetId = draft.id || slugifyProductId(draft.name || 'new-product');
      const uploadedUrls: string[] = [];
      for (const file of files.slice(0, remainingSlots)) {
        const url = await uploadProductImage(targetId, file);
        uploadedUrls.push(url);
      }
      setDraft((prev) => (prev ? { ...prev, images: [...prev.images, ...uploadedUrls].slice(0, 8) } : prev));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to upload selected images.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    if (!draft) return;
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (draft.images.length >= 8) {
      setErrorMessage('Each product supports up to 8 images.');
      return;
    }
    setDraft({ ...draft, images: [...draft.images, trimmed] });
    setImageUrlInput('');
    setErrorMessage(null);
  };

  const moveImage = (index: number, delta: number) => {
    if (!draft) return;
    const target = index + delta;
    if (target < 0 || target >= draft.images.length) return;
    const copy = [...draft.images];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setDraft({ ...draft, images: copy });
  };

  const removeImage = (index: number) => {
    if (!draft) return;
    setDraft({ ...draft, images: draft.images.filter((_, i) => i !== index) });
  };

  const handleToggleShoeSize = (size: string) => {
    if (!draft) return;
    const exists = draft.sizes.includes(size);
    setDraft({
      ...draft,
      sizes: exists ? draft.sizes.filter((s) => s !== size) : [...draft.sizes, size],
    });
  };

  const handleAddCustomSize = () => {
    if (!draft) return;
    const trimmed = customSizeInput.trim();
    if (!trimmed || draft.sizes.includes(trimmed) || draft.sizes.length >= 20) return;
    setDraft({ ...draft, sizes: [...draft.sizes, trimmed] });
    setCustomSizeInput('');
  };

  const handleAddColor = () => {
    if (!draft) return;
    const trimmed = colorInput.trim();
    if (!trimmed || draft.colors.includes(trimmed) || draft.colors.length >= 12) return;
    setDraft({ ...draft, colors: [...draft.colors, trimmed] });
    setColorInput('');
  };

  const handleSaveDraft = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;

    setErrorMessage(null);
    setStatusMessage(null);

    if (!draft.name.trim()) {
      setErrorMessage('Product name is required.');
      return;
    }
    if (!draft.description.trim()) {
      setErrorMessage('Product description is required.');
      return;
    }
    if (draft.images.length === 0) {
      setErrorMessage('Please upload or add at least one product image.');
      return;
    }

    const basePrice = Number(draft.basePrice);
    if (!Number.isFinite(basePrice) || basePrice <= 0) {
      setErrorMessage('Please enter a valid positive price.');
      return;
    }

    const stock = Math.max(0, Math.round(Number(draft.stock)));
    if (!Number.isFinite(stock)) {
      setErrorMessage('Please enter a valid stock count.');
      return;
    }

    const productId = draft.isNew ? slugifyProductId(draft.name) : draft.id;

    let variants: ProductVariant[] = [];
    const details: ProductDetailRow[] = [];
    let shortSpec = '';
    let variantHeading = '';

    if (draft.category === 'Footwear') {
      if (draft.sizes.length === 0) {
        setErrorMessage('Select at least one available shoe size.');
        return;
      }
      variantHeading = 'EU Size';
      variants = draft.sizes.map((size) => ({
        id: slugifyProductId(size),
        label: size,
        price: basePrice,
      }));
      const firstSize = draft.sizes[0];
      const lastSize = draft.sizes[draft.sizes.length - 1];
      const colorPreview = draft.colors.length > 0 ? draft.colors[0] : draft.subtitle;
      shortSpec = `${colorPreview} · ${draft.sizes.length > 1 ? `${firstSize}–${lastSize}` : firstSize}`;

      if (draft.colors.length > 0) details.push({ label: 'Colors', value: draft.colors.join(', ') });
      if (draft.materialNote.trim()) details.push({ label: 'Upper', value: draft.materialNote.trim() });
      if (draft.constructionNote.trim()) {
        details.push({ label: 'Construction', value: draft.constructionNote.trim() });
      }
      if (draft.fitNote.trim()) details.push({ label: 'Fit', value: draft.fitNote.trim() });
    } else {
      const validVols = draft.volumes.filter((v) => v.label.trim() && Number(v.price) > 0);
      if (validVols.length === 0) {
        setErrorMessage('Add at least one bottle volume with a valid price.');
        return;
      }
      variantHeading = draft.category === 'Sets' ? 'Edition' : 'Bottle Volume';
      variants = validVols.map((v) => ({
        id: slugifyProductId(v.label),
        label: v.label.trim(),
        price: Number(v.price),
      }));
      shortSpec = `${draft.subtitle || 'Eau de Parfum'} · ${variants.map((v) => v.label).join(' / ')}`;

      if (draft.topNotes.trim()) details.push({ label: 'Top Notes', value: draft.topNotes.trim() });
      if (draft.heartNotes.trim()) details.push({ label: 'Heart Notes', value: draft.heartNotes.trim() });
      if (draft.baseNotes.trim()) details.push({ label: 'Base Notes', value: draft.baseNotes.trim() });
      if (draft.longevity.trim()) details.push({ label: 'Longevity', value: draft.longevity.trim() });
      details.push({ label: 'Profile', value: draft.gender });
    }

    const keywords = Array.from(
      new Set(
        [
          draft.name,
          draft.category,
          draft.subtitle,
          draft.category === 'Footwear' ? draft.colors.join(' ') : draft.gender,
          draft.topNotes,
        ]
          .join(' ')
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .filter((w) => w.length >= 2)
      )
    ).slice(0, 20);

    const productRecord: Product = {
      id: productId,
      name: draft.name.trim(),
      subtitle:
        draft.subtitle.trim() ||
        (draft.category === 'Footwear' ? 'Hand-Lasted Footwear' : 'Eau de Parfum'),
      category: draft.category,
      shortSpec,
      basePrice: draft.category !== 'Footwear' ? variants[0].price : basePrice,
      stock,
      image: draft.images[0],
      images: draft.images,
      imageBg: draft.imageBg,
      imagePosition: 'object-center',
      description: draft.description.trim(),
      storyNote: draft.storyNote.trim(),
      availabilityLabel: draft.availabilityLabel.trim() || undefined,
      variantHeading,
      variants,
      details,
      topNotes: draft.category !== 'Footwear' ? draft.topNotes.trim() || undefined : undefined,
      heartNotes: draft.category !== 'Footwear' ? draft.heartNotes.trim() || undefined : undefined,
      baseNotes: draft.category !== 'Footwear' ? draft.baseNotes.trim() || undefined : undefined,
      longevity: draft.category !== 'Footwear' ? draft.longevity.trim() || undefined : undefined,
      gender: draft.category !== 'Footwear' ? draft.gender : undefined,
      bottleVolumes:
        draft.category !== 'Footwear' ? variants.map((v) => v.label) : undefined,
      sizes: draft.category === 'Footwear' ? draft.sizes : undefined,
      colors: draft.category === 'Footwear' ? draft.colors : undefined,
      pairingProductId: '',
      pairingCaption: '',
      keywords,
    };

    setSaving(true);
    try {
      await saveProductToDb(productRecord, draft.isNew);
      await onRefreshProducts();
      setStatusMessage(
        draft.isNew
          ? `"${productRecord.name}" added to the live catalog.`
          : `"${productRecord.name}" updated.`
      );
      setDraft(null);
    } catch {
      setErrorMessage('Could not save product to Firestore. Please review fields and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product: Product) => {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await deleteProductFromDb(product.id);
      await onRefreshProducts();
      setConfirmDeleteId(null);
      setStatusMessage(`Deleted "${product.name}".`);
    } catch {
      setErrorMessage('Could not delete product from Firestore.');
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f0e9] text-[#1e1814]">
      {/* Studio top header */}
      <header className="sticky top-0 z-30 bg-[#1a120d] text-[#f8f5f0] border-b border-[#f4f0e9]/10">
        <div className="max-w-7xl mx-auto px-6 md:px-10 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <span className="font-serif text-[22px] tracking-[0.06em] whitespace-nowrap">
              MDV Atelier Studio
            </span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={onReturnHome}
              className="text-[12px] tracking-[0.12em] uppercase text-[#d8cfc4] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              View Storefront
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 text-[12px] tracking-[0.12em] uppercase text-[#d8cfc4] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 md:px-10 py-10 md:py-14">
        {/* Heading + Primary Actions */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#dad2c6]">
          <div>
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#7b7267]">
              Private Inventory Console · {user.email}
            </p>
            <h1 className="mt-2 font-serif text-[36px] md:text-[42px] leading-none text-[#1e1814]">
              {draft ? (draft.isNew ? 'New Product' : `Edit ${draft.name || 'Product'}`) : 'Catalog Management'}
            </h1>
          </div>

          {!draft && (
            <div className="flex flex-wrap items-center gap-3">
              {missingSeedCount > 0 && (
                <button
                  type="button"
                  onClick={handleSeed}
                  disabled={seeding}
                  className="inline-flex items-center gap-2 h-11 px-5 border border-[#1c130e] text-[#1c130e] hover:bg-[#eae4da] disabled:opacity-60 text-[12px] tracking-[0.12em] uppercase transition-colors whitespace-nowrap cursor-pointer"
                >
                  {seeding ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Database className="w-3.5 h-3.5 stroke-[1.5]" />
                  )}
                  <span>Seed Current Products ({missingSeedCount})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setStatusMessage(null);
                  setDraft(createEmptyDraft('Fragrances'));
                }}
                className="inline-flex items-center gap-2 h-11 px-5 bg-[#1c130e] text-[#f8f5f0] hover:bg-[#35241a] text-[12px] tracking-[0.12em] uppercase transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Perfume</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setStatusMessage(null);
                  setDraft(createEmptyDraft('Footwear'));
                }}
                className="inline-flex items-center gap-2 h-11 px-5 bg-[#2c1e16] text-[#f8f5f0] hover:bg-[#3f2c21] text-[12px] tracking-[0.12em] uppercase transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Shoe</span>
              </button>
            </div>
          )}
        </div>

        {/* Status feedback */}
        {statusMessage && (
          <div className="mt-6 px-4 py-3 border border-[#c8bfb2] bg-[#f8f5f0] text-[13px] text-[#1e1814] flex items-center justify-between gap-4">
            <span>{statusMessage}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              aria-label="Dismiss message"
              className="text-[#7b7267] hover:text-[#1e1814] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {errorMessage && (
          <div
            role="alert"
            className="mt-6 px-4 py-3 border border-[#d4aaa5] bg-[#fbf4f3] text-[13px] text-[#8c2d23] flex items-center justify-between gap-4"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              aria-label="Dismiss error"
              className="text-[#8c2d23] hover:opacity-70 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* VIEW 1: INVENTORY LIST */}
        {!draft && (
          <>
            {/* Quiet summary strip */}
            <div className="grid grid-cols-2 md:grid-cols-4 border-b border-[#dad2c6] divide-y md:divide-y-0 md:divide-x divide-[#dad2c6]">
              <div className="py-6 md:pr-6">
                <p className="text-[11px] tracking-[0.14em] uppercase text-[#7b7267]">In Database</p>
                <p className="mt-1 font-serif text-[32px] leading-none tabular-nums">{stats.total}</p>
              </div>
              <div className="py-6 md:px-6">
                <p className="text-[11px] tracking-[0.14em] uppercase text-[#7b7267]">Perfumes &amp; Sets</p>
                <p className="mt-1 font-serif text-[32px] leading-none tabular-nums">{stats.fragrances}</p>
              </div>
              <div className="py-6 md:px-6">
                <p className="text-[11px] tracking-[0.14em] uppercase text-[#7b7267]">Footwear</p>
                <p className="mt-1 font-serif text-[32px] leading-none tabular-nums">{stats.footwear}</p>
              </div>
              <div className="py-6 md:pl-6">
                <p className="text-[11px] tracking-[0.14em] uppercase text-[#7b7267]">Low / Sold Out</p>
                <p className="mt-1 font-serif text-[32px] leading-none tabular-nums">{stats.lowStock}</p>
              </div>
            </div>

            {dbProductsLoading ? (
              <div className="py-20 flex items-center justify-center gap-2 text-[14px] text-[#7b7267]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading catalog from Firestore...</span>
              </div>
            ) : dbProducts.length === 0 ? (
              <div className="mt-10 p-10 bg-[#f8f5f0] border border-[#dad2c6] text-center">
                <h2 className="font-serif text-[28px] text-[#1e1814]">Your database catalog is empty</h2>
                <p className="mt-2 text-[14px] text-[#5c544b] max-w-md mx-auto leading-relaxed">
                  Seed the 6 current storefront products into Firestore with one click so you can edit their prices, stock, descriptions, notes, sizes, colors, and slideshow photos anytime.
                </p>
                <button
                  type="button"
                  onClick={handleSeed}
                  disabled={seeding}
                  className="mt-6 inline-flex items-center gap-2 h-12 px-6 bg-[#1c130e] text-[#f8f5f0] hover:bg-[#35241a] text-[12px] tracking-[0.14em] uppercase cursor-pointer"
                >
                  {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
                  <span>Seed Current 6 Products</span>
                </button>
              </div>
            ) : (
              <div className="mt-8 overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#dad2c6] text-[11px] tracking-[0.14em] uppercase text-[#7b7267]">
                      <th className="py-3 pr-4 font-normal">Product</th>
                      <th className="py-3 px-4 font-normal">Category</th>
                      <th className="py-3 px-4 font-normal">Price</th>
                      <th className="py-3 px-4 font-normal">Stock</th>
                      <th className="py-3 px-4 font-normal">Photos</th>
                      <th className="py-3 pl-4 font-normal text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2dad0] text-[14px]">
                    {dbProducts.map((product) => (
                      <tr key={product.id} className="hover:bg-[#f0ebe2]/60 transition-colors">
                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-3.5">
                            <div
                              className="w-12 h-14 shrink-0 overflow-hidden"
                              style={{ backgroundColor: product.imageBg }}
                            >
                              <ResilientImage
                                src={product.images?.[0] || product.image}
                                alt={product.name}
                                className="w-full h-full object-cover"
                                fallbackTitle={product.name}
                                fallbackBg={product.imageBg}
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="font-serif text-[20px] leading-tight text-[#1e1814] truncate">
                                {product.name}
                              </p>
                              <p className="text-[12px] text-[#7b7267] truncate">
                                {product.availabilityLabel || product.subtitle}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-[#5c544b] whitespace-nowrap">
                          {product.category}
                          {product.gender ? ` · ${product.gender}` : ''}
                        </td>
                        <td className="py-4 px-4 font-medium tabular-nums whitespace-nowrap">
                          {formatPrice(product.basePrice)}
                        </td>
                        <td className="py-4 px-4 tabular-nums whitespace-nowrap">
                          <span
                            className={
                              product.stock === 0
                                ? 'text-[#8c2d23] font-medium'
                                : product.stock <= 5
                                ? 'text-[#7c4f21] font-medium'
                                : 'text-[#1e1814]'
                            }
                          >
                            {product.stock} {product.stock === 1 ? 'unit' : 'units'}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-[#5c544b] tabular-nums whitespace-nowrap">
                          {product.images?.length || 1}
                        </td>
                        <td className="py-4 pl-4 text-right whitespace-nowrap">
                          {confirmDeleteId === product.id ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleDelete(product)}
                                className="text-[11px] tracking-[0.12em] uppercase text-[#8c2d23] font-medium underline underline-offset-4 cursor-pointer"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-[11px] tracking-[0.12em] uppercase text-[#7b7267] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-4">
                              <button
                                type="button"
                                onClick={() => {
                                  setErrorMessage(null);
                                  setStatusMessage(null);
                                  setDraft(productToDraft(product));
                                }}
                                className="text-[12px] tracking-[0.12em] uppercase text-[#1e1814] underline underline-offset-4 hover:opacity-70 cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(product.id)}
                                aria-label={`Delete ${product.name}`}
                                className="text-[#7b7267] hover:text-[#8c2d23] transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4 stroke-[1.5]" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* VIEW 2: PRODUCT EDITOR */}
        {draft && (
          <form onSubmit={handleSaveDraft} className="mt-8 space-y-10 max-w-4xl">
            {/* Category toggle */}
            <div className="flex items-center gap-6 border-b border-[#dad2c6]">
              {(['Fragrances', 'Footwear', 'Sets'] as ProductCategory[]).map((cat) => {
                const active = draft.category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        category: cat,
                        imageBg: cat === 'Footwear' ? '#eae4da' : draft.imageBg,
                      })
                    }
                    className={`pb-2.5 text-[12px] tracking-[0.14em] uppercase border-b transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-[#1c130e] text-[#1e1814] font-medium'
                        : 'border-transparent text-[#7b7267] hover:text-[#1e1814]'
                    }`}
                  >
                    {cat === 'Fragrances' ? 'Perfume' : cat === 'Footwear' ? 'Shoe / Footwear' : 'Discovery Set'}
                  </button>
                );
              })}
            </div>

            {/* Core Information */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-1">
                <label htmlFor="p-name" className="block text-[12px] text-[#5c544b] mb-1.5">
                  Product Name
                </label>
                <input
                  id="p-name"
                  type="text"
                  required
                  maxLength={120}
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder={draft.category === 'Footwear' ? 'Velvet Suede Loafer' : 'Iris Noir'}
                  className="w-full h-11 px-3.5 bg-[#f8f5f0] border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
                />
              </div>

              <div>
                <label htmlFor="p-subtitle" className="block text-[12px] text-[#5c544b] mb-1.5">
                  Subtitle / Type
                </label>
                <input
                  id="p-subtitle"
                  type="text"
                  maxLength={120}
                  value={draft.subtitle}
                  onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                  placeholder={draft.category === 'Footwear' ? 'Hand-Lasted Penny Loafer' : 'Extrait de Parfum'}
                  className="w-full h-11 px-3.5 bg-[#f8f5f0] border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
                />
              </div>

              <div>
                <label htmlFor="p-price" className="block text-[12px] text-[#5c544b] mb-1.5">
                  Price (USD)
                </label>
                <input
                  id="p-price"
                  type="number"
                  step="0.01"
                  min="1"
                  max="100000"
                  required
                  value={draft.basePrice}
                  onChange={(e) => setDraft({ ...draft, basePrice: e.target.value })}
                  className="w-full h-11 px-3.5 bg-[#f8f5f0] border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px] tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="p-stock" className="block text-[12px] text-[#5c544b] mb-1.5">
                  Stock (Units Available)
                </label>
                <input
                  id="p-stock"
                  type="number"
                  min="0"
                  max="100000"
                  required
                  value={draft.stock}
                  onChange={(e) => setDraft({ ...draft, stock: e.target.value })}
                  className="w-full h-11 px-3.5 bg-[#f8f5f0] border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px] tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="p-tag" className="block text-[12px] text-[#5c544b] mb-1.5">
                  Price Tag / Edition Label (optional)
                </label>
                <input
                  id="p-tag"
                  type="text"
                  maxLength={64}
                  value={draft.availabilityLabel}
                  onChange={(e) => setDraft({ ...draft, availabilityLabel: e.target.value })}
                  placeholder="Signature Chapter, Limited Run, New Arrival"
                  className="w-full h-11 px-3.5 bg-[#f8f5f0] border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
                />
              </div>

              <div>
                <span className="block text-[12px] text-[#5c544b] mb-1.5">Studio Backdrop Tone</span>
                <div className="flex items-center gap-2.5 h-11">
                  {BACKDROP_SWATCHES.map((swatch) => (
                    <button
                      key={swatch.value}
                      type="button"
                      onClick={() => setDraft({ ...draft, imageBg: swatch.value })}
                      title={swatch.label}
                      className={`h-8 w-8 border transition-all cursor-pointer ${
                        draft.imageBg === swatch.value
                          ? 'border-[#1c130e] ring-2 ring-offset-2 ring-[#1c130e]'
                          : 'border-[#c8bfb2]'
                      }`}
                      style={{ backgroundColor: swatch.value }}
                    />
                  ))}
                </div>
              </div>

              <div className="md:col-span-2">
                <label htmlFor="p-desc" className="block text-[12px] text-[#5c544b] mb-1.5">
                  Description
                </label>
                <textarea
                  id="p-desc"
                  rows={3}
                  required
                  maxLength={2000}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  placeholder="Write a concise, evocative description..."
                  className="w-full p-3.5 bg-[#f8f5f0] border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px] resize-none"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="p-story" className="block text-[12px] text-[#5c544b] mb-1.5">
                  Editorial Note (optional italic line)
                </label>
                <input
                  id="p-story"
                  type="text"
                  maxLength={300}
                  value={draft.storyNote}
                  onChange={(e) => setDraft({ ...draft, storyNote: e.target.value })}
                  placeholder="Composed for quiet evenings and crisp wool tailoring."
                  className="w-full h-11 px-3.5 bg-[#f8f5f0] border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
                />
              </div>
            </section>

            {/* Perfume-Specific Fields */}
            {draft.category !== 'Footwear' ? (
              <section className="pt-8 border-t border-[#dad2c6] space-y-6">
                <h2 className="font-serif text-[26px] text-[#1e1814]">Fragrance Details</h2>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[12px] text-[#5c544b]">Bottle Volumes &amp; Prices</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          volumes: [...draft.volumes, { label: '', price: draft.basePrice }],
                        })
                      }
                      className="text-[11px] tracking-[0.12em] uppercase text-[#1c130e] underline underline-offset-4 cursor-pointer"
                    >
                      + Add Volume
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {draft.volumes.map((vol, idx) => (
                      <div key={idx} className="flex items-center gap-3">
                        <input
                          type="text"
                          value={vol.label}
                          onChange={(e) => {
                            const copy = [...draft.volumes];
                            copy[idx] = { ...copy[idx], label: e.target.value };
                            setDraft({ ...draft, volumes: copy });
                          }}
                          placeholder="50ml"
                          className="flex-1 h-10 px-3 bg-[#f8f5f0] border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
                        />
                        <input
                          type="number"
                          min="1"
                          step="0.01"
                          value={vol.price}
                          onChange={(e) => {
                            const copy = [...draft.volumes];
                            copy[idx] = { ...copy[idx], price: e.target.value };
                            setDraft({ ...draft, volumes: copy });
                          }}
                          placeholder="120"
                          className="w-32 h-10 px-3 bg-[#f8f5f0] border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px] tabular-nums"
                        />
                        {draft.volumes.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                volumes: draft.volumes.filter((_, i) => i !== idx),
                              })
                            }
                            aria-label="Remove volume"
                            className="p-2 text-[#7b7267] hover:text-[#8c2d23] cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="p-topnotes" className="block text-[12px] text-[#5c544b] mb-1.5">
                      Top Notes
                    </label>
                    <input
                      id="p-topnotes"
                      type="text"
                      maxLength={240}
                      value={draft.topNotes}
                      onChange={(e) => setDraft({ ...draft, topNotes: e.target.value })}
                      placeholder="Smoked Bergamot, Violet Leaf"
                      className="w-full h-11 px-3.5 bg-[#f8f5f0] border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="p-longevity" className="block text-[12px] text-[#5c544b] mb-1.5">
                      Longevity
                    </label>
                    <input
                      id="p-longevity"
                      type="text"
                      maxLength={120}
                      value={draft.longevity}
                      onChange={(e) => setDraft({ ...draft, longevity: e.target.value })}
                      placeholder="8 – 10 hours on skin"
                      className="w-full h-11 px-3.5 bg-[#f8f5f0] border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="p-heartnotes" className="block text-[12px] text-[#5c544b] mb-1.5">
                      Heart Notes (optional)
                    </label>
                    <input
                      id="p-heartnotes"
                      type="text"
                      maxLength={240}
                      value={draft.heartNotes}
                      onChange={(e) => setDraft({ ...draft, heartNotes: e.target.value })}
                      placeholder="Florentine Iris, Orris Butter"
                      className="w-full h-11 px-3.5 bg-[#f8f5f0] border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="p-basenotes" className="block text-[12px] text-[#5c544b] mb-1.5">
                      Base Notes (optional)
                    </label>
                    <input
                      id="p-basenotes"
                      type="text"
                      maxLength={240}
                      value={draft.baseNotes}
                      onChange={(e) => setDraft({ ...draft, baseNotes: e.target.value })}
                      placeholder="Dry Amber, Cashmere Wood, Vetiver"
                      className="w-full h-11 px-3.5 bg-[#f8f5f0] border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-[12px] text-[#5c544b] mb-2">Gender / Profile</span>
                  <div className="flex flex-wrap gap-2">
                    {(['Unisex', 'Women', 'Men'] as FragranceGender[]).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setDraft({ ...draft, gender: g })}
                        className={`px-5 py-2.5 text-[12px] tracking-[0.08em] uppercase border transition-colors cursor-pointer ${
                          draft.gender === g
                            ? 'bg-[#1c130e] text-[#f8f5f0] border-[#1c130e]'
                            : 'bg-[#f8f5f0] text-[#1e1814] border-[#cfc6b8] hover:border-[#1c130e]'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            ) : (
              /* Footwear-Specific Fields */
              <section className="pt-8 border-t border-[#dad2c6] space-y-6">
                <h2 className="font-serif text-[26px] text-[#1e1814]">Footwear Details</h2>

                <div>
                  <span className="block text-[12px] text-[#5c544b] mb-2">Sizes Available</span>
                  <div className="flex flex-wrap gap-2">
                    {DEFAULT_SHOE_SIZES.map((size) => {
                      const active = draft.sizes.includes(size);
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => handleToggleShoeSize(size)}
                          className={`px-4 py-2 text-[12px] border tabular-nums transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1c130e] text-[#f8f5f0] border-[#1c130e]'
                              : 'bg-[#f8f5f0] text-[#5c544b] border-[#cfc6b8] hover:border-[#1c130e]'
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex gap-2 max-w-xs">
                    <input
                      type="text"
                      value={customSizeInput}
                      onChange={(e) => setCustomSizeInput(e.target.value)}
                      placeholder="Add custom size (e.g. UK 9)"
                      className="flex-1 h-9 px-3 bg-[#f8f5f0] border border-[#cfc6b8] text-[13px] focus:border-[#1c130e] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomSize}
                      className="px-4 h-9 border border-[#1c130e] text-[11px] tracking-[0.1em] uppercase cursor-pointer hover:bg-[#1c130e] hover:text-[#f8f5f0] transition-colors"
                    >
                      Add
                    </button>
                  </div>
                </div>

                <div>
                  <span className="block text-[12px] text-[#5c544b] mb-2">Colors Available</span>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {draft.colors.map((color) => (
                      <span
                        key={color}
                        className="inline-flex items-center gap-2 px-3 py-1.5 border border-[#cfc6b8] bg-[#f8f5f0] text-[12px] text-[#1e1814]"
                      >
                        <span>{color}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({ ...draft, colors: draft.colors.filter((c) => c !== color) })
                          }
                          aria-label={`Remove color ${color}`}
                          className="text-[#7b7267] hover:text-[#8c2d23] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2 max-w-sm">
                    <input
                      type="text"
                      value={colorInput}
                      onChange={(e) => setColorInput(e.target.value)}
                      placeholder="e.g. Dark Espresso, Cognac"
                      className="flex-1 h-10 px-3 bg-[#f8f5f0] border border-[#cfc6b8] text-[13px] focus:border-[#1c130e] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddColor}
                      className="px-4 h-10 border border-[#1c130e] text-[11px] tracking-[0.1em] uppercase cursor-pointer hover:bg-[#1c130e] hover:text-[#f8f5f0] transition-colors"
                    >
                      Add Color
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div>
                    <label htmlFor="p-upper" className="block text-[12px] text-[#5c544b] mb-1.5">
                      Upper / Material (optional)
                    </label>
                    <input
                      id="p-upper"
                      type="text"
                      value={draft.materialNote}
                      onChange={(e) => setDraft({ ...draft, materialNote: e.target.value })}
                      placeholder="Italian calf suede"
                      className="w-full h-10 px-3 bg-[#f8f5f0] border border-[#cfc6b8] text-[13px] focus:border-[#1c130e] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="p-sole" className="block text-[12px] text-[#5c544b] mb-1.5">
                      Construction / Sole (optional)
                    </label>
                    <input
                      id="p-sole"
                      type="text"
                      value={draft.constructionNote}
                      onChange={(e) => setDraft({ ...draft, constructionNote: e.target.value })}
                      placeholder="Blake-stitched leather sole"
                      className="w-full h-10 px-3 bg-[#f8f5f0] border border-[#cfc6b8] text-[13px] focus:border-[#1c130e] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="p-fit" className="block text-[12px] text-[#5c544b] mb-1.5">
                      Fit Note (optional)
                    </label>
                    <input
                      id="p-fit"
                      type="text"
                      value={draft.fitNote}
                      onChange={(e) => setDraft({ ...draft, fitNote: e.target.value })}
                      placeholder="True to size"
                      className="w-full h-10 px-3 bg-[#f8f5f0] border border-[#cfc6b8] text-[13px] focus:border-[#1c130e] focus:outline-none"
                    />
                  </div>
                </div>
              </section>
            )}

            {/* Multi-Image Slideshow Gallery */}
            <section className="pt-8 border-t border-[#dad2c6] space-y-5">
              <div>
                <h2 className="font-serif text-[26px] text-[#1e1814]">Product Slideshow Images</h2>
                <p className="mt-1 text-[13px] text-[#5c544b]">
                  Upload multiple photos (up to 8) or paste image URLs. The first photo serves as the primary storefront cover.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <label className="inline-flex items-center justify-center gap-2 h-11 px-5 bg-[#1c130e] text-[#f8f5f0] hover:bg-[#35241a] text-[12px] tracking-[0.12em] uppercase transition-colors cursor-pointer whitespace-nowrap shrink-0">
                  {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 stroke-[1.5]" />}
                  <span>{uploading ? 'Uploading...' : 'Upload Images'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploading}
                    onChange={handleUploadFiles}
                    className="hidden"
                  />
                </label>

                <div className="flex-1 flex gap-2">
                  <input
                    type="text"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Or paste image URL / path"
                    className="flex-1 h-11 px-3.5 bg-[#f8f5f0] border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[13px]"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="px-4 h-11 border border-[#1c130e] text-[11px] tracking-[0.12em] uppercase hover:bg-[#1c130e] hover:text-[#f8f5f0] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Add URL
                  </button>
                </div>
              </div>

              {draft.images.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {draft.images.map((imgUrl, idx) => (
                    <div key={`${idx}-${imgUrl.slice(0, 24)}`} className="border border-[#dad2c6] bg-[#f8f5f0]">
                      <div className="relative aspect-[3/4] overflow-hidden" style={{ backgroundColor: draft.imageBg }}>
                        <ResilientImage
                          src={imgUrl}
                          alt={`Product photo ${idx + 1}`}
                          className="w-full h-full object-cover"
                          fallbackTitle={`Photo ${idx + 1}`}
                          fallbackBg={draft.imageBg}
                        />
                        {idx === 0 && (
                          <span className="absolute top-2 left-2 px-2 py-0.5 bg-[#1c130e]/85 text-[#f8f5f0] text-[10px] tracking-[0.1em] uppercase">
                            Cover
                          </span>
                        )}
                      </div>
                      <div className="p-2 flex items-center justify-between gap-1 border-t border-[#e2dad0]">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveImage(idx, -1)}
                            aria-label="Move image left"
                            className="p-1 text-[#5c544b] hover:text-[#1e1814] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === draft.images.length - 1}
                            onClick={() => moveImage(idx, 1)}
                            aria-label="Move image right"
                            className="p-1 text-[#5c544b] hover:text-[#1e1814] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          aria-label="Remove image"
                          className="p-1 text-[#7b7267] hover:text-[#8c2d23] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-10 border border-dashed border-[#c8bfb2] text-center text-[13px] text-[#7b7267]">
                  No images added yet. Upload multiple photos or paste image URLs above.
                </div>
              )}
            </section>

            {/* Form footer actions */}
            <div className="pt-8 border-t border-[#dad2c6] flex flex-wrap items-center gap-4">
              <button
                type="submit"
                disabled={saving}
                className="h-12 px-8 bg-[#1c130e] text-[#f8f5f0] hover:bg-[#35241a] disabled:opacity-60 text-[12px] tracking-[0.14em] uppercase transition-colors flex items-center gap-2 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{saving ? 'Saving...' : draft.isNew ? 'Save Product' : 'Save Changes'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft(null);
                  setErrorMessage(null);
                }}
                className="h-12 px-6 border border-[#dad2c6] text-[#5c544b] hover:border-[#1c130e] hover:text-[#1e1814] text-[12px] tracking-[0.14em] uppercase transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
