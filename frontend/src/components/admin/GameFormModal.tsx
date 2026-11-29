import React, { useEffect, useState } from 'react';
import { Game, GameEdition, Genre } from '../../types';
import { getGameMediaSet } from '../../utils/artwork';
import { ALL_GENRES } from '../games/GameFilters';
import { Modal } from '../ui/Modal';

interface GameFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingGame: Game | null;
  onSave: (game: Game) => Promise<void>;
}

export const GameFormModal: React.FC<GameFormModalProps> = ({
  isOpen,
  onClose,
  editingGame,
  onSave,
}) => {
  const [id, setId] = useState('');
  const [title, setTitle] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState<Genre>('Action');
  const [publisher, setPublisher] = useState('');
  const [developer, setDeveloper] = useState('');
  const [basePrice, setBasePrice] = useState('49.99');
  const [discountPercentage, setDiscountPercentage] = useState('0');
  const [rating, setRating] = useState('4.5');
  const [releaseDate, setReleaseDate] = useState('2026-01-15');
  const [sizeGb, setSizeGb] = useState('45');
  const [edition, setEdition] = useState<GameEdition>('STANDARD');
  const [includesDrmFreeCopy, setIncludesDrmFreeCopy] = useState(true);
  const [seasonPassIncluded, setSeasonPassIncluded] = useState(true);
  const [soundtrackIncluded, setSoundtrackIncluded] = useState(true);
  const [bundlePremium, setBundlePremium] = useState('15');
  const [buildVersion, setBuildVersion] = useState('v0.8.0-beta');
  const [earlySupporterDiscount, setEarlySupporterDiscount] = useState('10');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingGame) {
      setId(editingGame.id);
      setTitle(editingGame.title);
      setShortDescription(editingGame.shortDescription);
      setDescription(editingGame.description);
      setGenre(editingGame.genre);
      setPublisher(editingGame.publisher);
      setDeveloper(editingGame.developer);
      setBasePrice(String(editingGame.basePrice));
      setDiscountPercentage(String(editingGame.discountPercentage));
      setRating(String(editingGame.rating));
      setReleaseDate(editingGame.releaseDate);
      setSizeGb(String(editingGame.sizeGb));
      setEdition(editingGame.edition);
      setIncludesDrmFreeCopy(editingGame.includesDrmFreeCopy ?? false);
      setSeasonPassIncluded(editingGame.seasonPassIncluded ?? true);
      setSoundtrackIncluded(editingGame.soundtrackIncluded ?? true);
      setBundlePremium(String(editingGame.bundlePremium ?? 15));
      setBuildVersion(editingGame.buildVersion ?? 'v0.8.0-beta');
      setEarlySupporterDiscount(String(editingGame.earlySupporterDiscount ?? 10));
    } else {
      setId(`G${Math.floor(200 + Math.random() * 799)}`);
      setTitle('');
      setShortDescription('');
      setDescription('');
      setGenre('Action');
      setPublisher('');
      setDeveloper('');
      setBasePrice('49.99');
      setDiscountPercentage('0');
      setRating('4.6');
      setReleaseDate(new Date().toISOString().slice(0, 10));
      setSizeGb('45');
      setEdition('STANDARD');
      setIncludesDrmFreeCopy(true);
      setSeasonPassIncluded(true);
      setSoundtrackIncluded(true);
      setBundlePremium('15');
      setBuildVersion('v0.8.0-beta');
      setEarlySupporterDiscount('10');
    }
  }, [editingGame, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !publisher.trim()) {
      setError('Title and publisher are required.');
      return;
    }
    const priceNum = Number(basePrice);
    const discNum = Math.max(0, Math.min(90, Number(discountPercentage) || 0));
    const ratingNum = Math.max(1, Math.min(5, Number(rating) || 4.5));
    if (Number.isNaN(priceNum) || priceNum < 0) {
      setError('Base price must be a non-negative number.');
      return;
    }

    const genreThemeMap: Record<Genre, string> = {
      Action: 'G110',
      RPG: 'G102',
      Adventure: 'G109',
      FPS: 'G111',
      Indie: 'G104',
      Strategy: 'G112',
      Simulation: 'G106',
    };

    const media = editingGame
      ? {
          coverImage: editingGame.coverImage,
          bannerImage: editingGame.bannerImage,
          screenshots: editingGame.screenshots,
        }
      : getGameMediaSet(genreThemeMap[genre] ?? 'G102');

    const payload: Game = {
      id: id.trim().toUpperCase(),
      title: title.trim(),
      shortDescription:
        shortDescription.trim() || `Experience ${title.trim()} on Game Grid.`,
      description:
        description.trim() ||
        shortDescription.trim() ||
        `Published by ${publisher.trim()}, ${title.trim()} delivers next-gen PC gameplay.`,
      genre,
      publisher: publisher.trim(),
      developer: developer.trim() || publisher.trim(),
      basePrice: Math.round(priceNum * 100) / 100,
      discountPercentage: discNum,
      rating: Math.round(ratingNum * 10) / 10,
      reviewCount: editingGame?.reviewCount ?? 12,
      releaseDate,
      sizeGb: Math.max(0.5, Number(sizeGb) || 20),
      edition,
      includesDrmFreeCopy: edition === 'STANDARD' ? includesDrmFreeCopy : undefined,
      seasonPassIncluded: edition === 'DELUXE' ? seasonPassIncluded : undefined,
      soundtrackIncluded: edition === 'DELUXE' ? soundtrackIncluded : undefined,
      bundlePremium: edition === 'DELUXE' ? Math.max(0, Number(bundlePremium) || 0) : undefined,
      buildVersion: edition === 'EARLY_ACCESS' ? buildVersion.trim() || 'v0.1' : undefined,
      earlySupporterDiscount:
        edition === 'EARLY_ACCESS'
          ? Math.max(0, Math.min(30, Number(earlySupporterDiscount) || 0))
          : undefined,
      ...media,
      tags: editingGame?.tags ?? [genre, edition === 'DELUXE' ? 'Deluxe' : 'PC'],
      popularityScore: editingGame?.popularityScore ?? 85,
      featured: editingGame?.featured ?? false,
      trending: editingGame?.trending ?? true,
      systemRequirements: editingGame?.systemRequirements ?? {
        minimum: {
          os: 'Windows 10 64-bit',
          processor: 'Intel Core i5 / Ryzen 5',
          memory: '8 GB RAM',
          graphics: 'GTX 1060 / RX 580',
          storage: `${sizeGb} GB`,
        },
        recommended: {
          os: 'Windows 11 64-bit',
          processor: 'Intel Core i7 / Ryzen 7',
          memory: '16 GB RAM',
          graphics: 'RTX 3070 / RX 6800',
          storage: `${sizeGb} GB SSD`,
        },
      },
    };

    await onSave(payload);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingGame ? `Edit Game: ${editingGame.title}` : 'Publish New Game (Factory)'}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">Game ID</label>
            <input
              type="text"
              value={id}
              disabled={Boolean(editingGame)}
              onChange={(e) => setId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white disabled:opacity-50"
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-400 block mb-1">Game Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Starfield: Shattered Space"
              className="w-full px-3 py-2 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white focus:border-[#b4f82b] focus:outline-none"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">Genre</label>
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value as Genre)}
              className="w-full px-3 py-2 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white"
            >
              {ALL_GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">Edition Type</label>
            <select
              value={edition}
              onChange={(e) => setEdition(e.target.value as GameEdition)}
              className="w-full px-3 py-2 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white"
            >
              <option value="STANDARD">Standard</option>
              <option value="DELUXE">Deluxe</option>
              <option value="EARLY_ACCESS">Early Access</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">Release Date</label>
            <input
              type="date"
              value={releaseDate}
              onChange={(e) => setReleaseDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">Publisher</label>
            <input
              type="text"
              value={publisher}
              onChange={(e) => setPublisher(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white"
              required
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">Developer</label>
            <input
              type="text"
              value={developer}
              onChange={(e) => setDeveloper(e.target.value)}
              placeholder="Same as publisher if blank"
              className="w-full px-3 py-2 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">Base Price ($)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={basePrice}
              onChange={(e) => setBasePrice(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">Discount (%)</label>
            <input
              type="number"
              min="0"
              max="90"
              value={discountPercentage}
              onChange={(e) => setDiscountPercentage(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">Rating (1-5)</label>
            <input
              type="number"
              step="0.1"
              min="1"
              max="5"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">Size (GB)</label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              value={sizeGb}
              onChange={(e) => setSizeGb(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white"
            />
          </div>
        </div>

        {/* Edition-Specific Polymorphic Fields */}
        <div className="p-4 rounded-xl bg-[#0b0e15] border border-slate-800 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-[#b4f82b]">
            {edition.replace('_', ' ')} Edition Configuration
          </p>
          {edition === 'STANDARD' && (
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includesDrmFreeCopy}
                onChange={(e) => setIncludesDrmFreeCopy(e.target.checked)}
                className="accent-[#b4f82b]"
              />
              Includes DRM-Free Installer Copy
            </label>
          )}

          {edition === 'DELUXE' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={seasonPassIncluded}
                  onChange={(e) => setSeasonPassIncluded(e.target.checked)}
                  className="accent-[#b4f82b]"
                />
                Season Pass Included
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={soundtrackIncluded}
                  onChange={(e) => setSoundtrackIncluded(e.target.checked)}
                  className="accent-[#b4f82b]"
                />
                Digital OST & Artbook
              </label>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Bundle Premium ($)</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={bundlePremium}
                  onChange={(e) => setBundlePremium(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#11151f] border border-slate-800 text-xs text-white"
                />
              </div>
            </div>
          )}

          {edition === 'EARLY_ACCESS' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Build Version</label>
                <input
                  type="text"
                  value={buildVersion}
                  onChange={(e) => setBuildVersion(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#11151f] border border-slate-800 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  Supporter Discount (0-30%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={earlySupporterDiscount}
                  onChange={(e) => setEarlySupporterDiscount(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#11151f] border border-slate-800 text-xs text-white"
                />
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-1">Short Pitch</label>
          <input
            type="text"
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="One-line storefront summary"
            className="w-full px-3 py-2 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-1">Full Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detailed game overview..."
            className="w-full px-3 py-2 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm font-semibold hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f] text-sm font-extrabold"
          >
            {editingGame ? 'Save Changes' : 'Publish Game'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

